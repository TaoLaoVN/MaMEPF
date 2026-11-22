/**
 * Climate data for Vietnam provinces based on QCVN 02:2022/BXD & TCVN 5687:2024.
 * Used for HVAC design cooling load calculations.
 */

export interface ClimateLocation {
  id: string;
  name: string;
  region: "bac" | "trung" | "nam" | "taynguyen";
  regionName: string;
  summerDbC: number; // Outdoor design dry-bulb temp (Summer)
  summerWbC: number; // Outdoor design wet-bulb temp (Summer)
  summerRhPct: number; // Relative humidity %
  winterDbC: number; // Winter dry-bulb temp
  dailyRangeC: number; // Daily temperature variation
}

export const VIETNAM_CLIMATE_LOCATIONS: Record<string, ClimateLocation> = {
  hanoi: {
    id: "hanoi",
    name: "Hà Nội",
    region: "bac",
    regionName: "Miền Bắc",
    summerDbC: 36.4,
    summerWbC: 28.5,
    summerRhPct: 65,
    winterDbC: 11.5,
    dailyRangeC: 6.8,
  },
  hcm: {
    id: "hcm",
    name: "TP. Hồ Chí Minh",
    region: "nam",
    regionName: "Miền Nam",
    summerDbC: 35.2,
    summerWbC: 28.0,
    summerRhPct: 68,
    winterDbC: 21.0,
    dailyRangeC: 7.5,
  },
  danang: {
    id: "danang",
    name: "Đà Nẵng",
    region: "trung",
    regionName: "Miền Trung",
    summerDbC: 36.0,
    summerWbC: 28.2,
    summerRhPct: 66,
    winterDbC: 17.5,
    dailyRangeC: 7.2,
  },
  haiphong: {
    id: "haiphong",
    name: "Hải Phòng",
    region: "bac",
    regionName: "Miền Bắc",
    summerDbC: 35.5,
    summerWbC: 28.4,
    summerRhPct: 67,
    winterDbC: 11.8,
    dailyRangeC: 6.2,
  },
  cantho: {
    id: "cantho",
    name: "Cần Thơ",
    region: "nam",
    regionName: "Miền Nam",
    summerDbC: 34.8,
    summerWbC: 27.8,
    summerRhPct: 70,
    winterDbC: 22.0,
    dailyRangeC: 7.0,
  },
  quangninh: {
    id: "quangninh",
    name: "Quảng Ninh (Hạ Long)",
    region: "bac",
    regionName: "Miền Bắc",
    summerDbC: 35.0,
    summerWbC: 28.3,
    summerRhPct: 68,
    winterDbC: 12.0,
    dailyRangeC: 6.0,
  },
  hue: {
    id: "hue",
    name: "Thừa Thiên Huế",
    region: "trung",
    regionName: "Miền Trung",
    summerDbC: 36.5,
    summerWbC: 28.2,
    summerRhPct: 64,
    winterDbC: 16.0,
    dailyRangeC: 7.8,
  },
  nhatrang: {
    id: "nhatrang",
    name: "Khánh Hòa (Nha Trang)",
    region: "trung",
    regionName: "Miền Trung",
    summerDbC: 34.5,
    summerWbC: 27.5,
    summerRhPct: 72,
    winterDbC: 20.5,
    dailyRangeC: 6.5,
  },
  vungtau: {
    id: "vungtau",
    name: "Bà Rịa - Vũng Tàu",
    region: "nam",
    regionName: "Miền Nam",
    summerDbC: 33.8,
    summerWbC: 27.6,
    summerRhPct: 74,
    winterDbC: 22.5,
    dailyRangeC: 5.8,
  },
  dalat: {
    id: "dalat",
    name: "Lâm Đồng (Đà Lạt)",
    region: "taynguyen",
    regionName: "Tây Nguyên",
    summerDbC: 26.5,
    summerWbC: 20.5,
    summerRhPct: 76,
    winterDbC: 10.0,
    dailyRangeC: 9.0,
  },
  buonmathuot: {
    id: "buonmathuot",
    name: "Đắk Lắk (Buôn Ma Thuột)",
    region: "taynguyen",
    regionName: "Tây Nguyên",
    summerDbC: 33.5,
    summerWbC: 25.5,
    summerRhPct: 70,
    winterDbC: 16.5,
    dailyRangeC: 9.5,
  },
  vinh: {
    id: "vinh",
    name: "Nghệ An (Vinh)",
    region: "trung",
    regionName: "Miền Trung",
    summerDbC: 37.2,
    summerWbC: 28.6,
    summerRhPct: 62,
    winterDbC: 13.0,
    dailyRangeC: 8.0,
  },
};
