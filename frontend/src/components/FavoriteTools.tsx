import { Star } from "lucide-react";

import { MODULES, type ModuleDef } from "../data/modules.ts";
import { useFavorites } from "../lib/favorites.ts";
import ToolList from "./ToolList.tsx";

/** Mục "Công cụ ưa thích" trên trang chủ. */
export default function FavoriteTools() {
  const pinned = useFavorites()
    .map((path) => MODULES.find((m) => m.path === path))
    .filter((m): m is ModuleDef => Boolean(m));

  return (
    <section aria-labelledby="home-favorites-title">
      <h2 id="home-favorites-title" className="mb-2 text-lg font-bold">
        Công cụ ưa thích
      </h2>
      {pinned.length > 0 ? (
        <ToolList items={pinned} showDiscipline />
      ) : (
        <p className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 text-sm text-muted">
          <Star size={20} className="shrink-0 text-warn" />
          Chạm ngôi sao cạnh một công cụ để ghim lên đây.
        </p>
      )}
    </section>
  );
}
