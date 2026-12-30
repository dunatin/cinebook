import { NextRequest, NextResponse } from "next/server";
import { withDbTransaction } from "@/lib/db";
import { requireRole } from "@/lib/server-auth";

export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  const admin = requireRole(["super_admin"]);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const updated = await withDbTransaction((db) => {
    const n = db.notifications.find((x) => x.id === params.id);
    if (!n) return null;
    n.attempts += 1;
    n.status = process.env.RESEND_API_KEY || process.env.WHATSAPP_CLOUD_API_TOKEN ? "sent" : "mocked";
    n.errorMessage = undefined;
    n.updatedAt = new Date().toISOString();
    return n;
  });

  if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ notification: updated });
}
