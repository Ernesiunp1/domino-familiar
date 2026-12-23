export type SeatIndex = 0 | 1 | 2 | 3;
export type TeamIndex = 0 | 1;
export type PlayerCount = 2 | 3 | 4;
export type GameMode = "traditional" | "two_players" | "three_players" | "tournament";
export type BoardSide = "left" | "right";
export type GamePhase = "lobby" | "playing" | "round_end" | "match_end";

export interface Tile {
  id: string;
  a: number;
  b: number;
}

export interface PlacedTile {
  id: string;
  left: number;
  right: number;
  isDouble: boolean;
  playedBySeat: SeatIndex;
}

export interface RoundResult {
  reason: "domino" | "tranca";
  /** For 4-player team mode: 0 or 1. For 2/3-player individual mode: winning seat index. Null on tie. */
  winnerTeam: number | null;
  winnerSeat: SeatIndex | null;
  pointsAwarded: number;
  /** Total pips remaining per team (length 2) or per player (length 2 or 3). */
  teamPips: number[];
  remainingHands: Tile[][];
}

export interface EngineState {
  playerCount: PlayerCount;
  isTeamMode: boolean;
  roundNumber: number;
  phase: Exclude<GamePhase, "lobby">;
  scores: number[];
  targetScore: number;
  starterSeat: SeatIndex;
  currentTurn: SeatIndex;
  hands: Tile[][];
  boneyard: Tile[];
  board: PlacedTile[];
  leftEnd: number | null;
  rightEnd: number | null;
  consecutivePasses: number;
  lastRoundResult: RoundResult | null;
  winnerTeam: number | null;
}

export interface PublicPlayer {
  seat: SeatIndex;
  playerId: string;
  name: string;
  avatarUrl?: string;
  connected: boolean;
  ready: boolean;
  tileCount: number;
}

export interface ChatMessage {
  id: string;
  senderName: string;
  senderSeat: SeatIndex | null;
  text: string;
  timestamp: number;
  system?: boolean;
}

export interface AbandonedSeatInfo {
  seat: SeatIndex;
  team: TeamIndex;
  playerName: string;
  playerId: string;
}

export interface AbandonmentLossInfo {
  abandonedName: string;
  losingTeam: number;
}

export interface TournamentPlayer {
  playerId: string;
  name: string;
  avatarUrl?: string;
  teamId: string | null;
  partnerName: string | null;
  roomCode: string | null;
}

export interface TournamentStateView {
  myPlayerId: string;
  myTeamId: string | null;
  myPartnerName: string | null;
  availablePlayers: TournamentPlayer[];
  waitingTeamsCount: number;
}

export interface ClientRoomView {
  roomCode: string;
  mode: GameMode;
  playerCount: PlayerCount;
  isTeamMode: boolean;
  hostPlayerId: string;
  myPlayerId: string;
  mySeat: SeatIndex | null;
  myHand: Tile[];
  boneyardCount: number;
  phase: GamePhase;
  players: (PublicPlayer | null)[];
  roundNumber: number;
  scores: number[];
  targetScore: number;
  starterSeat: SeatIndex | null;
  currentTurn: SeatIndex | null;
  board: PlacedTile[];
  leftEnd: number | null;
  rightEnd: number | null;
  consecutivePasses: number;
  lastRoundResult: RoundResult | null;
  winnerTeam: number | null;
  abandonedSeat: AbandonedSeatInfo | null;
  abandonmentLoss: AbandonmentLossInfo | null;
  canDraw: boolean;
  canPass: boolean;
  playableSidesByTile: Record<string, BoardSide[]>;
  chat: ChatMessage[];
}
