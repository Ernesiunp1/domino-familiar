import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  canSeatDraw,
  canSeatPass,
  createFullSet,
  createNewMatch,
  drawFromBoneyard,
  findStarterSeatRound1,
  getPlayableSides,
  passTurn,
  playTile,
  startNextRound,
} from "./engine.ts";
import type { EngineState, Tile } from "./types.js";

function t(a: number, b: number): Tile {
  const min = Math.min(a, b);
  const max = Math.max(a, b);
  return { id: `${min}-${max}`, a: min, b: max };
}

describe("Dominoes Engine", () => {
  it("deals 28 unique tiles (7 per player) and starts round 1 with double-6 holder", () => {
    const full = createFullSet();
    assert.equal(full.length, 28);

    const state = createNewMatch(4);
    assert.equal(state.roundNumber, 1);
    assert.equal(state.boneyard.length, 0);
    assert.equal(state.hands[0].length, 7);
    assert.equal(state.hands[1].length, 7);
    assert.equal(state.hands[2].length, 7);
    assert.equal(state.hands[3].length, 7);

    const starterHand = state.hands[state.starterSeat];
    assert.ok(starterHand.some((tile) => tile.id === "6-6"));
    assert.equal(state.currentTurn, state.starterSeat);
  });

  it("enforces playing 6-6 on the very first move of round 1 when present", () => {
    const state = createNewMatch(4);
    const nonDoubleSix = state.hands[state.starterSeat].find((tile) => tile.id !== "6-6")!;
    assert.throws(() => playTile(state, state.starterSeat, nonDoubleSix.id, "left"));

    const after = playTile(state, state.starterSeat, "6-6", "left");
    assert.equal(after.board.length, 1);
    assert.equal(after.leftEnd, 6);
    assert.equal(after.rightEnd, 6);
    assert.equal(after.currentTurn, (state.starterSeat + 1) % 4);
  });

  it("rotates starter seat to the right on subsequent rounds", () => {
    const state: EngineState = {
      playerCount: 4,
      isTeamMode: true,
      roundNumber: 1,
      phase: "round_end",
      scores: [20, 0],
      targetScore: 100,
      starterSeat: 2,
      currentTurn: 2,
      hands: [[], [], [], []],
      boneyard: [],
      board: [],
      leftEnd: null,
      rightEnd: null,
      consecutivePasses: 0,
      lastRoundResult: null,
      winnerTeam: null,
    };

    const round2 = startNextRound(state);
    assert.equal(round2.roundNumber, 2);
    assert.equal(round2.starterSeat, 3);
    assert.equal(round2.currentTurn, 3);

    const round3 = startNextRound({ ...round2, phase: "round_end" });
    assert.equal(round3.starterSeat, 0);
  });

  it("awards opposing team pips on domino win and ends match at 100 points", () => {
    const state: EngineState = {
      playerCount: 4,
      isTeamMode: true,
      roundNumber: 2,
      phase: "playing",
      scores: [85, 40],
      targetScore: 100,
      starterSeat: 0,
      currentTurn: 0,
      hands: [
        [t(1, 2)],
        [t(5, 6), t(4, 4)],
        [t(0, 1)],
        [t(3, 3)],
      ],
      boneyard: [],
      board: [{ id: "1-4", left: 1, right: 4, isDouble: false, playedBySeat: 3 }],
      leftEnd: 1,
      rightEnd: 4,
      consecutivePasses: 0,
      lastRoundResult: null,
      winnerTeam: null,
    };

    const next = playTile(state, 0, "1-2", "left");
    assert.equal(next.phase, "match_end");
    assert.equal(next.winnerTeam, 0);
    assert.equal(next.scores[0], 110);
    assert.equal(next.lastRoundResult?.pointsAwarded, 25);
  });

  it("handles tranca with lower pip team winning opposing team pips", () => {
    const state: EngineState = {
      playerCount: 4,
      isTeamMode: true,
      roundNumber: 2,
      phase: "playing",
      scores: [10, 10],
      targetScore: 100,
      starterSeat: 0,
      currentTurn: 0,
      hands: [
        [t(0, 1)],
        [t(4, 5)],
        [t(0, 2)],
        [t(5, 6)],
      ],
      boneyard: [],
      board: [{ id: "3-3", left: 3, right: 3, isDouble: true, playedBySeat: 0 }],
      leftEnd: 3,
      rightEnd: 3,
      consecutivePasses: 0,
      lastRoundResult: null,
      winnerTeam: null,
    };

    assert.equal(canSeatPass(state, 0), true);
    let s = passTurn(state, 0);
    s = passTurn(s, 1);
    s = passTurn(s, 2);
    s = passTurn(s, 3);

    assert.equal(s.phase, "round_end");
    assert.equal(s.lastRoundResult?.reason, "tranca");
    assert.equal(s.lastRoundResult?.winnerTeam, 0);
    assert.equal(s.lastRoundResult?.pointsAwarded, 20);
    assert.equal(s.scores[0], 30);
    assert.equal(s.scores[1], 10);
  });

  it("handles tranca tie with 0 points for both teams and rotates starter on next round", () => {
    const state: EngineState = {
      playerCount: 4,
      isTeamMode: true,
      roundNumber: 2,
      phase: "playing",
      scores: [35, 40],
      targetScore: 100,
      starterSeat: 1,
      currentTurn: 1,
      hands: [
        [t(0, 5)],
        [t(1, 4)],
        [t(1, 4)],
        [t(0, 5)],
      ],
      boneyard: [],
      board: [{ id: "6-6", left: 6, right: 6, isDouble: true, playedBySeat: 1 }],
      leftEnd: 6,
      rightEnd: 6,
      consecutivePasses: 0,
      lastRoundResult: null,
      winnerTeam: null,
    };

    let s = passTurn(state, 1);
    s = passTurn(s, 2);
    s = passTurn(s, 3);
    s = passTurn(s, 0);

    assert.equal(s.phase, "round_end");
    assert.equal(s.lastRoundResult?.reason, "tranca");
    assert.equal(s.lastRoundResult?.winnerTeam, null);
    assert.equal(s.lastRoundResult?.pointsAwarded, 0);
    assert.deepEqual(s.scores, [35, 40]);

    const nextRound = startNextRound(s);
    assert.equal(nextRound.starterSeat, 2);
  });

  it("supports 2-player and 3-player boneyard drawing before passing", () => {
    const twoP = createNewMatch(2);
    assert.equal(twoP.hands.length, 2);
    assert.equal(twoP.boneyard.length, 14);
    assert.equal(twoP.isTeamMode, false);

    const threeP = createNewMatch(3);
    assert.equal(threeP.hands.length, 3);
    assert.equal(threeP.boneyard.length, 7);
    assert.equal(threeP.isTeamMode, false);

    // Force a state where player 0 has no playable tile and boneyard has 1 tile
    const state: EngineState = {
      playerCount: 2,
      isTeamMode: false,
      roundNumber: 2,
      phase: "playing",
      scores: [0, 0],
      targetScore: 100,
      starterSeat: 0,
      currentTurn: 0,
      hands: [[t(0, 1)], [t(4, 5)]],
      boneyard: [t(2, 6)],
      board: [{ id: "2-3", left: 2, right: 3, isDouble: false, playedBySeat: 1 }],
      leftEnd: 2,
      rightEnd: 3,
      consecutivePasses: 0,
      lastRoundResult: null,
      winnerTeam: null,
    };

    assert.equal(canSeatDraw(state, 0), true);
    assert.equal(canSeatPass(state, 0), false);
    assert.throws(() => passTurn(state, 0));

    const afterDraw = drawFromBoneyard(state, 0);
    assert.equal(afterDraw.hands[0].length, 2);
    assert.equal(afterDraw.boneyard.length, 0);
    assert.equal(afterDraw.currentTurn, 0);

    const afterPlay = playTile(afterDraw, 0, "2-6", "left");
    assert.equal(afterPlay.leftEnd, 6);
    assert.equal(afterPlay.currentTurn, 1);
  });

  it("in <4 player games, starter has the highest tile and can play any tile first", () => {
    const { starterSeat, requiredTileId } = findStarterSeatRound1([
      [t(0, 1), t(4, 5)],
      [t(6, 5), t(1, 2)],
    ]);
    assert.equal(starterSeat, 1);
    assert.equal(requiredTileId, null);

    const state: EngineState = {
      playerCount: 2,
      isTeamMode: false,
      roundNumber: 1,
      phase: "playing",
      scores: [0, 0],
      targetScore: 100,
      starterSeat: 1,
      currentTurn: 1,
      hands: [
        [t(0, 1), t(4, 5)],
        [t(6, 6), t(1, 2)],
      ],
      boneyard: [],
      board: [],
      leftEnd: null,
      rightEnd: null,
      consecutivePasses: 0,
      lastRoundResult: null,
      winnerTeam: null,
    };

    // Even if starter holds 6-6 in 2-player mode, they can start with any tile (e.g. 1-2)
    assert.deepEqual(getPlayableSides(state, t(1, 2)), ["left"]);
    const after = playTile(state, 1, "1-2", "left");
    assert.equal(after.board.length, 1);
    assert.equal(after.currentTurn, 0);
  });
});
