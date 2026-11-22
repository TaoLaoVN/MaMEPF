/**
 * Commercial MEP Equipment Catalog for Vietnam Market
 * Standard ratings for MCB/MCCB/ACB and Cadivi/LS-VINA cable physical specs.
 */

export interface CablePhysicalSpec {
  sizeMm2: number;
  cores: number; // 1, 3, 4
  outerDiameterMm: number; // Đường kính ngoài ước tính (mm)
  weightKgKm: number; // Trọng lượng (kg/km)
  conduitRecommendedMm: number; // Đường kính ống luồn khuyến nghị (mm)
}

export const CADIVI_XLPE_CU_SPECS: Record<number, CablePhysicalSpec> = {
  1.5: { sizeMm2: 1.5, cores: 4, outerDiameterMm: 11.2, weightKgKm: 180, conduitRecommendedMm: 20 },
  2.5: { sizeMm2: 2.5, cores: 4, outerDiameterMm: 12.5, weightKgKm: 240, conduitRecommendedMm: 20 },
  4: { sizeMm2: 4, cores: 4, outerDiameterMm: 14.0, weightKgKm: 320, conduitRecommendedMm: 25 },
  6: { sizeMm2: 6, cores: 4, outerDiameterMm: 15.6, weightKgKm: 430, conduitRecommendedMm: 25 },
  10: { sizeMm2: 10, cores: 4, outerDiameterMm: 18.2, weightKgKm: 640, conduitRecommendedMm: 32 },
  16: { sizeMm2: 16, cores: 4, outerDiameterMm: 20.8, weightKgKm: 920, conduitRecommendedMm: 32 },
  25: { sizeMm2: 25, cores: 4, outerDiameterMm: 25.0, weightKgKm: 1420, conduitRecommendedMm: 40 },
  35: { sizeMm2: 35, cores: 4, outerDiameterMm: 27.5, weightKgKm: 1850, conduitRecommendedMm: 50 },
  50: { sizeMm2: 50, cores: 4, outerDiameterMm: 31.5, weightKgKm: 2450, conduitRecommendedMm: 50 },
  70: { sizeMm2: 70, cores: 4, outerDiameterMm: 36.0, weightKgKm: 3400, conduitRecommendedMm: 65 },
  95: { sizeMm2: 95, cores: 4, outerDiameterMm: 41.5, weightKgKm: 4650, conduitRecommendedMm: 80 },
  120: { sizeMm2: 120, cores: 4, outerDiameterMm: 45.5, weightKgKm: 5750, conduitRecommendedMm: 80 },
  150: { sizeMm2: 150, cores: 4, outerDiameterMm: 50.5, weightKgKm: 7050, conduitRecommendedMm: 90 },
  185: { sizeMm2: 185, cores: 4, outerDiameterMm: 56.0, weightKgKm: 8800, conduitRecommendedMm: 100 },
  240: { sizeMm2: 240, cores: 4, outerDiameterMm: 63.5, weightKgKm: 11400, conduitRecommendedMm: 125 },
  300: { sizeMm2: 300, cores: 4, outerDiameterMm: 70.0, weightKgKm: 14200, conduitRecommendedMm: 125 },
};

export const STANDARD_MCB_RATINGS = [6, 10, 16, 20, 25, 32, 40, 50, 63];
export const STANDARD_MCCB_RATINGS = [16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800];
export const STANDARD_ACB_RATINGS = [630, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000, 5000, 6300];

export function getRecommendedCommercialBreaker(requiredCurrentA: number): {
  type: "MCB" | "MCCB" | "ACB";
  ratingA: number;
  breakingCapacityKa: number;
} {
  if (requiredCurrentA <= 63) {
    const rating = STANDARD_MCB_RATINGS.find((r) => r >= requiredCurrentA) ?? 63;
    return { type: "MCB", ratingA: rating, breakingCapacityKa: 6 };
  } else if (requiredCurrentA <= 800) {
    const rating = STANDARD_MCCB_RATINGS.find((r) => r >= requiredCurrentA) ?? 800;
    return { type: "MCCB", ratingA: rating, breakingCapacityKa: 36 };
  } else {
    const rating = STANDARD_ACB_RATINGS.find((r) => r >= requiredCurrentA) ?? 6300;
    return { type: "ACB", ratingA: rating, breakingCapacityKa: 65 };
  }
}
