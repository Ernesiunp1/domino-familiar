import React, { useEffect, useMemo, useRef, useState } from "react";
import type { PlacedTile } from "../types";
import { DominoTile } from "./DominoTile";

interface DominoBoardProps {
  board: PlacedTile[];
  leftEnd: number | null;
  rightEnd: number | null;
}

type Direction = "right" | "left" | "up" | "down";

interface PositionedTile {
  key: string;
  x: number;
  y: number;
  width: number;
  height: number;
  orientation: "horizontal" | "vertical";
  first: number;
  second: number;
}

// Matches DominoTile size="xs": w-13 (52px) x h-7 (28px)
const TILE_LONG = 52;
const TILE_SHORT = 28;
const TILE_GAP = 2;
const TURN_TILES_COUNT = 2;

function getTileDimensions(
  tile: PlacedTile,
  dir: Direction
): { width: number; height: number; orientation: "horizontal" | "vertical" } {
  const isHorizDir = dir === "right" || dir === "left";
  if (isHorizDir) {
    return tile.isDouble
      ? { width: TILE_SHORT, height: TILE_LONG, orientation: "vertical" }
      : { width: TILE_LONG, height: TILE_SHORT, orientation: "horizontal" };
  }
  // Vertical run (up/down): non-doubles are vertical; doubles are horizontal
  return tile.isDouble
    ? { width: TILE_LONG, height: TILE_SHORT, orientation: "horizontal" }
    : { width: TILE_SHORT, height: TILE_LONG, orientation: "vertical" };
}

