import { NextResponse } from "next/server";
import Stripe from "stripe";
import { rtdb } from "@/app/lib/firebase";
import { updateSubscription } from "@/app/lib/queries";

// Verifies the Stripe signature, then on checkout.session.completed marks the
// user premium. Only handles the upgrade path (Task 4 scope) — subscription
// cancel/past_due events are out of scope here.
//
// ponytail: writes via the client SDK (`rtdb`), which is gated by per-user
// RTDB security rules requiring auth === $uid. A webhook has no such auth
// context, so this write will be rejected by real (non-test-mode) rules.
// Production needs a privileged path — Firebase Admin SDK or the RTDB REST
// API with a database secret — to bypass those rules. Add when going live.
export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("stripe-signature");
  const secretKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!secretKey || !webhookSecret || !signature) {
    console.log("[stripe webhook] not configured (missing keys or signature) — skipping");
    return NextResponse.json({ received: true, skipped: "not configured" });
  }

  const stripe = new Stripe(secretKey);
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(raw, signature, webhookSecret);
  } catch (error) {
    console.error("[stripe webhook] signature verification failed:", error);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const userId = session.client_reference_id;
    if (userId) {
      await updateSubscription(rtdb, userId, {
        tier: "premium",
        status: "active",
        stripeCustomerId: (session.customer as string) ?? "",
        stripeSubscriptionId: (session.subscription as string) ?? null,
      });
    } else {
      console.warn("[stripe webhook] checkout.session.completed missing client_reference_id");
    }
  }

  return NextResponse.json({ received: true });
}
