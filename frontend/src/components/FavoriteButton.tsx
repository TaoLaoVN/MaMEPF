import { Star } from "lucide-react";

import { toggleFavorite, useFavorites } from "../lib/favorites.ts";

/** Ngôi sao ghim một công cụ lên trang chủ hoặc bỏ ghim. */
export default function FavoriteButton({ path, className = "" }: { path: string; className?: string }) {
  const on = useFavorites().includes(path);
  const label = on ? "Bỏ khỏi công cụ ưa thích" : "Thêm vào công cụ ưa thích";
  return (
    <button
      type="button"
      onClick={() => toggleFavorite(path)}
      aria-pressed={on}
      aria-label={label}
      title={label}
      className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl transition hover:bg-surface-2 ${on ? "text-warn" : "text-muted"} ${className}`}
    >
      <Star size={20} fill={on ? "currentColor" : "none"} />
    </button>
  );
}
