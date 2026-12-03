import VietnamBasisNote from "../../components/VietnamBasisNote.tsx";
import { XCircle } from "lucide-react";
import { useState } from "react";

import FavoriteButton from "../../components/FavoriteButton.tsx";
import { Badge, Button, Card, Field, Input, Select, Spinner, Stat } from "../../components/ui.tsx";
import { VIETNAM_CLIMATE_LOCATIONS } from "../../data/vietnamClimate.ts";
import { api, ApiError, type CoolingLoadResult } from "../../lib/api.ts";
import { REGIONS } from "../../lib/regions.ts";

const DEFAULTS = {
  region: "vietnam",
  location: "hanoi",
  zone_name: "Văn phòng mở",
  floor_area_m2: 200,
  glass_area_m2: 40,
  glass_orientation: "W",
  occupancy: 20,
  equipment_w_m2: 20,
  lighting_w_m2: 10,
  cop: 3.0,
};

const ORIENTATIONS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

const LOAD_LABELS: Record<string, string> = {
  solar: "Bức xạ mặt trời",
  fabric: "Vỏ công trình",
  ventilation: "Thông gió",
  people: "Người",
  lighting: "Chiếu sáng",
  equipment: "Thiết bị",
};

const ORIENTATION_LABELS: Record<string, string> = {
  N: "Bắc", NE: "Đông Bắc", E: "Đông", SE: "Đông Nam",
  S: "Nam", SW: "Tây Nam", W: "Tây", NW: "Tây Bắc",
};

export default function CoolingLoad() {
  const [form, setForm] = useState({ ...DEFAULTS });
  const [result, setResult] = useState<CoolingLoadResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (k: string, v: string | number) => setForm((f) => ({ ...f, [k]: v }));
  const num = (k: string, v: string) => set(k, v === "" ? 0 : Number(v));

  async function calculate() {
    setLoading(true);
    setError(null);
    try {
      const r = await api.post<CoolingLoadResult>("/api/mechanical/cooling-load", form);
      setResult(r);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Đã có lỗi xảy ra");
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container-page py-12">
      <header className="mb-8">
        <div className="mb-3 flex items-center justify-between gap-3">
          <Badge tone="brand">❄️ Cơ khí (HVAC)</Badge>
          <FavoriteButton path="/calc/cooling-load" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight">Tải lạnh</h1>
        <p className="mt-2 max-w-2xl text-muted">
          Tải lạnh theo phương pháp cân bằng nhiệt rút gọn, gồm bức xạ mặt trời, vỏ công trình, nguồn nhiệt trong nhà và thông gió (ASHRAE / CIBSE).
        </p>
      </header>
      <VietnamBasisNote region={form.region} />

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <Card className="h-fit p-6">
          <div className="grid gap-4">
            <Field label="Khu vực">
              <Select value={form.region} onChange={(e) => set("region", e.target.value)}>
                {REGIONS.map((r) => <option key={r.code} value={r.code}>{r.shortVi}</option>)}
              </Select>
            </Field>
            {form.region === "vietnam" && (
              <Field label="Tỉnh / Thành phố (QCVN 02:2022/BXD)">
                <Select value={form.location} onChange={(e) => set("location", e.target.value)}>
                  {Object.values(VIETNAM_CLIMATE_LOCATIONS).map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name} ({loc.summerDbC}°C / {loc.summerWbC}°C WB)
                    </option>
                  ))}
                </Select>
              </Field>
            )}
            <Field label="Tên khu vực">
              <Input value={form.zone_name} onChange={(e) => set("zone_name", e.target.value)} />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Diện tích sàn S (m²)">
                <Input type="number" value={form.floor_area_m2} onChange={(e) => num("floor_area_m2", e.target.value)} />
              </Field>
              <Field label="Diện tích kính S (m²)">
                <Input type="number" value={form.glass_area_m2} onChange={(e) => num("glass_area_m2", e.target.value)} />
              </Field>
            </div>
            <Field label="Hướng kính">
              <Select value={form.glass_orientation} onChange={(e) => set("glass_orientation", e.target.value)}>
                {ORIENTATIONS.map((o) => <option key={o} value={o}>{ORIENTATION_LABELS[o]} ({o})</option>)}
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Số người N">
                <Input type="number" value={form.occupancy} onChange={(e) => num("occupancy", e.target.value)} />
              </Field>
              <Field label="COP chiller">
                <Input type="number" step="0.1" value={form.cop} onChange={(e) => num("cop", e.target.value)} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Thiết bị (W/m²)">
                <Input type="number" value={form.equipment_w_m2} onChange={(e) => num("equipment_w_m2", e.target.value)} />
              </Field>
              <Field label="Chiếu sáng (W/m²)">
                <Input type="number" value={form.lighting_w_m2} onChange={(e) => num("lighting_w_m2", e.target.value)} />
              </Field>
            </div>
            <Button onClick={calculate} disabled={loading} size="lg" className="mt-1">
              {loading ? <><Spinner /> Đang tính toán…</> : "Tính toán"}
            </Button>
          </div>
        </Card>

        <div>
          {error && (
            <Card className="border-danger/40 p-6">
              <div className="flex items-center gap-2 text-danger">
                <XCircle size={18} /> <span className="font-semibold">{error}</span>
              </div>
            </Card>
          )}

          {!error && !result && (
            <Card className="grid min-h-[300px] place-items-center p-10 text-center">
              <div>
                <div className="text-4xl">❄️</div>
                <p className="mt-3 text-muted">Nhập thông số rồi nhấn <b>Tính toán</b>.</p>
              </div>
            </Card>
          )}

          {result && (
            <div className="grid gap-5">
              <Card className="p-6">
                <div className="text-sm text-muted">Tổng tải lạnh</div>
                <div className="text-4xl font-extrabold text-brand">
                  {result.total_cooling_kw} <span className="text-2xl text-muted">kW</span>
                </div>
                <div className="mt-1 text-sm text-muted">
                  {result.total_cooling_tr} TR · {result.cooling_w_per_m2} W/m² · {result.standard_reference}
                </div>
              </Card>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Stat label="Ngoài trời / Trong nhà" value={`${result.outdoor_db_c} / ${result.indoor_db_c}`} unit="°C" />
                <Stat label="Công suất chiller P" value={result.chiller_power_kw} unit="kW" />
                <Stat label="Gió cấp Q" value={result.supply_airflow_l_s} unit="L/s" />
                <Stat label="Số lần trao đổi gió n" value={result.room_air_changes_per_hour} unit="ACH" />
                <Stat label="Tải lạnh Q" value={result.total_cooling_tr} unit="TR" />
                <Stat label="Mật độ tải q" value={result.cooling_w_per_m2} unit="W/m²" />
              </div>

              <Card className="p-6">
                <h3 className="mb-4 font-semibold">Phân tích tải</h3>
                <div className="space-y-2">
                  {Object.entries(result.load_breakdown_w).map(([k, v]) => {
                    const total = Object.values(result.load_breakdown_w).reduce((a, b) => a + Math.max(b, 0), 0) || 1;
                    const pct = Math.max(0, (v / total) * 100);
                    return (
                      <div key={k}>
                        <div className="mb-1 flex justify-between text-sm">
                          <span className="text-muted">{LOAD_LABELS[k] ?? k.replace(/_/g, " ")}</span>
                          <span className="font-medium">{Math.round(v)} W</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-surface-2">
                          <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
