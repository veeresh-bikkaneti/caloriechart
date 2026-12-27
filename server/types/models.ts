export interface User {
  uid: string;
  email: string;
  displayName?: string;
  subscription: 'free' | 'premium';
  stripeCustomerId?: string;
  createdAt: number;
}

export interface Meal {
  id: string;
  uid: string;
  name: string;
  calories: number;
  date: string; // YYYY-MM-DD
  createdAt: number;
}

export interface Subscription {
  uid: string;
  stripeCustomerId: string;
  stripeSubscriptionId: string;
  status: 'active' | 'canceled' | 'past_due';
  currentPeriodEnd: number;
  createdAt: number;
}

export interface AuthRequest {
  email: string;
  password: string;
}

export interface MealRequest {
  name: string;
  calories: number;
  date: string;
}
