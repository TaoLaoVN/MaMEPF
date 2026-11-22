import { ArrowUpRight, ChevronRight, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { Badge, Card } from "../components/ui.tsx";
import { DISCIPLINE_ICONS } from "../data/disciplineIcons.ts";
import { DISCIPLINE_LABELS, DISCIPLINE_META, DISCIPLINES, MODULES } from "../data/modules.ts";
import { OFFLINE } from "../lib/offline.ts";

export default function Modules() {
  return OFFLINE ? <AndroidModules /> : <WebModules />;
}

function WebModules() {
  const modules = OFFLINE ? MODULES.filter((m) => m.discipline !== "Reports") : MODULES;
  const disciplines = OFFLINE ? DISCIPLINES.filter((d) => d !== "Reports") : DISCIPLINES;
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedFilter = searchParams.get("discipline");
  const initialFilter = disciplines.find((d) => d === requestedFilter) ?? "All";
  const [filter, setFilter] = useState<string>(initialFilter);

  useEffect(() => setFilter(initialFilter), [initialFilter]);

  const shown = filter === "All" ? modules : modules.filter((m) => m.discipline === filter);

  function selectFilter(discipline: string) {
    setFilter(discipline);
    if (OFFLINE) {
      setSearchParams(discipline === "All" ? {} : { discipline });
    }
  }

  return (
    <div className={OFFLINE ? "container-page py-7 md:py-14" : "container-page py-14"}>
      <header className={OFFLINE ? "mb-6 max-w-2xl md:mb-8" : "mb-8 max-w-2xl"}>
        <h1 className={OFFLINE ? "text-2xl font-bold tracking-tight sm:text-3xl md:text-4xl" : "text-3xl font-bold tracking-tight sm:text-4xl"}>Các công cụ tính toán</h1>
        <p className={OFFLINE ? "mt-2 text-sm text-muted md:mt-3 md:text-base" : "mt-3 text-muted"}>
          Máy tính có dẫn chiếu tiêu chuẩn cho điện, HVAC, nước và PCCC, bao gồm cả tính chọn tiết diện cáp theo điện Việt Nam.
        </p>
      </header>

      <div className={OFFLINE ? "mb-5 flex flex-nowrap gap-2 overflow-x-auto pb-2" : "mb-6 flex flex-wrap gap-2"}>
        {["All", ...disciplines].map((d) => (
          <button
            key={d}
            onClick={() => selectFilter(d)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${OFFLINE ? "min-h-11 shrink-0" : ""} ${
              filter === d ? "bg-brand text-brand-fg" : "border border-border bg-surface text-muted hover:text-fg"
            }`}
          >
            {d === "All" ? "Tất cả" : `${DISCIPLINE_META[d].icon} ${DISCIPLINE_LABELS[d]}`}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((m) => {
          const live = Boolean(m.path);
          const inner = (
            <Card
              className={`flex h-full flex-col ${OFFLINE ? "p-4" : "p-5"} transition ${
                live ? "hover:-translate-y-0.5 hover:shadow-glow cursor-pointer" : "opacity-80"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-2xl">{DISCIPLINE_META[m.discipline].icon}</span>
                <div className="flex items-center gap-1.5">
                  {m.tcvn && <Badge tone="warn" className="font-bold">TCVN</Badge>}
                  {live ? (
                    <Badge tone="success">{OFFLINE ? "Có sẵn" : "Trực tuyến"} {!OFFLINE && <ArrowUpRight size={12} />}</Badge>
                  ) : (
                    <Badge>API</Badge>
                  )}
                </div>
              </div>
              <h3 className="mt-3 font-bold">{m.nameVi}</h3>
              <p className="mt-1 text-sm text-muted">{m.standard}</p>
              <div className="mt-auto pt-3 text-xs text-muted">{DISCIPLINE_LABELS[m.discipline]}</div>
            </Card>
          );
          return live ? (
            <Link key={m.id} to={m.path!}>
              {inner}
            </Link>
          ) : (
            <div key={m.id}>{inner}</div>
          );
        })}
      </div>
    </div>
  );
}

function AndroidModules() {
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const requested = searchParams.get("discipline");
  const discipline = DISCIPLINES.find((d) => d === requested && d !== "Reports");
  const q = query.trim().toLowerCase();

  const items = MODULES.filter(
    (m) =>
      m.path &&
      m.discipline !== "Reports" &&
      (!discipline || m.discipline === discipline) &&
      (!q || `${m.nameVi} ${m.name} ${m.standard}`.toLowerCase().includes(q)),
  );
  const groups = (discipline ? [discipline] : DISCIPLINES.filter((d) => d !== "Reports")).map((d) => ({
    discipline: d,
    items: items.filter((m) => m.discipline === d),
  }));
  const HeaderIcon = discipline ? DISCIPLINE_ICONS[discipline] : Search;

  return (
    <div className="container-page py-4">
      <div className="mb-3 flex items-center gap-2">
        <HeaderIcon size={20} className="text-brand" />
        <h1 className="text-lg font-bold">{discipline ? DISCIPLINE_LABELS[discipline] : "Tất cả công cụ"}</h1>
        <span className="text-sm text-muted">· {items.length} công cụ</span>
      </div>

      <label className="relative mb-3 block">
        <span className="sr-only">Tìm công cụ</span>
        <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm công cụ…"
          className="min-h-11 w-full rounded-xl border border-border bg-surface pl-10 pr-3 text-sm"
        />
      </label>

      {items.length === 0 && <p className="py-8 text-center text-sm text-muted">Không tìm thấy công cụ phù hợp.</p>}

      {groups.map((g) =>
        g.items.length === 0 ? null : (
          <section key={g.discipline} className="mb-4">
            {!discipline && (
              <h2 className="mb-1 mt-2 text-xs font-semibold uppercase tracking-wide text-muted">{DISCIPLINE_LABELS[g.discipline]}</h2>
            )}
            <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
              {g.items.map((m) => {
                const Icon = DISCIPLINE_ICONS[m.discipline];
                return (
                  <li key={m.id}>
                    <Link to={m.path!} className="flex min-h-[4.25rem] items-center gap-3 px-3 py-2 active:bg-surface-2">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                        <Icon size={20} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold">{m.nameVi}</span>
                          {m.tcvn && <Badge tone="brand">TCVN</Badge>}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-muted">{m.standard}</span>
                      </span>
                      <ChevronRight size={18} className="shrink-0 text-muted" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ),
      )}
    </div>
  );
}
