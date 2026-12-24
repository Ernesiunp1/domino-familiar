import "dotenv/config";
import { randomUUID } from "node:crypto";
import express from "express";
import cors from "cors";
import { createServer } from "node:http";
import { OAuth2Client } from "google-auth-library";
import { Server } from "socket.io";
import { Room, RoomManager } from "./rooms.js";
import { TournamentManager } from "./tournament.js";
import type { BoardSide, GameMode, SeatIndex } from "./types.js";

const PORT = Number(process.env.PORT ?? 3001);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN ?? "*";
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID ?? "";
const googleClient = GOOGLE_CLIENT_ID ? new OAuth2Client(GOOGLE_CLIENT_ID) : null;

const app = express();
app.use(cors({ origin: CLIENT_ORIGIN }));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

interface VerifiedGoogleUser {
  playerId: string;
  name: string;
  email: string;
  avatarUrl: string;
}

const pendingAuthSessions = new Map<
  string,
  { user: VerifiedGoogleUser; expiresAt: number }
>();

function cleanupExpiredAuthSessions(): void {
  const now = Date.now();
  for (const [code, entry] of pendingAuthSessions.entries()) {
    if (entry.expiresAt <= now) {
      pendingAuthSessions.delete(code);
    }
  }
}

async function verifyGoogleCredential(credential: string): Promise<VerifiedGoogleUser> {
  if (!googleClient || !GOOGLE_CLIENT_ID || GOOGLE_CLIENT_ID.startsWith("PEGA_AQUI")) {
    throw new Error("GOOGLE_CLIENT_ID no está configurado en server/.env.");
  }
  if (!credential) {
    throw new Error("Falta el token de Google.");
  }

  const ticket = await googleClient.verifyIdToken({
    idToken: credential,
    audience: GOOGLE_CLIENT_ID,
  });
  const payload = ticket.getPayload();
  if (!payload?.sub) {
    throw new Error("Token de Google inválido.");
  }

  const displayName = (payload.given_name || payload.name || "Jugador")
    .trim()
    .slice(0, 20);

  return {
    playerId: `google-${payload.sub}`,
    name: displayName,
    email: payload.email ?? "",
    avatarUrl: payload.picture ?? "",
  };
}

function resolveSafeReturnUrl(rawState: unknown): string {
  const fallback = CLIENT_ORIGIN !== "*" ? CLIENT_ORIGIN : "/";
  if (typeof rawState !== "string" || !rawState) {
    return fallback;
  }
  try {
    const parsed = new URL(rawState);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return fallback;
    }
    if (CLIENT_ORIGIN !== "*" && !rawState.startsWith(CLIENT_ORIGIN)) {
      return fallback;
    }
    parsed.hash = "";
    return parsed.toString();
  } catch {
    return fallback;
  }
}

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "domino-familiar-server" });
});

app.post("/auth/google", async (req, res) => {
  if (!googleClient || !GOOGLE_CLIENT_ID || GOOGLE_CLIENT_ID.startsWith("PEGA_AQUI")) {
    res.status(503).json({
      ok: false,
      error: "GOOGLE_CLIENT_ID no está configurado en server/.env.",
    });
    return;
  }

  const credential = typeof req.body?.credential === "string" ? req.body.credential : "";
  if (!credential) {
    res.status(400).json({ ok: false, error: "Falta el token de Google." });
    return;
  }

  try {
    const user = await verifyGoogleCredential(credential);
    res.json({ ok: true, user });
  } catch {
    res.status(401).json({ ok: false, error: "No se pudo verificar la cuenta de Google." });
  }
});

app.post("/auth/google/redirect", async (req, res) => {
  const returnUrl = resolveSafeReturnUrl(req.body?.state);
  const credential = typeof req.body?.credential === "string" ? req.body.credential : "";

  try {
    const user = await verifyGoogleCredential(credential);
    cleanupExpiredAuthSessions();
    const code = randomUUID();
    pendingAuthSessions.set(code, {
      user,
      expiresAt: Date.now() + 2 * 60 * 1000,
    });
    res.redirect(303, `${returnUrl}#google_auth_code=${encodeURIComponent(code)}`);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "No se pudo verificar la cuenta de Google.";
    res.redirect(303, `${returnUrl}#google_auth_error=${encodeURIComponent(message)}`);
  }
});

