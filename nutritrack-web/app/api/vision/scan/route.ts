import { NextResponse } from "next/server";

// Forwards the scan to the vision proxy (:5001). Keeps the OpenAI key server-side.
const PROXY = process.env.VISION_PROXY_URL || "http://localhost:5001";

export async function POST(request: Request) {
  const body = await request.json();
  try {
    const res = await fetch(`${PROXY}/api/vision/scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    // Proxy down / unreachable — surface a clear error, don't 500 opaquely.
    return NextResponse.json(
      { error: "Vision proxy unreachable" },
      { status: 502 }
    );
  }
}
