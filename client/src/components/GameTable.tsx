import React, { useState } from "react";
import {
  AlertTriangle,
  Check,
  Layers,
  LogOut,
  MessageCircle,
  RotateCcw,
  Share2,
  SkipForward,
  Trophy,
  WifiOff,
} from "lucide-react";
import type { BoardSide, ClientRoomView, PublicPlayer, SeatIndex } from "../types";
import { DominoTile } from "./DominoTile";

interface GameTableProps {
  room: ClientRoomView;
  unreadChat: number;
  onPlayTile: (tileId: string, side: BoardSide) => void;
  onDrawTile: () => void;
  onPassTurn: () => void;
  onNextRound: () => void;
  onForfeitAbandoned: () => void;
  onRematch: () => void;
  onLeave: () => void;
  onOpenChat: () => void;
}

function PlayerBadge({
  player,
  label,
  isTurn,
  isStarter,
  teamIndex,
}: {
  player: PublicPlayer | null;
  label: string;
  isTurn: boolean;
  isStarter: boolean;
  teamIndex: 0 | 1;
}) {
  if (!player) return null;
  const teamBorder =
    teamIndex === 0 ? "border-emerald-500/40" : "border-amber-500/40";

  return (
    <div
      className={`flex flex-col items-center px-2.5 py-1.5 rounded-xl border transition ${
        isTurn
          ? "bg-amber-400/20 border-amber-300 ring-2 ring-amber-300/70 shadow-lg"
          : `bg-[#0a291f]/85 ${teamBorder}`
      }`}
    >
      <div className="flex items-center gap-1 max-w-[110px]">
        {!player.connected && (
          <WifiOff className="w-3 h-3 text-rose-400 shrink-0" />
        )}
        <span className="text-[11px] font-bold text-white truncate">
          {player.name}
        </span>
      </div>
      <div className="flex items-center gap-1.5 text-[10px] text-emerald-200/80">
        <span>{label}</span>
        <span>·</span>
        <span className="font-bold text-amber-300">{player.tileCount} 🁣</span>
        {isStarter && <span title="Salió en esta mano">⭐</span>}
      </div>
    </div>
  );
}

export const GameTable: React.FC<GameTableProps> = ({
  room,
  unreadChat,
  onPlayTile,
  onDrawTile,
  onPassTurn,
  onNextRound,
  onForfeitAbandoned,
  onRematch,
  onLeave,
  onOpenChat,
}) => {
  const [selectedTileId, setSelectedTileId] = useState<string | null>(null);
  const [copiedReplace, setCopiedReplace] = useState(false);

  const mySeat = (room.mySeat ?? 0) as SeatIndex;
  const rightSeat = ((mySeat + 1) % 4) as SeatIndex;
  const partnerSeat = ((mySeat + 2) % 4) as SeatIndex;
  const leftSeat = ((mySeat + 3) % 4) as SeatIndex;

  const myTeam = (mySeat % 2) as 0 | 1;
  const isMyTurn = room.phase === "playing" && room.currentTurn === mySeat;
  const isHost = room.hostPlayerId === room.myPlayerId;

  const selectedSides = selectedTileId
    ? room.playableSidesByTile[selectedTileId] ?? []
    : [];

  const handleTileTap = (tileId: string) => {
    if (!isMyTurn) return;
    const sides = room.playableSidesByTile[tileId];
    if (!sides || sides.length === 0) return;

    if (sides.length === 1) {
      setSelectedTileId(null);
      onPlayTile(tileId, sides[0]);
      return;
    }

    // Playable on both left and right ends: ask user which side
    setSelectedTileId((prev) => (prev === tileId ? null : tileId));
  };

  const handleChooseSide = (side: BoardSide) => {
    if (!selectedTileId) return;
    onPlayTile(selectedTileId, side);
    setSelectedTileId(null);
  };

  const roundResult = room.lastRoundResult;
  const abandoned = room.abandonedSeat;
  const abandonmentLoss = room.abandonmentLoss;

  const handleInviteReplacement = async () => {
    if (!abandoned) return;
    const myName = room.players[mySeat]?.name ?? "Un familiar";
    const teamLetter = abandoned.team === 0 ? "A" : "B";
    const isMyTeam = abandoned.team === myTeam;
    const inviteUrl = `${window.location.origin}/?sala=${room.roomCode}&equipo=${teamLetter}`;
    const text = isMyTeam
      ? `${myName} te está invitando de reemplazo a jugar dominó con él en N casa de Lucy 🁣\n\nÚnete aquí:\n${inviteUrl}`
      : `${myName} te está invitando de reemplazo a jugar dominó en contra de él en N casa de Lucy 🁣\n\nÚnete aquí:\n${inviteUrl}`;

    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedReplace(true);
      setTimeout(() => setCopiedReplace(false), 2000);
    } catch {
      // Clipboard unavailable
    }

    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="h-full flex flex-col justify-between bg-gradient-to-b from-[#0f3d2e] via-[#0b2b20] to-[#071d15] overflow-hidden">
      {/* Top Score & Controls Bar */}
      <header className="shrink-0 px-3 py-2 bg-[#082018]/90 border-b border-emerald-800/50 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onLeave}
          className="p-2 rounded-xl bg-emerald-950/70 border border-emerald-800/50 text-emerald-200 hover:text-white"
          title="Salir de la mesa"
        >
          <LogOut className="w-4 h-4" />
        </button>

        {room.isTeamMode ? (
          <div className="flex items-center gap-2 sm:gap-4">
            <div
              className={`px-2.5 py-1 rounded-xl border text-center ${
                myTeam === 0
                  ? "bg-emerald-500/15 border-emerald-400/50"
                  : "bg-emerald-950/50 border-emerald-800/50"
              }`}
            >
              <div className="text-[10px] uppercase tracking-wider text-emerald-300">
                Equipo A {myTeam === 0 ? "(Tú)" : ""}
              </div>
              <div className="text-sm sm:text-base font-black text-white">
                {room.scores[0]}{" "}
                <span className="text-[10px] font-normal text-emerald-300/70">/ 100</span>
              </div>
            </div>

            <div className="text-center">
              <div className="text-[10px] uppercase tracking-wider text-emerald-300/60">
                Mano {room.roundNumber}
              </div>
              <div className="text-xs font-bold text-amber-300">{room.roomCode}</div>
            </div>

            <div
              className={`px-2.5 py-1 rounded-xl border text-center ${
                myTeam === 1
                  ? "bg-amber-500/15 border-amber-400/50"
                  : "bg-emerald-950/50 border-emerald-800/50"
              }`}
            >
              <div className="text-[10px] uppercase tracking-wider text-amber-300">
                Equipo B {myTeam === 1 ? "(Tú)" : ""}
              </div>
              <div className="text-sm sm:text-base font-black text-white">
                {room.scores[1]}{" "}
                <span className="text-[10px] font-normal text-emerald-300/70">/ 100</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 overflow-x-auto">
            {room.players.map((p, idx) => {
              if (!p) return null;
              const isMe = idx === mySeat;
              return (
                <div
                  key={p.playerId}
                  className={`px-2 py-1 rounded-xl border text-center shrink-0 ${
                    isMe
                      ? "bg-emerald-500/15 border-emerald-400/50"
                      : "bg-emerald-950/50 border-emerald-800/50"
                  }`}
                >
                  <div className="text-[10px] text-emerald-200 truncate max-w-[68px]">
                    {p.name}
                  </div>
                  <div className="text-xs font-black text-white">
                    {room.scores[idx] ?? 0}
                    <span className="text-[9px] font-normal text-emerald-300/70">/100</span>
                  </div>
                </div>
              );
            })}
            <div className="px-2 py-1 rounded-xl bg-amber-400/15 border border-amber-400/40 text-center shrink-0">
              <div className="text-[9px] uppercase text-amber-300">Pozo</div>
              <div className="text-xs font-black text-amber-200">{room.boneyardCount}</div>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onOpenChat}
          className="relative p-2 rounded-xl bg-emerald-900/60 border border-emerald-700/50 text-emerald-100"
          title="Abrir chat"
        >
          <MessageCircle className="w-4 h-4" />
          {unreadChat > 0 && (
            <span className="absolute -top-1.5 -right-1.5 bg-amber-400 text-slate-950 text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
              {unreadChat}
            </span>
          )}
        </button>
      </header>

      {/* Other Players Bar */}
      <div className="shrink-0 px-3 pt-2 flex items-center justify-around gap-2">
        {room.playerCount === 4 ? (
          <>
            <PlayerBadge
              player={room.players[leftSeat]}
              label="Izquierda"
              isTurn={room.currentTurn === leftSeat}
              isStarter={room.starterSeat === leftSeat}
              teamIndex={(leftSeat % 2) as 0 | 1}
            />
            <PlayerBadge
              player={room.players[partnerSeat]}
              label="Tu Pareja"
              isTurn={room.currentTurn === partnerSeat}
              isStarter={room.starterSeat === partnerSeat}
              teamIndex={(partnerSeat % 2) as 0 | 1}
            />
            <PlayerBadge
              player={room.players[rightSeat]}
              label="Derecha"
              isTurn={room.currentTurn === rightSeat}
              isStarter={room.starterSeat === rightSeat}
              teamIndex={(rightSeat % 2) as 0 | 1}
            />
          </>
        ) : room.playerCount === 3 ? (
          <>
            <PlayerBadge
              player={room.players[((mySeat + 2) % 3) as SeatIndex]}
              label="Izquierda"
              isTurn={room.currentTurn === (mySeat + 2) % 3}
              isStarter={room.starterSeat === (mySeat + 2) % 3}
              teamIndex={1}
            />
            <PlayerBadge
              player={room.players[((mySeat + 1) % 3) as SeatIndex]}
              label="Derecha"
              isTurn={room.currentTurn === (mySeat + 1) % 3}
              isStarter={room.starterSeat === (mySeat + 1) % 3}
              teamIndex={1}
            />
          </>
        ) : (
          <PlayerBadge
            player={room.players[((mySeat + 1) % 2) as SeatIndex]}
            label="Rival"
            isTurn={room.currentTurn === (mySeat + 1) % 2}
            isStarter={room.starterSeat === (mySeat + 1) % 2}
            teamIndex={1}
          />
        )}
      </div>

      {/* Center Dominoes Board */}
      <main className="flex-1 min-h-0 px-3 py-2 flex flex-col items-center justify-center overflow-y-auto">
        {room.board.length === 0 ? (
          <div className="text-center space-y-2 p-5 rounded-2xl bg-emerald-950/35 border border-dashed border-emerald-700/50 max-w-xs">
            <p className="text-sm font-semibold text-emerald-100">
              {room.roundNumber === 1
                ? room.playerCount < 4
                  ? `El jugador ${room.players[room.starterSeat ?? 0]?.name ?? "Jugador"} inicia por tener la ficha más alta`
                  : "Primera mano: sale quien tenga el doble 6"
                : `Mano #${room.roundNumber}: mesa lista`}
            </p>
            <p className="text-xs text-emerald-300/75">
              {isMyTurn
                ? "¡Es tu turno! Toca una ficha iluminada abajo para salir."
                : `Esperando la salida de ${
                    room.players[room.currentTurn ?? 0]?.name ?? "..."
                  }`}
            </p>
          </div>
        ) : (
          <div className="w-full max-w-3xl flex flex-col items-center gap-2">
            {/* Ends indicator */}
            <div className="flex items-center justify-between w-full max-w-md text-xs px-2">
              <span className="px-2.5 py-1 rounded-full bg-emerald-950/80 border border-emerald-700/50 text-emerald-200">
                Extremo Izq:{" "}
                <strong className="text-amber-300 text-sm">{room.leftEnd}</strong>
              </span>
              <span className="text-[11px] text-emerald-300/60">
                {room.board.length} fichas en mesa
              </span>
              <span className="px-2.5 py-1 rounded-full bg-emerald-950/80 border border-emerald-700/50 text-emerald-200">
                Extremo Der:{" "}
                <strong className="text-amber-300 text-sm">{room.rightEnd}</strong>
              </span>
            </div>

            {/* Wrapping chain of tiles */}
            <div className="w-full bg-[#09241b]/65 border border-emerald-800/40 rounded-2xl p-3 flex flex-wrap items-center justify-center gap-1.5">
              {room.board.map((tile, idx) => (
                <DominoTile
                  key={`${tile.id}-${idx}`}
                  first={tile.left}
                  second={tile.right}
                  orientation={tile.isDouble ? "vertical" : "horizontal"}
                  size="xs"
                />
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Choose side prompt when tile fits both ends */}
      {isMyTurn && selectedTileId && selectedSides.length === 2 && (
        <div className="shrink-0 px-3 pb-2 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => handleChooseSide("left")}
            className="flex-1 max-w-[175px] py-2.5 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm shadow-lg active:scale-95"
          >
            ← Izquierda ({room.leftEnd})
          </button>
          <button
            type="button"
            onClick={() => handleChooseSide("right")}
            className="flex-1 max-w-[175px] py-2.5 px-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs sm:text-sm shadow-lg active:scale-95"
          >
            Derecha ({room.rightEnd}) →
          </button>
        </div>
      )}

      {/* Player's Hand Dock */}
      <footer
        className={`shrink-0 px-3 pt-2.5 pb-4 bg-[#082018]/95 border-t transition ${
          isMyTurn
            ? "border-amber-400/70 shadow-[0_-6px_25px_rgba(251,191,36,0.15)]"
            : "border-emerald-800/50"
        }`}
      >
        <div className="max-w-2xl mx-auto space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span
              className={`font-bold ${
                isMyTurn ? "text-amber-300 animate-pulse" : "text-emerald-200/75"
              }`}
            >
              {isMyTurn
                ? room.canDraw
                  ? `No tienes ficha válida — toma del pozo (${room.boneyardCount})`
                  : room.canPass
                    ? "No tienes ficha válida y el pozo está vacío"
                    : "¡Es tu turno! Toca una ficha iluminada"
                : room.phase === "playing"
                  ? `Turno de ${room.players[room.currentTurn ?? 0]?.name ?? "..."}`
                  : "Mano finalizada"}
            </span>

            {isMyTurn && room.canDraw && (
              <button
                type="button"
                onClick={onDrawTile}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs shadow active:scale-95"
              >
                <Layers className="w-4 h-4" />
                Tomar ficha ({room.boneyardCount})
              </button>
            )}

            {isMyTurn && room.canPass && (
              <button
                type="button"
                onClick={onPassTurn}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs shadow active:scale-95"
              >
                <SkipForward className="w-4 h-4" />
                Pasar turno
              </button>
            )}
          </div>

          <div className="flex items-center justify-center gap-1.5 sm:gap-2.5 overflow-x-auto py-2 px-1">
            {room.myHand.map((tile) => {
              const sides = room.playableSidesByTile[tile.id];
              const playable = isMyTurn && Boolean(sides && sides.length > 0);
              return (
                <DominoTile
                  key={tile.id}
                  first={tile.a}
                  second={tile.b}
                  orientation="vertical"
                  size="md"
                  playable={playable}
                  selected={selectedTileId === tile.id}
                  disabled={!playable}
                  onClick={() => handleTileTap(tile.id)}
                />
              );
            })}
          </div>
        </div>
      </footer>

      {/* Suspended Game (Player Abandoned) Modal */}
      {abandoned && room.phase !== "match_end" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="w-full max-w-md bg-[#0d3326] border border-amber-500/60 rounded-2xl p-5 shadow-2xl space-y-4">
            <div className="text-center space-y-2">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-amber-400/20 text-amber-300">
                <AlertTriangle className="w-7 h-7" />
              </div>
              <h2 className="text-xl font-extrabold text-white">
                Partida suspendida
              </h2>
              <p className="text-sm text-emerald-100/90">
                <strong>{abandoned.playerName}</strong> (Equipo{" "}
                {abandoned.team === 0 ? "A" : "B"}) abandonó la partida.
              </p>
              <p className="text-xs text-emerald-200/75">
                ¿Quieren invitar a alguien más para ocupar su lugar y continuar? Si deciden no agregar a nadie, su equipo perderá el juego inmediatamente.
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleInviteReplacement}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm shadow-lg active:scale-[0.98]"
              >
                {copiedReplace ? (
                  <>
                    <Check className="w-4 h-4" />
                    Enlace de reemplazo copiado
                  </>
                ) : (
                  <>
                    <Share2 className="w-4 h-4" />
                    Invitar reemplazo (Equipo {abandoned.team === 0 ? "A" : "B"})
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onForfeitAbandoned}
                className="w-full py-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/50 text-rose-200 font-bold text-xs active:scale-[0.98]"
              >
                No invitar — Equipo {abandoned.team === 0 ? "A" : "B"} pierde la partida
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Round End / Match End Modal */}
      {(room.phase === "round_end" || room.phase === "match_end") &&
        (roundResult || abandonmentLoss) && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="w-full max-w-md bg-[#0d3326] border border-emerald-600/50 rounded-2xl p-5 shadow-2xl space-y-4">
            <div className="text-center space-y-1">
              {room.phase === "match_end" && (
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-amber-400/20 text-amber-300 mb-1">
                  <Trophy className="w-7 h-7" />
                </div>
              )}
              <h2 className="text-xl font-extrabold text-white">
                {room.phase === "match_end"
                  ? room.isTeamMode
                    ? `¡Equipo ${room.winnerTeam === 0 ? "A" : "B"} gana la partida!`
                    : `¡${room.players[room.winnerTeam ?? 0]?.name ?? "Jugador"} gana la partida!`
                  : roundResult?.reason === "domino"
                    ? room.isTeamMode
                      ? `¡Dominó del Equipo ${roundResult.winnerTeam === 0 ? "A" : "B"}!`
                      : `¡Dominó de ${room.players[roundResult.winnerSeat ?? 0]?.name ?? "Jugador"}!`
                    : roundResult?.winnerTeam === null
                      ? "¡Juego trancado en empate!"
                      : room.isTeamMode
                        ? `¡Tranca! Gana Equipo ${roundResult?.winnerTeam === 0 ? "A" : "B"}`
                        : `¡Tranca! Gana ${room.players[roundResult?.winnerTeam ?? 0]?.name ?? "Jugador"}`}
              </h2>
              <p className="text-sm text-emerald-200/85">
                {abandonmentLoss
                  ? `El Equipo ${abandonmentLoss.losingTeam === 0 ? "A" : "B"} perdió el juego porque ${abandonmentLoss.abandonedName} abandonó la partida.`
                  : roundResult?.winnerTeam === null
                    ? "Empate en puntos: nadie suma en esta mano. La salida rota a la derecha."
                    : `Suma ${roundResult?.pointsAwarded ?? 0} puntos de las fichas restantes.`}
              </p>
            </div>

            {room.isTeamMode ? (
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="bg-emerald-950/70 border border-emerald-700/50 rounded-xl p-2.5">
                  <div className="text-xs text-emerald-300">Equipo A</div>
                  <div className="text-2xl font-black text-white">{room.scores[0]}</div>
                  {roundResult && (
                    <div className="text-[11px] text-emerald-300/70">
                      En mano: {roundResult.teamPips[0]} pts
                    </div>
                  )}
                </div>
                <div className="bg-amber-950/30 border border-amber-700/40 rounded-xl p-2.5">
                  <div className="text-xs text-amber-300">Equipo B</div>
                  <div className="text-2xl font-black text-white">{room.scores[1]}</div>
                  {roundResult && (
                    <div className="text-[11px] text-amber-200/70">
                      En mano: {roundResult.teamPips[1]} pts
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-center">
                {room.players.map((p, idx) => {
                  if (!p) return null;
                  return (
                    <div
                      key={p.playerId}
                      className="bg-emerald-950/70 border border-emerald-700/50 rounded-xl p-2.5"
                    >
                      <div className="text-xs text-emerald-300 truncate">{p.name}</div>
                      <div className="text-xl font-black text-white">
                        {room.scores[idx] ?? 0}
                      </div>
                      {roundResult && (
                        <div className="text-[11px] text-emerald-300/70">
                          En mano: {roundResult.teamPips[idx] ?? 0} pts
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {roundResult && (
              <div className="space-y-1.5 max-h-40 overflow-y-auto text-xs bg-emerald-950/40 rounded-xl p-3 border border-emerald-800/40">
                {room.players.map((p, idx) => {
                  if (!p) return null;
                  const rem = roundResult.remainingHands[idx];
                  const pts = rem.reduce((s, t) => s + t.a + t.b, 0);
                  return (
                    <div key={p.playerId} className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white truncate">
                        {p.name} (Eq. {idx % 2 === 0 ? "A" : "B"})
                      </span>
                      <span className="text-emerald-200/80 shrink-0">
                        {rem.length === 0
                          ? "Sin fichas"
                          : `${rem.map((t) => `[${t.a}|${t.b}]`).join(" ")} (${pts} pts)`}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {room.phase === "round_end" ? (
              <button
                type="button"
                onClick={onNextRound}
                className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-base shadow-lg active:scale-[0.98]"
              >
                Comenzar Mano #{room.roundNumber + 1}
              </button>
            ) : isHost ? (
              <button
                type="button"
                onClick={onRematch}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-base shadow-lg active:scale-[0.98]"
              >
                <RotateCcw className="w-5 h-5" />
                Jugar Revancha
              </button>
            ) : (
              <p className="text-center text-xs text-emerald-200/75">
                Esperando a que el anfitrión inicie la revancha...
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
