

export function calculateFoodGrade(
    nutriScore: string | undefined,
    novaGroup: number | undefined,
    sugar: number = 0,
    sodium: number = 0,
    additivesCount: number = 0
): number {
    let score = 100;

    // 1. Nutri-Score Impact (Base quality)
    // A=0 penalty, B=-10, C=-20, D=-30, E=-40
    if (nutriScore) {
        const map: Record<string, number> = { a: 0, b: 10, c: 20, d: 30, e: 40 };
        score -= map[nutriScore.toLowerCase()] || 0;
    }

    // 2. NOVA Group Impact (Processing)
    // 1=0, 2=-10, 3=-20, 4=-40 (Ultra-processed)
    if (novaGroup) {
        const novaPenalty = [0, 0, 10, 20, 40];
        score -= novaPenalty[novaGroup] || 0;
    }

    // 3. Additives Impact
    // -5 per additive
    score -= (additivesCount * 5);

    // 4. Sugar/Sodium Penalties (if no Nutri-Score)
    if (!nutriScore) {
        if (sugar > 10) score -= 10;
        if (sugar > 20) score -= 10;
        if (sodium > 500) score -= 10;
    }

    return Math.max(0, Math.min(100, score));
}

export function getGradeColor(score: number): string {
    if (score >= 75) return "bg-green-500"; // Excellent
    if (score >= 50) return "bg-yellow-500"; // Good
    if (score >= 25) return "bg-orange-500"; // Poor
    return "bg-red-500"; // Bad
}

export function getGradeLabel(score: number): string {
    if (score >= 75) return "Excellent";
    if (score >= 50) return "Good";
    if (score >= 25) return "Poor";
    return "Bad";
}
