import { Download, FileText, Printer, X } from "lucide-react";
import { useState } from "react";
import { Button } from "./ui.tsx";
import type { VietnamResult } from "../lib/vietnam.ts";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  result: VietnamResult;
  formInputs: Record<string, string>;
}

export default function CalculationReportModal({ isOpen, onClose, result, formInputs }: Props) {
  const [projectName, setProjectName] = useState("Công trình MEP");
  const [feederName, setFeederName] = useState("Tuyến cáp cấp nguồn");
  const [engineerName, setEngineerName] = useState("Kỹ sư thiết kế");
  const [companyName, setCompanyName] = useState("Công ty CP Tư vấn Thiết kế Cơ Điện");

  if (!isOpen) return null;

  const cable = result.selected_cable;
  const nowStr = new Date().toLocaleDateString("vi-VN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  function handlePrint() {
    window.print();
  }

  function handleExportCsv() {
    const rows = [
      ["BẢNG THUYẾT MINH TÍNH CHỌN TIẾT DIỆN CÁP & APTOMAT THEO TCVN 7447"],
      ["Dự án:", projectName],
      ["Hạng mục / Tuyến cáp:", feederName],
      ["Kỹ sư lập:", engineerName],
      ["Ngày lập:", nowStr],
      [],
      ["THÔNG SỐ ĐẦU VÀO"],
      ["Công suất phụ tải P (kW)", formInputs.load_kw],
      ["Điện áp định mức U (V)", formInputs.voltage_v],
      ["Hệ số công suất cosφ", formInputs.power_factor],
      ["Số pha", formInputs.phases],
      ["Loại cáp", formInputs.cable_type],
      ["Phương pháp lắp đặt", formInputs.installation_method],
      ["Chiều dài tuyến cáp L (m)", formInputs.cable_length_m],
      ["Nhiệt độ môi trường θa (°C)", formInputs.ambient_temp_c],
      ["Số mạch đi chung", formInputs.num_grouped_circuits],
      [],
      ["KẾT QUẢ TÍNH TOÁN"],
      ["Tiết diện cáp chọn S (mm²)", cable?.size_mm2 ?? "Chưa tìm được"],
      ["Dòng định mức CB chọn In (A)", result.breaker_rating_a ?? "—"],
      ["Dòng tính toán Ib (A)", result.design_current_a],
      ["Dòng cho phép của cáp Iz (A)", cable?.iz_a ?? "—"],
      ["Hệ số hiệu chỉnh môi trường (Ca)", result.ca_factor],
      ["Hệ số hiệu chỉnh nhóm mạch (Cg)", result.cg_factor],
      ["Độ sụt áp toàn tuyến ΔU (%)", cable?.total_voltage_drop_pct ?? "—"],
      ["Giới hạn sụt áp cho phép ΔUmax (%)", result.voltage_drop_limit_pct],
      [],
      ["KẾT QUẢ KIỂM TRA ĐIỀU KIỆN"],
      ...result.checks.map((c) => [c.title, c.status.toUpperCase(), c.detail, c.reference]),
    ];

    const csvContent = "\uFEFF" + rows.map((e) => e.map((val) => `"${val}"`).join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `Thuyet_minh_cap_${feederName.replace(/\s+/g, "_")}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="relative flex max-h-[95vh] w-full max-w-4xl flex-col rounded-2xl border border-border bg-surface shadow-2xl">
        {/* Header toolbar (Hidden during print) */}
        <div className="flex items-center justify-between border-b border-border p-4 print:hidden">
          <div className="flex items-center gap-2">
            <FileText className="text-brand" size={20} />
            <h2 className="text-lg font-bold">Thuyết minh tính toán kỹ thuật (Calculation Sheet)</h2>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={handleExportCsv}>
              <Download size={15} /> Xuất Excel/CSV
            </Button>
            <Button size="sm" onClick={handlePrint}>
              <Printer size={15} /> In / Lưu PDF A4
            </Button>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-muted hover:bg-surface-2 hover:text-foreground"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Inputs for project details (Hidden during print) */}
        <div className="grid grid-cols-2 gap-3 border-b border-border bg-surface-2/40 p-4 text-xs print:hidden sm:grid-cols-4">
          <div>
            <label className="font-semibold text-muted">Tên công trình / Dự án</label>
            <input
              className="mt-1 w-full rounded border border-border bg-surface px-2 py-1 text-xs"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
            />
          </div>
          <div>
            <label className="font-semibold text-muted">Tên tuyến cáp / Lộ tải</label>
            <input
              className="mt-1 w-full rounded border border-border bg-surface px-2 py-1 text-xs"
              value={feederName}
              onChange={(e) => setFeederName(e.target.value)}
            />
          </div>
          <div>
            <label className="font-semibold text-muted">Kỹ sư thực hiện</label>
            <input
              className="mt-1 w-full rounded border border-border bg-surface px-2 py-1 text-xs"
              value={engineerName}
              onChange={(e) => setEngineerName(e.target.value)}
            />
          </div>
          <div>
            <label className="font-semibold text-muted">Đơn vị tư vấn</label>
            <input
              className="mt-1 w-full rounded border border-border bg-surface px-2 py-1 text-xs"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
            />
          </div>
        </div>

        {/* Sheet Content (Printed on A4) */}
        <div className="flex-1 overflow-y-auto p-6 text-foreground print:p-0 print:overflow-visible">
          <div className="mx-auto max-w-[760px] rounded-lg border border-border bg-white p-8 text-black shadow-sm print:border-none print:p-0 print:shadow-none">
            {/* Engineering Header */}
            <div className="border-b-2 border-black pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-neutral-600">{companyName}</p>
                  <h1 className="text-xl font-extrabold uppercase">Thuyết minh tính chọn cáp & CB</h1>
                  <p className="text-xs text-neutral-500">Tiêu chuẩn viện dẫn: TCVN 7447 (IEC 60364) & QCVN</p>
                </div>
                <div className="text-right text-xs">
                  <p><strong>Dự án:</strong> {projectName}</p>
                  <p><strong>Lộ tải:</strong> {feederName}</p>
                  <p><strong>Ngày:</strong> {nowStr}</p>
                </div>
              </div>
            </div>

            {/* Section 1: Inputs */}
            <div className="mt-4">
              <h3 className="border-b border-neutral-300 pb-1 text-xs font-bold uppercase tracking-wider text-neutral-700">
                1. Thông số tính toán đầu vào
              </h3>
              <table className="mt-2 w-full text-xs">
                <tbody>
                  <tr className="border-b border-neutral-100">
                    <td className="py-1 text-neutral-600">Công suất phụ tải (P)</td>
                    <td className="py-1 font-semibold">{formInputs.load_kw} kW</td>
                    <td className="py-1 text-neutral-600">Điện áp định mức (U)</td>
                    <td className="py-1 font-semibold">{formInputs.voltage_v} V ({formInputs.phases} pha)</td>
                  </tr>
                  <tr className="border-b border-neutral-100">
                    <td className="py-1 text-neutral-600">Hệ số công suất (cos φ)</td>
                    <td className="py-1 font-semibold">{formInputs.power_factor}</td>
                    <td className="py-1 text-neutral-600">Chiều dài tuyến cáp (L)</td>
                    <td className="py-1 font-semibold">{formInputs.cable_length_m} m</td>
                  </tr>
                  <tr className="border-b border-neutral-100">
                    <td className="py-1 text-neutral-600">Loại cách điện & ruột dẫn</td>
                    <td className="py-1 font-semibold">{formInputs.cable_type === "XLPE_CU" ? "Đồng XLPE (90°C)" : "Đồng PVC (70°C)"}</td>
                    <td className="py-1 text-neutral-600">Cách lắp đặt (TCVN 7447-5-52)</td>
                    <td className="py-1 font-semibold">Phương pháp {formInputs.installation_method}</td>
                  </tr>
                  <tr>
                    <td className="py-1 text-neutral-600">Nhiệt độ môi trường (θa)</td>
                    <td className="py-1 font-semibold">{formInputs.ambient_temp_c} °C</td>
                    <td className="py-1 text-neutral-600">Số mạch đi chung (Nhóm)</td>
                    <td className="py-1 font-semibold">{formInputs.num_grouped_circuits} mạch</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Section 2: Calculated results */}
            <div className="mt-5">
              <h3 className="border-b border-neutral-300 pb-1 text-xs font-bold uppercase tracking-wider text-neutral-700">
                2. Kết quả tính toán & Chọn quy cách
              </h3>
              <div className="mt-2 grid grid-cols-2 gap-4 rounded border border-neutral-200 bg-neutral-50 p-3 text-xs">
                <div>
                  <p className="text-neutral-500">Dòng điện tính toán (Ib):</p>
                  <p className="text-base font-bold text-neutral-900">{result.design_current_a} A</p>
                  <p className="mt-2 text-neutral-500">Hệ số hiệu chỉnh (Ca × Cg):</p>
                  <p className="font-semibold text-neutral-800">{result.ca_factor} × {result.cg_factor} = {(result.ca_factor * result.cg_factor).toFixed(3)}</p>
                </div>
                <div>
                  <p className="text-neutral-500">Tiết diện cáp đề xuất:</p>
                  <p className="text-base font-bold text-blue-700">
                    {cable ? `${cable.size_mm2} mm² (Iz = ${cable.iz_a} A)` : "Không có cỡ phù hợp"}
                  </p>
                  <p className="mt-2 text-neutral-500">Aptomat (CB) bảo vệ định mức (In):</p>
                  <p className="font-semibold text-neutral-800">{result.breaker_rating_a ? `${result.breaker_rating_a} A` : "—"}</p>
                </div>
              </div>
            </div>

            {/* Section 3: Checks */}
            <div className="mt-5">
              <h3 className="border-b border-neutral-300 pb-1 text-xs font-bold uppercase tracking-wider text-neutral-700">
                3. Bảng kiểm tra điều kiện kỹ thuật theo TCVN
              </h3>
              <table className="mt-2 w-full text-left text-xs">
                <thead>
                  <tr className="border-b-2 border-neutral-200 text-neutral-600">
                    <th className="py-1.5">Hạng mục kiểm tra</th>
                    <th className="py-1.5">Chi tiết số liệu đối chiếu</th>
                    <th className="py-1.5 text-center">Kết luận</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {result.checks.map((c) => (
                    <tr key={c.id}>
                      <td className="py-2 font-medium text-neutral-800">{c.title}</td>
                      <td className="py-2 text-neutral-600">{c.detail}</td>
                      <td className="py-2 text-center">
                        <span
                          className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            c.status === "pass"
                              ? "bg-emerald-100 text-emerald-800"
                              : c.status === "fail"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-neutral-100 text-neutral-700"
                          }`}
                        >
                          {c.status === "pass" ? "ĐẠT" : c.status === "fail" ? "K.ĐẠT" : "CHƯA XÉT"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Section 4: Signatures */}
            <div className="mt-8 flex justify-between border-t border-neutral-200 pt-6 text-center text-xs">
              <div className="w-1/3">
                <p className="font-bold text-neutral-700">NGƯỜI LẬP BẢNG</p>
                <p className="text-[11px] text-neutral-500">(Ký và ghi rõ họ tên)</p>
                <div className="h-16" />
                <p className="font-semibold text-neutral-900">{engineerName}</p>
              </div>
              <div className="w-1/3">
                <p className="font-bold text-neutral-700">CHỦ TRÌ CƠ ĐIỆN</p>
                <p className="text-[11px] text-neutral-500">(Ký và ghi rõ họ tên)</p>
                <div className="h-16" />
                <p className="font-semibold text-neutral-900">............................................</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
