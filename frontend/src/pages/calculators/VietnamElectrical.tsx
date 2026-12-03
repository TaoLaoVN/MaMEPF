import InstallationMethod from "../../components/InstallationMethod.tsx";
import CalculationReportModal from "../../components/CalculationReportModal.tsx";
import SingleLineDiagram from "../../components/SingleLineDiagram.tsx";
import { CADIVI_XLPE_CU_SPECS, getRecommendedCommercialBreaker } from "../../data/commercialDevices.ts";
import { AlertTriangle, ArrowRight, CheckCircle2, CircleHelp, FileText, Info, Layers, XCircle } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

import FavoriteButton from "../../components/FavoriteButton.tsx";
import { Badge, Button, Card, Field, Input, Select, Spinner, Stat } from "../../components/ui.tsx";
import { api, ApiError } from "../../lib/api.ts";
import type { VietnamCatalog, VietnamResult } from "../../lib/vietnam.ts";

const DEFAULTS = {
  load_kw: "15", phases: "3", voltage_v: "380", power_factor: "0.85", demand_factor: "1",
  cable_type: "XLPE_CU", installation_method: "C", cable_length_m: "30", ambient_temp_c: "30",
  num_grouped_circuits: "1", circuit_type: "power", upstream_voltage_drop_pct: "0",
  max_voltage_drop_pct: "", resistivity_ohm_mm2_m: "", reactance_ohm_km: "0.08",
  breaker_rating_a: "", breaker_i2_factor: "", fault_current_ka: "", breaking_capacity_ka: "",
  protection_trip_time_s: "", third_harmonic_pct: "", parallel_runs: "1",
  earthing_system: "", circuit_role: "final", fault_loop_zs_ohm: "", protection_ia_a: "",
  rcd_idn_ma: "", earth_resistance_ra_ohm: "", pe_size_mm2: "",
};
type Form = typeof DEFAULTS;
const OPTIONAL = new Set(["max_voltage_drop_pct", "resistivity_ohm_mm2_m", "breaker_rating_a", "breaker_i2_factor", "fault_current_ka", "breaking_capacity_ka", "protection_trip_time_s", "third_harmonic_pct", "fault_loop_zs_ohm", "protection_ia_a", "rcd_idn_ma", "earth_resistance_ra_ohm", "pe_size_mm2"]);
const TEXT = new Set(["cable_type", "installation_method", "circuit_type", "earthing_system", "circuit_role"]);
const fmt = (v: number | null | undefined) => v == null ? "—" : new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 3 }).format(v);
const STATUS = { pass: "Đạt phép kiểm tra", fail: "Không đạt", not_checked: "Chưa kiểm tra" };

function getCheckGuide(id: string): { guide: string; target: "cb" | "earthing"; field: string; buttonLabel: string } | null {
  if (id === "check_overload_in" || id === "overload") {
    return {
      guide: "Cần nhập Hệ số I2/In từ catalogue nhà sản xuất CB để kiểm tra điều kiện bảo vệ quá tải: I2 ≤ 1,45 × Iz.",
      target: "cb",
      field: "breaker_i2_factor",
      buttonLabel: "Bổ sung hệ số I2/In",
    };
  }
  if (id === "check_breaking" || id === "breaking") {
    return {
      guide: "Cần nhập Dòng ngắn mạch tại CB (kA) và Khả năng cắt CB (kA) để kiểm tra khả năng dập hồ quang ngắn mạch.",
      target: "cb",
      field: "fault_current_ka",
      buttonLabel: "Bổ sung dòng ngắn mạch & CB",
    };
  }
  if (id === "check_thermal_fault" || id === "thermal_fault") {
    return {
      guide: "Cần nhập Dòng ngắn mạch Ik và Thời gian cắt t để kiểm tra độ bền chịu nhiệt đoạn nhiệt I²t của ruột dẫn.",
      target: "cb",
      field: "fault_current_ka",
      buttonLabel: "Bổ sung thông số chịu nhiệt",
    };
  }
  if (id === "check_pe" || id === "pe_size") {
    return {
      guide: "Cần nhập Tiết diện dây PE (mm²) để kiểm tra theo Bảng 54.2 và công thức đoạn nhiệt 543.1.2 của TCVN 7447-5-54.",
      target: "earthing",
      field: "pe_size_mm2",
      buttonLabel: "Bổ sung tiết diện PE",
    };
  }
  if (id === "check_shock" || id === "shock") {
    return {
      guide: "Cần chọn Hệ thống nối đất: TN (vỏ nối PE về nguồn / trạm riêng) hoặc TT (vỏ nối cọc đất riêng / lưới EVN) và nhập thông số chạm vỏ để kiểm tra an toàn điện giật.",
      target: "earthing",
      field: "earthing_system",
      buttonLabel: "Bổ sung hệ nối đất (TN/TT)",
    };
  }
  return null;
}

