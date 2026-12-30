import { NextRequest, NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/auth";
import { withDbTransaction } from "@/lib/db";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-razorpay-signature") || "";

  if (!signature || !verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
  }

  let payload: { id?: string; event?: string; payload?: { payment?: { entity?: { order_id?: string; id?: string } } } };
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Malformed JSON" }, { status: 400 });
  }

  const eventId = req.headers.get("x-razorpay-event-id") || payload.id || `${payload.event}-${Date.now()}`;

  const outcome = await withDbTransaction((db) => {
    // Idempotency guard against duplicate webhooks
    if (db.webhookEvents.some((e) => e.eventId === eventId)) {
      return { duplicate: true };
    }
    db.webhookEvents.push({
      eventId,
      eventType: payload.event || "unknown",
      processedAt: new Date().toISOString(),
    });
    return { duplicate: false };
  });

  return NextResponse.json({ ok: true, ...outcome });
}
