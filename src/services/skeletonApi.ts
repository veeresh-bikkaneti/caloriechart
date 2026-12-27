const CSHARP_API_BASE = '/csharp-api';

export interface FoodLogSummary {
  id: string;
  description: string;
  calories: number;
  loggedAtUtc: string;
}

async function parseJsonOrThrow<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Request failed with status ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export async function login(email: string, password: string): Promise<string> {
  const response = await fetch(`${CSHARP_API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const body = await parseJsonOrThrow<{ token: string }>(response);
  return body.token;
}

export async function register(email: string, password: string): Promise<string> {
  const response = await fetch(`${CSHARP_API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email,
      password,
      goals: { targetWeightKg: 70, currentWeightKg: 70, direction: 1 },
      dietProtocol: 0,
      trackingDimensions: 1,
    }),
  });
  const body = await parseJsonOrThrow<{ token: string }>(response);
  return body.token;
}

export async function logFood(token: string, description: string, calories: number): Promise<string> {
  const response = await fetch(`${CSHARP_API_BASE}/food-logs`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ description, calories }),
  });
  const body = await parseJsonOrThrow<{ id: string }>(response);
  return body.id;
}

export async function listFoodLogs(token: string): Promise<FoodLogSummary[]> {
  const response = await fetch(`${CSHARP_API_BASE}/food-logs`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJsonOrThrow<FoodLogSummary[]>(response);
}
