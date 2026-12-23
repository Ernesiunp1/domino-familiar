import React from "react";
import { AlertTriangle, Info } from "lucide-react";

interface AlertCardModalProps {
  title: string;
  message: string;
  variant?: "warning" | "info";
  onClose: () => void;
}

export const AlertCardModal: React.FC<AlertCardModalProps> = ({
  title,
  message,
  variant = "info",
  onClose,
}) => {
  const isWarning = variant === "warning";

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-sm bg-[#0d3326] border rounded-2xl p-5 shadow-2xl space-y-4 ${
          isWarning ? "border-amber-400/60" : "border-emerald-500/50"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col items-center text-center space-y-2">
          <div
            className={`inline-flex items-center justify-center w-12 h-12 rounded-full ${
              isWarning
                ? "bg-amber-400/20 text-amber-300"
                : "bg-emerald-400/20 text-emerald-300"
            }`}
          >
            {isWarning ? (
              <AlertTriangle className="w-6 h-6" />
            ) : (
              <Info className="w-6 h-6" />
            )}
          </div>
          <h3 className="text-lg font-extrabold text-white">{title}</h3>
          <p className="text-sm text-emerald-100/90 leading-relaxed">{message}</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className={`w-full py-3 rounded-xl font-extrabold text-sm text-slate-950 shadow-lg active:scale-[0.98] transition ${
            isWarning
              ? "bg-amber-400 hover:bg-amber-300"
              : "bg-emerald-500 hover:bg-emerald-400"
          }`}
        >
          Entendido
        </button>
      </div>
    </div>
  );
};
