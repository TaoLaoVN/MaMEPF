import { ArrowUpRight } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { Badge, Card } from "../components/ui.tsx";
import { DISCIPLINE_LABELS, DISCIPLINE_META, DISCIPLINES, MODULES } from "../data/modules.ts";
import { OFFLINE } from "../lib/offline.ts";

export default function Modules() {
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
                {live ? (
                  <Badge tone="success">{OFFLINE ? "Có sẵn" : "Trực tuyến"} {!OFFLINE && <ArrowUpRight size={12} />}</Badge>
                ) : (
                  <Badge>API</Badge>
                )}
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
