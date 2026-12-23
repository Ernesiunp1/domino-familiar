import React, { useEffect, useRef, useState } from "react";
import { Send, X } from "lucide-react";
import type { ChatMessage } from "../types";

interface ChatDrawerProps {
  open: boolean;
  onClose: () => void;
  messages: ChatMessage[];
  myPlayerName: string;
  onSend: (text: string) => void;
}

const QUICK_PHRASES = [
  "¡Buena jugada! 👏",
  "¡Paso! 😅",
  "¡Trancado! 🔒",
  "¡Vamos equipo! 💪",
  "😂",
  "🔥",
];

export const ChatDrawer: React.FC<ChatDrawerProps> = ({
  open,
  onClose,
  messages,
  onSend,
}) => {
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [open, messages.length]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text.trim());
    setText("");
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/55 backdrop-blur-xs sm:items-end sm:p-4">
      <div className="flex flex-col w-full sm:w-96 h-[75vh] sm:h-[520px] bg-[#0d3326] border-t sm:border border-emerald-700/50 rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 bg-[#09241b] border-b border-emerald-800/60">
          <h3 className="font-semibold text-emerald-100">Chat de la mesa</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-emerald-300 hover:bg-emerald-800/40"
            aria-label="Cerrar chat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {messages.length === 0 && (
            <p className="text-center text-sm text-emerald-300/60 mt-8">
              Aún no hay mensajes. ¡Saluda a la familia!
            </p>
          )}
          {messages.map((msg) =>
            msg.system ? (
              <div
                key={msg.id}
                className="text-center text-xs text-emerald-300/80 bg-emerald-950/50 rounded-full py-1 px-3 mx-auto w-fit max-w-full"
              >
                {msg.text}
              </div>
            ) : (
              <div
                key={msg.id}
                className="bg-emerald-950/70 border border-emerald-800/40 rounded-xl px-3 py-2"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold text-amber-300">
                    {msg.senderName}
                  </span>
                  <span className="text-[10px] text-emerald-400/60">
                    {new Date(msg.timestamp).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <p className="text-sm text-white break-words mt-0.5">{msg.text}</p>
              </div>
            )
          )}
          <div ref={endRef} />
        </div>

        <div className="px-3 py-2 flex gap-1.5 overflow-x-auto border-t border-emerald-800/40 bg-[#0a291f]">
          {QUICK_PHRASES.map((phrase) => (
            <button
              key={phrase}
              type="button"
              onClick={() => onSend(phrase)}
              className="shrink-0 text-xs px-2.5 py-1.5 rounded-full bg-emerald-800/60 hover:bg-emerald-700/70 text-emerald-100 active:scale-95 transition"
            >
              {phrase}
            </button>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 p-3 bg-[#09241b] border-t border-emerald-800/60"
        >
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={240}
            placeholder="Escribe un mensaje..."
            className="flex-1 bg-emerald-950/80 border border-emerald-700/60 rounded-xl px-3 py-2.5 text-sm text-white placeholder:text-emerald-400/50 focus:outline-none focus:ring-2 focus:ring-emerald-400"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            className="p-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-semibold transition active:scale-95"
            aria-label="Enviar mensaje"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
};
