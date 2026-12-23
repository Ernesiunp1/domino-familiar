import React, { useEffect, useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { LogOut, Users, PlusCircle, LogIn } from "lucide-react";
import type { AuthUser } from "../socket";

interface HomeScreenProps {
  initialName: string;
  initialRoomCode: string;
  invitedTeam?: "A" | "B";
  googleConfigured: boolean;
  authUser: AuthUser | null;
  connected: boolean;
  error: string | null;
  onGoogleCredential: (credential: string) => void;
  onGoogleError: () => void;
  onSignOutGoogle: () => void;
  onCreateRoom: (name: string) => void;
  onJoinRoom: (roomCode: string, name: string) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  initialName,
  initialRoomCode,
  invitedTeam,
  googleConfigured,
  authUser,
  connected,
  error,
  onGoogleCredential,
  onGoogleError,
  onSignOutGoogle,
  onCreateRoom,
  onJoinRoom,
}) => {
  const [name, setName] = useState(authUser?.name || initialName);
  const [roomCode, setRoomCode] = useState(initialRoomCode);

  useEffect(() => {
    if (authUser?.name) {
      setName(authUser.name);
    }
  }, [authUser?.name]);

  const canSubmitName = name.trim().length > 0 && connected;

  return (
    <div className="min-h-full flex flex-col items-center justify-center p-4 bg-gradient-to-b from-[#0f3d2e] via-[#0b2b20] to-[#071d15]">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-amber-400/15 border border-amber-300/30 shadow-lg">
            <span className="text-3xl" role="img" aria-label="Dominó">
              🁣
            </span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">
            N casa de Lucy
          </h1>
          <p className="text-sm text-emerald-200/80">
            Dominó en vivo · 4 jugadores · 2 parejas · Meta 100 pts
          </p>
        </div>

        <div className="bg-[#0d3326]/90 border border-emerald-700/40 rounded-2xl p-5 shadow-2xl space-y-5">
          {!connected && (
            <div className="text-xs text-amber-200 bg-amber-500/15 border border-amber-400/30 rounded-xl px-3 py-2 text-center">
              Conectando con el servidor de la mesa...
            </div>
          )}

          {initialRoomCode && invitedTeam && (
            <div className="text-xs text-emerald-100 bg-emerald-500/15 border border-emerald-400/40 rounded-xl px-3 py-2.5 text-center">
              Te invitaron a la sala <strong>{initialRoomCode}</strong> para jugar en el{" "}
              <strong>Equipo {invitedTeam}</strong>.
            </div>
          )}

          {error && (
            <div className="text-sm text-rose-200 bg-rose-500/20 border border-rose-400/40 rounded-xl px-3 py-2.5 text-center">
              {error}
            </div>
          )}

          {googleConfigured && (
            <div className="space-y-3">
              {authUser ? (
                <div className="flex items-center justify-between gap-2 bg-emerald-950/70 border border-emerald-600/50 rounded-xl px-3 py-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {authUser.avatarUrl ? (
                      <img
                        src={authUser.avatarUrl}
                        alt={authUser.name}
                        className="w-9 h-9 rounded-full border border-emerald-400/50 shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-emerald-500/30 flex items-center justify-center font-bold text-sm text-emerald-100 shrink-0">
                        {authUser.name[0]?.toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">
                        {authUser.name}
                      </p>
                      <p className="text-[11px] text-emerald-300/75 truncate">
                        {authUser.email}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onSignOutGoogle}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-200 hover:text-white bg-emerald-900/60 px-2.5 py-1.5 rounded-lg shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Cambiar
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <GoogleLogin
                    onSuccess={(res) => {
                      if (res.credential) {
                        onGoogleCredential(res.credential);
                      } else {
                        onGoogleError();
                      }
                    }}
                    onError={onGoogleError}
                    theme="filled_black"
                    shape="pill"
                    size="large"
                    text="continue_with"
                  />
                  <div className="relative flex items-center w-full py-1">
                    <div className="flex-grow border-t border-emerald-700/50" />
                    <span className="shrink mx-3 text-[11px] uppercase tracking-wider text-emerald-300/60">
                      o entra con tu nombre
                    </span>
                    <div className="flex-grow border-t border-emerald-700/50" />
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="player-name"
              className="block text-xs font-semibold uppercase tracking-wider text-emerald-200/80"
            >
              Tu nombre o apodo
            </label>
            <input
              id="player-name"
              type="text"
              maxLength={20}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Abuelo Juan, Tía Ana..."
              className="w-full bg-emerald-950/80 border border-emerald-700/60 rounded-xl px-4 py-3 text-base text-white placeholder:text-emerald-400/40 focus:outline-none focus:ring-2 focus:ring-emerald-400"
            />
          </div>

          <button
            type="button"
            disabled={!canSubmitName}
            onClick={() => onCreateRoom(name)}
            className="w-full flex items-center justify-center gap-2.5 py-3.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-45 text-slate-950 font-bold text-base shadow-lg shadow-emerald-950/50 transition active:scale-[0.98]"
          >
            <PlusCircle className="w-5 h-5" />
            Crear mesa nueva
          </button>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-emerald-700/50" />
            <span className="shrink mx-3 text-xs uppercase tracking-wider text-emerald-300/60">
              o únete con un código
            </span>
            <div className="flex-grow border-t border-emerald-700/50" />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (canSubmitName && roomCode.trim().length >= 4) {
                onJoinRoom(roomCode.trim().toUpperCase(), name);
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
              className="w-32 text-center uppercase tracking-widest font-bold bg-emerald-950/80 border border-emerald-700/60 rounded-xl px-3 py-3 text-base text-amber-300 placeholder:text-emerald-400/40 focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <button
              type="submit"
              disabled={!canSubmitName || roomCode.trim().length < 4}
              className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 font-bold text-base transition active:scale-[0.98]"
            >
              <LogIn className="w-5 h-5" />
              Entrar
            </button>
          </form>
        </div>

        <div className="bg-emerald-950/40 border border-emerald-800/40 rounded-2xl p-4 text-xs text-emerald-200/75 space-y-1.5">
          <div className="flex items-center gap-1.5 font-semibold text-emerald-100">
            <Users className="w-4 h-4 text-emerald-400" />
            Reglas de la casa
          </div>
          <p>• Parejas frente a frente (Asientos 1 y 3 vs Asientos 2 y 4).</p>
          <p>• En la primera mano sale quien tenga el doble 6; luego rota a la derecha.</p>
          <p>• En tranca gana quien sume menos puntos (empate = 0 pts).</p>
        </div>
      </div>
    </div>
  );
};
