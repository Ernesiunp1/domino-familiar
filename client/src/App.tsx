import { useEffect, useMemo, useRef, useState } from "react";
import {
  type AuthUser,
  getOrCreatePlayerId,
  getStoredAuthUser,
  getStoredRoomCode,
  SERVER_URL,
  setStoredAuthUser,
  setStoredName,
  setStoredRoomCode,
  socket,
} from "./socket";
import type {
  BoardSide,
  ClientRoomView,
  GameMode,
  SeatIndex,
  TournamentStateView,
} from "./types";
import { LoginScreen } from "./components/LoginScreen";
import { ModeSelectScreen } from "./components/ModeSelectScreen";
import { TournamentLobbyScreen } from "./components/TournamentLobbyScreen";
import { LobbyScreen } from "./components/LobbyScreen";
import { GameTable } from "./components/GameTable";
import { ChatDrawer } from "./components/ChatDrawer";
import { AlertCardModal } from "./components/AlertCardModal";
import { playChatAlert, unlockAudio } from "./sound";

interface AckResponse {
  ok: boolean;
  roomCode?: string;
  error?: string;
}

interface AlertState {
  title: string;
  message: string;
  variant: "warning" | "info";
}

export function App({ googleConfigured = false }: { googleConfigured?: boolean }) {
  const fallbackPlayerId = useMemo(() => getOrCreatePlayerId(), []);
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => getStoredAuthUser());
  const playerId = authUser?.playerId ?? fallbackPlayerId;

  const urlParams = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    const sala = (params.get("sala") ?? "").trim().toUpperCase();
    const equipoRaw = (params.get("equipo") ?? "").trim().toUpperCase();
    const equipo =
      equipoRaw === "A" || equipoRaw === "B"
        ? (equipoRaw as "A" | "B")
        : undefined;
    return { sala, equipo };
  }, []);
  const urlRoomCode = urlParams.sala;
  const urlPreferredTeam = urlParams.equipo;

  const [connected, setConnected] = useState(socket.connected);
  const [authLoading, setAuthLoading] = useState(false);
  const [room, setRoom] = useState<ClientRoomView | null>(null);
  const [tournament, setTournament] = useState<TournamentStateView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [unreadChat, setUnreadChat] = useState(0);
  const [alertModal, setAlertModal] = useState<AlertState | null>(null);
  const lastChatCountRef = useRef(0);
  const lastRoomCodeRef = useRef<string | null>(null);
  const phaseRef = useRef<string | null>(null);

  useEffect(() => {
    const handleUnlock = () => unlockAudio();
    window.addEventListener("pointerdown", handleUnlock, { passive: true });
    window.addEventListener("keydown", handleUnlock, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", handleUnlock);
      window.removeEventListener("keydown", handleUnlock);
    };
  }, []);

  useEffect(() => {
    const rawHash = window.location.hash;
    if (!rawHash || rawHash.length <= 1) return;

    const hashParams = new URLSearchParams(rawHash.slice(1));
    const authCode = hashParams.get("google_auth_code");
    const authError = hashParams.get("google_auth_error");
    if (!authCode && !authError) return;

    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${window.location.search}`
    );

    if (authError) {
      setAlertModal({
        title: "Error con Google",
        message: authError,
        variant: "warning",
      });
      return;
    }

    if (authCode) {
      setAuthLoading(true);
      fetch(`${SERVER_URL}/auth/google/session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: authCode }),
      })
        .then((r) => r.json())
        .then((data: { ok: boolean; user?: AuthUser; error?: string }) => {
          if (!data.ok || !data.user) {
            setAlertModal({
              title: "Error con Google",
              message: data.error ?? "No se pudo iniciar sesión con Google.",
              variant: "warning",
            });
            return;
          }
          setAuthUser(data.user);
          setStoredAuthUser(data.user);
          setStoredName(data.user.name);
        })
        .catch(() => {
          setAlertModal({
            title: "Error de conexión",
            message: "No se pudo completar el inicio de sesión con Google.",
            variant: "warning",
          });
        })
        .finally(() => {
          setAuthLoading(false);
        });
    }
  }, []);

  useEffect(() => {
    const onConnect = () => {
      setConnected(true);
      const storedRoom = getStoredRoomCode();
      if (authUser && storedRoom && (!urlRoomCode || storedRoom === urlRoomCode)) {
        socket.emit(
          "join_room",
          {
            roomCode: storedRoom,
            playerId: authUser.playerId,
            name: authUser.name,
            preferredTeam: urlPreferredTeam,
            avatarUrl: authUser.avatarUrl,
          },
          (res: AckResponse) => {
            if (!res.ok) {
              setStoredRoomCode("");
              if (urlRoomCode && res.error) {
                setError(res.error);
                setAlertModal({
                  title: "No puedes unirte",
                  message: res.error,
                  variant: "warning",
                });
              }
            }
          }
        );
      }
    };

    const onDisconnect = () => setConnected(false);

    const onRoomState = (nextRoom: ClientRoomView) => {
      const sameRoom = lastRoomCodeRef.current === nextRoom.roomCode;
      lastRoomCodeRef.current = nextRoom.roomCode;
      phaseRef.current = nextRoom.phase;
      setRoom(nextRoom);
      setTournament(null);
      setStoredRoomCode(nextRoom.roomCode);
      setError(null);

      const newCount = nextRoom.chat.length;
      if (sameRoom && newCount > lastChatCountRef.current) {
        const addedMessages = nextRoom.chat
          .slice(lastChatCountRef.current)
          .filter((m) => !m.system);
        const fromOthers = addedMessages.filter(
          (m) => m.senderSeat !== nextRoom.mySeat
        );
        if (fromOthers.length > 0) {
          playChatAlert();
        }
        if (!chatOpen && addedMessages.length > 0) {
          setUnreadChat((prev) => prev + addedMessages.length);
        }
      }
      lastChatCountRef.current = newCount;
    };

    const onTournamentState = (nextTournament: TournamentStateView) => {
      setTournament(nextTournament);
      setError(null);
    };

    const onRoomNotice = ({ message }: { message: string }) => {
      if (message && phaseRef.current === "lobby") {
        setAlertModal({
          title: "Aviso de la mesa",
          message,
          variant: "info",
        });
      }
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("room_state", onRoomState);
    socket.on("tournament_state", onTournamentState);
    socket.on("room_notice", onRoomNotice);

    if (socket.connected) {
      onConnect();
    }

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("room_state", onRoomState);
      socket.off("tournament_state", onTournamentState);
      socket.off("room_notice", onRoomNotice);
    };
  }, [authUser, urlRoomCode, urlPreferredTeam, chatOpen]);

  const handleOpenChat = () => {
    setChatOpen(true);
    setUnreadChat(0);
  };

  const handleGoogleCredential = async (credential: string) => {
    setError(null);
    setAuthLoading(true);
    try {
      const response = await fetch(`${SERVER_URL}/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential }),
      });
      const data = (await response.json()) as {
        ok: boolean;
        user?: AuthUser;
        error?: string;
      };
      if (!data.ok || !data.user) {
        setAlertModal({
          title: "Error con Google",
          message: data.error ?? "No se pudo iniciar sesión con Google.",
          variant: "warning",
        });
        return;
      }
      setAuthUser(data.user);
      setStoredAuthUser(data.user);
      setStoredName(data.user.name);
    } catch {
      setAlertModal({
        title: "Error de conexión",
        message: "No se pudo verificar la cuenta de Google con el servidor.",
        variant: "warning",
      });
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleError = () => {
    setAlertModal({
      title: "Inicio cancelado",
      message: "No se pudo completar el inicio de sesión con Google.",
      variant: "warning",
    });
  };

  const handleFallbackGuestLogin = (name: string) => {
    const guestUser: AuthUser = {
      playerId: fallbackPlayerId,
      name,
      email: "",
      avatarUrl: "",
    };
    setAuthUser(guestUser);
    setStoredAuthUser(guestUser);
    setStoredName(name);
  };

  const handleSignOut = () => {
    if (tournament) {
      socket.emit("tournament_leave", { playerId });
      setTournament(null);
    }
    setAuthUser(null);
    setStoredAuthUser(null);
    setStoredRoomCode("");
    setRoom(null);
  };

  const handleSelectMode = (mode: GameMode) => {
    if (!authUser) return;
    setError(null);
    if (mode === "tournament") {
      socket.emit(
        "tournament_enter",
        {
          playerId: authUser.playerId,
          name: authUser.name,
          avatarUrl: authUser.avatarUrl,
        },
        (res: AckResponse) => {
          if (!res.ok) setError(res.error ?? "No se pudo entrar al torneo.");
        }
      );
      return;
    }

    socket.emit(
      "create_room",
      {
        playerId: authUser.playerId,
        name: authUser.name,
        mode,
        avatarUrl: authUser.avatarUrl,
      },
      (res: AckResponse) => {
        if (!res.ok) setError(res.error ?? "No se pudo crear la sala.");
      }
    );
  };

  const handleJoinRoom = (roomCode: string) => {
    if (!authUser) return;
    setError(null);
    socket.emit(
      "join_room",
      {
        roomCode,
        playerId: authUser.playerId,
        name: authUser.name,
        preferredTeam: urlPreferredTeam,
        avatarUrl: authUser.avatarUrl,
      },
      (res: AckResponse) => {
        if (!res.ok) {
          const msg = res.error ?? "No se pudo entrar a la sala.";
          setError(msg);
          setAlertModal({
            title: "No puedes unirte",
            message: msg,
            variant: "warning",
          });
        }
      }
    );
  };

  const handleLeaveRoom = () => {
    if (!room) return;
    socket.emit("leave_room", { roomCode: room.roomCode, playerId }, () => {
      setStoredRoomCode("");
      setRoom(null);
      lastRoomCodeRef.current = null;
      lastChatCountRef.current = 0;
      setUnreadChat(0);
    });
  };

  if (!authUser) {
    return (
      <>
        <LoginScreen
          googleConfigured={googleConfigured}
          connected={connected}
          authLoading={authLoading}
          invitedRoomCode={urlRoomCode}
          invitedTeam={urlPreferredTeam}
          error={error}
          onGoogleCredential={handleGoogleCredential}
          onGoogleError={handleGoogleError}
          onFallbackGuestLogin={handleFallbackGuestLogin}
        />
        {alertModal && (
          <AlertCardModal
            title={alertModal.title}
            message={alertModal.message}
            variant={alertModal.variant}
            onClose={() => setAlertModal(null)}
          />
        )}
      </>
    );
  }

  if (!room && tournament) {
    return (
      <>
        <TournamentLobbyScreen
          myName={authUser.name}
          tournament={tournament}
          onPairWith={(targetPlayerId) =>
            socket.emit(
              "tournament_pair",
              { playerId, targetPlayerId },
              (res: AckResponse) => {
                if (!res.ok && res.error) {
                  setAlertModal({
                    title: "Torneo",
                    message: res.error,
                    variant: "warning",
                  });
                }
              }
            )
          }
          onLeave={() => {
            socket.emit("tournament_leave", { playerId });
            setTournament(null);
          }}
        />
        {alertModal && (
          <AlertCardModal
            title={alertModal.title}
            message={alertModal.message}
            variant={alertModal.variant}
            onClose={() => setAlertModal(null)}
          />
        )}
      </>
    );
  }

  if (!room) {
    return (
      <>
        <ModeSelectScreen
          authUser={authUser}
          connected={connected}
          initialRoomCode={urlRoomCode}
          invitedTeam={urlPreferredTeam}
          error={error}
          onSelectMode={handleSelectMode}
          onJoinRoom={handleJoinRoom}
          onSignOut={handleSignOut}
        />
        {alertModal && (
          <AlertCardModal
            title={alertModal.title}
            message={alertModal.message}
            variant={alertModal.variant}
            onClose={() => setAlertModal(null)}
          />
        )}
      </>
    );
  }

  return (
    <>
      {room.phase === "lobby" ? (
        <LobbyScreen
          room={room}
          unreadChat={unreadChat}
          onChooseSeat={(targetSeat: SeatIndex) =>
            socket.emit("choose_seat", {
              roomCode: room.roomCode,
              playerId,
              targetSeat,
            })
          }
          onToggleReady={() =>
            socket.emit("toggle_ready", { roomCode: room.roomCode, playerId })
          }
          onStartGame={() =>
            socket.emit(
              "start_game",
              { roomCode: room.roomCode, playerId },
              (res: AckResponse) => {
                if (!res.ok) setError(res.error ?? "No se pudo iniciar.");
              }
            )
          }
          onLeave={handleLeaveRoom}
          onOpenChat={handleOpenChat}
        />
      ) : (
        <GameTable
          room={room}
          unreadChat={unreadChat}
          onPlayTile={(tileId: string, side: BoardSide) =>
            socket.emit("play_tile", {
              roomCode: room.roomCode,
              playerId,
              tileId,
              side,
            })
          }
          onDrawTile={() =>
            socket.emit("draw_tile", { roomCode: room.roomCode, playerId })
          }
          onPassTurn={() =>
            socket.emit("pass_turn", { roomCode: room.roomCode, playerId })
          }
          onNextRound={() =>
            socket.emit("next_round", { roomCode: room.roomCode, playerId })
          }
          onForfeitAbandoned={() =>
            socket.emit("forfeit_abandoned", { roomCode: room.roomCode, playerId })
          }
          onRematch={() =>
            socket.emit("rematch", { roomCode: room.roomCode, playerId })
          }
          onLeave={handleLeaveRoom}
          onOpenChat={handleOpenChat}
        />
      )}

      <ChatDrawer
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        messages={room.chat}
        myPlayerName={authUser.name}
        onSend={(text: string) =>
          socket.emit("send_chat", { roomCode: room.roomCode, playerId, text })
        }
      />

      {alertModal && (
        <AlertCardModal
          title={alertModal.title}
          message={alertModal.message}
          variant={alertModal.variant}
          onClose={() => setAlertModal(null)}
        />
      )}
    </>
  );
}

export default App;
