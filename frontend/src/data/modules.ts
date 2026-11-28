export interface ModuleDef {
  id: number;
  name: string;
  /** Hiển thị tiếng Việt của tên công cụ. */
  nameVi: string;
  discipline: "Electrical" | "Mechanical" | "Plumbing" | "Fire" | "Solar" | "Reports";
  standard: string;
  /** Route path if the calculator is live in this web app, else undefined. */
  path?: string;
  /** Công cụ theo tiêu chuẩn Việt Nam (TCVN). */
  tcvn?: boolean;
}

export const MODULES: ModuleDef[] = [
  { id: 0, name: "Vietnam Wire & CB Sizing", nameVi: "Chọn dây dẫn & CB", discipline: "Electrical", standard: "TCVN 7447", path: "/calc/vietnam-electrical", tcvn: true },
  { id: 1, name: "Cable Sizing", nameVi: "Tiết diện cáp (quốc tế)", discipline: "Electrical", standard: "BS 7671 / IEC 60364 / IS 3961 / AS 3008", path: "/calc/cable-sizing" },
  { id: 2, name: "Voltage Drop", nameVi: "Sụt áp", discipline: "Electrical", standard: "IEC 60364-5-52", path: "/calc/voltage-drop" },
  { id: 3, name: "Maximum Demand", nameVi: "Nhu cầu điện tối đa", discipline: "Electrical", standard: "IEE / DEWA / IS 18-1", path: "/calc/maximum-demand" },
  { id: 4, name: "Short Circuit", nameVi: "Ngắn mạch", discipline: "Electrical", standard: "IEC 60909", path: "/calc/short-circuit" },
  { id: 5, name: "Lighting Design", nameVi: "Thiết kế chiếu sáng", discipline: "Electrical", standard: "EN 12464-1", path: "/calc/lighting" },
  { id: 6, name: "Power Factor Correction", nameVi: "Bù công suất phản kháng", discipline: "Electrical", standard: "IEC 60831", path: "/calc/pf-correction" },
  { id: 7, name: "Generator Sizing", nameVi: "Chọn công suất máy phát", discipline: "Electrical", standard: "ISO 8528", path: "/calc/generator-sizing" },
  { id: 8, name: "UPS Sizing", nameVi: "Chọn công suất UPS", discipline: "Electrical", standard: "IEC 62040", path: "/calc/ups-sizing" },
  { id: 9, name: "Panel Schedule", nameVi: "Bảng tủ phân phối", discipline: "Electrical", standard: "BS 7671", path: "/calc/panel-schedule" },
  { id: 24, name: "Motor Starting", nameVi: "Sụt áp khởi động động cơ", discipline: "Electrical", standard: "TCVN 7447 / IEC 60364", path: "/calc/motor-starting", tcvn: true },
  { id: 10, name: "Cooling Load", nameVi: "Tải lạnh", discipline: "Mechanical", standard: "ASHRAE", path: "/calc/cooling-load" },
  { id: 11, name: "Duct Sizing", nameVi: "Chọn tiết diện ống gió", discipline: "Mechanical", standard: "ASHRAE", path: "/calc/duct-sizing" },
  { id: 12, name: "Heating Load", nameVi: "Tải sưởi", discipline: "Mechanical", standard: "EN 12831", path: "/calc/heating-load" },
  { id: 13, name: "Ventilation", nameVi: "Thông gió", discipline: "Mechanical", standard: "ASHRAE 62.1", path: "/calc/ventilation" },
  { id: 14, name: "Pipe Sizing", nameVi: "Chọn tiết diện ống nước", discipline: "Plumbing", standard: "BS EN 806", path: "/calc/pipe-sizing" },
  { id: 15, name: "Drainage Sizing", nameVi: "Chọn tiết diện ống thoát nước", discipline: "Plumbing", standard: "BS EN 12056", path: "/calc/drainage-sizing" },
  { id: 16, name: "Pump Sizing", nameVi: "Chọn công suất bơm", discipline: "Plumbing", standard: "Darcy-Weisbach", path: "/calc/pump-sizing" },
  { id: 17, name: "Hot Water System", nameVi: "Hệ thống nước nóng", discipline: "Plumbing", standard: "BS EN 806-3", path: "/calc/hot-water-system" },
  { id: 18, name: "Rainwater Harvesting", nameVi: "Thu gom nước mưa", discipline: "Plumbing", standard: "BS 8515", path: "/calc/rainwater-harvesting" },
  { id: 19, name: "Tank Sizing", nameVi: "Chọn dung tích bể", discipline: "Plumbing", standard: "BS EN 806", path: "/calc/tank-sizing" },
  { id: 20, name: "Sprinkler Design", nameVi: "Thiết kế hệ thống Sprinkler", discipline: "Fire", standard: "TCVN 7336:2021 / QCVN 06:2022", path: "/calc/sprinkler" },
  { id: 21, name: "Fire Pump Sizing", nameVi: "Chọn công suất máy bơm PCCC", discipline: "Fire", standard: "TCVN 7336:2021 / TCVN 3890:2023", path: "/calc/fire-pump" },
  { id: 22, name: "Fire Storage Tank", nameVi: "Bể chứa nước PCCC", discipline: "Fire", standard: "QCVN 06:2022 / TCVN 7336:2021", path: "/calc/fire-tank" },
  { id: 23, name: "Standpipe System", nameVi: "Hệ thống ống đứng PCCC", discipline: "Fire", standard: "TCVN 3890:2023 / QCVN 06:2022", path: "/calc/standpipe" },
  { id: 26, name: "Solar PV Sizing", nameVi: "Công suất hệ pin mặt trời", discipline: "Solar", standard: "Ước tính theo giờ nắng đỉnh", path: "/calc/solar-pv-sizing" },
  { id: 27, name: "Solar String Sizing", nameVi: "Ghép chuỗi pin – inverter", discipline: "Solar", standard: "Tham khảo IEC 62548", path: "/calc/solar-string" },
  { id: 28, name: "Solar DC Cable", nameVi: "Cáp DC hệ pin mặt trời", discipline: "Solar", standard: "Sụt áp DC", path: "/calc/solar-dc-cable" },
  { id: 29, name: "Battery Storage", nameVi: "Pin lưu trữ", discipline: "Solar", standard: "Cân bằng năng lượng", path: "/calc/solar-battery" },
  { id: 30, name: "Solar Payback", nameVi: "Hoàn vốn điện mặt trời", discipline: "Solar", standard: "Hoàn vốn giản đơn", path: "/calc/solar-payback" },
  { id: 25, name: "Compliance Checker", nameVi: "Kiểm tra tuân thủ", discipline: "Reports", standard: "Tiêu chuẩn khu vực", path: "/tools/compliance" },
];

export const DISCIPLINES = ["Electrical", "Mechanical", "Plumbing", "Fire", "Solar", "Reports"] as const;

/** Ánh xạ phân ngành sang tên hiển thị tiếng Việt. */
export const DISCIPLINE_LABELS: Record<string, string> = {
  Electrical: "Điện",
  Mechanical: "Cơ khí (HVAC)",
  Plumbing: "Nước",
  Fire: "PCCC",
  Solar: "Solar",
  Reports: "Báo cáo",
};

export const DISCIPLINE_META: Record<string, { icon: string; count: number }> = {
  Electrical: { icon: "⚡", count: 11 },
  Mechanical: { icon: "❄️", count: 4 },
  Plumbing: { icon: "🚰", count: 6 },
  Fire: { icon: "🔥", count: 4 },
  Solar: { icon: "☀️", count: 5 },
  Reports: { icon: "📄", count: 1 },
};