function layoutDominoSnake(
  board: PlacedTile[],
  anchorIndex: number,
  containerWidth: number
): { items: PositionedTile[]; width: number; height: number } {
  if (board.length === 0) {
    return { items: [], width: 0, height: 0 };
  }

  const safeWidth = Math.max(240, containerWidth);
  const halfLimit = safeWidth / 2 - 14;
  const minXLimit = -halfLimit;
  const maxXLimit = halfLimit;

  const positioned: PositionedTile[] = [];
  const anchor = board[anchorIndex];
  const anchorDims = getTileDimensions(anchor, "right");

  const anchorLeft = -anchorDims.width / 2;
  const anchorRight = anchorDims.width / 2;
  const anchorTop = -anchorDims.height / 2;
  const anchorBottom = anchorDims.height / 2;

  positioned.push({
    key: `${anchor.id}-${anchorIndex}`,
    x: anchorLeft,
    y: anchorTop,
    width: anchorDims.width,
    height: anchorDims.height,
    orientation: anchorDims.orientation,
    first: anchor.left,
    second: anchor.right,
  });

  // Walk rightward from anchorIndex + 1 .. board.length - 1
  {
    let dir: Direction = "right";
    let turnRemaining = 0;
    let nextHorizAfterTurn: "left" | "right" = "left";
    let edgeX = anchorRight;
    let edgeY = 0; // centerline for horiz; bottom/top edge for vert
    let prevLeft = anchorLeft;
    let prevRight = anchorRight;
    let prevTop = anchorTop;
    let prevBottom = anchorBottom;

    for (let i = anchorIndex + 1; i < board.length; i++) {
      const tile = board[i];

      if (dir === "right") {
        const dims = getTileDimensions(tile, "right");
        if (edgeX + TILE_GAP + dims.width > maxXLimit) {
          // Turn down for 2 tiles, then go left
          dir = "down";
          turnRemaining = TURN_TILES_COUNT;
          nextHorizAfterTurn = "left";
          const vDims = getTileDimensions(tile, "down");
          const x = prevRight - vDims.width;
          const y = prevBottom + TILE_GAP;
          positioned.push({
            key: `${tile.id}-${i}`,
            x,
            y,
            width: vDims.width,
            height: vDims.height,
            orientation: vDims.orientation,
            first: tile.left,
            second: tile.right,
          });
          prevLeft = x;
          prevRight = x + vDims.width;
          prevTop = y;
          prevBottom = y + vDims.height;
          edgeX = prevLeft;
          edgeY = prevBottom;
          turnRemaining--;
          continue;
        }

        const x = edgeX + TILE_GAP;
        const y = edgeY - dims.height / 2;
        positioned.push({
          key: `${tile.id}-${i}`,
          x,
          y,
          width: dims.width,
          height: dims.height,
          orientation: dims.orientation,
          first: tile.left,
          second: tile.right,
        });
        prevLeft = x;
        prevRight = x + dims.width;
        prevTop = y;
        prevBottom = y + dims.height;
        edgeX = prevRight;
      } else if (dir === "left") {
        const dims = getTileDimensions(tile, "left");
        if (edgeX - TILE_GAP - dims.width < minXLimit) {
          // Turn down for 2 tiles, then go right
          dir = "down";
          turnRemaining = TURN_TILES_COUNT;
          nextHorizAfterTurn = "right";
          const vDims = getTileDimensions(tile, "down");
          const x = prevLeft;
          const y = prevBottom + TILE_GAP;
          positioned.push({
            key: `${tile.id}-${i}`,
            x,
            y,
            width: vDims.width,
            height: vDims.height,
            orientation: vDims.orientation,
            first: tile.left,
            second: tile.right,
          });
          prevLeft = x;
          prevRight = x + vDims.width;
          prevTop = y;
          prevBottom = y + vDims.height;
          edgeX = prevRight;
          edgeY = prevBottom;
          turnRemaining--;
          continue;
        }

        const x = edgeX - TILE_GAP - dims.width;
        const y = edgeY - dims.height / 2;
        positioned.push({
          key: `${tile.id}-${i}`,
          x,
          y,
          width: dims.width,
          height: dims.height,
          orientation: dims.orientation,
          first: tile.right,
          second: tile.left,
        });
        prevLeft = x;
        prevRight = x + dims.width;
        prevTop = y;
        prevBottom = y + dims.height;
        edgeX = prevLeft;
      } else if (dir === "down") {
        if (turnRemaining > 0) {
          const vDims = getTileDimensions(tile, "down");
          const x =
            nextHorizAfterTurn === "left"
              ? prevRight - vDims.width
              : prevLeft;
          const y = prevBottom + TILE_GAP;
          positioned.push({
            key: `${tile.id}-${i}`,
            x,
            y,
            width: vDims.width,
            height: vDims.height,
            orientation: vDims.orientation,
            first: tile.left,
            second: tile.right,
          });
          prevLeft = x;
          prevRight = x + vDims.width;
          prevTop = y;
          prevBottom = y + vDims.height;
          turnRemaining--;

          if (turnRemaining === 0) {
            dir = nextHorizAfterTurn;
            edgeX = nextHorizAfterTurn === "left" ? prevLeft : prevRight;
            edgeY = prevBottom - TILE_SHORT / 2;
          }
        }
      }
    }
  }

  // Walk leftward from anchorIndex - 1 .. 0
  {
    let dir: Direction = "left";
    let turnRemaining = 0;
    let nextHorizAfterTurn: "left" | "right" = "right";
    let edgeX = anchorLeft;
    let edgeY = 0;
    let prevLeft = anchorLeft;
    let prevRight = anchorRight;
    let prevTop = anchorTop;

    for (let i = anchorIndex - 1; i >= 0; i--) {
      const tile = board[i];

      if (dir === "left") {
        const dims = getTileDimensions(tile, "left");
        if (edgeX - TILE_GAP - dims.width < minXLimit) {
          // Turn up for 2 tiles, then go right
          dir = "up";
          turnRemaining = TURN_TILES_COUNT;
          nextHorizAfterTurn = "right";
          const vDims = getTileDimensions(tile, "up");
          const x = prevLeft;
          const y = prevTop - TILE_GAP - vDims.height;
          positioned.push({
            key: `${tile.id}-${i}`,
            x,
            y,
            width: vDims.width,
            height: vDims.height,
            orientation: vDims.orientation,
            first: tile.left,
            second: tile.right,
          });
          prevLeft = x;
          prevRight = x + vDims.width;
          prevTop = y;
          edgeX = prevRight;
          edgeY = prevTop;
          turnRemaining--;
          continue;
        }

        const x = edgeX - TILE_GAP - dims.width;
        const y = edgeY - dims.height / 2;
        positioned.push({
          key: `${tile.id}-${i}`,
          x,
          y,
          width: dims.width,
          height: dims.height,
          orientation: dims.orientation,
          first: tile.left,
          second: tile.right,
        });
        prevLeft = x;
        prevRight = x + dims.width;
        prevTop = y;
        edgeX = prevLeft;
      } else if (dir === "right") {
        const dims = getTileDimensions(tile, "right");
        if (edgeX + TILE_GAP + dims.width > maxXLimit) {
          // Turn up for 2 tiles, then go left
          dir = "up";
          turnRemaining = TURN_TILES_COUNT;
          nextHorizAfterTurn = "left";
          const vDims = getTileDimensions(tile, "up");
          const x = prevRight - vDims.width;
          const y = prevTop - TILE_GAP - vDims.height;
          positioned.push({
            key: `${tile.id}-${i}`,
            x,
            y,
            width: vDims.width,
            height: vDims.height,
            orientation: vDims.orientation,
            first: tile.left,
            second: tile.right,
          });
          prevLeft = x;
          prevRight = x + vDims.width;
          prevTop = y;
          edgeX = prevLeft;
          edgeY = prevTop;
          turnRemaining--;
          continue;
        }

        const x = edgeX + TILE_GAP;
        const y = edgeY - dims.height / 2;
        positioned.push({
          key: `${tile.id}-${i}`,
          x,
          y,
          width: dims.width,
          height: dims.height,
          orientation: dims.orientation,
          first: tile.right,
          second: tile.left,
        });
        prevLeft = x;
        prevRight = x + dims.width;
        prevTop = y;
        edgeX = prevRight;
      } else if (dir === "up") {
        if (turnRemaining > 0) {
          const vDims = getTileDimensions(tile, "up");
          const x =
            nextHorizAfterTurn === "right"
              ? prevLeft
              : prevRight - vDims.width;
          const y = prevTop - TILE_GAP - vDims.height;
          positioned.push({
            key: `${tile.id}-${i}`,
            x,
            y,
            width: vDims.width,
            height: vDims.height,
            orientation: vDims.orientation,
            first: tile.left,
            second: tile.right,
          });
          prevLeft = x;
          prevRight = x + vDims.width;
          prevTop = y;
          turnRemaining--;

          if (turnRemaining === 0) {
            dir = nextHorizAfterTurn;
            edgeX = nextHorizAfterTurn === "right" ? prevRight : prevLeft;
            edgeY = prevTop + TILE_SHORT / 2;
          }
        }
      }
    }
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const item of positioned) {
    minX = Math.min(minX, item.x);
    maxX = Math.max(maxX, item.x + item.width);
    minY = Math.min(minY, item.y);
    maxY = Math.max(maxY, item.y + item.height);
  }

  const shifted = positioned.map((item) => ({
    ...item,
    x: item.x - minX,
    y: item.y - minY,
  }));

  return {
    items: shifted,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
  };
}

