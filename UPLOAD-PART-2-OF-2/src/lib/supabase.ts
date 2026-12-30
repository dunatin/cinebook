import { createClient } from "@supabase/supabase-js";

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

export function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function getIntegrationModes() {
  return {
    database: isSupabaseConfigured() ? "supabase-live" : "local-json-dev",
    razorpay:
      process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
        ? "razorpay-live"
        : "razorpay-sandbox-sim",
    email: process.env.RESEND_API_KEY ? "resend-live" : "mock-dev",
    whatsapp:
      process.env.WHATSAPP_CLOUD_API_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
        ? "whatsapp-live"
        : "mock-dev",
  };
}
