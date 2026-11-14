import VietnamBasisNote from "./VietnamBasisNote.tsx";
import { AlertTriangle, Check, CheckCircle2, Copy, Plus, RotateCcw, Trash2, XCircle } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useParams } from "react-router-dom";

import { DISCIPLINE_LABELS } from "../data/modules.ts";
import { api, ApiError } from "../lib/api.ts";
import type { CalculatorConfig, Field, ResultView } from "../data/calculators.tsx";
import { getCalculator } from "../data/calculators.tsx";
import { Badge, Button, Field as FieldWrap, Input, Select, Spinner, Stat } from "./ui.tsx";

type Values = Record<string, unknown>;
type Errors = Record<string, string>;

// Ô số giữ nguyên chuỗi người dùng gõ (kể cả rỗng) để kiểm tra được; chỉ đổi sang số khi gửi đi.
function coerce(field: Field, raw: string): string | number {
  if (field.type === "select") {
    const match = field.options?.find((o) => String(o.value) === raw);
    return match ? match.value : raw;
  }
  return raw;
}

function initialValues(cfg: CalculatorConfig): Values {
  const v: Values = {};
  for (const f of cfg.fields) v[f.name] = f.default;
  if (cfg.rows) v[cfg.rows.name] = cfg.rows.default.map((r) => ({ ...r }));
  return v;
}

function parseNumber(raw: unknown): number {
  if (typeof raw === "number") return raw;
  const t = String(raw ?? "").trim().replace(",", ".");
  return t === "" ? NaN : Number(t);
}

/** Kiểm tra các ô số; khóa lỗi là `name` hoặc `rows.<chỉ số>.<name>`. */
function validate(cfg: CalculatorConfig, values: Values): Errors {
  const errs: Errors = {};
  const check = (f: Field, raw: unknown, key: string) => {
    if (f.type !== "number") return;
    if (!Number.isFinite(parseNumber(raw))) {
      errs[key] = String(raw ?? "").trim() === "" ? "Vui lòng nhập giá trị" : "Giá trị phải là một số hợp lệ";
    }
  };
  for (const f of cfg.fields) check(f, values[f.name], f.name);
  if (cfg.rows) {
    const rows = (values[cfg.rows.name] as Record<string, unknown>[]) ?? [];
    rows.forEach((r, i) => cfg.rows!.itemFields.forEach((f) => check(f, r[f.name], `rows.${i}.${f.name}`)));
  }
  return errs;
}

/** Đổi chuỗi số sang số thực trước khi gửi đến bộ máy tính toán. */
function normalize(cfg: CalculatorConfig, values: Values): Values {
  const out: Values = { ...values };
  for (const f of cfg.fields) if (f.type === "number") out[f.name] = parseNumber(values[f.name]);
  if (cfg.rows) {
    out[cfg.rows.name] = ((values[cfg.rows.name] as Record<string, unknown>[]) ?? []).map((r) => {
      const row = { ...r };
      for (const f of cfg.rows!.itemFields) if (f.type === "number") row[f.name] = parseNumber(r[f.name]);
      return row;
    });
  }
  return out;
}

const storageKey = (slug: string) => `mamepf:calc:${slug}:v1`;

/** Khôi phục giá trị đã nhập lần trước; bỏ qua dữ liệu không còn khớp cấu hình. */
function loadValues(cfg: CalculatorConfig): Values {
  const base = initialValues(cfg);
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(cfg.slug)) ?? "null") as Values | null;
    if (!saved || typeof saved !== "object") return base;
    const ok = (f: Field, v: unknown) =>
      (typeof v === "string" || typeof v === "number") &&
      (f.type !== "select" || !!f.options?.some((o) => String(o.value) === String(v)));
    for (const f of cfg.fields) if (ok(f, saved[f.name])) base[f.name] = saved[f.name] as string | number;
    const savedRows = cfg.rows ? saved[cfg.rows.name] : undefined;
    if (cfg.rows && Array.isArray(savedRows) && savedRows.length > 0) {
      base[cfg.rows.name] = (savedRows as Record<string, unknown>[]).map((r) => {
        const row: Record<string, unknown> = { ...cfg.rows!.default[0] };
        for (const f of cfg.rows!.itemFields) if (r && ok(f, r[f.name])) row[f.name] = r[f.name];
        return row;
      });
    }
  } catch {
    /* localStorage không dùng được: dùng giá trị mặc định */
  }
  return base;
}

