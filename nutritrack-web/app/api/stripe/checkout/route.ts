import { NextResponse } from "next/server";
import Stripe from "stripe";

// Real Stripe Checkout session creation. With placeholder STRIPE_SECRET_KEY
// (Phase 3 dev creds), stripe.checkout.sessions.create throws — caught below
// and surfaced as the same "not available yet" message the paywall already
// handles, instead of a 500/white screen.
export async function POST(request: Request) {
  const { userId } = await request.json();
  if (!userId || userId === "anonymous") {
    return NextResponse.json({ url: null, message: "Sign in to upgrade." }, { status: 200 });
  }

  const secretKey = process.env.STRIPE_SECRET_KEY;
  const priceId = process.env.NEXT_PUBLIC_STRIPE_PRICE_ID;
  if (!secretKey || !priceId) {
    return NextResponse.json(
      { url: null, message: "Stripe checkout not configured (missing STRIPE_SECRET_KEY / NEXT_PUBLIC_STRIPE_PRICE_ID)." },
      { status: 200 },
    );
  }

  const origin = request.headers.get("origin") ?? "http://localhost:3000";
  const stripe = new Stripe(secretKey);

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      client_reference_id: userId,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${origin}/meal?upgraded=true`,
      cancel_url: `${origin}/upgrade`,
    });
    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("[stripe checkout] session creation failed:", error);
    return NextResponse.json(
      { url: null, message: "Stripe checkout unavailable — check Stripe credentials." },
      { status: 200 },
    );
  }
}
