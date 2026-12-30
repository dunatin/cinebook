import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword, sanitizeUser, setSessionCookie } from "@/lib/auth";
import { generateId, withDbTransaction } from "@/lib/db";

const signupSchema = z.object({
  fullName: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(6).max(100),
  phone: z.string().optional(),
  whatsappConsent: z.boolean().optional(),
  preferredCityId: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please check your details.", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    const result = await withDbTransaction((db) => {
      if (db.users.some((u) => u.email.toLowerCase() === email)) {
        return { error: "An account with this email already exists." };
      }
      const user = {
        id: generateId("usr"),
        email,
        fullName: parsed.data.fullName.trim(),
        phone: parsed.data.phone?.trim(),
        phoneVerified: false,
        whatsappConsent: Boolean(parsed.data.whatsappConsent),
        role: "customer" as const,
        preferredCityId: parsed.data.preferredCityId || "city-kochi",
        assignedCinemaIds: [],
        isActive: true,
        passwordHash: hashPassword(parsed.data.password),
        createdAt: new Date().toISOString(),
      };
      db.users.push(user);
      return { user };
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 409 });
    }

    setSessionCookie(result.user.id, result.user.role);
    return NextResponse.json({ user: sanitizeUser(result.user) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Signup failed." }, { status: 500 });
  }
}
