import { useState, type FormEvent } from 'react';
import { login, register, logFood, listFoodLogs, type FoodLogSummary } from '../services/skeletonApi';

export const SkeletonDemo = () => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [calories, setCalories] = useState('');
  const [foodLogs, setFoodLogs] = useState<FoodLogSummary[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const issuedToken = mode === 'login' ? await login(email, password) : await register(email, password);
      setToken(issuedToken);
      setFoodLogs(await listFoodLogs(issuedToken));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleLogFood = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError('');
    setLoading(true);
    try {
      await logFood(token, description, Number(calories));
      setDescription('');
      setCalories('');
      setFoodLogs(await listFoodLogs(token));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to log food');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="max-w-md w-full space-y-6 bg-card p-8 rounded-xl shadow-lg border border-border">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-foreground">NutriTrack v2 — Walking Skeleton</h2>
          <p className="mt-2 text-sm text-muted-foreground">Talks to the new C# host, not the old Node backend.</p>
        </div>

        {!token ? (
          <form className="space-y-4" onSubmit={handleAuthSubmit}>
            <div className="flex gap-2 text-sm">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`px-3 py-1 rounded-md ${mode === 'login' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`px-3 py-1 rounded-md ${mode === 'register' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
              >
                Register
              </button>
            </div>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="block w-full px-3 py-2 border border-input rounded-md bg-background text-foreground"
            />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="password"
              className="block w-full px-3 py-2 border border-input rounded-md bg-background text-foreground"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2 rounded-md bg-primary text-primary-foreground disabled:opacity-50"
            >
              {mode === 'login' ? 'Log in' : 'Register'}
            </button>
          </form>
        ) : (
          <>
            <form className="space-y-3" onSubmit={handleLogFood}>
              <input
                type="text"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What did you eat?"
                className="block w-full px-3 py-2 border border-input rounded-md bg-background text-foreground"
              />
              <input
                type="number"
                required
                min={0}
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                placeholder="Calories"
                className="block w-full px-3 py-2 border border-input rounded-md bg-background text-foreground"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2 rounded-md bg-primary text-primary-foreground disabled:opacity-50"
              >
                Log food
              </button>
            </form>

            <ul className="space-y-2">
              {foodLogs.map((entry) => (
                <li key={entry.id} className="flex justify-between text-sm border-b border-border pb-1">
                  <span>{entry.description}</span>
                  <span className="text-muted-foreground">{entry.calories} kcal</span>
                </li>
              ))}
            </ul>
          </>
        )}

        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
    </div>
  );
};
