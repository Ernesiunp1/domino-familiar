import { io, Socket } from "socket.io-client";

const PLAYER_ID_KEY = "domino_familiar_player_id";
const PLAYER_NAME_KEY = "domino_familiar_player_name";
const ROOM_CODE_KEY = "domino_familiar_room_code";
const AUTH_USER_KEY = "domino_familiar_auth_user";

export interface AuthUser {
  playerId: string;
  name: string;
  email: string;
  avatarUrl: string;
}

export function getOrCreatePlayerId(): string {
  let id = localStorage.getItem(PLAYER_ID_KEY);
  if (!id) {
    id =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `p-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    localStorage.setItem(PLAYER_ID_KEY, id);
  }
  return id;
}

export function getStoredName(): string {
  return localStorage.getItem(PLAYER_NAME_KEY) ?? "";
}

export function setStoredName(name: string): void {
  localStorage.setItem(PLAYER_NAME_KEY, name);
}

export function getStoredRoomCode(): string {
  return localStorage.getItem(ROOM_CODE_KEY) ?? "";
}

export function setStoredRoomCode(code: string): void {
  if (code) {
    localStorage.setItem(ROOM_CODE_KEY, code);
  } else {
    localStorage.removeItem(ROOM_CODE_KEY);
  }
}

export function getStoredAuthUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(AUTH_USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function setStoredAuthUser(user: AuthUser | null): void {
  if (user) {
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(AUTH_USER_KEY);
  }
}

export const SERVER_URL = import.meta.env.VITE_SERVER_URL || "";

export const socket: Socket = io(SERVER_URL || undefined, {
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 500,
});
