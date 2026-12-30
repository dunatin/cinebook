import { NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/server-auth";

export async function GET() {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = readDb();
  const notifications =
    user.role === "super_admin"
      ? db.notifications
      : db.notifications.filter(
          (n) => n.userId === user.id || n.recipient.toLowerCase() === user.email.toLowerCase()
        );
  return NextResponse.json({ notifications });
}
