import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sanitizeUser } from "@/lib/auth";
import { withDbTransaction } from "@/lib/db";
import { getCurrentUser } from "@/lib/server-auth";

const profileSchema = z.object({
  fullName: z.string().min(2).max(80).optional(),
  phone: z.string().max(24).optional(),
  whatsappConsent: z.boolean().optional(),
  preferredCityId: z.string().optional(),
  avatarUrl: z.string().max(400).optional(),
});

export async function PATCH(req: NextRequest) {
  const sessionUser = getCurrentUser();
  if (!sessionUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid profile data." }, { status: 400 });

  const updated = await withDbTransaction((db) => {
    const user = db.users.find((u) => u.id === sessionUser.id);
    if (!user) return null;
    if (parsed.data.fullName !== undefined) user.fullName = parsed.data.fullName.trim();
    if (parsed.data.phone !== undefined) user.phone = parsed.data.phone.trim();
    if (parsed.data.whatsappConsent !== undefined) user.whatsappConsent = parsed.data.whatsappConsent;
    if (parsed.data.preferredCityId !== undefined) user.preferredCityId = parsed.data.preferredCityId;
    if (parsed.data.avatarUrl !== undefined) user.avatarUrl = parsed.data.avatarUrl;
    return sanitizeUser(user);
  });

  if (!updated) return NextResponse.json({ error: "User not found" }, { status: 404 });
  return NextResponse.json({ user: updated });
}
