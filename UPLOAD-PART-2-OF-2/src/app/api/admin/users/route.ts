import { NextRequest, NextResponse } from "next/server";
import { sanitizeUser } from "@/lib/auth";
import { readDb, withDbTransaction } from "@/lib/db";
import { requireRole } from "@/lib/server-auth";

export async function GET() {
  const admin = requireRole(["super_admin"]);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const db = readDb();
  return NextResponse.json({ users: db.users.map(sanitizeUser) });
}

export async function PATCH(req: NextRequest) {
  const admin = requireRole(["super_admin"]);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json();
  if (!body.userId) return NextResponse.json({ error: "userId required" }, { status: 400 });

  const updated = await withDbTransaction((db) => {
    const u = db.users.find((x) => x.id === body.userId);
    if (!u) return null;
    if (["customer", "super_admin", "theatre_manager", "verification_staff"].includes(body.role)) {
      u.role = body.role;
    }
    if (Array.isArray(body.assignedCinemaIds)) {
      u.assignedCinemaIds = body.assignedCinemaIds;
    }
    if (body.isActive !== undefined) u.isActive = Boolean(body.isActive);
    return sanitizeUser(u);
  });
  if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ user: updated });
}
