import { NextRequest, NextResponse } from "next/server";
import { withDbTransaction } from "@/lib/db";
import { getCurrentUser } from "@/lib/server-auth";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();

  const updated = await withDbTransaction((db) => {
    const r = db.reviews.find((x) => x.id === params.id);
    if (!r) return null;
    if (r.userId !== user.id && user.role !== "super_admin") return "forbidden";
    if (body.rating !== undefined) r.rating = Math.min(5, Math.max(1, Number(body.rating)));
    if (body.title !== undefined) r.title = String(body.title).trim();
    if (body.comment !== undefined) r.comment = String(body.comment).trim();
    if (body.isApproved !== undefined && user.role === "super_admin") r.isApproved = Boolean(body.isApproved);
    return r;
  });

  if (updated === "forbidden") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ review: updated });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const outcome = await withDbTransaction((db) => {
    const idx = db.reviews.findIndex((x) => x.id === params.id);
    if (idx === -1) return "missing";
    if (db.reviews[idx].userId !== user.id && user.role !== "super_admin") return "forbidden";
    db.reviews.splice(idx, 1);
    return "deleted";
  });

  if (outcome === "forbidden") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (outcome === "missing") return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
