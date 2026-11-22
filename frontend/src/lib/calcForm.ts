import type { CalculatorConfig, Field } from "../data/calculators.tsx";

export type Values = Record<string, unknown>;
export type Errors = Record<string, string>;

// Ô số giữ nguyên chuỗi người dùng gõ (kể cả rỗng) để kiểm tra được; chỉ đổi sang số khi gửi đi.
export function coerce(field: Field, raw: string): string | number {
  if (field.type === "select") {
    const match = field.options?.find((o) => String(o.value) === raw);
    return match ? match.value : raw;
  }
  return raw;
}

export function initialValues(cfg: CalculatorConfig): Values {
  const v: Values = {};
  for (const f of cfg.fields) v[f.name] = f.default;
  if (cfg.rows) v[cfg.rows.name] = cfg.rows.default.map((r) => ({ ...r }));
  return v;
}

export function parseNumber(raw: unknown): number {
  if (typeof raw === "number") return raw;
  const t = String(raw ?? "").trim().replace(",", ".");
  return t === "" ? NaN : Number(t);
}

/** Kiểm tra các ô số; khóa lỗi là `name` hoặc `rows.<chỉ số>.<name>`. */
export function validate(cfg: CalculatorConfig, values: Values): Errors {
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
export function normalize(cfg: CalculatorConfig, values: Values): Values {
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

export const storageKey = (slug: string) => `mamepf:calc:${slug}:v1`;

/** Khôi phục giá trị đã nhập lần trước; bỏ qua dữ liệu không còn khớp cấu hình. */
export function loadValues(cfg: CalculatorConfig): Values {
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
