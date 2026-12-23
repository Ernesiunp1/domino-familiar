import React, { useState } from "react";
import { LogIn, LogOut, Trophy, User, Users, UsersRound } from "lucide-react";
import type { AuthUser } from "../socket";
import type { GameMode } from "../types";

interface ModeSelectScreenProps {
  authUser: AuthUser;
  connected: boolean;
  initialRoomCode: string;
  invitedTeam?: "A" | "B";
  error: string | null;
  onSelectMode: (mode: GameMode) => void;
  onJoinRoom: (roomCode: string) => void;
  onSignOut: () => void;
}

const MODE_OPTIONS: {
  mode: GameMode;
  title: string;
  subtitle: string;
  badge: string;
  icon: React.ReactNode;
  accent: string;
}[] = [
  {
    mode: "tournament",
    title: "Torneo",
    subtitle: "Escoge tu pareja de la lista y el sistema te asigna mesa.",
    badge: "En parejas",
    icon: <Trophy className="w-6 h-6 text-amber-300" />,
    accent: "border-amber-400/50 bg-amber-500/10 hover:bg-amber-500/20",
  },
  {
    mode: "traditional",
    title: "Partida Tradicional",
    subtitle: "4 jugadores en 2 parejas · 7 fichas cada uno · Meta 100 pts.",
    badge: "4 jugadores",
    icon: <UsersRound className="w-6 h-6 text-emerald-300" />,
    accent: "border-emerald-400/50 bg-emerald-500/10 hover:bg-emerald-500/20",
  },
  {
    mode: "two_players",
    title: "Juego de 2",
    subtitle: "1 vs 1 · 7 fichas cada uno y pozo para robar si no tienes.",
    badge: "2 jugadores",
    icon: <User className="w-6 h-6 text-sky-300" />,
    accent: "border-sky-400/50 bg-sky-500/10 hover:bg-sky-500/20",
  },
  {
    mode: "three_players",
    title: "Juego de 3",
    subtitle: "Todos contra todos · 7 fichas y pozo de 7 fichas para robar.",
    badge: "3 jugadores",
    icon: <Users className="w-6 h-6 text-violet-300" />,
    accent: "border-violet-400/50 bg-violet-500/10 hover:bg-violet-500/20",
  },
];

export const ModeSelectScreen: React.FC<ModeSelectScreenProps> = ({
  authUser,
  connected,
  initialRoomCode,
  invitedTeam,
  error,
  onSelectMode,
  onJoinRoom,
  onSignOut,
}) => {
  const [roomCode, setRoomCode] = useState(initialRoomCode);

  return (
    <div className="min-h-full flex flex-col items-center justify-center p-4 bg-gradient-to-b from-[#0f3d2e] via-[#0b2b20] to-[#071d15]">
      <div className="w-full max-w-md space-y-4">
        {/* Logged-in Header */}
        <div className="flex items-center justify-between gap-2 bg-[#0d3326]/90 border border-emerald-700/50 rounded-2xl px-4 py-3 shadow-lg">
          <div className="flex items-center gap-3 min-w-0">
            {authUser.avatarUrl ? (
              <img
                src={authUser.avatarUrl}
                alt={authUser.name}
                className="w-10 h-10 rounded-full border border-emerald-400/50 shrink-0"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-emerald-500/30 flex items-center justify-center font-bold text-emerald-100 shrink-0">
                {authUser.name[0]?.toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-white truncate">
                ¡Hola, {authUser.name}!
              </p>
              <p className="text-[11px] text-emerald-300/75 truncate">
                {authUser.email || "N casa de Lucy"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-200 hover:text-white bg-emerald-950/70 px-3 py-2 rounded-xl border border-emerald-800/50 shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            Salir
          </button>
        </div>

        {error && (
          <div className="text-sm text-rose-200 bg-rose-500/20 border border-rose-400/40 rounded-xl px-3 py-2.5 text-center">
            {error}
          </div>
        )}

        {/* Invited room shortcut */}
        {initialRoomCode && (
          <div className="bg-amber-400/15 border border-amber-400/50 rounded-2xl p-4 space-y-2.5">
            <p className="text-xs text-amber-100 text-center">
              Tienes una invitación a la sala <strong>{initialRoomCode}</strong>
              {invitedTeam ? ` (Equipo ${invitedTeam})` : ""}.
            </p>
            <button
              type="button"
              disabled={!connected}
              onClick={() => onJoinRoom(initialRoomCode)}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 font-extrabold text-sm shadow-lg active:scale-[0.98]"
            >
              <LogIn className="w-4 h-4" />
              Entrar a la sala {initialRoomCode}
            </button>
          </div>
        )}

        {/* Mode selection list */}
        <div className="bg-[#0d3326]/90 border border-emerald-700/40 rounded-2xl p-4 shadow-2xl space-y-3">
          <h2 className="text-base font-extrabold text-white px-1">
            Elige cómo quieres jugar hoy
          </h2>

          <div className="space-y-2.5">
            {MODE_OPTIONS.map((opt) => (
              <button
                key={opt.mode}
                type="button"
                disabled={!connected}
                onClick={() => onSelectMode(opt.mode)}
                className={`w-full flex items-center gap-3.5 p-3.5 rounded-2xl border text-left transition active:scale-[0.98] disabled:opacity-45 ${opt.accent}`}
              >
                <div className="w-11 h-11 rounded-xl bg-black/25 flex items-center justify-center shrink-0">
                  {opt.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-sm text-white">
                      {opt.title}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-black/30 text-emerald-100 shrink-0">
                      {opt.badge}
                    </span>
                  </div>
                  <p className="text-xs text-emerald-100/75 mt-0.5 leading-snug">
                    {opt.subtitle}
                  </p>
                </div>
              </button>
            ))}
          </div>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-emerald-700/50" />
            <span className="shrink mx-3 text-[11px] uppercase tracking-wider text-emerald-300/60">
              o entra con código
            </span>
            <div className="flex-grow border-t border-emerald-700/50" />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (connected && roomCode.trim().length >= 4) {
                onJoinRoom(roomCode.trim().toUpperCase());
              }
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              maxLength={6}
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              placeholder="CÓDIGO"
              className="w-32 text-center uppercase tracking-widest font-bold bg-emerald-950/80 border border-emerald-700/60 rounded-xl px-3 py-2.5 text-sm text-amber-300 placeholder:text-emerald-400/40 focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <button
              type="submit"
              disabled={!connected || roomCode.trim().length < 4}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 font-bold text-sm transition active:scale-[0.98]"
            >
              <LogIn className="w-4 h-4" />
              Unirse
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
