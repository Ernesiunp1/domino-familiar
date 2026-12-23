import React from "react";

interface DominoTileProps {
  first: number;
  second: number;
  orientation?: "vertical" | "horizontal";
  size?: "xs" | "sm" | "md" | "lg";
  playable?: boolean;
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}

const PIP_POSITIONS: Record<number, number[]> = {
  0: [],
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function PipFace({ value, dotSize }: { value: number; dotSize: string }) {
  const active = PIP_POSITIONS[value] ?? [];
  return (
    <div className="grid grid-cols-3 grid-rows-3 place-items-center w-full h-full p-[3px]">
      {Array.from({ length: 9 }).map((_, idx) => (
        <span
          key={idx}
          className={`rounded-full ${dotSize} ${
            active.includes(idx)
              ? value === 6
                ? "bg-rose-700"
                : value === 0
                  ? "bg-transparent"
                  : "bg-slate-900"
              : "bg-transparent"
          }`}
        />
      ))}
    </div>
  );
}

export const DominoTile: React.FC<DominoTileProps> = ({
  first,
  second,
  orientation = "vertical",
  size = "md",
  playable = false,
  selected = false,
  disabled = false,
  onClick,
}) => {
  const isHorizontal = orientation === "horizontal";

  const sizeMap = {
    xs: {
      vert: "w-7 h-13",
      horiz: "w-13 h-7",
      dot: "w-1 h-1",
    },
    sm: {
      vert: "w-9 h-16",
      horiz: "w-16 h-9",
      dot: "w-1.5 h-1.5",
    },
    md: {
      vert: "w-12 h-22 sm:w-14 sm:h-26",
      horiz: "w-22 h-12 sm:w-26 sm:h-14",
      dot: "w-2 h-2 sm:w-2.5 sm:h-2.5",
    },
    lg: {
      vert: "w-14 h-26",
      horiz: "w-26 h-14",
      dot: "w-2.5 h-2.5",
    },
  }[size];

  const dimensions = isHorizontal ? sizeMap.horiz : sizeMap.vert;

  return (
    <button
      type="button"
      disabled={disabled || !onClick}
      onClick={onClick}
      aria-label={`Ficha ${first} con ${second}`}
      className={`relative flex ${
        isHorizontal ? "flex-row" : "flex-col"
      } ${dimensions} rounded-lg bg-gradient-to-br from-[#fffdf7] to-[#efe7d6] border transition-all duration-150 select-none shrink-0 ${
        selected
          ? "border-amber-400 ring-3 ring-amber-400/70 -translate-y-2 shadow-xl shadow-amber-500/20"
          : playable
            ? "border-emerald-400 ring-2 ring-emerald-400/60 -translate-y-1 shadow-lg shadow-emerald-950/50 active:scale-95 cursor-pointer"
            : disabled
              ? "border-stone-400/60 opacity-55 shadow-md cursor-default"
              : "border-stone-300 shadow-md cursor-default"
      }`}
    >
      <div className="flex-1 flex items-center justify-center w-full h-full">
        <PipFace value={first} dotSize={sizeMap.dot} />
      </div>
      <div
        className={
          isHorizontal
            ? "w-[1.5px] h-[76%] self-center bg-stone-400/70 rounded-full"
            : "h-[1.5px] w-[76%] self-center bg-stone-400/70 rounded-full"
        }
      />
      <div className="flex-1 flex items-center justify-center w-full h-full">
        <PipFace value={second} dotSize={sizeMap.dot} />
      </div>
    </button>
  );
};
