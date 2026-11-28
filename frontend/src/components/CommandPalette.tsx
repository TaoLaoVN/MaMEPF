import { Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MODULES, type ModuleDef } from "../data/modules.ts";

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export default function CommandPalette({ isOpen, onClose }: Props) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery("");
    }
  }, [isOpen]);

  // Handle keyboard shortcut global Ctrl+K or /
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        if (isOpen) onClose();
      } else if (e.key === "Escape" && isOpen) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const filtered = MODULES.filter((m) => {
    if (!m.path) return false;
    const q = query.toLowerCase().trim();
    if (!q) return true;
    return (
      m.nameVi.toLowerCase().includes(q) ||
      m.name.toLowerCase().includes(q) ||
      m.standard.toLowerCase().includes(q) ||
      m.discipline.toLowerCase().includes(q)
    );
  });

  function handleSelect(m: ModuleDef) {
    if (m.path) {
      navigate(m.path);
      onClose();
    }
  }

  const DISCIPLINE_COLORS: Record<string, string> = {
    Electrical: "bg-amber-500/10 text-amber-600 border-amber-500/30",
    Mechanical: "bg-cyan-500/10 text-cyan-600 border-cyan-500/30",
    Plumbing: "bg-blue-500/10 text-blue-600 border-blue-500/30",
    Fire: "bg-rose-500/10 text-rose-600 border-rose-500/30",
    Solar: "bg-orange-500/10 text-orange-600 border-orange-500/30",
    Reports: "bg-purple-500/10 text-purple-600 border-purple-500/30",
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 pt-16 backdrop-blur-sm sm:pt-24"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl rounded-2xl border border-border bg-surface shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 border-b border-border px-4 py-3.5">
          <Search size={20} className="text-muted" />
          <input
            ref={inputRef}
            type="text"
            className="flex-1 bg-transparent text-base outline-none placeholder:text-muted"
            placeholder="Tìm kiếm công cụ MEP (ví dụ: cáp, sụt áp, tải lạnh, bơm, sprinkler...)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <kbd className="hidden rounded bg-surface-2 px-2 py-0.5 text-[10px] font-semibold text-muted sm:inline-block">
            ESC
          </kbd>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-muted hover:bg-surface-2 hover:text-foreground"
          >
            <X size={18} />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-[60vh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted">
              Không tìm thấy công cụ tính toán nào phù hợp với "{query}".
            </div>
          ) : (
            <div className="space-y-1">
              {filtered.map((m) => (
                <button
                  key={m.id}
                  onClick={() => handleSelect(m)}
                  className="flex w-full items-center justify-between rounded-xl p-3 text-left transition hover:bg-surface-2"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex rounded-lg border px-2 py-0.5 text-xs font-semibold ${
                        DISCIPLINE_COLORS[m.discipline] ?? "bg-surface-2"
                      }`}
                    >
                      {m.discipline}
                    </span>
                    <div>
                      <p className="font-semibold text-foreground">{m.nameVi}</p>
                      <p className="text-xs text-muted">{m.name}</p>
                    </div>
                  </div>
                  <div className="text-right text-xs text-muted">
                    <span>{m.standard}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="flex items-center justify-between border-t border-border bg-surface-2/40 px-4 py-2.5 text-xs text-muted">
          <span>Dùng phím ↑ ↓ để duyệt</span>
          <span>Bấm <strong>Enter</strong> để chọn</span>
        </div>
      </div>
    </div>
  );
}
