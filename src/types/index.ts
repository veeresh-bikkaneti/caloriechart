export type Gender = 'male' | 'female';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type Goal = 'cut' | 'maintain' | 'bulk';

export interface Macros {
    protein: number;
    carbs: number;
    fat: number;
}

export interface Micros {
    fiber?: number;
    sugar?: number;
    sodium?: number;
}

export interface UserProfile {
    id?: string;
    email?: string;
    name: string;
    age: number;
    weight: number; // kg
    height: number; // cm
    gender: Gender;
    activityLevel: ActivityLevel;
    goal: Goal;
    tdee: number;
    macroTargets: Macros;
    allergies?: string[];
    dailyBudgetUSD?: number;
    weeklyBudgetUSD?: number;
}

export interface FoodItem {
    id: string;
    name: string;
    brand?: string;
    calories: number;
    macros: Macros;
    micros?: Micros;
    servingSize: string;
    qualityScore: number; // 0-100
    additives?: string[];
    image?: string;
    barcode?: string;
    novaGroup?: number; // 1-4
    costUSD?: number;
}

export interface MealEntry {
    id: string;
    foodId: string;
    food: FoodItem;
    quantity: number; // multiplier of serving size
    mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
}

export interface DailyLog {
    date: string; // ISO date string YYYY-MM-DD
    entries: MealEntry[];
    waterIntake: number; // ml
    weight?: number;
}

export interface SyncRequest {
    id: string;
    type: 'ADD_LOG' | 'REMOVE_LOG' | 'UPDATE_PROFILE';
    payload: any;
    timestamp: number;
    retryCount: number;
}

export interface AppState {
    user: UserProfile | null;
    logs: Record<string, DailyLog>; // date -> log
    savedFoods: FoodItem[];
    syncQueue: SyncRequest[];
    setUser: (user: UserProfile) => void;
    addFoodToLog: (date: string, entry: Omit<MealEntry, 'id'>) => Promise<void>;
    removeFoodFromLog: (date: string, entryId: string) => Promise<void>;
    saveFood: (food: FoodItem) => void;
    processSyncQueue: () => Promise<void>;
}
