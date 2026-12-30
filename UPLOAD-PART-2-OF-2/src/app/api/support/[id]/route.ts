import { NextRequest, NextResponse } from "next/server";
import { withDbTransaction } from "@/lib/db";
import { requireRole } from "@/lib/server-auth";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const admin = requireRole(["super_admin"]);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json();
  const ticket = await withDbTransaction((db) => {
    const t = db.supportTickets.find((x) => x.id === params.id);
    if (!t) return null;
    if (["open", "in_progress", "resolved", "closed"].includes(body.status)) {
      t.status = body.status;
    }
    if (body.adminNotes !== undefined) t.adminNotes = String(body.adminNotes);
    t.updatedAt = new Date().toISOString();
    return t;
  });
  if (!ticket) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ticket });
}
