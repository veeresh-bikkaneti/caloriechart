import { NextResponse } from "next/server";

// ponytail: thin profile endpoint. The client writes/reads the user doc directly
// via the Firebase client SDK (see AuthProvider), so this server route is a
// placeholder for admin-side reads Phase 3+ may need (Firebase Admin SDK +
// FIREBASE_ADMIN_PRIVATE_KEY). Returns 501 until wired to avoid pretending.
export async function GET() {
  return NextResponse.json(
    { message: "Profile served client-side via Firestore; admin route TBD." },
    { status: 501 }
  );
}
