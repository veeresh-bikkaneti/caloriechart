import {
  calculateDailyDeficit,
  calculateDailyCalorieTarget,
  calculateMacroGrams,
  getWeightTrendSmoothed,
  estimateCaloriesBurned,
  WeightEntry,
} from "./types";

describe("Phase 1: Helper Functions", () => {
  describe("calculateDailyDeficit", () => {
    it("returns negative deficit for weight loss", () => {
      // User: 200 lbs → 180 lbs in 90 days = 20 lbs loss
      const deficit = calculateDailyDeficit(200, 180, "2026-10-19");
      expect(deficit).toBeLessThan(0); // negative for loss
      expect(Math.abs(deficit)).toBeCloseTo(777, -1); // ~-777 cal/day
    });

    it("handles same weight goal (zero)", () => {
      const deficit = calculateDailyDeficit(180, 180, "2026-10-19");
      expect(deficit).toBe(0);
    });

    it("returns positive surplus for weight gain", () => {
      // User: 160 lbs → 180 lbs in 90 days = 20 lbs gain
      const surplus = calculateDailyDeficit(160, 180, "2026-10-19");
      expect(surplus).toBeGreaterThan(0); // positive for gain
      expect(surplus).toBeCloseTo(777, -1); // ~+777 cal/day
    });
  });

  describe("calculateDailyCalorieTarget", () => {
    it("computes target from deficit (weight loss)", () => {
      // -500 cal deficit → 2000 + (-500) = 1500 cal/day target
      const target = calculateDailyCalorieTarget(-500);
      expect(target).toBe(1500);
    });

    it("computes target from surplus (weight gain)", () => {
      // +500 cal surplus → 2000 + 500 = 2500 cal/day target
      const target = calculateDailyCalorieTarget(500);
      expect(target).toBe(2500);
    });
  });

  describe("calculateMacroGrams", () => {
    it("computes macro targets from percentages", () => {
      // 2000 cal, 30% protein, 45% carbs, 25% fat
      // protein: (2000 * 0.30) / 4 = 150g
      // carbs: (2000 * 0.45) / 4 = 225g
      // fat: (2000 * 0.25) / 9 = 55g
      const macros = calculateMacroGrams(2000, 30, 45, 25);
      expect(macros.protein).toBe(150);
      expect(macros.carbs).toBe(225);
      expect(macros.fat).toBe(56); // 55.5 rounded
    });
  });

  describe("getWeightTrendSmoothed", () => {
    it("returns empty array for empty input", () => {
      const result = getWeightTrendSmoothed([]);
      expect(result).toEqual([]);
    });

    it("smooths weight entries with 7-day rolling average", () => {
      const entries: WeightEntry[] = [
        { id: "1", date: "2026-07-14", timestamp: 0, weightLbs: 200, source: "manual", createdAt: 0, updatedAt: 0 },
        { id: "2", date: "2026-07-15", timestamp: 0, weightLbs: 201, source: "manual", createdAt: 0, updatedAt: 0 },
        { id: "3", date: "2026-07-16", timestamp: 0, weightLbs: 199, source: "manual", createdAt: 0, updatedAt: 0 },
        { id: "4", date: "2026-07-17", timestamp: 0, weightLbs: 202, source: "manual", createdAt: 0, updatedAt: 0 },
        { id: "5", date: "2026-07-18", timestamp: 0, weightLbs: 198, source: "manual", createdAt: 0, updatedAt: 0 },
      ];

      const smoothed = getWeightTrendSmoothed(entries);
      expect(smoothed).toHaveLength(5);

      // First entry: avg of entries 0-3 (200, 201, 199, 202) = 200.5
      expect(smoothed[0].smoothedWeight).toBe(200.5);
      expect(smoothed[0].date).toBe("2026-07-14");

      // Third entry (middle): avg of entries 0-6 clamped to 0-5 (all 5) = (200+201+199+202+198)/5 = 200
      expect(smoothed[2].smoothedWeight).toBe(200);
    });

    it("reduces water weight noise", () => {
      const entries: WeightEntry[] = [
        { id: "1", date: "2026-07-14", timestamp: 0, weightLbs: 190, source: "manual", createdAt: 0, updatedAt: 0 },
        { id: "2", date: "2026-07-15", timestamp: 0, weightLbs: 195, source: "manual", createdAt: 0, updatedAt: 0 }, // water spike
        { id: "3", date: "2026-07-16", timestamp: 0, weightLbs: 191, source: "manual", createdAt: 0, updatedAt: 0 },
      ];

      const smoothed = getWeightTrendSmoothed(entries);
      // Raw: 190, 195, 191
      // Smoothed should dampen the 195 spike
      expect(smoothed[1].smoothedWeight).toBeLessThan(195);
      expect(smoothed[1].smoothedWeight).toBeGreaterThan(190);
    });
  });

  describe("estimateCaloriesBurned", () => {
    it("estimates calories for exercise", () => {
      // Running (9.8 METs) for 30 min at 70kg
      // 9.8 * 70 * 0.5 = 343 cal
      const cal = estimateCaloriesBurned(9.8, 30, 70);
      expect(cal).toBe(343);
    });

    it("uses default 70kg if weight not provided", () => {
      const cal = estimateCaloriesBurned(10, 60); // 10 METs, 60 min, 70kg default
      expect(cal).toBe(700); // 10 * 70 * 1 hour
    });
  });
});
