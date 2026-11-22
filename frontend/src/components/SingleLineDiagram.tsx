/**
 * Single-Line Diagram (SLD) Component
 * Interactive SVG schematic representing: Power Source -> Circuit Breaker -> Cable -> Load
 * Dynamically colors components based on compliance status (Pass/Fail).
 */

interface Props {
  voltageV: number;
  phases: number;
  loadKw: number;
  designCurrentA: number;
  breakerRatingA: number | null;
  cableSizeMm2: number | null;
  cableLengthM: number;
  voltageDropPct: number | null;
  voltageDropLimitPct: number;
  isOverload: boolean;
  isVoltageDropPass: boolean;
  className?: string;
}

export default function SingleLineDiagram({
  voltageV,
  phases,
  loadKw,
  designCurrentA,
  breakerRatingA,
  cableSizeMm2,
  cableLengthM,
  voltageDropPct,
  voltageDropLimitPct,
  isOverload,
  isVoltageDropPass,
  className = "",
}: Props) {
  const cbColor = isOverload ? "#ef4444" : "#10b981";
  const cableColor = isVoltageDropPass ? "#10b981" : "#ef4444";
  const sourceColor = "#3b82f6";
  const loadColor = "#f59e0b";

  return (
    <div className={`overflow-x-auto rounded-2xl border border-border bg-surface-2/40 p-4 ${className}`}>
      <div className="mb-2 flex items-center justify-between text-xs font-semibold text-muted">
        <span>SƠ ĐỒ NGUYÊN LÝ ĐƠN TUYẾN (SLD)</span>
        <span className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> Đạt
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-rose-500" /> Không đạt
          </span>
        </span>
      </div>

      <svg
        viewBox="0 0 680 140"
        className="h-auto w-full min-w-[560px] select-none font-sans"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <marker
            id="arrow"
            viewBox="0 0 10 10"
            refX="6"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#888888" />
          </marker>
        </defs>

        {/* ── 1. NGUỒN CẤP (SOURCE) ── */}
        <g transform="translate(40, 70)">
          {/* Thanh cái nguồn (Busbar) */}
          <line x1="-20" y1="-45" x2="-20" y2="45" stroke={sourceColor} strokeWidth="6" strokeLinecap="round" />
          <line x1="-20" y1="0" x2="30" y2="0" stroke="#888888" strokeWidth="2.5" />
          <circle cx="30" cy="0" r="3.5" fill="#888888" />
          <text x="-25" y="-52" textAnchor="middle" fill="currentColor" fontSize="11" fontWeight="700">
            NGUỒN CẤP
          </text>
          <text x="-25" y="60" textAnchor="middle" fill="#888888" fontSize="10">
            {voltageV}V · {phases}P
          </text>
        </g>

        {/* Tuyến nối Nguồn -> CB */}
        <line x1="70" y1="70" x2="150" y2="70" stroke="#888888" strokeWidth="2.5" />

        {/* ── 2. APTOMAT (CIRCUIT BREAKER) ── */}
        <g transform="translate(190, 70)">
          {/* Ký hiệu CB theo tiêu chuẩn IEC */}
          <rect
            x="-25"
            y="-22"
            width="50"
            height="44"
            rx="6"
            fill="var(--surface, #ffffff)"
            stroke={cbColor}
            strokeWidth="2.5"
          />
          {/* Biểu tượng tiếp điểm đóng ngắt */}
          <line x1="-15" y1="10" x2="12" y2="-10" stroke={cbColor} strokeWidth="2" strokeLinecap="round" />
          <circle cx="-15" cy="10" r="2.5" fill={cbColor} />
          <circle cx="15" cy="10" r="2.5" fill={cbColor} />

          <text x="0" y="-30" textAnchor="middle" fill="currentColor" fontSize="11" fontWeight="700">
            CB {breakerRatingA ? `${breakerRatingA}A` : "—"}
          </text>
          <text x="0" y="36" textAnchor="middle" fill={cbColor} fontSize="10" fontWeight="600">
            {isOverload ? "Quá tải" : "Bảo vệ Đạt"}
          </text>
        </g>

        {/* Tuyến nối CB -> Dây cáp */}
        <line x1="215" y1="70" x2="280" y2="70" stroke="#888888" strokeWidth="2.5" />

        {/* ── 3. TUYẾN CÁP (CABLE RUN) ── */}
        <g transform="translate(365, 70)">
          {/* Đoạn cáp truyền dẫn */}
          <line x1="-85" y1="0" x2="85" y2="0" stroke={cableColor} strokeWidth="4.5" strokeLinecap="round" />
          <line x1="-85" y1="0" x2="70" y2="0" stroke="#ffffff" strokeWidth="1" strokeDasharray="6 4" opacity="0.6" />

          {/* Nhãn thông số cáp */}
          <text x="0" y="-18" textAnchor="middle" fill="currentColor" fontSize="12" fontWeight="700">
            {cableSizeMm2 ? `${cableSizeMm2} mm² Cu` : "Chưa chọn cỡ"}
          </text>
          <text x="0" y="-4" textAnchor="middle" fill="#888888" fontSize="10">
            Chiều dài: {cableLengthM}m
          </text>

          {/* Sụt áp trên tuyến */}
          <rect x="-60" y="10" width="120" height="20" rx="4" fill="var(--surface, #ffffff)" stroke="var(--border, #e5e7eb)" />
          <text x="0" y="24" textAnchor="middle" fill={cableColor} fontSize="10.5" fontWeight="600">
            ΔU = {voltageDropPct != null ? `${voltageDropPct.toFixed(2)}%` : "—"} / {voltageDropLimitPct}%
          </text>
        </g>

        {/* Tuyến nối Dây cáp -> Tải */}
        <line x1="450" y1="70" x2="520" y2="70" stroke="#888888" strokeWidth="2.5" markerEnd="url(#arrow)" />

        {/* ── 4. PHỤ TẢI (LOAD) ── */}
        <g transform="translate(560, 70)">
          {/* Khối tải */}
          <polygon
            points="0,-30 40,0 0,30"
            fill="var(--surface, #ffffff)"
            stroke={loadColor}
            strokeWidth="2.5"
          />
          <circle cx="15" cy="0" r="16" fill={loadColor} opacity="0.15" />
          <text x="50" y="-10" textAnchor="start" fill="currentColor" fontSize="12" fontWeight="700">
            {loadKw} kW
          </text>
          <text x="50" y="8" textAnchor="start" fill="#888888" fontSize="10.5">
            Ib = {designCurrentA.toFixed(1)} A
          </text>
          <text x="50" y="24" textAnchor="start" fill="#888888" fontSize="9.5">
            cos φ = 0.85
          </text>
        </g>
      </svg>
    </div>
  );
}
