import type { Room, RoomManager } from "./rooms.js";
import type { TournamentPlayer, TournamentStateView } from "./types.js";

interface TournamentEntry {
  playerId: string;
  name: string;
  avatarUrl?: string;
  socketId: string;
  teamId: string | null;
  partnerId: string | null;
  partnerName: string | null;
  roomCode: string | null;
}

export class TournamentManager {
  private entries = new Map<string, TournamentEntry>();
  private socketToPlayerId = new Map<string, string>();
  private waitingTeam: [TournamentEntry, TournamentEntry] | null = null;

  enterLobby(
    playerId: string,
    name: string,
    avatarUrl: string | undefined,
    socketId: string
  ): void {
    const cleanName = name.trim().slice(0, 20) || "Jugador";
    const existing = this.entries.get(playerId);
    if (existing) {
      this.socketToPlayerId.delete(existing.socketId);
      existing.socketId = socketId;
      existing.name = cleanName;
      existing.avatarUrl = avatarUrl;
    } else {
      this.entries.set(playerId, {
        playerId,
        name: cleanName,
        avatarUrl,
        socketId,
        teamId: null,
        partnerId: null,
        partnerName: null,
        roomCode: null,
      });
    }
    this.socketToPlayerId.set(socketId, playerId);
  }

  leaveLobby(playerId: string): void {
    const entry = this.entries.get(playerId);
    if (!entry) return;
    this.socketToPlayerId.delete(entry.socketId);

    if (this.waitingTeam) {
      const [a, b] = this.waitingTeam;
      if (a.playerId === playerId || b.playerId === playerId) {
        const other = a.playerId === playerId ? b : a;
        other.teamId = null;
        other.partnerId = null;
        other.partnerName = null;
        this.waitingTeam = null;
      }
    }

    this.entries.delete(playerId);
  }

  handleDisconnect(socketId: string): boolean {
    const playerId = this.socketToPlayerId.get(socketId);
    if (!playerId) return false;
    this.leaveLobby(playerId);
    return true;
  }

  pairWith(
    playerId: string,
    targetPlayerId: string,
    roomManager: RoomManager
  ): { createdRoom: Room | null; assignedPlayers: TournamentEntry[] } {
    if (playerId === targetPlayerId) {
      throw new Error("No puedes formar equipo contigo mismo.");
    }
    const me = this.entries.get(playerId);
    const target = this.entries.get(targetPlayerId);
    if (!me || !target) {
      throw new Error("Ese jugador ya no está disponible en el torneo.");
    }
    if (me.teamId || target.teamId) {
      throw new Error("Uno de los dos jugadores ya tiene equipo asignado.");
    }

    const teamId = `T-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    me.teamId = teamId;
    me.partnerId = target.playerId;
    me.partnerName = target.name;

    target.teamId = teamId;
    target.partnerId = me.playerId;
    target.partnerName = me.name;

    if (!this.waitingTeam) {
      this.waitingTeam = [me, target];
      return { createdRoom: null, assignedPlayers: [] };
    }

    const [rivalA, rivalB] = this.waitingTeam;
    this.waitingTeam = null;

    const assigned = [rivalA, me, rivalB, target];
    const createdRoom = roomManager.createTournamentRoom(
      assigned.map((p) => ({
        playerId: p.playerId,
        name: p.name,
        avatarUrl: p.avatarUrl,
        socketId: p.socketId,
      }))
    );

    for (const p of assigned) {
      this.socketToPlayerId.delete(p.socketId);
      this.entries.delete(p.playerId);
    }

    return { createdRoom, assignedPlayers: assigned };
  }

  getAllEntries(): { playerId: string; socketId: string }[] {
    return Array.from(this.entries.values()).map((e) => ({
      playerId: e.playerId,
      socketId: e.socketId,
    }));
  }

  buildViewFor(playerId: string): TournamentStateView | null {
    const me = this.entries.get(playerId);
    if (!me) return null;

    const availablePlayers: TournamentPlayer[] = [];
    for (const entry of this.entries.values()) {
      if (entry.playerId === playerId) continue;
      if (!entry.teamId) {
        availablePlayers.push({
          playerId: entry.playerId,
          name: entry.name,
          avatarUrl: entry.avatarUrl,
          teamId: null,
          partnerName: null,
          roomCode: null,
        });
      }
    }

    return {
      myPlayerId: me.playerId,
      myTeamId: me.teamId,
      myPartnerName: me.partnerName,
      availablePlayers,
      waitingTeamsCount: this.waitingTeam ? 1 : 0,
    };
  }
}
