import React from "react";
import { ArrowLeft, Loader2, Trophy, UserPlus } from "lucide-react";
import type { TournamentStateView } from "../types";

interface TournamentLobbyScreenProps {
  myName: string;
  tournament: TournamentStateView;
  onPairWith: (targetPlayerId: string) => void;
  onLeave: () => void;
}

export const TournamentLobbyScreen: React.FC<TournamentLobbyScreenProps> = ({
  myName,
  tournament,
  onPairWith,
  onLeave,
}) => {
  return (
    <div className="min-h-full flex flex-col p-4 max-w-md mx-auto justify-between gap-4 bg-gradient-to-b from-[#0f3d2e] via-[#0b2b20] to-[#071d15]">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onLeave}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-200 hover:text-white bg-emerald-950/70 px-3 py-2 rounded-xl border border-emerald-800/50"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver
        </button>

        <div className="inline-flex items-center gap-1.5 text-amber-300 font-extrabold text-sm">
          <Trophy className="w-4 h-4" />
          Sala de Torneo
        </div>

        <div className="w-16" />
      </div>

      <div className="flex-1 flex flex-col gap-4">
        {/* My status card */}
        <div className="bg-[#0d3326]/95 border border-amber-400/40 rounded-2xl p-4 shadow-xl space-y-2">
          <div className="text-xs uppercase tracking-wider text-emerald-300/75">
            Tu estado en el torneo
          </div>
          {tournament.myTeamId ? (
            <div className="flex items-center gap-3">
              <Loader2 className="w-5 h-5 text-amber-300 animate-spin shrink-0" />
              <div>
                <p className="text-sm font-extrabold text-white">
                  Equipo formado con {tournament.myPartnerName}
                </p>
                <p className="text-xs text-emerald-200/80">
                  Esperando que se forme otro equipo para asignarlos a una mesa...
                </p>
              </div>
            </div>
          ) : (
            <div>
              <p className="text-sm font-extrabold text-white">
                {myName} — Sin pareja aún
              </p>
              <p className="text-xs text-emerald-200/80">
                Escoge un jugador disponible abajo para formar tu equipo.
              </p>
            </div>
          )}
        </div>

        {/* Available players list */}
        <div className="flex-1 bg-[#0d3326]/90 border border-emerald-700/40 rounded-2xl p-4 shadow-xl flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-white text-sm">
              Jugadores disponibles ({tournament.availablePlayers.length})
            </h2>
            {tournament.waitingTeamsCount > 0 && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300">
                1 equipo esperando mesa
              </span>
            )}
          </div>

          {tournament.availablePlayers.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 space-y-2">
              <p className="text-sm text-emerald-200/80 font-medium">
                No hay otros jugadores libres en este momento.
              </p>
              <p className="text-xs text-emerald-300/60">
                Cuando otro familiar entre a Torneo aparecerá aquí al instante.
              </p>
            </div>
          ) : (
            <div className="space-y-2 overflow-y-auto">
              {tournament.availablePlayers.map((p) => (
                <div
                  key={p.playerId}
                  className="flex items-center justify-between gap-2 bg-emerald-950/70 border border-emerald-800/50 rounded-xl px-3 py-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {p.avatarUrl ? (
                      <img
                        src={p.avatarUrl}
                        alt={p.name}
                        className="w-8 h-8 rounded-full border border-emerald-500/40 shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-emerald-500/25 flex items-center justify-center font-bold text-xs text-emerald-100 shrink-0">
                        {p.name[0]?.toUpperCase()}
                      </div>
                    )}
                    <span className="text-sm font-bold text-white truncate">
                      {p.name}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={Boolean(tournament.myTeamId)}
                    onClick={() => onPairWith(p.playerId)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-bold text-xs shrink-0 active:scale-95 transition"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    Formar equipo
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
