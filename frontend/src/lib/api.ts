// Typed client for MaMEPF calculations.
//
// The web dev server proxies /api to FastAPI. The offline Android build
// (VITE_OFFLINE=1) runs the same routes inside the app.

import { dispatchLocal } from "../engines/dispatch.ts";
import { CalcError } from "../engines/errors.ts";
import { OFFLINE } from "./offline.ts";

const BASE = (import.meta.env.VITE_API_BASE ?? "").replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function fromLocal<T>(value: unknown): T {
  return value as T;
}

function localError(error: unknown): never {
  if (error instanceof CalcError) throw new ApiError(error.message, error.status);
  throw error;
}

async function post<T>(path: string, body: unknown): Promise<T> {
  if (OFFLINE) {
    try {
      return fromLocal<T>(dispatchLocal("POST", path, body));
    } catch (error) {
      localError(error);
    }
  }
  let resp: Response;
  try {
    resp = await fetch(`${BASE}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Không kết nối được bộ máy tính toán. API đã chạy chưa?", 0);
  }
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const detail = (data && (data.detail || data.message)) || `Yêu cầu thất bại (${resp.status})`;
    throw new ApiError(typeof detail === "string" ? detail : JSON.stringify(detail), resp.status);
  }
  return data as T;
}

async function get<T>(path: string): Promise<T> {
  if (OFFLINE) {
    try {
      return fromLocal<T>(dispatchLocal("GET", path));
    } catch (error) {
      localError(error);
    }
  }
  const resp = await fetch(`${BASE}${path}`);
  if (!resp.ok) throw new ApiError(`Yêu cầu thất bại (${resp.status})`, resp.status);
  return (await resp.json()) as T;
}

async function del(path: string): Promise<void> {
  const resp = await fetch(`${BASE}${path}`, { method: "DELETE" });
  if (!resp.ok) throw new ApiError(`Yêu cầu thất bại (${resp.status})`, resp.status);
}

// POST that returns a binary file (CSV/Excel), triggering a browser download.
async function download(path: string, body: unknown, filename: string): Promise<void> {
  const resp = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!resp.ok) throw new ApiError(`Xuất tệp thất bại (${resp.status})`, resp.status);
  const blob = await resp.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const api = { post, get, del, download, base: BASE };

// ── Response shapes (subset of fields the UI uses) ───────────────────────────

export interface CableSizingResult {
  status: string;
  standard: string;
  authority: string;
  supply_voltage_v: number;
  design_current_ib_a: number;
  selected_size_mm2: number;
  cable_type_description: string;
  installation_method_description: string;
  tabulated_rating_it_a: number;
  ca_factor: number;
  cg_factor: number;
  derated_rating_iz_a: number;
  voltage_drop_pct: number;
  voltage_drop_limit_pct: number;
  voltage_drop_pass: boolean;
  protection_device_a: number;
  earth_conductor_mm2: number;
  overall_compliant: boolean;
  warnings: string[];
  calculation_summary: string;
}

export interface CoolingLoadResult {
  status: string;
  standard_reference: string;
  outdoor_db_c: number;
  indoor_db_c: number;
  total_cooling_kw: number;
  total_cooling_tr: number;
  cooling_w_per_m2: number;
  chiller_power_kw: number;
  supply_airflow_l_s: number;
  room_air_changes_per_hour: number;
  load_breakdown_w: Record<string, number>;
}
