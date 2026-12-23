import {
  canSeatDraw,
  canSeatPass,
  createNewMatch,
  drawFromBoneyard,
  getPlayableSidesForSeat,
  playTile,
  passTurn,
  startNextRound,
} from "./engine.js";
import type {
  AbandonedSeatInfo,
  AbandonmentLossInfo,
  BoardSide,
  ChatMessage,
  ClientRoomView,
  EngineState,
  GameMode,
  PlayerCount,
  PublicPlayer,
  SeatIndex,
  TeamIndex,
} from "./types.js";

export interface RoomPlayer {
  playerId: string;
  name: string;
  avatarUrl?: string;
  socketId: string | null;
  connected: boolean;
  ready: boolean;
}

export interface Room {
  code: string;
  mode: GameMode;
  playerCount: PlayerCount;
  hostPlayerId: string;
  seats: (RoomPlayer | null)[];
  engine: EngineState | null;
  abandonedSeat: AbandonedSeatInfo | null;
  abandonmentLoss: AbandonmentLossInfo | null;
  chat: ChatMessage[];
  createdAt: number;
}

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export class RoomManager {
  private rooms = new Map<string, Room>();
  private socketToPlayer = new Map<string, { roomCode: string; playerId: string }>();

  private generateRoomCode(): string {
    for (let attempt = 0; attempt < 20; attempt++) {
      let code = "";
      for (let i = 0; i < 4; i++) {
        code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
      }
      if (!this.rooms.has(code)) {
        return code;
      }
    }
    return Math.random().toString(36).slice(2, 6).toUpperCase();
  }

  private addSystemMessage(room: Room, text: string): void {
    room.chat.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      senderName: "Mesa",
      senderSeat: null,
      text,
      timestamp: Date.now(),
      system: true,
    });
    if (room.chat.length > 100) {
      room.chat.shift();
    }
  }

  findSeatByPlayerId(room: Room, playerId: string): SeatIndex | null {
    for (let i = 0; i < room.playerCount; i++) {
      if (room.seats[i]?.playerId === playerId) {
        return i as SeatIndex;
      }
    }
    return null;
  }

  getRoom(code: string): Room | undefined {
    return this.rooms.get(code.trim().toUpperCase());
  }

  createRoom(
    playerId: string,
    name: string,
    socketId: string,
    mode: GameMode = "traditional",
    avatarUrl?: string
  ): Room {
    const cleanName = name.trim().slice(0, 20) || "Jugador 1";
    const code = this.generateRoomCode();
    const playerCount: PlayerCount =
      mode === "two_players" ? 2 : mode === "three_players" ? 3 : 4;
    const seats: (RoomPlayer | null)[] = Array(playerCount).fill(null);
    seats[0] = {
      playerId,
      name: cleanName,
      avatarUrl,
      socketId,
      connected: true,
      ready: false,
    };
    const room: Room = {
      code,
      mode,
      playerCount,
      hostPlayerId: playerId,
      seats,
      engine: null,
      abandonedSeat: null,
      abandonmentLoss: null,
      chat: [],
      createdAt: Date.now(),
    };
    this.addSystemMessage(room, `${cleanName} creó la sala ${code}.`);
    this.rooms.set(code, room);
    this.socketToPlayer.set(socketId, { roomCode: code, playerId });
    return room;
  }

  createTournamentRoom(
    players: { playerId: string; name: string; avatarUrl?: string; socketId: string }[]
  ): Room {
    const code = this.generateRoomCode();
    const seats: RoomPlayer[] = players.map((p) => ({
      playerId: p.playerId,
      name: p.name,
      avatarUrl: p.avatarUrl,
      socketId: p.socketId,
      connected: true,
      ready: true,
    }));
    const room: Room = {
      code,
      mode: "tournament",
      playerCount: 4,
      hostPlayerId: players[0].playerId,
      seats,
      engine: createNewMatch(4),
      abandonedSeat: null,
      abandonmentLoss: null,
      chat: [],
      createdAt: Date.now(),
    };
    for (const p of players) {
      this.socketToPlayer.set(p.socketId, { roomCode: code, playerId: p.playerId });
    }
    const starterName = room.seats[room.engine!.starterSeat]?.name ?? "Jugador";
    this.addSystemMessage(
      room,
      `🏆 ¡Mesa de Torneo asignada! Sale ${starterName} con el doble 6.`
    );
    this.rooms.set(code, room);
    return room;
  }

  joinRoom(
    code: string,
    playerId: string,
    name: string,
    socketId: string,
    preferredTeam?: "A" | "B",
    avatarUrl?: string
  ): Room {
    const room = this.getRoom(code);
    if (!room) {
      throw new Error("No existe una sala con ese código.");
    }

    const cleanName = name.trim().slice(0, 20) || "Jugador";
    const existingSeat = this.findSeatByPlayerId(room, playerId);

    if (existingSeat !== null) {
      const player = room.seats[existingSeat]!;
      player.socketId = socketId;
      player.connected = true;
      if (!room.engine && name.trim()) {
        player.name = cleanName;
      }
      if (room.abandonedSeat?.playerId === playerId) {
        room.abandonedSeat = null;
      }
      this.socketToPlayer.set(socketId, { roomCode: room.code, playerId });
      return room;
    }

    if (room.engine !== null) {
      if (room.abandonedSeat !== null) {
        const expectedTeam = room.abandonedSeat.team === 0 ? "A" : "B";
        if (preferredTeam && preferredTeam !== expectedTeam) {
          throw new Error(
            `El lugar disponible en esta partida es en el Equipo ${expectedTeam}.`
          );
        }
        const seatIndex = room.abandonedSeat.seat;
        room.seats[seatIndex] = {
          playerId,
          name: cleanName,
          socketId,
          connected: true,
          ready: true,
        };
        if (room.hostPlayerId === room.abandonedSeat.playerId) {
          room.hostPlayerId = playerId;
        }
        room.abandonedSeat = null;
        this.socketToPlayer.set(socketId, { roomCode: room.code, playerId });
        this.addSystemMessage(
          room,
          `✅ ${cleanName} se unió como reemplazo (Equipo ${expectedTeam}). ¡Continúa la partida!`
        );
        return room;
      }
      throw new Error("La partida ya está en curso.");
    }

    const preferredSeats: SeatIndex[] =
      room.playerCount === 4 && preferredTeam === "A"
        ? [0, 2]
        : room.playerCount === 4 && preferredTeam === "B"
          ? [1, 3]
          : [];

    if (
      room.playerCount === 4 &&
      preferredTeam &&
      preferredSeats.every((s) => room.seats[s] !== null)
    ) {
      throw new Error(
        `No te puedes unir porque el Equipo ${preferredTeam} ya está completo.`
      );
    }

    const preferredEmpty = preferredSeats.find((s) => room.seats[s] === null);
    const emptySeat =
      preferredEmpty !== undefined
        ? preferredEmpty
        : room.seats.findIndex((s) => s === null);
    if (emptySeat === -1) {
      throw new Error(`La sala ya está llena (${room.playerCount} jugadores).`);
    }

    room.seats[emptySeat] = {
      playerId,
      name: cleanName,
      avatarUrl,
      socketId,
      connected: true,
      ready: false,
    };
    this.socketToPlayer.set(socketId, { roomCode: room.code, playerId });
    if (room.playerCount === 4) {
      const teamLabel = emptySeat % 2 === 0 ? "Equipo A" : "Equipo B";
      this.addSystemMessage(room, `${cleanName} se unió a la mesa (${teamLabel}).`);
    } else {
      this.addSystemMessage(room, `${cleanName} se unió a la mesa.`);
    }
    return room;
  }

  chooseSeat(code: string, playerId: string, targetSeat: SeatIndex): Room {
    const room = this.getRoom(code);
    if (!room) throw new Error("Sala no encontrada.");
    if (room.engine !== null) throw new Error("No puedes cambiar de asiento durante la partida.");

    const currentSeat = this.findSeatByPlayerId(room, playerId);
    if (currentSeat === null) throw new Error("No estás en esta sala.");
    if (currentSeat === targetSeat) return room;
    if (room.seats[targetSeat] !== null) throw new Error("Ese asiento ya está ocupado.");

    const player = room.seats[currentSeat]!;
    player.ready = false;
    room.seats[currentSeat] = null;
    room.seats[targetSeat] = player;
    return room;
  }

  private initializeMatch(room: Room, prefix = "¡Inicia la partida!"): void {
    room.engine = createNewMatch(room.playerCount);
    const starterName = room.seats[room.engine.starterSeat]?.name ?? "Jugador";
    const message =
      room.playerCount < 4
        ? `${prefix} El jugador ${starterName} inicia por tener la ficha más alta.`
        : `${prefix} Sale ${starterName} con el doble 6.`;
    this.addSystemMessage(room, message);
  }

  toggleReady(code: string, playerId: string): Room {
    const room = this.getRoom(code);
    if (!room) throw new Error("Sala no encontrada.");
    if (room.engine !== null) throw new Error("La partida ya comenzó.");

    const seat = this.findSeatByPlayerId(room, playerId);
    if (seat === null) throw new Error("No estás en esta sala.");

    const player = room.seats[seat]!;
    player.ready = !player.ready;

    if (
      room.playerCount < 4 &&
      room.seats.every((s) => s !== null && s.ready)
    ) {
      this.initializeMatch(room);
    }

    return room;
  }

  startGame(code: string, playerId: string): Room {
    const room = this.getRoom(code);
    if (!room) throw new Error("Sala no encontrada.");
    if (room.hostPlayerId !== playerId) {
      throw new Error("Solo quien creó la sala puede iniciar la partida.");
    }
    if (room.seats.some((s) => s === null)) {
      throw new Error(`Se necesitan ${room.playerCount} jugadores en la mesa para iniciar.`);
    }

    this.initializeMatch(room);
    return room;
  }

  drawTile(code: string, playerId: string): Room {
    const room = this.getRoom(code);
    if (!room || !room.engine) throw new Error("No hay una partida activa.");
    if (room.abandonedSeat !== null) {
      throw new Error("La partida está suspendida esperando un reemplazo.");
    }

    const seat = this.findSeatByPlayerId(room, playerId);
    if (seat === null) throw new Error("No estás en esta partida.");

    room.engine = drawFromBoneyard(room.engine, seat);
    return room;
  }

  playTile(code: string, playerId: string, tileId: string, side: BoardSide): Room {
    const room = this.getRoom(code);
    if (!room || !room.engine) throw new Error("No hay una partida activa.");
    if (room.abandonedSeat !== null) {
      throw new Error("La partida está suspendida esperando un reemplazo.");
    }

    const seat = this.findSeatByPlayerId(room, playerId);
    if (seat === null) throw new Error("No estás en esta partida.");

    const nextEngine = playTile(room.engine, seat, tileId, side);
    room.engine = nextEngine;

    if (nextEngine.phase === "round_end" && nextEngine.lastRoundResult) {
      const winnerTeam = nextEngine.lastRoundResult.winnerTeam;
      const pts = nextEngine.lastRoundResult.pointsAwarded;
      const playerName = room.seats[seat]?.name ?? "Jugador";
      this.addSystemMessage(
        room,
        `¡Dominó de ${playerName}! Equipo ${winnerTeam === 0 ? "A" : "B"} suma ${pts} pts.`
      );
    } else if (nextEngine.phase === "match_end" && nextEngine.winnerTeam !== null) {
      this.addSystemMessage(
        room,
        `🏆 ¡Equipo ${nextEngine.winnerTeam === 0 ? "A" : "B"} gana la partida!`
      );
    }

    return room;
  }

  passTurn(code: string, playerId: string): Room {
    const room = this.getRoom(code);
    if (!room || !room.engine) throw new Error("No hay una partida activa.");
    if (room.abandonedSeat !== null) {
      throw new Error("La partida está suspendida esperando un reemplazo.");
    }

    const seat = this.findSeatByPlayerId(room, playerId);
    if (seat === null) throw new Error("No estás en esta partida.");

    const nextEngine = passTurn(room.engine, seat);
    room.engine = nextEngine;

    const playerName = room.seats[seat]?.name ?? "Jugador";
    this.addSystemMessage(room, `${playerName} pasó su turno.`);

    if (nextEngine.lastRoundResult?.reason === "tranca") {
      const { winnerTeam, pointsAwarded } = nextEngine.lastRoundResult;
      if (winnerTeam === null) {
        this.addSystemMessage(
          room,
          "¡Juego trancado en empate! 0 puntos para ambos equipos."
        );
      } else {
        this.addSystemMessage(
          room,
          `¡Juego trancado! Equipo ${winnerTeam === 0 ? "A" : "B"} gana ${pointsAwarded} pts.`
        );
      }
      if (nextEngine.phase === "match_end" && nextEngine.winnerTeam !== null) {
        this.addSystemMessage(
          room,
          `🏆 ¡Equipo ${nextEngine.winnerTeam === 0 ? "A" : "B"} gana la partida!`
        );
      }
    }

    return room;
  }

  nextRound(code: string, playerId: string): Room {
    const room = this.getRoom(code);
    if (!room || !room.engine) throw new Error("No hay una partida activa.");
    if (room.abandonedSeat !== null) {
      throw new Error("La partida está suspendida esperando un reemplazo.");
    }
    const seat = this.findSeatByPlayerId(room, playerId);
    if (seat === null) throw new Error("No estás en esta partida.");

    room.engine = startNextRound(room.engine);
    const starterName = room.seats[room.engine.starterSeat]?.name ?? "Jugador";
    this.addSystemMessage(
      room,
      `Mano #${room.engine.roundNumber}: sale ${starterName} (a la derecha).`
    );
    return room;
  }

  forfeitAbandonedMatch(code: string, playerId: string): Room {
    const room = this.getRoom(code);
    if (!room || !room.engine) throw new Error("No hay una partida activa.");
    if (!room.abandonedSeat) throw new Error("La partida no está suspendida.");

    const seat = this.findSeatByPlayerId(room, playerId);
    if (seat === null) throw new Error("No estás en esta partida.");

    const losingTeam = room.abandonedSeat.team;
    const winningTeam = (1 - losingTeam) as TeamIndex;
    const abandonedName = room.abandonedSeat.playerName;

    room.engine = {
      ...room.engine,
      phase: "match_end",
      winnerTeam: winningTeam,
    };
    room.abandonmentLoss = { abandonedName, losingTeam };
    room.abandonedSeat = null;

    this.addSystemMessage(
      room,
      `🏳️ Equipo ${losingTeam === 0 ? "A" : "B"} perdió la partida por abandono de ${abandonedName}.`
    );
    return room;
  }

  rematch(code: string, playerId: string): Room {
    const room = this.getRoom(code);
    if (!room || !room.engine) throw new Error("No hay una partida activa.");
    if (room.hostPlayerId !== playerId) {
      throw new Error("Solo el anfitrión puede iniciar la revancha.");
    }

    room.abandonedSeat = null;
    room.abandonmentLoss = null;
    this.initializeMatch(room, "¡Nueva partida!");
    return room;
  }

  sendChat(code: string, playerId: string, text: string): Room {
    const room = this.getRoom(code);
    if (!room) throw new Error("Sala no encontrada.");

    const seat = this.findSeatByPlayerId(room, playerId);
    if (seat === null) throw new Error("No estás en esta sala.");

    const cleanText = text.trim().slice(0, 240);
    if (!cleanText) return room;

    const player = room.seats[seat]!;
    room.chat.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      senderName: player.name,
      senderSeat: seat,
      text: cleanText,
      timestamp: Date.now(),
    });
    if (room.chat.length > 100) {
      room.chat.shift();
    }
    return room;
  }

  leaveRoom(
    code: string,
    playerId: string,
    socketId: string
  ): { room: Room | null; notice?: string } {
    this.socketToPlayer.delete(socketId);
    const room = this.getRoom(code);
    if (!room) return { room: null };

    const seat = this.findSeatByPlayerId(room, playerId);
    if (seat === null) return { room };

    const player = room.seats[seat]!;
    if (room.engine === null) {
      room.seats[seat] = null;
      this.addSystemMessage(room, `${player.name} acaba de abandonar la mesa.`);
      if (room.hostPlayerId === playerId) {
        const nextHost = room.seats.find((s) => s !== null);
        if (nextHost) {
          room.hostPlayerId = nextHost.playerId;
        } else {
          this.rooms.delete(room.code);
          return { room: null };
        }
      }
      return {
        room,
        notice: `${player.name} acaba de abandonar la mesa, puedes invitar a otra persona.`,
      };
    }

    player.connected = false;
    player.socketId = null;

    if (room.engine.phase !== "match_end") {
      room.abandonedSeat = {
        seat,
        team: (seat % 2) as TeamIndex,
        playerName: player.name,
        playerId: player.playerId,
      };
      if (room.hostPlayerId === playerId) {
        const connectedHost = room.seats.find((s) => s !== null && s.connected);
        if (connectedHost) {
          room.hostPlayerId = connectedHost.playerId;
        }
      }
      this.addSystemMessage(
        room,
        `⚠️ ${player.name} abandonó la partida. El juego está suspendido.`
      );
      return {
        room,
        notice: `${player.name} abandonó la partida. El juego se ha suspendido.`,
      };
    }

    return { room };
  }

  handleDisconnect(socketId: string): Room | null {
    const mapping = this.socketToPlayer.get(socketId);
    if (!mapping) return null;
    this.socketToPlayer.delete(socketId);

    const room = this.getRoom(mapping.roomCode);
    if (!room) return null;

    const seat = this.findSeatByPlayerId(room, mapping.playerId);
    if (seat === null) return null;

    const player = room.seats[seat]!;
    if (player.socketId === socketId) {
      player.connected = false;
      player.socketId = null;
    }
    return room;
  }

  buildClientView(room: Room, playerId: string): ClientRoomView {
    const mySeat = this.findSeatByPlayerId(room, playerId);
    const engine = room.engine;

    const players: (PublicPlayer | null)[] = room.seats.map((p, idx) => {
      if (!p) return null;
      return {
        seat: idx as SeatIndex,
        playerId: p.playerId,
        name: p.name,
        avatarUrl: p.avatarUrl,
        connected: p.connected,
        ready: p.ready,
        tileCount: engine ? engine.hands[idx].length : 0,
      };
    });

    if (!engine) {
      return {
        roomCode: room.code,
        mode: room.mode,
        playerCount: room.playerCount,
        isTeamMode: room.playerCount === 4,
        hostPlayerId: room.hostPlayerId,
        myPlayerId: playerId,
        mySeat,
        myHand: [],
        boneyardCount: 0,
        phase: "lobby",
        players,
        roundNumber: 0,
        scores: room.playerCount === 4 ? [0, 0] : Array(room.playerCount).fill(0),
        targetScore: 100,
        starterSeat: null,
        currentTurn: null,
        board: [],
        leftEnd: null,
        rightEnd: null,
        consecutivePasses: 0,
        lastRoundResult: null,
        winnerTeam: null,
        abandonedSeat: null,
        abandonmentLoss: null,
        canDraw: false,
        canPass: false,
        playableSidesByTile: {},
        chat: room.chat,
      };
    }

    return {
      roomCode: room.code,
      mode: room.mode,
      playerCount: room.playerCount,
      isTeamMode: engine.isTeamMode,
      hostPlayerId: room.hostPlayerId,
      myPlayerId: playerId,
      mySeat,
      myHand: mySeat !== null ? engine.hands[mySeat] : [],
      boneyardCount: engine.boneyard.length,
      phase: engine.phase,
      players,
      roundNumber: engine.roundNumber,
      scores: engine.scores,
      targetScore: engine.targetScore,
      starterSeat: engine.starterSeat,
      currentTurn: engine.currentTurn,
      board: engine.board,
      leftEnd: engine.leftEnd,
      rightEnd: engine.rightEnd,
      consecutivePasses: engine.consecutivePasses,
      lastRoundResult: engine.lastRoundResult,
      winnerTeam: engine.winnerTeam,
      abandonedSeat: room.abandonedSeat,
      abandonmentLoss: room.abandonmentLoss,
      canDraw: mySeat !== null ? canSeatDraw(engine, mySeat) : false,
      canPass: mySeat !== null ? canSeatPass(engine, mySeat) : false,
      playableSidesByTile:
        mySeat !== null ? getPlayableSidesForSeat(engine, mySeat) : {},
      chat: room.chat,
    };
  }
}
