import { Router, Request, Response } from 'express';
import Stripe from 'stripe';
import { db } from '../db/firebase.js';
import { AuthRequest, Subscription, User } from '../types/models.js';
import { verifyToken } from '../middleware/firebase-auth.js';

const router = Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2024-04-10',
});

router.post(
  '/checkout',
  verifyToken,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const uid = req.uid!;
      const user = (
        await db.ref(`users/${uid}`).get()
      ).val() as User;

      if (user.subscription === 'premium') {
        res.status(400).json({ error: 'Already subscribed' });
        return;
      }

      let stripeCustomerId = user.stripeCustomerId;
      if (!stripeCustomerId) {
        const customer = await stripe.customers.create({
          email: user.email,
          metadata: { uid },
        });
        stripeCustomerId = customer.id;
        await db.ref(`users/${uid}/stripeCustomerId`).set(stripeCustomerId);
      }

      const session = await stripe.checkout.sessions.create({
        customer: stripeCustomerId,
        mode: 'subscription',
        payment_method_types: ['card'],
        line_items: [
          {
            price: process.env.STRIPE_PRICE_ID || 'price_placeholder',
            quantity: 1,
          },
        ],
        success_url: `${process.env.FRONTEND_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${process.env.FRONTEND_URL}/pricing`,
      });

      res.json({ sessionId: session.id, url: session.url });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

router.post(
  '/webhook',
  async (req: Request, res: Response): Promise<void> => {
    const sig = req.headers['stripe-signature'];
    const body = req.body instanceof Buffer ? req.body : Buffer.from(JSON.stringify(req.body));

    try {
      const event = stripe.webhooks.constructEvent(
        body,
        sig as string,
        process.env.STRIPE_WEBHOOK_SECRET || ''
      );

      if (event.type === 'customer.subscription.updated' ||
          event.type === 'customer.subscription.created') {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;

        // Find user by stripeCustomerId
        const userSnap = await db
          .ref('users')
          .orderByChild('stripeCustomerId')
          .equalTo(customerId)
          .get();

        if (userSnap.exists()) {
          const uid = Object.keys(userSnap.val())[0];
          const sub: Subscription = {
            uid,
            stripeCustomerId: customerId,
            stripeSubscriptionId: subscription.id,
            status: subscription.status as 'active' | 'canceled' | 'past_due',
            currentPeriodEnd:
              subscription.current_period_end * 1000,
            createdAt: Date.now(),
          };

          await db.ref(`subscriptions/${uid}`).set(sub);
          await db.ref(`users/${uid}/subscription`).set('premium');
        }
      }

      if (event.type === 'customer.subscription.deleted') {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;

        const userSnap = await db
          .ref('users')
          .orderByChild('stripeCustomerId')
          .equalTo(customerId)
          .get();

        if (userSnap.exists()) {
          const uid = Object.keys(userSnap.val())[0];
          await db.ref(`users/${uid}/subscription`).set('free');
          await db.ref(`subscriptions/${uid}`).remove();
        }
      }

      res.json({ received: true });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

export default router;