app.post("/auth/google/session", (req, res) => {
  cleanupExpiredAuthSessions();
  const code = typeof req.body?.code === "string" ? req.body.code : "";
  if (!code) {
    res.status(400).json({ ok: false, error: "Falta el código de sesión." });
    return;
  }

  const entry = pendingAuthSessions.get(code);
  pendingAuthSessions.delete(code);
  if (!entry || entry.expiresAt <= Date.now()) {
    res.status(401).json({ ok: false, error: "La sesión de Google expiró. Intenta de nuevo." });
    return;
  }

  res.json({ ok: true, user: entry.user });
});

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: CLIENT_ORIGIN,
    methods: ["GET", "POST"],
  },
});

const roomManager = new RoomManager();
const tournamentManager = new TournamentManager();

function broadcastTournament(): void {
  for (const entry of tournamentManager.getAllEntries()) {
    const view = tournamentManager.buildViewFor(entry.playerId);
    if (view) {
      io.to(entry.socketId).emit("tournament_state", view);
    }
  }
}

function broadcastRoom(room: Room | null): void {
  if (!room) return;
  for (const seat of room.seats) {
    if (seat && seat.socketId) {
      const view = roomManager.buildClientView(room, seat.playerId);
      io.to(seat.socketId).emit("room_state", view);
    }
  }
}

type AckFn = (response: { ok: boolean; roomCode?: string; error?: string }) => void;

function handleAction(
  ack: AckFn | undefined,
  fn: () => { room: Room | null; roomCode?: string }
): void {
  try {
    const result = fn();
    broadcastRoom(result.room);
    ack?.({ ok: true, roomCode: result.roomCode ?? result.room?.code });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error inesperado.";
    ack?.({ ok: false, error: message });
  }
}

