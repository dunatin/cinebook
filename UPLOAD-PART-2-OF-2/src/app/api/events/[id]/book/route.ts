import { NextRequest, NextResponse } from "next/server";
import { generateSecureToken } from "@/lib/auth";
import { generateId, withDbTransaction } from "@/lib/db";
import { getCurrentUser } from "@/lib/server-auth";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = getCurrentUser();
  const body = await req.json().catch(() => ({}));
  const qty = Math.min(10, Math.max(1, Number(body.quantity || 1)));
  const customerName = String(body.customerName || user?.fullName || "").trim();
  const customerEmail = String(body.customerEmail || user?.email || "").trim();

  if (!customerName || !customerEmail) {
    return NextResponse.json({ error: "Name and email are required." }, { status: 400 });
  }

  const result = await withDbTransaction((db) => {
    const evt = db.events.find((e) => e.id === params.id && e.isActive);
    if (!evt) return { status: 404, error: "Event not found." };
    if (evt.soldTickets + qty > evt.totalTickets) {
      return { status: 409, error: "Not enough event passes remaining." };
    }
    evt.soldTickets += qty;
    const booking = {
      id: generateId("evb"),
      bookingCode: `EVT-${Math.floor(10000 + Math.random() * 89999)}`,
      eventId: evt.id,
      userId: user?.id,
      customerName,
      customerEmail,
      quantity: qty,
      totalAmount: evt.price * qty,
      verificationToken: `evtk_${generateSecureToken(16)}`,
      status: "confirmed" as const,
      createdAt: new Date().toISOString(),
    };
    db.eventBookings.unshift(booking);
    return { status: 201, booking };
  });

  if (result.status !== 201) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json(result, { status: 201 });
}
