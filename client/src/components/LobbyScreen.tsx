import React, { useState } from "react";
import { Check, LogOut, MessageCircle, Play, Swords, UserPlus } from "lucide-react";
import type { ClientRoomView, SeatIndex } from "../types";

interface LobbyScreenProps {
  room: ClientRoomView;
  unreadChat: number;
  onChooseSeat: (seat: SeatIndex) => void;
  onToggleReady: () => void;
  onStartGame: () => void;
  onLeave: () => void;
  onOpenChat: () => void;
}

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  room,
  unreadChat,
  onChooseSeat,
  onToggleReady,
  onStartGame,
  onLeave,
  onOpenChat,
}) => {
  const [copiedRole, setCopiedRole] = useState<"partner" | "rival" | null>(null);

  const isHost = room.hostPlayerId === room.myPlayerId;
  const seatedCount = room.players.filter(Boolean).length;
  const myPlayer = room.mySeat !== null ? room.players[room.mySeat] : null;
  const myTeam: "A" | "B" = (room.mySeat ?? 0) % 2 === 0 ? "A" : "B";
  const rivalTeam: "A" | "B" = myTeam === "A" ? "B" : "A";
  const teamACount = [room.players[0], room.players[2]].filter(Boolean).length;
  const teamBCount = [room.players[1], room.players[3]].filter(Boolean).length;
  const myTeamFull = (myTeam === "A" ? teamACount : teamBCount) >= 2;
  const rivalTeamFull = (rivalTeam === "A" ? teamACount : teamBCount) >= 2;

  const handleInvite = async (role: "partner" | "rival" | "general") => {
    const myName = myPlayer?.name ?? "Un familiar";
    const targetTeam = role === "partner" ? myTeam : rivalTeam;
    const inviteUrl =
      role === "general"
        ? `${window.location.origin}/?sala=${room.roomCode}`
        : `${window.location.origin}/?sala=${room.roomCode}&equipo=${targetTeam}`;

    const text =
      role === "partner"
        ? `${myName} te está invitando a jugar dominó con él en N casa de Lucy 🁣\n\nÚnete como su pareja aquí:\n${inviteUrl}`
        : role === "rival"
          ? `${myName} te está invitando a jugar dominó en contra de él en N casa de Lucy 🁣\n\nÚnete como rival aquí:\n${inviteUrl}`
          : `${myName} te está invitando a jugar dominó en N casa de Lucy 🁣\n\nÚnete aquí:\n${inviteUrl}`;

    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedRole(role === "rival" ? "rival" : "partner");
      setTimeout(() => setCopiedRole(null), 2000);
    } catch {
      // Clipboard unavailable
    }

    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  };

  const renderSeatCard = (seat: SeatIndex) => {
    const player = room.players[seat];
    const seatTeam = seat % 2 === 0 ? "A" : "B";
    const isMyTeam = room.mySeat !== null && seat % 2 === room.mySeat % 2;
    const teamLabel = !room.isTeamMode
      ? `Jugador ${seat + 1}`
      : room.mySeat !== null
        ? isMyTeam
          ? `Tu equipo (${seatTeam})`
          : `Rival (${seatTeam})`
        : `Equipo ${seatTeam}`;
    const teamColor =
      !room.isTeamMode || seat % 2 === 0
        ? "border-emerald-500/40 bg-emerald-950/60"
        : "border-amber-500/40 bg-amber-950/30";
    const isMe = player?.playerId === room.myPlayerId;

    return (
      <button
        key={seat}
        type="button"
        disabled={Boolean(player)}
        onClick={() => onChooseSeat(seat)}
        className={`flex flex-col items-center justify-center p-3 rounded-2xl border min-h-[104px] transition ${
          player
            ? `${teamColor} ${isMe ? "ring-2 ring-white/70" : ""}`
            : "border-dashed border-emerald-600/50 bg-emerald-950/25 hover:bg-emerald-900/35 active:scale-95 cursor-pointer"
        }`}
      >
        <span
          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full mb-1.5 ${
            seat % 2 === 0
              ? "bg-emerald-500/20 text-emerald-300"
              : "bg-amber-500/20 text-amber-300"
          }`}
        >
          {teamLabel} · Lugar {seat + 1}
        </span>

        {player ? (
          <>
            <span className="font-bold text-sm text-white truncate max-w-full">
              {player.name} {isMe ? "(Tú)" : ""}
            </span>
            <span
              className={`mt-1 text-xs font-medium ${
                player.ready ? "text-emerald-300" : "text-emerald-200/60"
              }`}
            >
              {player.ready ? "✓ Listo" : "Esperando..."}
            </span>
          </>
        ) : (
          <span className="text-xs text-emerald-300/70 font-medium">
            Tocar para sentarse aquí
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="min-h-full flex flex-col p-4 max-w-lg mx-auto justify-between gap-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onLeave}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-200/80 hover:text-white bg-emerald-950/60 px-3 py-2 rounded-xl border border-emerald-800/50"
        >
          <LogOut className="w-4 h-4" />
          Salir
        </button>

        <div className="text-center">
          <span className="text-[10px] uppercase tracking-widest text-emerald-300/70 block">
            Código de sala
          </span>
          <span className="text-2xl font-black tracking-widest text-amber-300">
            {room.roomCode}
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenChat}
          className="relative inline-flex items-center gap-1.5 text-xs font-medium text-emerald-100 bg-emerald-900/60 px-3 py-2 rounded-xl border border-emerald-700/50"
        >
          <MessageCircle className="w-4 h-4" />
          Chat
          {unreadChat > 0 && (
            <span className="absolute -top-1.5 -right-1.5 bg-amber-400 text-slate-950 text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center">
              {unreadChat}
            </span>
          )}
        </button>
      </div>

      <div className="bg-[#0d3326]/90 border border-emerald-700/40 rounded-2xl p-4 space-y-3 shadow-xl">
        <div>
          <h2 className="font-bold text-white text-base">
            {room.playerCount === 2
              ? `Juego de 2 (${seatedCount}/2)`
              : room.playerCount === 3
                ? `Juego de 3 (${seatedCount}/3)`
                : `Mesa familiar (${seatedCount}/4)`}
          </h2>
          <p className="text-xs text-emerald-200/75">
            {room.isTeamMode
              ? "Quienes se sienten frente a frente son pareja."
              : "Todos contra todos · 7 fichas y pozo para robar."}
          </p>
        </div>

        {room.isTeamMode ? (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={myTeamFull}
              onClick={() => handleInvite("partner")}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-45 disabled:cursor-not-allowed border border-emerald-400/50 text-emerald-200 font-bold text-xs active:scale-95 transition"
            >
              {myTeamFull ? (
                "Tu equipo completo (2/2)"
              ) : copiedRole === "partner" ? (
                <>
                  <Check className="w-4 h-4 text-emerald-300" />
                  Enlace copiado
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  Invitar como tu pareja
                </>
              )}
            </button>
            <button
              type="button"
              disabled={rivalTeamFull}
              onClick={() => handleInvite("rival")}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 disabled:opacity-45 disabled:cursor-not-allowed border border-amber-400/50 text-amber-200 font-bold text-xs active:scale-95 transition"
            >
              {rivalTeamFull ? (
                "Equipo rival completo (2/2)"
              ) : copiedRole === "rival" ? (
                <>
                  <Check className="w-4 h-4 text-amber-300" />
                  Enlace copiado
                </>
              ) : (
                <>
                  <Swords className="w-4 h-4" />
                  Invitar como rival
                </>
              )}
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={seatedCount >= room.playerCount}
            onClick={() => handleInvite("general")}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 disabled:opacity-45 border border-amber-400/50 text-amber-200 font-bold text-xs active:scale-95 transition"
          >
            <UserPlus className="w-4 h-4" />
            {seatedCount >= room.playerCount
              ? `Mesa completa (${room.playerCount}/${room.playerCount})`
              : "Invitar por WhatsApp"}
          </button>
        )}

        {room.isTeamMode ? (
          <div className="grid grid-cols-3 gap-2 items-center pt-1">
            <div />
            {renderSeatCard(2)}
            <div />

            {renderSeatCard(3)}
            <div className="flex flex-col items-center justify-center text-center p-2">
              <div className="w-12 h-12 rounded-full bg-emerald-900/60 border border-emerald-600/40 flex items-center justify-center text-xs font-bold text-emerald-200">
                VS
              </div>
              <span className="text-[10px] text-emerald-300/60 mt-1">
                1 y 3 vs 2 y 4
              </span>
            </div>
            {renderSeatCard(1)}

            <div />
            {renderSeatCard(0)}
            <div />
          </div>
        ) : (
          <div
            className={`grid gap-2 pt-1 ${
              room.playerCount === 2 ? "grid-cols-2" : "grid-cols-3"
            }`}
          >
            {Array.from({ length: room.playerCount }).map((_, idx) =>
              renderSeatCard(idx as SeatIndex)
            )}
          </div>
        )}
      </div>

      <div className="space-y-2.5 pb-2">
        <button
          type="button"
          onClick={onToggleReady}
          className={`w-full py-3.5 rounded-xl font-bold text-base transition active:scale-[0.98] ${
            myPlayer?.ready
              ? "bg-emerald-800/70 text-emerald-100 border border-emerald-500/50"
              : "bg-emerald-500 hover:bg-emerald-400 text-slate-950"
          }`}
        >
          {myPlayer?.ready ? "✓ Estás listo (tocar para cancelar)" : "Marcar como listo"}
        </button>

        {isHost ? (
          <button
            type="button"
            disabled={seatedCount < room.playerCount}
            onClick={onStartGame}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-extrabold text-base shadow-lg transition active:scale-[0.98]"
          >
            <Play className="w-5 h-5 fill-current" />
            {seatedCount < room.playerCount
              ? `Faltan ${room.playerCount - seatedCount} jugadores para iniciar`
              : "Iniciar Partida"}
          </button>
        ) : (
          <p className="text-center text-xs text-emerald-200/70 py-2">
            {room.playerCount < 4
              ? `La partida iniciará automáticamente cuando los ${room.playerCount} estén listos.`
              : `Esperando a que el anfitrión inicie la partida cuando estén los ${room.playerCount}...`}
          </p>
        )}
      </div>
    </div>
  );
};
