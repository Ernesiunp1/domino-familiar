import type {
  BoardSide,
  EngineState,
  PlacedTile,
  PlayerCount,
  SeatIndex,
  TeamIndex,
  Tile,
} from "./types.js";

export const TARGET_SCORE = 100;

export function teamOfSeat(seat: SeatIndex): TeamIndex {
  return (seat % 2) as TeamIndex;
}

export function nextSeatRight(seat: SeatIndex, playerCount: PlayerCount = 4): SeatIndex {
  return ((seat + 1) % playerCount) as SeatIndex;
}

export function createFullSet(): Tile[] {
  const tiles: Tile[] = [];
  for (let a = 0; a <= 6; a++) {
    for (let b = a; b <= 6; b++) {
      tiles.push({ id: `${a}-${b}`, a, b });
    }
  }
  return tiles;
}

export function shuffleTiles(tiles: Tile[], rng: () => number = Math.random): Tile[] {
  const copy = [...tiles];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function dealHands(
  playerCount: PlayerCount = 4,
  rng: () => number = Math.random
): { hands: Tile[][]; boneyard: Tile[] } {
  const deck = shuffleTiles(createFullSet(), rng);
  const hands: Tile[][] = [];
  for (let i = 0; i < playerCount; i++) {
    hands.push(deck.slice(i * 7, (i + 1) * 7));
  }
  const boneyard = deck.slice(playerCount * 7);
  return { hands, boneyard };
}

export function sumHandPips(hand: Tile[]): number {
  return hand.reduce((sum, tile) => sum + tile.a + tile.b, 0);
}

export function findStarterSeatRound1(hands: Tile[][]): {
  starterSeat: SeatIndex;
  requiredTileId: string | null;
} {
  if (hands.length === 4) {
    // 4-player mode: double-6 holder starts and must play 6-6
    for (let s = 0; s < hands.length; s++) {
      if (hands[s].some((t) => t.id === "6-6")) {
        return {
          starterSeat: s as SeatIndex,
          requiredTileId: "6-6",
        };
      }
    }
  }

  // Fewer than 4 players (or fallback): seat with the highest tile starts, no forced tile
  let bestSeat: SeatIndex = 0;
  let bestScore = -1;
  for (let s = 0; s < hands.length; s++) {
    for (const tile of hands[s]) {
      const score = (tile.a + tile.b) * 10 + (tile.a === tile.b ? 1 : 0);
      if (score > bestScore) {
        bestScore = score;
        bestSeat = s as SeatIndex;
      }
    }
  }
  return { starterSeat: bestSeat, requiredTileId: null };
}

export function createNewMatch(
  playerCount: PlayerCount = 4,
  rng: () => number = Math.random
): EngineState {
  const { hands, boneyard } = dealHands(playerCount, rng);
  const { starterSeat } = findStarterSeatRound1(hands);
  const isTeamMode = playerCount === 4;
  const scores = isTeamMode ? [0, 0] : Array(playerCount).fill(0);

  return {
    playerCount,
    isTeamMode,
    roundNumber: 1,
    phase: "playing",
    scores,
    targetScore: TARGET_SCORE,
    starterSeat,
    currentTurn: starterSeat,
    hands,
    boneyard,
    board: [],
    leftEnd: null,
    rightEnd: null,
    consecutivePasses: 0,
    lastRoundResult: null,
    winnerTeam: null,
  };
}

export function startNextRound(
  state: EngineState,
  rng: () => number = Math.random
): EngineState {
  if (state.phase !== "round_end") {
    throw new Error("Solo se puede iniciar la siguiente mano al terminar una ronda.");
  }
  const { hands, boneyard } = dealHands(state.playerCount, rng);
  const starterSeat = nextSeatRight(state.starterSeat, state.playerCount);

  return {
    ...state,
    roundNumber: state.roundNumber + 1,
    phase: "playing",
    starterSeat,
    currentTurn: starterSeat,
    hands,
    boneyard,
    board: [],
    leftEnd: null,
    rightEnd: null,
    consecutivePasses: 0,
    lastRoundResult: null,
  };
}

export function getPlayableSides(state: EngineState, tile: Tile): BoardSide[] {
  if (state.board.length === 0) {
    if (state.roundNumber === 1 && state.playerCount === 4) {
      const hasDoubleSix = state.hands.some((h) => h.some((t) => t.id === "6-6"));
      if (hasDoubleSix && tile.id !== "6-6") {
        return [];
      }
    }
    return ["left"];
  }

  const sides: BoardSide[] = [];
  if (state.leftEnd !== null && (tile.a === state.leftEnd || tile.b === state.leftEnd)) {
    sides.push("left");
  }
  if (state.rightEnd !== null && (tile.a === state.rightEnd || tile.b === state.rightEnd)) {
    sides.push("right");
  }
  return sides;
}

export function getPlayableSidesForSeat(
  state: EngineState,
  seat: SeatIndex
): Record<string, BoardSide[]> {
  if (state.phase !== "playing" || state.currentTurn !== seat) {
    return {};
  }
  const result: Record<string, BoardSide[]> = {};
  for (const tile of state.hands[seat]) {
    const sides = getPlayableSides(state, tile);
    if (sides.length > 0) {
      result[tile.id] = sides;
    }
  }
  return result;
}

export function canSeatDraw(state: EngineState, seat: SeatIndex): boolean {
  if (state.phase !== "playing" || state.currentTurn !== seat) {
    return false;
  }
  if (state.boneyard.length === 0) {
    return false;
  }
  const playable = getPlayableSidesForSeat(state, seat);
  return Object.keys(playable).length === 0;
}

export function canSeatPass(state: EngineState, seat: SeatIndex): boolean {
  if (state.phase !== "playing" || state.currentTurn !== seat) {
    return false;
  }
  if (state.boneyard.length > 0) {
    return false;
  }
  const playable = getPlayableSidesForSeat(state, seat);
  return Object.keys(playable).length === 0;
}

function computeUnitPips(state: EngineState, hands: Tile[][]): number[] {
  if (state.isTeamMode) {
    return [
      sumHandPips(hands[0]) + sumHandPips(hands[2]),
      sumHandPips(hands[1]) + sumHandPips(hands[3]),
    ];
  }
  return hands.map((h) => sumHandPips(h));
}

function orientTileForSide(tile: Tile, targetEnd: number, side: BoardSide): PlacedTile {
  const isDouble = tile.a === tile.b;
  if (side === "left") {
    if (tile.b === targetEnd) {
      return { id: tile.id, left: tile.a, right: tile.b, isDouble, playedBySeat: 0 };
    }
    return { id: tile.id, left: tile.b, right: tile.a, isDouble, playedBySeat: 0 };
  }
  if (tile.a === targetEnd) {
    return { id: tile.id, left: tile.a, right: tile.b, isDouble, playedBySeat: 0 };
  }
  return { id: tile.id, left: tile.b, right: tile.a, isDouble, playedBySeat: 0 };
}

export function drawFromBoneyard(state: EngineState, seat: SeatIndex): EngineState {
  if (state.phase !== "playing") {
    throw new Error("La mano no está en curso.");
  }
  if (state.currentTurn !== seat) {
    throw new Error("No es tu turno.");
  }
  if (!canSeatDraw(state, seat)) {
    throw new Error("No puedes robar ficha del pozo ahora.");
  }

  const newBoneyard = [...state.boneyard];
  const drawn = newBoneyard.pop()!;
  const newHands = state.hands.map((h, idx) =>
    idx === seat ? [...h, drawn] : [...h]
  );

  return {
    ...state,
    hands: newHands,
    boneyard: newBoneyard,
  };
}

export function playTile(
  state: EngineState,
  seat: SeatIndex,
  tileId: string,
  side: BoardSide = "right"
): EngineState {
  if (state.phase !== "playing") {
    throw new Error("La mano no está en curso.");
  }
  if (state.currentTurn !== seat) {
    throw new Error("No es tu turno.");
  }

  const hand = state.hands[seat];
  const tileIndex = hand.findIndex((t) => t.id === tileId);
  if (tileIndex === -1) {
    throw new Error("No tienes esa ficha en tu mano.");
  }
  const tile = hand[tileIndex];
  const validSides = getPlayableSides(state, tile);
  if (validSides.length === 0) {
    if (state.roundNumber === 1 && state.board.length === 0) {
      throw new Error("En la primera mano debes salir con el doble 6.");
    }
    throw new Error("Esa ficha no encaja en ningún extremo.");
  }

  const chosenSide = validSides.includes(side) ? side : validSides[0];
  let newBoard: PlacedTile[];
  let newLeftEnd = state.leftEnd;
  let newRightEnd = state.rightEnd;

  if (state.board.length === 0) {
    newBoard = [
      {
        id: tile.id,
        left: tile.a,
        right: tile.b,
        isDouble: tile.a === tile.b,
        playedBySeat: seat,
      },
    ];
    newLeftEnd = tile.a;
    newRightEnd = tile.b;
  } else if (chosenSide === "left") {
    const placed = orientTileForSide(tile, state.leftEnd!, "left");
    placed.playedBySeat = seat;
    newBoard = [placed, ...state.board];
    newLeftEnd = placed.left;
  } else {
    const placed = orientTileForSide(tile, state.rightEnd!, "right");
    placed.playedBySeat = seat;
    newBoard = [...state.board, placed];
    newRightEnd = placed.right;
  }

  const newHands = state.hands.map((h) => [...h]);
  newHands[seat].splice(tileIndex, 1);

  if (newHands[seat].length === 0) {
    const winnerUnit = state.isTeamMode ? teamOfSeat(seat) : seat;
    const unitPips = computeUnitPips(state, newHands);
    const pointsAwarded = unitPips.reduce(
      (sum, pips, idx) => (idx === winnerUnit ? sum : sum + pips),
      0
    );

    const newScores = [...state.scores];
    newScores[winnerUnit] += pointsAwarded;
    const matchWon = newScores[winnerUnit] >= state.targetScore;

    return {
      ...state,
      hands: newHands,
      board: newBoard,
      leftEnd: newLeftEnd,
      rightEnd: newRightEnd,
      consecutivePasses: 0,
      scores: newScores,
      phase: matchWon ? "match_end" : "round_end",
      winnerTeam: matchWon ? winnerUnit : null,
      lastRoundResult: {
        reason: "domino",
        winnerTeam: winnerUnit,
        winnerSeat: seat,
        pointsAwarded,
        teamPips: unitPips,
        remainingHands: newHands,
      },
    };
  }

  return {
    ...state,
    hands: newHands,
    board: newBoard,
    leftEnd: newLeftEnd,
    rightEnd: newRightEnd,
    consecutivePasses: 0,
    currentTurn: nextSeatRight(seat, state.playerCount),
  };
}

export function passTurn(state: EngineState, seat: SeatIndex): EngineState {
  if (state.phase !== "playing") {
    throw new Error("La mano no está en curso.");
  }
  if (state.currentTurn !== seat) {
    throw new Error("No es tu turno.");
  }
  if (state.boneyard.length > 0) {
    throw new Error("Debes tomar fichas del pozo antes de pasar.");
  }
  if (!canSeatPass(state, seat)) {
    throw new Error("Tienes al menos una ficha válida para jugar.");
  }

  const newPasses = state.consecutivePasses + 1;
  if (newPasses >= state.playerCount) {
    const unitPips = computeUnitPips(state, state.hands);
    const minPips = Math.min(...unitPips);
    const winners = unitPips
      .map((p, idx) => ({ p, idx }))
      .filter((x) => x.p === minPips);

    if (winners.length > 1) {
      return {
        ...state,
        consecutivePasses: newPasses,
        phase: "round_end",
        lastRoundResult: {
          reason: "tranca",
          winnerTeam: null,
          winnerSeat: null,
          pointsAwarded: 0,
          teamPips: unitPips,
          remainingHands: state.hands,
        },
      };
    }

    const winnerUnit = winners[0].idx;
    const pointsAwarded = unitPips.reduce(
      (sum, pips, idx) => (idx === winnerUnit ? sum : sum + pips),
      0
    );
    const newScores = [...state.scores];
    newScores[winnerUnit] += pointsAwarded;
    const matchWon = newScores[winnerUnit] >= state.targetScore;

    return {
      ...state,
      consecutivePasses: newPasses,
      scores: newScores,
      phase: matchWon ? "match_end" : "round_end",
      winnerTeam: matchWon ? winnerUnit : null,
      lastRoundResult: {
        reason: "tranca",
        winnerTeam: winnerUnit,
        winnerSeat: state.isTeamMode ? null : (winnerUnit as SeatIndex),
        pointsAwarded,
        teamPips: unitPips,
        remainingHands: state.hands,
      },
    };
  }

  return {
    ...state,
    consecutivePasses: newPasses,
    currentTurn: nextSeatRight(seat, state.playerCount),
  };
}