export default function VietnamElectrical() {
  const [catalog, setCatalog] = useState<VietnamCatalog | null>(null);
  const [catalogError, setCatalogError] = useState(false);
  const [form, setForm] = useState<Form>({ ...DEFAULTS });
  const [result, setResult] = useState<VietnamResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showReport, setShowReport] = useState(false);
  const revision = useRef(0);
  const resultRef = useRef<HTMLDivElement>(null);
  const cbDetailsRef = useRef<HTMLDetailsElement>(null);
  const earthingDetailsRef = useRef<HTMLDetailsElement>(null);

  function navigateToInput(target: "cb" | "earthing", inputName: string) {
    if (target === "cb") {
      if (cbDetailsRef.current) cbDetailsRef.current.open = true;
    } else {
      if (earthingDetailsRef.current) earthingDetailsRef.current.open = true;
    }
    setTimeout(() => {
      const el = document.querySelector(`[name="${inputName}"]`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement) {
          el.focus();
        }
      }
    }, 120);
  }

  useEffect(() => {
    if (!result && !error) return;
    const el = resultRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight * 0.6) {
      const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }
  }, [result, error]);

  useEffect(() => {
    let active = true;
    api.get<VietnamCatalog>("/api/vietnam/standards").then((c) => { if (active) setCatalog(c); }).catch(() => { if (active) setCatalogError(true); });
    return () => { active = false; revision.current += 1; };
  }, []);

  function set(key: keyof Form, value: string) {
    revision.current += 1;
    setResult(null);
    setError(null);
    setForm((f) => ({ ...f, [key]: value, ...(key === "phases" ? { voltage_v: value === "1" ? "220" : "380" } : {}) }));
  }

  async function calculate(e: FormEvent) {
    e.preventDefault();
    const current = ++revision.current;
    setLoading(true); setError(null); setResult(null);
    const payload = Object.fromEntries(Object.entries(form).map(([k, v]) => {
      if (TEXT.has(k)) return [k, k === "earthing_system" && v === "" ? null : v];
      return [k, OPTIONAL.has(k) && v === "" ? null : Number(v)];
    }));
    try {
      const value = await api.post<VietnamResult>("/api/vietnam/cable-sizing", payload);
      if (revision.current === current) setResult(value);
    } catch (e) {
      if (revision.current === current) setError(e instanceof ApiError ? e.message : "Không thể tính toán. Kiểm tra kết nối API và thử lại.");
    } finally { setLoading(false); }
  }

  function number(key: keyof Form, label: string, min: number, max: number, hint?: string, step: string | number = "any") {
    return <Field label={label} hint={hint}><Input name={key} type="number" required={!OPTIONAL.has(key)} min={min} max={max} step={step} value={form[key]} onChange={(e) => set(key, e.target.value)} /></Field>;
  }

  const ground = ["D1", "D2"].includes(form.installation_method);
  const gOnly = form.installation_method.startsWith("G");
  const singleCoreMethod = gOnly || form.installation_method.startsWith("F_");
  const temperatureRange = (ground ? catalog?.ground_ambient_ranges : catalog?.ambient_ranges)?.[form.cable_type];
  const incompatible = form.phases === "1" && (form.installation_method === "F_TREFOIL" || form.installation_method.startsWith("G_"));
  const cable = result?.selected_cable;
  return (
    <div className="container-page py-12" lang="vi">
      <header className="mb-8">
        <div className="mb-3 flex items-center justify-between gap-3">
          <Badge tone="brand">MaMEPF · Điện Việt Nam</Badge>
          <FavoriteButton path="/calc/vietnam-electrical" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight">Chọn dây dẫn & CB</h1>
        <p className="mt-2 max-w-3xl text-muted">Tính dòng tải, khả năng mang dòng và sụt áp. Đối chiếu các điều kiện theo TCVN 7447, với nguồn và giả thiết rõ ràng.</p>
        <p className="mt-2 text-sm text-muted">Đồng hoặc nhôm PVC/XLPE · A1–G · 1,5–240 mm² · Nguồn hạ áp công cộng</p>
      </header>

      {catalogError && <Card className="mb-6 p-5" role="alert">Không tải được bảng tiêu chuẩn. Hãy chạy API rồi <button className="text-brand underline" onClick={() => window.location.reload()}>tải lại trang</button>.</Card>}
      <div className="grid items-start gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
        <Card className="p-6">
          <form onSubmit={calculate}>
            <fieldset disabled={loading || !catalog} className="grid min-w-0 gap-4">
              <legend className="mb-4 text-lg font-semibold">Thông số mạch điện</legend>
              <div className="grid grid-cols-2 gap-4">
                {number("load_kw", "Công suất điện P (kW)", 0.001, 1000)}
                {number("power_factor", "Hệ số công suất cosφ", 0.1, 1)}
                <Field label="Số pha"><Select value={form.phases} onChange={(e) => set("phases", e.target.value)}><option value="1">1 pha</option><option value="3">3 pha cân bằng</option></Select></Field>
                {number("voltage_v", "Điện áp U (V)", 100, 1000, form.phases === "1" ? "Pha–trung tính" : "Điện áp dây–dây")}
              </div>
              <Field label="Vật liệu và cách điện dây dẫn"><Select value={form.cable_type} onChange={(e) => set("cable_type", e.target.value)}>{Object.entries(catalog?.cable_types ?? {}).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</Select></Field>
              <InstallationMethod value={form.installation_method} onChange={value => set("installation_method", value)} options={Object.entries(catalog?.methods ?? {}).map(([value, label]) => ({ value, label }))} note={catalog?.method_notes?.[form.installation_method]} phases={form.phases} />
              <div className="grid grid-cols-2 gap-4">
                {number("cable_length_m", "Chiều dài L (m)", 0.1, 10000, "Chiều dài một chiều")}
                {number("ambient_temp_c", ground ? "Nhiệt độ đất θa (°C)" : "Nhiệt độ không khí θa (°C)", temperatureRange?.[0] ?? 10, temperatureRange?.[1] ?? 45, `${temperatureRange?.[0] ?? 10}–${temperatureRange?.[1] ?? 45} °C đã đối chiếu; mốc tham chiếu ${ground ? 20 : 30} °C.`)}
              </div>
              {number("num_grouped_circuits", ground ? "Số mạch / ống đặt sát nhau" : "Số mạch bó sát nhau", 1, gOnly ? 1 : 9, gOnly ? "G chỉ hỗ trợ một mạch độc lập; B.52.1 không cho G hệ số nhóm." : "Mạch đồng nhất, mang tải đồng đều; E/F dùng hệ số B.52.17 hàng 1; không phải số lõi cáp.", 1)}
              {number("parallel_runs", "Số tuyến song song mỗi pha", 1, 6, "Các tuyến cùng vật liệu, tiết diện, chiều dài xấp xỉ, không có nhánh dọc tuyến (523.7).", 1)}
              <Field label="Loại phụ tải"><Select value={form.circuit_type} onChange={(e) => set("circuit_type", e.target.value)}><option value="power">Động lực / tải khác — 5%</option><option value="lighting">Chiếu sáng — 3%</option></Select></Field>
              {!singleCoreMethod && number("third_harmonic_pct", "Hài bậc ba của dòng pha h₃ (%)", 0, 100, "Để trống khi không có dữ liệu hài. Bảng E.52.1 chỉ áp dụng cho cáp bốn/năm lõi có trung tính cùng tiết diện pha.")}
              {number("upstream_voltage_drop_pct", "Sụt áp phía trước ΔU (%)", 0, 100, "Nhập 0 khi tính từ điểm gốc hệ thống.")}
              <details ref={cbDetailsRef} className="border-t border-border pt-4">
                <summary className="cursor-pointer font-semibold">Thông số CB & kiểm tra bổ sung</summary>
                <div className="mt-4 grid gap-4">
                  {number("breaker_rating_a", "Dòng CB / chỉnh định In (A)", 1, 630, "Để trống: tự chọn cấp dòng ứng viên.")}
                  {number("breaker_i2_factor", "Hệ số I2 / In", 1, 3, "Nhập từ dữ liệu thiết bị. Để trống: chưa kiểm tra I2.")}
                  {number("fault_current_ka", "Dòng ngắn mạch Ik tại CB (kA)", 0.001, 100)}
                  {number("breaking_capacity_ka", "Khả năng cắt CB Icn/Icu (kA)", 0.001, 200, "Icn/Icu theo loại thiết bị, tại điện áp đang sử dụng; chưa kiểm tra Ics/chọn lọc.")}
                  {number("protection_trip_time_s", "Thời gian cắt t của thiết bị bảo vệ (s)", 0.001, 5, "Dùng kiểm tra đoạn nhiệt I²t (434.5.2) và PE (543.1.2); giới hạn 5 s.")}
                </div>
              </details>
              <details ref={earthingDetailsRef} className="border-t border-border pt-4">
                <summary className="cursor-pointer font-semibold">Hệ nối đất & dây bảo vệ PE</summary>
                <div className="mt-4 grid gap-4">
                  <Field
                    label="Hệ thống nối đất (Earthing System)"
                    hint={
                      form.earthing_system === "TN"
                        ? "Hệ TN (Terre-Neutre): Vỏ thiết bị nối dây PE về điểm nối đất của nguồn (trạm riêng). Ngắt sự cố nhanh bằng CB theo Zs × Ia ≤ U0."
                        : form.earthing_system === "TT"
                        ? "Hệ TT (Terre-Terre): Vỏ thiết bị nối cọc tiếp địa độc lập tại công trình (lưới EVN). Bắt buộc dùng RCD chống giật theo RA × IΔn ≤ 50V."
                        : "TCVN 7447: TN dùng khi có trạm riêng / kéo PE về nguồn; TT dùng cọc tiếp địa riêng tại nhà và bắt buộc có RCD chống giật."
                    }
                  >
                    <Select value={form.earthing_system} onChange={(e) => set("earthing_system", e.target.value)}>
                      <option value="">Chưa chọn (Chưa kiểm tra)</option>
                      <option value="TN">TN — Vỏ nối dây PE về nguồn (Trạm biến áp riêng)</option>
                      <option value="TT">TT — Vỏ nối cọc tiếp địa riêng (Lưới EVN / Bắt buộc RCD)</option>
                    </Select>
                  </Field>
                  {form.earthing_system !== "" && (
                    <Field label="Vai trò mạch">
                      <Select value={form.circuit_role} onChange={(e) => set("circuit_role", e.target.value)}>
                        <option value="final">Mạch cuối (≤ 32 A, ngắt an toàn ≤ 0,4s — Bảng 41.1)</option>
                        <option value="distribution">Mạch phân phối (TN 5 s / TT 1 s)</option>
                      </Select>
                    </Field>
                  )}
                  {form.earthing_system === "TN" && number("fault_loop_zs_ohm", "Trở kháng vòng sự cố Zs (Ω)", 0.001, 1000, "Zs × Ia ≤ U0 theo 411.4.4.")}
                  {form.earthing_system === "TN" && number("protection_ia_a", "Dòng gây cắt trong thời gian yêu cầu Ia (A)", 0.01, 100000, "Theo đặc tính thiết bị; nếu dùng RCD, nhập IΔn ở dưới là đủ.")}
                  {form.earthing_system !== "" && number("rcd_idn_ma", "Dòng dư tác động RCD IΔn (mA)", 0.001, 1000, "RCD cũng dùng làm Ia cho hệ TN; ổ cắm ≤ 20 A dùng chung cần ≤ 30 mA theo 415.1.")}
                  {form.earthing_system === "TT" && number("earth_resistance_ra_ohm", "Điện trở nối đất thiết bị RA (Ω)", 0.001, 10000, "RA × IΔn ≤ 50 V theo 411.5.3.")}
                  {number("pe_size_mm2", "Tiết diện dây PE Spe (mm²)", 0.5, 630, "Đối chiếu Bảng 54.2 và công thức 543.1.2 của TCVN 7447-5-54:2015 khi có dòng sự cố và thời gian cắt.")}
                </div>
              </details>
              <details className="border-t border-border pt-4">
                <summary className="cursor-pointer font-semibold">Giả thiết tính toán</summary>
                <div className="mt-4 grid gap-4">
                  {number("demand_factor", "Hệ số nhu cầu Knc", 0.001, 1)}
                  {number("max_voltage_drop_pct", "Giới hạn sụt áp dự án ΔUmax (%)", 0.01, form.circuit_type === "lighting" ? 3 : 5, "Để trống: 3% chiếu sáng / 5% tải khác; áp dụng toàn tuyến.")}
                  {number("resistivity_ohm_mm2_m", "Điện trở suất ρ (Ω·mm²/m)", 0.0175, 0.04, "Để trống: PVC 0,0225; XLPE 0,0237. Có thể nhập theo dữ liệu cáp.")}
                  {number("reactance_ohm_km", "Điện kháng X (Ω/km)", 0, 2, "0,08 là giả thiết từ Schneider EIG; thay bằng dữ liệu cáp nếu có.")}
                </div>
              </details>
              <Button type="submit" size="lg" disabled={incompatible}>{loading ? <><Spinner /> Đang tính…</> : !catalog ? "Đang tải bảng tra…" : "Tính dây & CB"}</Button>
            </fieldset>
          </form>
        </Card>

        <div ref={resultRef} className="min-w-0 space-y-5" aria-live="polite" aria-busy={loading}>
          {error && <Card className="border-danger/40 p-5" role="alert"><p className="font-semibold text-danger">Không thể tính toán</p><p className="mt-2 break-words text-sm">{error}</p></Card>}
          {!result && !error && <Card className="p-8"><h2 className="text-lg font-semibold">Kết quả tính chọn</h2><p className="mt-2 text-muted">Nhập thông số rồi bấm “Tính dây & CB”. Kết quả gồm tiết diện, dòng CB ứng viên và từng phép kiểm tra.</p><p className="mt-4 text-sm text-muted">Các mục thiếu dữ liệu được ghi “Chưa kiểm tra”. Phần mềm chưa đánh giá toàn bộ yêu cầu TCVN.</p></Card>}
          {result && <>
            <Card className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-muted">{result.status === "failed" ? "Phương án cần điều chỉnh" : "Phương án sơ bộ"}</p>
                  <h2 className="mt-1 text-3xl font-bold text-brand">{cable ? `${fmt(cable.size_mm2)} mm²` : "Chưa tìm được dây"}</h2>
                  <p className="mt-2">CB ứng viên: <strong>{fmt(result.breaker_rating_a)} A</strong></p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <Badge tone={result.status === "failed" ? "danger" : "warn"}>{result.status === "failed" ? "Có điều kiện không đạt" : "Cần kiểm tra bổ sung"}</Badge>
                  <Button size="sm" variant="outline" onClick={() => setShowReport(true)}>
                    <FileText size={15} /> Thuyết minh kỹ thuật
                  </Button>
                </div>
              </div>
              <p className="mt-4 text-sm text-muted">Chưa phải kết luận đạt toàn bộ TCVN. Dữ liệu: {result.data_version}.</p>
            </Card>
            <SingleLineDiagram
              voltageV={Number(form.voltage_v) || 380}
              phases={Number(form.phases) || 3}
              loadKw={Number(form.load_kw) || 0}
              designCurrentA={result.design_current_a}
              breakerRatingA={result.breaker_rating_a}
              cableSizeMm2={cable?.size_mm2 ?? null}
              cableLengthM={Number(form.cable_length_m) || 30}
              voltageDropPct={cable?.total_voltage_drop_pct ?? null}
              voltageDropLimitPct={result.voltage_drop_limit_pct}
              isOverload={result.checks.some((c) => c.id === "check_overload_in" && c.status === "fail")}
              isVoltageDropPass={result.checks.some((c) => c.id === "check_voltage_drop" && c.status === "pass")}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Stat label="Dòng tải Ib" value={fmt(result.design_current_a)} unit="A" />
              <Stat label="Dòng cho phép Iz" value={fmt(cable?.iz_a)} unit="A" />
              <Stat label="Hệ số Ca × Cg" value={`${fmt(result.ca_factor)} × ${fmt(result.cg_factor)}`} />
              <Stat label="Sụt áp toàn tuyến ΔU" value={fmt(cable?.total_voltage_drop_pct)} unit={`% / ${fmt(result.voltage_drop_limit_pct)}%`} />
            </div>
            {cable && CADIVI_XLPE_CU_SPECS[cable.size_mm2] && (
              <Card className="border-brand/30 bg-brand/5 p-5">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-2 font-semibold text-brand">
                    <Layers size={18} /> Quy cách cáp & Thiết bị tham khảo (Thị trường VN)
                  </h3>
                  <Badge tone="brand">Tham khảo Cadivi / LS-VINA / Schneider</Badge>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                  <div>
                    <span className="text-muted">Đường kính ngoài:</span>
                    <p className="font-semibold">{CADIVI_XLPE_CU_SPECS[cable.size_mm2].outerDiameterMm} mm</p>
                  </div>
                  <div>
                    <span className="text-muted">Trọng lượng cáp:</span>
                    <p className="font-semibold">{CADIVI_XLPE_CU_SPECS[cable.size_mm2].weightKgKm} kg/km</p>
                  </div>
                  <div>
                    <span className="text-muted">Ống luồn khuyến nghị:</span>
                    <p className="font-semibold">Φ{CADIVI_XLPE_CU_SPECS[cable.size_mm2].conduitRecommendedMm} mm</p>
                  </div>
                  <div>
                    <span className="text-muted">Aptomat đề xuất:</span>
                    <p className="font-semibold">
                      {getRecommendedCommercialBreaker(result.breaker_rating_a ?? result.design_current_a).type} {result.breaker_rating_a ?? Math.ceil(result.design_current_a)}A (Icu ≥ {getRecommendedCommercialBreaker(result.breaker_rating_a ?? result.design_current_a).breakingCapacityKa}kA)
                    </p>
                  </div>
                </div>
              </Card>
            )}
            {result.warnings.length > 0 && <Card className="p-5"><h3 className="flex items-center gap-2 font-semibold"><AlertTriangle size={18} /> Cần xử lý</h3><ul className="mt-3 list-disc space-y-2 pl-5 text-sm">{result.warnings.map((w) => <li key={w}>{w}</li>)}</ul></Card>}
            <Card className="p-6">
              <h3 className="mb-4 text-lg font-semibold">Kiểm tra phương án</h3>
              <div className="divide-y divide-border">
                {result.checks.map((c) => {
                  const guideInfo = c.status === "not_checked" ? getCheckGuide(c.id) : null;
                  return (
                    <div key={c.id} className="py-4 first:pt-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="font-semibold">{c.title}</h4>
                        <Badge tone={c.status === "pass" ? "success" : c.status === "fail" ? "danger" : "warn"}>
                          {c.status === "pass" ? <CheckCircle2 size={14} /> : c.status === "fail" ? <XCircle size={14} /> : <CircleHelp size={14} />}
                          {STATUS[c.status]}
                        </Badge>
                      </div>
                      {c.detail && <p className="mt-2 text-sm text-muted">{c.detail}</p>}
                      {guideInfo && (
                        <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
                          <div className="flex items-start gap-2 text-amber-900 dark:text-amber-200">
                            <Info size={16} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
                            <p className="flex-1 leading-snug">{guideInfo.guide}</p>
                          </div>
                          <div className="mt-2.5 flex justify-end">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="gap-1.5 text-xs font-semibold text-brand hover:text-brand"
                              onClick={() => navigateToInput(guideInfo.target, guideInfo.field)}
                            >
                              <span>{guideInfo.buttonLabel}</span>
                              <ArrowRight size={13} />
                            </Button>
                          </div>
                        </div>
                      )}
                      <p className="mt-1 text-xs text-muted">{c.reference}</p>
                    </div>
                  );
                })}
              </div>
            </Card>
            <details className="rounded-2xl border border-border bg-surface p-5"><summary className="cursor-pointer font-semibold">Giả thiết & số liệu trung gian</summary><p className="mt-3 text-sm">Số dây mang tải: {result.loaded_conductors} · It: {fmt(cable?.tabulated_rating_a)} A · I2: {fmt(result.breaker_i2_a)} A · Sụt áp đoạn: {fmt(cable?.voltage_drop_v)} V ({fmt(cable?.voltage_drop_pct)}%).</p><ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-muted">{result.assumptions.map((a) => <li key={a}>{a}</li>)}</ul></details>
            <Card className="p-6"><h3 className="font-semibold">Nguồn của phép tính</h3><ul className="mt-3 space-y-3 text-sm">{result.sources.map((s) => <li key={s.title}><a className="text-brand underline" href={`${s.url}${s.pdf_page ? `#page=${s.pdf_page}` : ""}`} target="_blank" rel="noreferrer">{s.title}{s.pdf_page ? ` · PDF trang ${s.pdf_page}` : ""}</a></li>)}</ul></Card>
          </>}
          {catalog && <details className="rounded-2xl border border-border bg-surface p-5"><summary className="cursor-pointer font-semibold">Danh mục TCVN & phạm vi hỗ trợ</summary><ul className="mt-4 list-disc space-y-2 pl-5 text-sm">{catalog.limitations.map((l) => <li key={l}>{l}</li>)}</ul><div className="mt-5 divide-y divide-border">{catalog.standards.map((s) => <div className="py-3" key={s.id}><a className="font-semibold text-brand underline" href={s.catalog_url} target="_blank" rel="noreferrer">{s.id} — {s.title}</a><p className="mt-1 text-sm text-muted">{s.verification} Tra ngày {s.checked_at}.</p></div>)}</div></details>}
        </div>
      </div>
      {result && (
        <CalculationReportModal
          isOpen={showReport}
          onClose={() => setShowReport(false)}
          result={result}
          formInputs={form}
        />
      )}
    </div>
  );
}
