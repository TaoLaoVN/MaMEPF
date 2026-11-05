export interface ModuleDef {
  id: number;
  name: string;
  /** Hiển thị tiếng Việt của tên công cụ. */
  nameVi: string;
  discipline: "Electrical" | "Mechanical" | "Plumbing" | "Fire" | "Reports";
  standard: string;
  /** Route path if the calculator is live in this web app, else undefined. */
  path?: string;
  /** Công cụ theo tiêu chuẩn Việt Nam (TCVN). */
  tcvn?: boolean;
}

export const MODULES: ModuleDef[] = [
  { id: 0, name: "Vietnam Wire & CB Sizing", nameVi: "Chọn dây dẫn & CB", discipline: "Electrical", standard: "TCVN 7447", path: "/calc/vietnam-electrical", tcvn: true },
  { id: 1, name: "Cable Sizing", nameVi: "Tiết diện cáp (quốc tế)", discipline: "Electrical", standard: "BS 7671 / IEC 60364 / IS 3961 / AS 3008", path: "/calc/cable-sizing" },
  { id: 2, name: "Voltage Drop", nameVi: "Sụt áp", discipline: "Electrical", standard: "TCVN 7447 / IEC 60364-5-52", path: "/calc/voltage-drop", tcvn: true },
  { id: 3, name: "Maximum Demand", nameVi: "Nhu cầu điện tối đa", discipline: "Electrical", standard: "TCVN / IEE / DEWA / IS 18-1", path: "/calc/maximum-demand", tcvn: true },
  { id: 4, name: "Short Circuit", nameVi: "Ngắn mạch", discipline: "Electrical", standard: "TCVN 7447-4-43 / IEC 60909", path: "/calc/short-circuit", tcvn: true },
  { id: 5, name: "Lighting Design", nameVi: "Thiết kế chiếu sáng", discipline: "Electrical", standard: "TCVN 7114 / QCVN 09 / EN 12464-1", path: "/calc/lighting", tcvn: true },
  { id: 6, name: "Power Factor Correction", nameVi: "Bù công suất phản kháng", discipline: "Electrical", standard: "TT 39/2015/TT-BCT / IEC 60831", path: "/calc/pf-correction", tcvn: true },
  { id: 7, name: "Generator Sizing", nameVi: "Chọn công suất máy phát", discipline: "Electrical", standard: "TCVN 9729 (ISO 8528)", path: "/calc/generator-sizing", tcvn: true },
  { id: 8, name: "UPS Sizing", nameVi: "Chọn công suất UPS", discipline: "Electrical", standard: "TCVN 11324 (IEC 62040)", path: "/calc/ups-sizing", tcvn: true },
  { id: 9, name: "Panel Schedule", nameVi: "Bảng tủ phân phối", discipline: "Electrical", standard: "TCVN 7447 / BS 7671", path: "/calc/panel-schedule", tcvn: true },
  { id: 10, name: "Cooling Load", nameVi: "Tải lạnh", discipline: "Mechanical", standard: "TCVN 5687:2024 / QCVN 02 / ASHRAE", path: "/calc/cooling-load", tcvn: true },
  { id: 11, name: "Duct Sizing", nameVi: "Chọn tiết diện ống gió", discipline: "Mechanical", standard: "TCVN 5687:2024 / ASHRAE", path: "/calc/duct-sizing", tcvn: true },
  { id: 12, name: "Heating Load", nameVi: "Tải sưởi", discipline: "Mechanical", standard: "TCVN 5687:2024 / EN 12831", path: "/calc/heating-load", tcvn: true },
  { id: 13, name: "Ventilation", nameVi: "Thông gió", discipline: "Mechanical", standard: "TCVN 5687:2024 / ASHRAE 62.1", path: "/calc/ventilation", tcvn: true },
  { id: 14, name: "Pipe Sizing", nameVi: "Chọn tiết diện ống nước", discipline: "Plumbing", standard: "TCVN 4513:1988 / BS EN 806", path: "/calc/pipe-sizing", tcvn: true },
  { id: 15, name: "Drainage Sizing", nameVi: "Chọn tiết diện ống thoát nước", discipline: "Plumbing", standard: "TCVN 4474:1987 / BS EN 12056", path: "/calc/drainage-sizing", tcvn: true },
  { id: 16, name: "Pump Sizing", nameVi: "Chọn công suất bơm", discipline: "Plumbing", standard: "TCVN 4513:1988 / Darcy-Weisbach", path: "/calc/pump-sizing", tcvn: true },
  { id: 17, name: "Hot Water System", nameVi: "Hệ thống nước nóng", discipline: "Plumbing", standard: "TCVN 4513:1988 / BS EN 806-3", path: "/calc/hot-water-system", tcvn: true },
  { id: 18, name: "Rainwater Harvesting", nameVi: "Thu gom nước mưa", discipline: "Plumbing", standard: "TCVN 4474:1987 / QCVN 02 / BS 8515", path: "/calc/rainwater-harvesting", tcvn: true },
  { id: 19, name: "Tank Sizing", nameVi: "Chọn dung tích bể", discipline: "Plumbing", standard: "TCVN 4513:1988 / BS EN 806", path: "/calc/tank-sizing", tcvn: true },
  { id: 20, name: "Sprinkler Design", nameVi: "Thiết kế hệ thống Sprinkler", discipline: "Fire", standard: "TCVN 7336:2021 / QCVN 06:2022", path: "/calc/sprinkler", tcvn: true },
  { id: 21, name: "Fire Pump Sizing", nameVi: "Chọn công suất máy bơm PCCC", discipline: "Fire", standard: "TCVN 7336:2021 / TCVN 3890:2023", path: "/calc/fire-pump", tcvn: true },
  { id: 22, name: "Fire Storage Tank", nameVi: "Bể chứa nước PCCC", discipline: "Fire", standard: "QCVN 06:2022 / TCVN 7336:2021", path: "/calc/fire-tank", tcvn: true },
  { id: 23, name: "Standpipe System", nameVi: "Hệ thống ống đứng PCCC", discipline: "Fire", standard: "TCVN 3890:2023 / QCVN 06:2022", path: "/calc/standpipe", tcvn: true },
  { id: 25, name: "Compliance Checker", nameVi: "Kiểm tra tuân thủ", discipline: "Reports", standard: "TCVN / Tiêu chuẩn khu vực", path: "/tools/compliance", tcvn: true },
];

export const DISCIPLINES = ["Electrical", "Mechanical", "Plumbing", "Fire", "Reports"] as const;

/** Ánh xạ phân ngành sang tên hiển thị tiếng Việt. */
export const DISCIPLINE_LABELS: Record<string, string> = {
  Electrical: "Điện",
  Mechanical: "Cơ khí (HVAC)",
  Plumbing: "Nước",
  Fire: "PCCC",
  Reports: "Báo cáo",
};

export const DISCIPLINE_META: Record<string, { icon: string; count: number }> = {
  Electrical: { icon: "⚡", count: 10 },
  Mechanical: { icon: "❄️", count: 4 },
  Plumbing: { icon: "🚰", count: 6 },
  Fire: { icon: "🔥", count: 4 },
  Reports: { icon: "📄", count: 1 },
};
