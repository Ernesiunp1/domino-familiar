import React, { useMemo, useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { SERVER_URL } from "../socket";

interface LoginScreenProps {
  googleConfigured: boolean;
  connected: boolean;
  authLoading?: boolean;
  invitedRoomCode?: string;
  invitedTeam?: "A" | "B";
  error: string | null;
  onGoogleCredential: (credential: string) => void;
  onGoogleError: () => void;
  onFallbackGuestLogin: (name: string) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  googleConfigured,
  connected,
  authLoading = false,
  invitedRoomCode,
  invitedTeam,
  error,
  onGoogleCredential,
  onGoogleError,
  onFallbackGuestLogin,
}) => {
  const [guestName, setGuestName] = useState("");
  const isMobile = useMemo(() => {
    if (typeof navigator === "undefined") return false;
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent
    );
  }, []);
  const googleRedirectUri = useMemo(() => {
    if (SERVER_URL) {
      return `${SERVER_URL.replace(/\/+$/, "")}/auth/google/redirect`;
    }
    return `${window.location.origin}/auth/google/redirect`;
  }, []);
  const returnToUrl = useMemo(() => {
    return `${window.location.origin}${window.location.pathname}${window.location.search}`;
  }, []);

  return (
    <div className="min-h-full flex flex-col items-center justify-center p-4 bg-gradient-to-b from-[#0f3d2e] via-[#0b2b20] to-[#071d15]">
      <div className="w-full max-w-md space-y-6">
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
            Inicia sesión con tu cuenta de Google para entrar a jugar
          </p>
        </div>

        <div className="bg-[#0d3326]/90 border border-emerald-700/40 rounded-2xl p-6 shadow-2xl space-y-4">
          {!connected && (
            <div className="text-xs text-amber-200 bg-amber-500/15 border border-amber-400/30 rounded-xl px-3 py-2 text-center">
              Conectando con el servidor...
            </div>
          )}

          {invitedRoomCode && (
            <div className="text-xs text-emerald-100 bg-emerald-500/15 border border-emerald-400/40 rounded-xl px-3 py-2.5 text-center">
              Te invitaron a la sala <strong>{invitedRoomCode}</strong>
              {invitedTeam ? ` (Equipo ${invitedTeam})` : ""}. Inicia sesión para entrar.
            </div>
          )}

          {error && (
            <div className="text-sm text-rose-200 bg-rose-500/20 border border-rose-400/40 rounded-xl px-3 py-2.5 text-center">
              {error}
            </div>
          )}

          {googleConfigured ? (
            <div className="flex flex-col items-center gap-3 py-2">
              {authLoading ? (
                <div className="text-sm text-emerald-100 bg-emerald-500/15 border border-emerald-400/30 rounded-xl px-4 py-3 text-center w-full">
                  Verificando tu cuenta de Google...
                </div>
              ) : isMobile ? (
                <GoogleLogin
                  onSuccess={(res) => {
                    if (res.credential) {
                      onGoogleCredential(res.credential);
                    } else {
                      onGoogleError();
                    }
                  }}
                  onError={onGoogleError}
                  ux_mode="redirect"
                  login_uri={googleRedirectUri}
                  state={returnToUrl}
                  theme="filled_black"
                  shape="pill"
                  size="large"
                  text="continue_with"
                />
              ) : (
                <GoogleLogin
                  onSuccess={(res) => {
                    if (res.credential) {
                      onGoogleCredential(res.credential);
                    } else {
                      onGoogleError();
                    }
                  }}
                  onError={onGoogleError}
                  ux_mode="popup"
                  theme="filled_black"
                  shape="pill"
                  size="large"
                  text="continue_with"
                />
              )}
              <p className="text-[11px] text-emerald-300/70 text-center">
                Elige tu correo de Gmail para entrar con tu nombre y foto.
              </p>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (guestName.trim()) onFallbackGuestLogin(guestName.trim());
              }}
              className="space-y-3"
            >
              <p className="text-xs text-amber-200/85 text-center">
                Google OAuth no está configurado en <code>client/.env</code>. Ingresa tu nombre temporalmente:
              </p>
              <input
                type="text"
                maxLength={20}
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Tu nombre"
                className="w-full bg-emerald-950/80 border border-emerald-700/60 rounded-xl px-4 py-3 text-base text-white placeholder:text-emerald-400/40 focus:outline-none focus:ring-2 focus:ring-emerald-400"
              />
              <button
                type="submit"
                disabled={!guestName.trim() || !connected}
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-45 text-slate-950 font-bold text-base"
              >
                Continuar
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
