import { Link } from "react-router-dom";

import { DISCIPLINE_ICONS } from "../data/disciplineIcons.ts";
import { DISCIPLINE_LABELS, type ModuleDef } from "../data/modules.ts";
import FavoriteButton from "./FavoriteButton.tsx";
import { Badge } from "./ui.tsx";

/** Danh sách công cụ dạng hàng: chạm hàng để mở, chạm ngôi sao để ghim. */
export default function ToolList({ items, showDiscipline = false }: { items: ModuleDef[]; showDiscipline?: boolean }) {
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
      {items.map((m) => {
        const Icon = DISCIPLINE_ICONS[m.discipline];
        return (
          <li key={m.id} className="flex items-center pr-1">
            <Link to={m.path!} className="flex min-h-[4.25rem] min-w-0 flex-1 items-center gap-3 py-2 pl-3 pr-1 active:bg-surface-2">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                <Icon size={20} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate text-sm font-semibold">{m.nameVi}</span>
                  {m.tcvn && <Badge tone="brand">TCVN</Badge>}
                </span>
                <span className="mt-0.5 block truncate text-xs text-muted">
                  {showDiscipline ? `${DISCIPLINE_LABELS[m.discipline]} · ${m.standard}` : m.standard}
                </span>
              </span>
            </Link>
            <FavoriteButton path={m.path!} />
          </li>
        );
      })}
    </ul>
  );
}
