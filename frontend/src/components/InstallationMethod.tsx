import { useId } from "react";
import { Field, Select } from "./ui.tsx";

const DESCRIPTIONS: Record<string, string> = {
  A1: "Dây đơn luồn ống nằm trong lớp cách nhiệt của tường.",
  A2: "Cáp nhiều lõi có vỏ chung, luồn ống trong tường cách nhiệt.",
  B: "Dây hoặc cáp trong ống/máng kín. Chọn B1 hay B2 khi bảng tra phân biệt cấu tạo cáp.",
  B1: "Các dây đơn luồn trong ống gắn trên bề mặt tường.",
  B2: "Cáp nhiều lõi có vỏ chung luồn trong ống gắn trên tường.",
  C: "Cáp được kẹp trực tiếp lên bề mặt tường, không nằm trong ống.",
  D: "Cáp đi ngầm trong đất; D1 dùng ống bảo vệ, D2 chôn trực tiếp.",
  D1: "Cáp nhiều lõi luồn trong ống bảo vệ chôn dưới đất.",
  D2: "Cáp chôn trực tiếp trong đất, không có ống bao quanh.",
  E: "Cáp nhiều lõi trên máng đục lỗ hoặc giá đỡ, không khí lưu thông quanh cáp.",
  F: "Cáp một lõi đặt sát nhau trong không khí tự do; phân biệt kiểu tam giác và kiểu phẳng.",
  F_TREFOIL: "Ba cáp một lõi đặt sát nhau theo hình tam giác trong không khí tự do.",
  F_FLAT: "Các cáp một lõi xếp phẳng, đặt sát nhau trong không khí tự do.",
  G_HORIZONTAL: "Ba cáp một lõi xếp ngang, khe hở giữa các cáp ít nhất bằng đường kính ngoài Dₑ.",
  G_VERTICAL: "Ba cáp một lõi xếp đứng, khe hở giữa các cáp ít nhất bằng đường kính ngoài Dₑ.",
  col_6: "Cáp trong ống đặt trong tường — cột 6 của bảng AS/NZS đang sử dụng.",
  col_9: "Cáp chôn trực tiếp trong đất — cột 9 của bảng AS/NZS đang sử dụng.",
  col_13: "Cáp trong ống chôn đất — cột 13 của bảng AS/NZS đang sử dụng.",
  col_22: "Cáp gắn trực tiếp — cột 22 của bảng AS/NZS đang sử dụng.",
  col_23: "Cáp trên máng trong không khí tự do — cột 23 của bảng AS/NZS đang sử dụng.",
  col_24: "Cáp trên máng đứng — cột 24 của bảng AS/NZS đang sử dụng.",
};

function Cable({ x, y, multi = false, radius = 13 }: { x: number; y: number; multi?: boolean; radius?: number }) {
  return <g transform={`translate(${x} ${y})`}>
    <circle r={radius} fill="rgb(var(--surface))" stroke="currentColor" strokeWidth="3" />
    {multi ? <g fill="#db913e" stroke="#805421" strokeWidth="1">
      <circle cx="-5" cy="4" r="4" /><circle cx="5" cy="4" r="4" /><circle cy="-5" r="4" />
    </g> : <circle r={radius * .48} fill="#db913e" stroke="#805421" strokeWidth="1" />}
  </g>;
}

