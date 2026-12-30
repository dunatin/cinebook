import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateId, readDb, withDbTransaction } from "@/lib/db";
import { getCurrentUser } from "@/lib/server-auth";

const supportSchema = z.object({
  category: z.enum(["general", "booking", "payment", "cancellation", "refund"]),
  bookingCode: z.string().optional(),
  name: z.string().min(2).max(100),
  email: z.string().email(),
  subject: z.string().min(3).max(160),
  message: z.string().min(10).max(2000),
});

export async function GET() {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = readDb();
  const tickets =
    user.role === "super_admin"
      ? db.supportTickets
      : db.supportTickets.filter((t) => t.userId === user.id || t.email.toLowerCase() === user.email.toLowerCase());
  return NextResponse.json({ tickets });
}

export async function POST(req: NextRequest) {
  const user = getCurrentUser();
  const body = await req.json();
  const parsed = supportSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Please complete all support fields." }, { status: 400 });

  const ticket = await withDbTransaction((db) => {
    const now = new Date().toISOString();
    const item = {
      id: generateId("sup"),
      ticketCode: `SUP-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      userId: user?.id,
      category: parsed.data.category,
      bookingCode: parsed.data.bookingCode?.trim(),
      name: parsed.data.name.trim(),
      email: parsed.data.email.trim(),
      subject: parsed.data.subject.trim(),
      message: parsed.data.message.trim(),
      status: "open" as const,
      createdAt: now,
      updatedAt: now,
    };
    db.supportTickets.unshift(item);
    return item;
  });

  return NextResponse.json({ ticket }, { status: 201 });
}
