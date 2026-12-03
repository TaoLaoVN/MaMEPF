import InstallationMethod from "../../components/InstallationMethod.tsx";
import { electricalInstallationMethods } from "../../engines/electrical.ts";
import VietnamBasisNote from "../../components/VietnamBasisNote.tsx";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { useState } from "react";

import FavoriteButton from "../../components/FavoriteButton.tsx";
import { Badge, Button, Card, Field, Input, Select, Spinner, Stat } from "../../components/ui.tsx";
import { api, ApiError, type CableSizingResult } from "../../lib/api.ts";
import { CABLE_TYPES, REGIONS } from "../../lib/regions.ts";

const DEFAULTS = {
  region: "vietnam",
  load_kw: 45,
  power_factor: 0.85,
  phases: 3,
  cable_type: "XLPE_CU",
  installation_method: "C",
  cable_length_m: 80,
  ambient_temp_c: 40,
  num_grouped_circuits: 1,
  circuit_type: "power",
};

export default function CableSizing() {
  const [form, setForm] = useState({ ...DEFAULTS });
  const [result, setResult] = useState<CableSizingResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (k: string, v: string | number) => {
    setResult(null);
    setForm(f => {
      const next = { ...f, [k]: v };
      const methods = electricalInstallationMethods(next.region, next.cable_type);
      if (!methods.some(m => m.value === next.installation_method)) next.installation_method = methods.find(m => m.value === "C")?.value ?? methods[0]?.value ?? "C";
      return next;
    });
  };
  const num = (k: string, v: string) => set(k, v === "" ? 0 : Number(v));

  async function calculate() {
    setLoading(true);
    setError(null);
    try {
      const r = await api.post<CableSizingResult>("/api/electrical/cable-sizing", {
        ...form,
        phases: Number(form.phases),
      });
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
          <Badge tone="brand">⚡ Điện</Badge>
          <FavoriteButton path="/calc/cable-sizing" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight">Tính chọn tiết diện cáp</h1>
        <p className="mt-2 max-w-2xl text-muted">
          Dòng tải lâu dài, hệ số giảm định mức, sụt áp và thiết bị bảo vệ theo BS 7671 / IEC 60364 / IS 3961 / AS 3008.
        </p>
      </header>
      <VietnamBasisNote region={form.region} />

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        {/* Inputs */}
        <Card className="h-fit p-6">
          <div className="grid gap-4">
            <Field label="Khu vực">
              <Select value={form.region} onChange={(e) => set("region", e.target.value)}>
                {REGIONS.map((r) => (
                  <option key={r.code} value={r.code}>{r.shortVi} — {r.standard}</option>
                ))}
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Tải P (kW)">
                <Input type="number" value={form.load_kw} onChange={(e) => num("load_kw", e.target.value)} />
              </Field>
              <Field label="Hệ số công suất cosφ">
                <Input type="number" step="0.01" value={form.power_factor} onChange={(e) => num("power_factor", e.target.value)} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Số pha">
                <Select value={form.phases} onChange={(e) => num("phases", e.target.value)}>
                  <option value={3}>3 pha</option>
                  <option value={1}>1 pha</option>
                </Select>
              </Field>
              <Field label="Chiều dài L (m)">
                <Input type="number" value={form.cable_length_m} onChange={(e) => num("cable_length_m", e.target.value)} />
              </Field>
            </div>
            <Field label="Loại cáp">
              <Select value={form.cable_type} onChange={(e) => set("cable_type", e.target.value)}>
                {CABLE_TYPES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </Select>
            </Field>
            <InstallationMethod value={form.installation_method} onChange={value => set("installation_method", value)} options={electricalInstallationMethods(form.region, form.cable_type)} />
            <div className="grid grid-cols-2 gap-4">
              <Field label="Nhiệt độ môi trường θa (°C)">
                <Input type="number" value={form.ambient_temp_c} onChange={(e) => num("ambient_temp_c", e.target.value)} />
              </Field>
              <Field label="Số mạch xếp chung">
                <Input type="number" value={form.num_grouped_circuits} onChange={(e) => num("num_grouped_circuits", e.target.value)} />
              </Field>
            </div>
            <Field label="Loại mạch">
              <Select value={form.circuit_type} onChange={(e) => set("circuit_type", e.target.value)}>
                <option value="power">Động lực</option>
                <option value="lighting">Chiếu sáng</option>
              </Select>
            </Field>
            <Button onClick={calculate} disabled={loading} size="lg" className="mt-1">
              {loading ? <><Spinner /> Đang tính toán…</> : "Tính toán"}
            </Button>
          </div>
        </Card>

        {/* Results */}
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
                <div className="text-4xl">⚡</div>
                <p className="mt-3 text-muted">Nhập thông số rồi nhấn <b>Tính toán</b> để chọn tiết diện cáp.</p>
              </div>
            </Card>
          )}

          {result && (
            <div className="grid gap-5">
              <Card className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm text-muted">Cáp khuyến nghị</div>
                    <div className="text-4xl font-extrabold text-brand">{result.selected_size_mm2} mm²</div>
                    <div className="mt-1 text-sm text-muted">{result.cable_type_description}</div>
                  </div>
                  <Badge tone={result.overall_compliant ? "success" : "danger"} className="text-sm">
                    {result.overall_compliant ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                    {result.overall_compliant ? "Tuân thủ" : "Không tuân thủ"}
                  </Badge>
                </div>
                <p className="mt-3 text-xs text-muted">{result.standard} · {result.authority}</p>
              </Card>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Stat label="Dòng thiết kế Ib" value={result.design_current_ib_a} unit="A" />
                <Stat label="Dòng định mức đã giảm Iz" value={result.derated_rating_iz_a} unit="A" />
                <Stat label="Điện áp nguồn U" value={result.supply_voltage_v} unit="V" />
                <Stat label="Ca × Cg" value={`${result.ca_factor} × ${result.cg_factor}`} />
                <Stat
                  label="Sụt áp ΔU"
                  value={<span className={result.voltage_drop_pass ? "text-success" : "text-danger"}>{result.voltage_drop_pct}%</span>}
                  unit={`/ ${result.voltage_drop_limit_pct}%`}
                />
                <Stat label="Thiết bị bảo vệ In" value={result.protection_device_a} unit="A" />
              </div>

              {result.warnings.length > 0 && (
                <Card className="border-warn/40 p-5">
                  <div className="mb-2 flex items-center gap-2 font-semibold text-warn">
                    <AlertTriangle size={16} /> Cảnh báo
                  </div>
                  <ul className="space-y-1.5 text-sm text-muted">
                    {result.warnings.map((w, i) => (
                      <li key={i}>{w.replace(/^⚠️\s*/, "")}</li>
                    ))}
                  </ul>
                </Card>
              )}

              <details className="rounded-2xl border border-border bg-surface p-5">
                <summary className="cursor-pointer text-sm font-semibold">Trang tính chi tiết</summary>
                <pre className="mt-3 overflow-x-auto whitespace-pre-wrap font-mono text-xs text-muted">
                  {result.calculation_summary}
                </pre>
              </details>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