function FieldInput({
  field,
  value,
  onChange,
  invalid,
}: {
  field: Field;
  value: unknown;
  onChange: (v: string | number) => void;
  invalid?: boolean;
}) {
  if (field.type === "select") {
    return (
      <Select value={String(value)} onChange={(e) => onChange(coerce(field, e.target.value))}>
        {field.options?.map((o) => (
          <option key={String(o.value)} value={String(o.value)}>{o.label}</option>
        ))}
      </Select>
    );
  }
  return (
    <Input
      type={field.type === "number" ? "number" : "text"}
      inputMode={field.type === "number" ? "decimal" : undefined}
      step={field.step ?? (field.type === "number" ? "any" : undefined)}
      aria-invalid={invalid || undefined}
      value={value as string | number}
      onChange={(e) => onChange(coerce(field, e.target.value))}
    />
  );
}

export default function CalculatorPage() {
  const { slug } = useParams();
  return <CalculatorForm key={slug} />;
}

function CalculatorForm() {
  const { slug } = useParams();
  const cfg = slug ? getCalculator(slug) : undefined;
  const [values, setValues] = useState<Values>(() => (cfg ? loadValues(cfg) : {}));
  const [result, setResult] = useState<ResultView | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [calcTick, setCalcTick] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [stale, setStale] = useState(false);
  const [copied, setCopied] = useState(false);
  const [undo, setUndo] = useState<Values | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const resultBodyRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // Lưu giá trị đang nhập để lần sau mở lại không phải nhập lại.
  useEffect(() => {
    if (!cfg) return;
    try {
      localStorage.setItem(storageKey(cfg.slug), JSON.stringify(values));
    } catch {
      /* bỏ qua */
    }
  }, [cfg, values]);

  useEffect(() => {
    if (!undo) return;
    const t = window.setTimeout(() => setUndo(null), 8000);
    return () => window.clearTimeout(t);
  }, [undo]);

  // Sau mỗi lần tính xong: cuộn tới kết quả nếu chưa nằm trong tầm nhìn, rồi chuyển focus vào đó
  // để trình đọc màn hình đọc kết quả.
  useEffect(() => {
    if (calcTick === 0) return;
    const el = resultRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight * 0.6) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }
    el.focus({ preventScroll: true });
  }, [calcTick]);

  const touch = useCallback(() => setStale(true), []);

  const rowsData = useMemo(
    () => (cfg?.rows ? ((values[cfg.rows.name] as Record<string, unknown>[]) ?? []) : []),
    [cfg, values],
  );

  if (!cfg) return <Navigate to="/modules" replace />;

  const clearError = (key: string) =>
    setErrors((e) => {
      if (!(key in e)) return e;
      const rest = { ...e };
      delete rest[key];
      return rest;
    });

  const setField = (name: string, v: string | number) => {
    touch();
    clearError(name);
    setValues((s) => ({ ...s, [name]: v }));
  };

  const setRow = (idx: number, name: string, v: string | number) => {
    touch();
    clearError(`rows.${idx}.${name}`);
    setValues((s) => {
      const rows = [...((s[cfg.rows!.name] as Record<string, unknown>[]) ?? [])];
      rows[idx] = { ...rows[idx], [name]: v };
      return { ...s, [cfg.rows!.name]: rows };
    });
  };

  const addRow = () => {
    touch();
    setValues((s) => ({
      ...s,
      [cfg.rows!.name]: [...((s[cfg.rows!.name] as Record<string, unknown>[]) ?? []), { ...cfg.rows!.default[0] }],
    }));
  };

  const removeRow = (idx: number) => {
    touch();
    setErrors({});
    setValues((s) => ({
      ...s,
      [cfg.rows!.name]: ((s[cfg.rows!.name] as Record<string, unknown>[]) ?? []).filter((_, i) => i !== idx),
    }));
  };

  const reset = () => {
    setUndo(values);
    setValues(initialValues(cfg));
    setResult(null);
    setError(null);
    setErrors({});
    setStale(false);
  };

  const restore = () => {
    if (undo) setValues(undo);
    setUndo(null);
  };

  async function copyResult() {
    const body = resultBodyRef.current?.innerText.trim();
    if (!body) return;
    const text = `${cfg!.name} — ${cfg!.standard}\n${body}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  async function calculate() {
    const errs = validate(cfg!, values);
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      setError(null);
      const first = Object.keys(errs)[0];
      const el = formRef.current?.querySelector<HTMLElement>(`[data-key="${first}"] input, [data-key="${first}"] select`);
      el?.focus();
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const clean = normalize(cfg!, values);
      const payload = cfg!.buildPayload ? cfg!.buildPayload(clean) : clean;
      const data = await api.post<Record<string, unknown>>(cfg!.endpoint, payload);
      setResult(cfg!.result(data));
      setStale(false);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Đã có lỗi xảy ra, vui lòng thử lại");
      setResult(null);
    } finally {
      setLoading(false);
      setCalcTick((n) => n + 1);
    }
  }

  return (
    <div className="container-page py-12">
      <header className="mb-8">
        <Badge tone="brand" className="mb-3">{cfg.icon} {DISCIPLINE_LABELS[cfg.discipline]}</Badge>
        <h1 className="text-3xl font-bold tracking-tight">{cfg.name}</h1>
        <p className="mt-2 max-w-2xl text-muted">{cfg.blurb}</p>
        <p className="mt-1 text-xs text-muted">{cfg.standard}</p>
      </header>
      <VietnamBasisNote region={values.region} />

      <div className={`grid gap-6 ${cfg.rows ? "" : "lg:grid-cols-[380px_1fr]"}`}>
        {/* Inputs — nhấn Enter ở bất kỳ ô nào để tính */}
        <form
          ref={formRef}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (!loading) void calculate();
          }}
          className="rounded-2xl border border-border bg-surface p-6"
        >
          <div className="mb-4 flex items-center justify-between gap-3">
            <span className="text-xs text-muted">Giá trị nhập được lưu trên thiết bị này.</span>
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-muted hover:bg-surface-2 hover:text-fg"
            >
              <RotateCcw size={13} /> Đặt lại
            </button>
          </div>
          {undo && (
            <div role="status" className="mb-4 flex items-center justify-between rounded-xl bg-surface-2 px-3 py-2 text-xs">
              <span>Đã đặt lại về mặc định.</span>
              <button type="button" onClick={restore} className="font-semibold text-brand hover:underline">Hoàn tác</button>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            {cfg.fields.map((f) => (
              <div
                key={f.name}
                data-key={f.name}
                className={f.type === "select" || f.name === "region" ? "sm:col-span-2" : ""}
              >
                <FieldWrap label={f.label} hint={f.hint} error={errors[f.name]}>
                  <FieldInput field={f} value={values[f.name]} invalid={!!errors[f.name]} onChange={(v) => setField(f.name, v)} />
                </FieldWrap>
              </div>
            ))}
          </div>

          {cfg.rows && (
            <div className="mt-6">
              <div className="mb-2 text-sm font-medium">{cfg.rows.label}</div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-muted">
                      {cfg.rows.itemFields.map((f) => (
                        <th key={f.name} className="px-1.5 pb-2 font-medium">{f.label}</th>
                      ))}
                      <th className="pb-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {rowsData.map((row, i) => (
                      <tr key={i}>
                        {cfg.rows!.itemFields.map((f) => {
                          const key = `rows.${i}.${f.name}`;
                          return (
                            <td key={f.name} data-key={key} className="px-1 py-1 align-top">
                              <FieldInput field={f} value={row[f.name]} invalid={!!errors[key]} onChange={(v) => setRow(i, f.name, v)} />
                              {errors[key] && <div role="alert" className="mt-1 text-xs font-medium text-danger">{errors[key]}</div>}
                            </td>
                          );
                        })}
                        <td className="px-1 py-1 align-top">
                          <button
                            type="button"
                            onClick={() => removeRow(i)}
                            aria-label="Xóa dòng"
                            className="grid h-11 w-9 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-danger"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Button type="button" variant="outline" size="sm" className="mt-3" onClick={addRow}>
                <Plus size={16} /> {cfg.rows.addLabel}
              </Button>
            </div>
          )}

          {/* Nút tính dính ở đáy màn hình khi form dài (điện thoại) */}
          <div className="sticky bottom-0 z-10 -mx-6 -mb-6 mt-6 rounded-b-2xl bg-surface/95 px-6 pb-6 pt-3 backdrop-blur">
            <Button type="submit" disabled={loading} size="lg" className="w-full">
              {loading ? <><Spinner /> Đang tính toán…</> : "Tính toán"}
            </Button>
          </div>
        </form>

        {/* Results */}
        <div ref={resultRef} tabIndex={-1} aria-label="Kết quả tính toán" className="scroll-mt-20 outline-none">
          <div aria-live="polite">
            {error && (
              <div role="alert" className="rounded-2xl border border-danger/40 bg-surface p-6">
                <div className="flex items-center gap-2 text-danger">
                  <XCircle size={18} /> <span className="font-semibold">{error}</span>
                </div>
                <Button type="button" variant="outline" size="sm" className="mt-4" disabled={loading} onClick={() => void calculate()}>
                  Thử lại
                </Button>
              </div>
            )}

            {!error && !result && (
              <div className="grid min-h-[240px] place-items-center rounded-2xl border border-border bg-surface p-10 text-center">
                <div>
                  <div className="text-4xl">{cfg.icon}</div>
                  <p className="mt-3 text-muted">Nhập thông số rồi nhấn <b>Tính toán</b>.</p>
                </div>
              </div>
            )}

            {result && (
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  {stale ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-warn/15 px-2.5 py-1 text-xs font-medium text-warn">
                      <AlertTriangle size={13} /> Thông số đã thay đổi — nhấn Tính toán để cập nhật
                    </span>
                  ) : (
                    <span />
                  )}
                  <Button type="button" variant="outline" size="sm" onClick={() => void copyResult()}>
                    {copied ? <><Check size={15} /> Đã sao chép</> : <><Copy size={15} /> Sao chép kết quả</>}
                  </Button>
                </div>
                <div ref={resultBodyRef} className={`transition-opacity ${stale ? "opacity-50" : ""}`}>
                  <ResultBlock view={result} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ResultBlock({ view }: { view: ResultView }) {
  return (
    <div className="grid gap-5">
      {view.headline && (
        <div className="rounded-2xl border border-border bg-surface p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-sm text-muted">{view.headline.label}</div>
              <div className="mt-0.5 text-4xl font-extrabold text-brand">
                {view.headline.value}
                {view.headline.unit && <span className="ml-1.5 text-xl font-medium text-muted">{view.headline.unit}</span>}
              </div>
            </div>
            {view.badge && (
              <Badge tone={view.badge.ok ? "success" : "danger"} className="text-sm">
                {view.badge.ok ? <CheckCircle2 size={14} /> : <XCircle size={14} />} {view.badge.text}
              </Badge>
            )}
          </div>
          {view.note && <p className="mt-3 text-xs text-muted">{view.note}</p>}
        </div>
      )}

      {view.stats && view.stats.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {view.stats.map((s, i) => (
            <Stat key={i} label={s.label} value={s.value} unit={s.unit} />
          ))}
        </div>
      )}

      {view.warnings && view.warnings.length > 0 && (
        <div className="rounded-2xl border border-warn/40 bg-surface p-5">
          <div className="mb-2 flex items-center gap-2 font-semibold text-warn">
            <AlertTriangle size={16} /> Ghi chú
          </div>
          <ul className="space-y-1.5 text-sm text-muted">
            {view.warnings.map((w, i) => (
              <li key={i}>{w.replace(/^⚠️\s*/, "")}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