export const DominoBoard: React.FC<DominoBoardProps> = ({
  board,
  leftEnd,
  rightEnd,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const anchorIdRef = useRef<string | null>(null);
  const [containerWidth, setContainerWidth] = useState(340);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      if (el.clientWidth > 0) {
        setContainerWidth(el.clientWidth - 24); // minus horizontal padding
      }
    };
    update();

    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  if (board.length === 0) {
    anchorIdRef.current = null;
  } else if (board.length === 1) {
    anchorIdRef.current = board[0].id;
  } else if (!anchorIdRef.current || !board.some((t) => t.id === anchorIdRef.current)) {
    anchorIdRef.current = board[Math.floor(board.length / 2)].id;
  }

  const anchorIndex = useMemo(() => {
    if (board.length === 0) return 0;
    const idx = board.findIndex((t) => t.id === anchorIdRef.current);
    return idx >= 0 ? idx : Math.floor(board.length / 2);
  }, [board]);

  const layout = useMemo(
    () => layoutDominoSnake(board, anchorIndex, containerWidth),
    [board, anchorIndex, containerWidth]
  );

  return (
    <div className="w-full max-w-3xl flex flex-col items-center gap-2">
      {/* Ends indicator */}
      <div className="flex items-center justify-between w-full max-w-md text-xs px-2">
        <span className="px-2.5 py-1 rounded-full bg-emerald-950/80 border border-emerald-700/50 text-emerald-200">
          Extremo Izq:{" "}
          <strong className="text-amber-300 text-sm">{leftEnd}</strong>
        </span>
        <span className="text-[11px] text-emerald-300/60">
          {board.length} fichas en mesa
        </span>
        <span className="px-2.5 py-1 rounded-full bg-emerald-950/80 border border-emerald-700/50 text-emerald-200">
          Extremo Der:{" "}
          <strong className="text-amber-300 text-sm">{rightEnd}</strong>
        </span>
      </div>

      {/* Natural snake / spiral board */}
      <div
        ref={containerRef}
        className="w-full bg-[#09241b]/65 border border-emerald-800/40 rounded-2xl p-3 flex items-center justify-center overflow-auto"
      >
        <div
          className="relative shrink-0"
          style={{ width: layout.width, height: layout.height }}
        >
          {layout.items.map((item) => (
            <div
              key={item.key}
              className="absolute"
              style={{ left: item.x, top: item.y }}
            >
              <DominoTile
                first={item.first}
                second={item.second}
                orientation={item.orientation}
                size="xs"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
