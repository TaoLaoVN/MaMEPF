export interface Region {
  code: string;
  name: string;
  short: string;
  shortVi: string;
  standard: string;
  flag: string;
}

export const REGIONS: Region[] = [
  { code: "vietnam", name: "Vietnam", short: "Vietnam", shortVi: "Việt Nam", standard: "Tiêu chuẩn Việt Nam (TCVN / QCVN)", flag: "🇻🇳" },
  { code: "gcc", name: "GCC (UAE · KSA · Qatar · Kuwait)", short: "GCC", shortVi: "GCC (UAE · Ả Rập Xê Út · Qatar · Kuwait)", standard: "BS 7671 / IEC 60364", flag: "🇦🇪" },
  { code: "europe", name: "Europe / United Kingdom", short: "Europe", shortVi: "Châu Âu / Vương quốc Anh", standard: "BS 7671:2018+A2:2022", flag: "🇪🇺" },
  { code: "india", name: "India", short: "India", shortVi: "Ấn Độ", standard: "IS 3961 / IS 732", flag: "🇮🇳" },
  { code: "australia", name: "Australia / New Zealand", short: "Australia", shortVi: "Úc / New Zealand", standard: "AS/NZS 3008 / 3000", flag: "🇦🇺" },
];

export const CABLE_TYPES = [
  { value: "XLPE_CU", label: "Cáp đồng XLPE (90 °C)" },
  { value: "PVC_CU", label: "Cáp đồng PVC (70 °C)" },
  { value: "XLPE_AL", label: "Cáp nhôm XLPE" },
];