/** Original schematic drawings: cross sections, not copied standard illustrations. */
export function InstallationDiagram({ method }: { method: string }) {
  const pattern = useId().replace(/:/g, "");
  const code = ({ col_6: "B2", col_9: "D2", col_13: "D1", col_22: "C", col_23: "E", col_24: "F" } as Record<string, string>)[method] ?? method;
  const insulated = code.startsWith("A");
  const ground = code.startsWith("D");
  const conduit = insulated || code.startsWith("B") || code === "D1" || code === "D";
  const free = /^[EFG]/.test(code);
  const singles = ["A1", "B1", "B", "F", "F_TREFOIL", "F_FLAT", "G_HORIZONTAL", "G_VERTICAL"].includes(code);
  const vertical = code === "G_VERTICAL";
  const spaced = code.startsWith("G");
  const offset = !ground && !insulated && !free ? (code === "C" ? -30 : -18) : 0;
  const supportY = vertical ? 132 : spaced ? 101 : code === "E" ? 114 : 112;
  const label = ground ? "ĐẤT" : insulated ? "TƯỜNG CÁCH NHIỆT" : free ? "KHÔNG KHÍ TỰ DO" : "TƯỜNG";
  return <svg viewBox="0 0 300 160" role="img" aria-label={`${method}: ${DESCRIPTIONS[method] ?? "Sơ đồ cách lắp đặt cáp"}`} className="block w-full text-fg">
    <defs><pattern id={pattern} width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 10 10 0" stroke="currentColor" opacity=".18" strokeWidth="1" /></pattern></defs>
    {ground ? <><rect x="16" y="36" width="268" height="106" rx="4" fill={`url(#${pattern})`} /><path d="M16 36H284" stroke="currentColor" strokeWidth="2" /></> : !free ? <rect x="32" y="36" width={insulated ? 190 : 64} height="106" rx="4" fill={`url(#${pattern})`} stroke="currentColor" strokeOpacity=".3" /> : <path d="M38 36V136H264" fill="none" stroke="currentColor" strokeWidth="3" opacity=".35" />}
    <text x="16" y="22" fill="currentColor" fontSize="10" letterSpacing="1.3">{label}</text>
    <g transform={`translate(${offset} 0)`}>
    {conduit && <circle cx="150" cy="88" r="35" fill="rgb(var(--surface))" stroke="currentColor" strokeWidth="4" />}
    {singles ? (vertical ? <>{[55, 88, 121].map(y => <Cable key={y} x={150} y={y} radius={8} />)}</> : spaced ? <>{[110, 150, 190].map(x => <Cable key={x} x={x} y={88} radius={10} />)}<path d="M121 64H139M121 60V68M139 60V68" stroke="currentColor" /><text x="118" y="54" fontSize="11" fill="currentColor">≥ Dₑ</text></> : code === "F_FLAT" ? <>{[124, 150, 176].map(x => <Cable key={x} x={x} y={88} />)}</> : <><Cable x={137} y={96} radius={code.startsWith("F") ? 13 : 10} /><Cable x={163} y={96} radius={code.startsWith("F") ? 13 : 10} /><Cable x={150} y={74} radius={code.startsWith("F") ? 13 : 10} /></>) : <Cable x={150} y={88} multi radius={23} />}
    {code === "C" && <path d="M126 62H148Q180 62 180 88Q180 114 148 114H126" fill="none" stroke="currentColor" strokeWidth="3" />}
    </g>
    {free && <path transform={`translate(0 ${supportY})`} d="M96 0H204M105 0V7M125 0V7M145 0V7M165 0V7M185 0V7" stroke="currentColor" strokeWidth="2" opacity=".4" />}
    <circle cx="239" cy="19" r="4" fill="#db913e" /><text x="248" y="22" fontSize="10" fill="currentColor">Ruột dẫn</text>
  </svg>;
}

export default function InstallationMethod({ value, onChange, options, note, phases }: {
  value: string; onChange: (value: string) => void;
  options: { value: string; label: string }[];
  note?: string; phases?: string | number;
}) {
  const threePhaseOnly = (code: string) => code === "F_TREFOIL" || code.startsWith("G_");
  const incompatible = String(phases) === "1" && threePhaseOnly(value);
  return <div className="min-w-0">
    <Field label="Cách lắp đặt"><Select aria-label="Cách lắp đặt" value={value} onChange={e => onChange(e.target.value)}>
      {options.map(option => <option key={option.value} value={option.value} disabled={String(phases) === "1" && threePhaseOnly(option.value)}>{option.label}{threePhaseOnly(option.value) ? " (3 pha)" : ""}</option>)}
    </Select></Field>
    <figure className="mt-3 overflow-hidden rounded-xl border border-border bg-surface p-3">
      <InstallationDiagram method={value} />
      <figcaption className="border-t border-border pt-3 text-sm leading-relaxed">
        <p>{DESCRIPTIONS[value] ?? "Đối chiếu phương pháp với bảng tra của khu vực đã chọn."}</p>
        {note && <p className="mt-2 text-xs text-muted">{note}</p>}
        <p className="mt-2 text-xs text-muted">Sơ đồ mặt cắt minh họa, không theo tỷ lệ.</p>
      </figcaption>
    </figure>
    {incompatible && <p role="alert" className="mt-2 text-sm text-danger">Cách lắp này chỉ có bảng ba pha. Hãy chọn cách lắp phù hợp với mạch một pha.</p>}
  </div>;
}
