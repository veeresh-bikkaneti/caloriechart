import { Router, Request, Response } from 'express';
import { auth, db } from '../db/firebase.js';
import { AuthRequest, User } from '../types/models.js';
import { verifyToken } from '../middleware/firebase-auth.js';

const router = Router();

router.post('/signup', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, displayName } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password required' });
      return;
    }

    const userRecord = await auth.createUser({
      email,
      password,
      displayName,
    });

    const user: User = {
      uid: userRecord.uid,
      email,
      displayName: displayName || '',
      subscription: 'free',
      createdAt: Date.now(),
    };

    await db.ref(`users/${userRecord.uid}`).set(user);

    res.status(201).json({ uid: userRecord.uid, email });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Signup failed' });
  }
});

router.post('/login', async (req: Request, res: Response): Promise<void> => {
  res
    .status(200)
    .json({
      message:
        'Use Firebase SDK to get ID token with email/password, pass in header',
    });
});

router.get('/me', verifyToken, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const snapshot = await db.ref(`users/${req.uid}`).get();
    if (!snapshot.exists()) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json(snapshot.val());
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
