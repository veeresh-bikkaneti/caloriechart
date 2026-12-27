import { Router, Response } from 'express';
import { randomUUID } from 'crypto';
import { db } from '../db/firebase.js';
import { AuthRequest, Meal, MealRequest, User } from '../types/models.js';
import { verifyToken } from '../middleware/firebase-auth.js';

const router = Router();

// Check free tier quota (max 10 meals/day)
async function checkQuota(uid: string, date: string): Promise<boolean> {
  const user = (
    await db.ref(`users/${uid}`).get()
  ).val() as User;

  if (user.subscription === 'premium') return true;

  const snapshot = await db
    .ref(`meals/${uid}`)
    .orderByChild('date')
    .equalTo(date)
    .get();

  const count = snapshot.val() ? Object.keys(snapshot.val()).length : 0;
  return count < 10;
}

router.post(
  '/',
  verifyToken,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { name, calories, date } = req.body as MealRequest;
      const uid = req.uid!;

      if (!name || calories === undefined || !date) {
        res.status(400).json({ error: 'Name, calories, and date required' });
        return;
      }

      const allowed = await checkQuota(uid, date);
      if (!allowed) {
        res
          .status(429)
          .json({ error: 'Free tier limit: 10 meals per day' });
        return;
      }

      const id = randomUUID();
      const meal: Meal = {
        id,
        uid,
        name,
        calories,
        date,
        createdAt: Date.now(),
      };

      await db.ref(`meals/${uid}/${id}`).set(meal);
      res.status(201).json(meal);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

router.get('/', verifyToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const uid = req.uid!;
    const snapshot = await db.ref(`meals/${uid}`).get();
    const meals = snapshot.val() ? Object.values(snapshot.val()) : [];
    res.json(meals);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get(
  '/:id',
  verifyToken,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const uid = req.uid!;
      const { id } = req.params;
      const snapshot = await db.ref(`meals/${uid}/${id}`).get();
      if (!snapshot.exists()) {
        res.status(404).json({ error: 'Meal not found' });
        return;
      }
      res.json(snapshot.val());
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

router.put(
  '/:id',
  verifyToken,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const uid = req.uid!;
      const { id } = req.params;
      const { name, calories, date } = req.body as Partial<MealRequest>;

      const snapshot = await db.ref(`meals/${uid}/${id}`).get();
      if (!snapshot.exists()) {
        res.status(404).json({ error: 'Meal not found' });
        return;
      }

      const updates: Partial<Meal> = {};
      if (name) updates.name = name;
      if (calories !== undefined) updates.calories = calories;
      if (date) updates.date = date;

      await db.ref(`meals/${uid}/${id}`).update(updates);
      const updated = (await db.ref(`meals/${uid}/${id}`).get()).val();
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

router.delete(
  '/:id',
  verifyToken,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const uid = req.uid!;
      const { id } = req.params;
      await db.ref(`meals/${uid}/${id}`).remove();
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

export default router;
