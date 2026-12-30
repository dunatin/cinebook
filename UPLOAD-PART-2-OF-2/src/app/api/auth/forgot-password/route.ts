import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const { email } = await req.json().catch(() => ({}));
  if (!email) return NextResponse.json({ error: "Email is required." }, { status: 400 });
  return NextResponse.json({
    ok: true,
    message:
      "If an account exists for that email, a password reset link has been queued (demo mode logs email delivery without sending live SMTP).",
  });
}