io.on("connection", (socket) => {
  socket.on(
    "create_room",
    (
      payload: {
        playerId: string;
        name: string;
        mode?: GameMode;
        avatarUrl?: string;
      },
      ack?: AckFn
    ) => {
      handleAction(ack, () => {
        const room = roomManager.createRoom(
          payload.playerId,
          payload.name,
          socket.id,
          payload.mode ?? "traditional",
          payload.avatarUrl
        );
        socket.join(room.code);
        return { room };
      });
    }
  );

  socket.on(
    "join_room",
    (
      payload: {
        roomCode: string;
        playerId: string;
        name: string;
        preferredTeam?: "A" | "B";
        avatarUrl?: string;
      },
      ack?: AckFn
    ) => {
      handleAction(ack, () => {
        const room = roomManager.joinRoom(
          payload.roomCode,
          payload.playerId,
          payload.name,
          socket.id,
          payload.preferredTeam,
          payload.avatarUrl
        );
        socket.join(room.code);
        return { room };
      });
    }
  );

  socket.on(
    "choose_seat",
    (payload: { roomCode: string; playerId: string; targetSeat: SeatIndex }, ack?: AckFn) => {
      handleAction(ack, () => ({
        room: roomManager.chooseSeat(payload.roomCode, payload.playerId, payload.targetSeat),
      }));
    }
  );

  socket.on("toggle_ready", (payload: { roomCode: string; playerId: string }, ack?: AckFn) => {
    handleAction(ack, () => ({
      room: roomManager.toggleReady(payload.roomCode, payload.playerId),
    }));
  });

  socket.on("start_game", (payload: { roomCode: string; playerId: string }, ack?: AckFn) => {
    handleAction(ack, () => ({
      room: roomManager.startGame(payload.roomCode, payload.playerId),
    }));
  });

  socket.on(
    "play_tile",
    (
      payload: { roomCode: string; playerId: string; tileId: string; side: BoardSide },
      ack?: AckFn
    ) => {
      handleAction(ack, () => ({
        room: roomManager.playTile(
          payload.roomCode,
          payload.playerId,
          payload.tileId,
          payload.side
        ),
      }));
    }
  );

  socket.on("draw_tile", (payload: { roomCode: string; playerId: string }, ack?: AckFn) => {
    handleAction(ack, () => ({
      room: roomManager.drawTile(payload.roomCode, payload.playerId),
    }));
  });

  socket.on("pass_turn", (payload: { roomCode: string; playerId: string }, ack?: AckFn) => {
    handleAction(ack, () => ({
      room: roomManager.passTurn(payload.roomCode, payload.playerId),
    }));
  });

  socket.on("next_round", (payload: { roomCode: string; playerId: string }, ack?: AckFn) => {
    handleAction(ack, () => ({
      room: roomManager.nextRound(payload.roomCode, payload.playerId),
    }));
  });

  socket.on(
    "forfeit_abandoned",
    (payload: { roomCode: string; playerId: string }, ack?: AckFn) => {
      handleAction(ack, () => ({
        room: roomManager.forfeitAbandonedMatch(payload.roomCode, payload.playerId),
      }));
    }
  );

  socket.on("rematch", (payload: { roomCode: string; playerId: string }, ack?: AckFn) => {
    handleAction(ack, () => ({
      room: roomManager.rematch(payload.roomCode, payload.playerId),
    }));
  });

  socket.on(
    "send_chat",
    (payload: { roomCode: string; playerId: string; text: string }, ack?: AckFn) => {
      handleAction(ack, () => ({
        room: roomManager.sendChat(payload.roomCode, payload.playerId, payload.text),
      }));
    }
  );

  socket.on("leave_room", (payload: { roomCode: string; playerId: string }, ack?: AckFn) => {
    handleAction(ack, () => {
      const { room, notice } = roomManager.leaveRoom(
        payload.roomCode,
        payload.playerId,
        socket.id
      );
      socket.leave(payload.roomCode.toUpperCase());
      if (room && notice) {
        for (const seat of room.seats) {
          if (seat?.socketId) {
            io.to(seat.socketId).emit("room_notice", { message: notice });
          }
        }
      }
      return { room };
    });
  });

  socket.on(
    "tournament_enter",
    (
      payload: { playerId: string; name: string; avatarUrl?: string },
      ack?: AckFn
    ) => {
      try {
        tournamentManager.enterLobby(
          payload.playerId,
          payload.name,
          payload.avatarUrl,
          socket.id
        );
        broadcastTournament();
        ack?.({ ok: true });
      } catch (err) {
        const message = err instanceof Error ? err.message : "Error inesperado.";
        ack?.({ ok: false, error: message });
      }
    }
  );

  socket.on(
    "tournament_pair",
    (payload: { playerId: string; targetPlayerId: string }, ack?: AckFn) => {
      try {
        const { createdRoom, assignedPlayers } = tournamentManager.pairWith(
          payload.playerId,
          payload.targetPlayerId,
          roomManager
        );
        if (createdRoom) {
          for (const p of assignedPlayers) {
            io.sockets.sockets.get(p.socketId)?.join(createdRoom.code);
          }
          broadcastRoom(createdRoom);
        }
        broadcastTournament();
        ack?.({ ok: true, roomCode: createdRoom?.code });
      } catch (err) {
        const message = err instanceof Error ? err.message : "Error inesperado.";
        ack?.({ ok: false, error: message });
      }
    }
  );

  socket.on("tournament_leave", (payload: { playerId: string }) => {
    tournamentManager.leaveLobby(payload.playerId);
    broadcastTournament();
  });

  socket.on("disconnect", () => {
    const room = roomManager.handleDisconnect(socket.id);
    broadcastRoom(room);
    if (tournamentManager.handleDisconnect(socket.id)) {
      broadcastTournament();
    }
  });
});

httpServer.listen(PORT, () => {
  console.log(`Domino Familiar server running on http://localhost:${PORT}`);
});
