import { createClient } from "npm:@supabase/supabase-js@2";
import bcrypt from "npm:bcryptjs@2.4.3";

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-idempotency-key",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function normalizePin(pin: unknown): string | null {
  if (typeof pin !== "string") return null;
  const trimmed = pin.trim();
  if (!/^\d{4,10}$/.test(trimmed)) return null;
  return trimmed;
}

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.");
}

const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse(405, { error: "Method not allowed" });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const pin = normalizePin(body?.pin);

    if (!pin) {
      return jsonResponse(400, { error: "Invalid PIN format" });
    }

    const { data: settings, error: settingsError } = await supabaseAdmin
      .from("lab_settings")
      .select("id, pin_expires_at, lab_pin_hash")
      .eq("singleton", true)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (settingsError) {
      console.error("verify-pin settings error:", settingsError);
      return jsonResponse(500, { error: "Failed to verify PIN" });
    }

    if (!settings?.lab_pin_hash) {
      return jsonResponse(400, { error: "Lab PIN is not configured" });
    }

    if (settings.pin_expires_at && new Date(settings.pin_expires_at) < new Date()) {
      return jsonResponse(403, { error: "Lab PIN has expired" });
    }

    const isValid = bcrypt.compareSync(pin, settings.lab_pin_hash);
    if (!isValid) {
      return jsonResponse(401, { error: "Invalid PIN" });
    }

    return jsonResponse(200, {
      valid: true,
      expires_at: settings.pin_expires_at ?? null,
    });
  } catch (error) {
    console.error("verify-pin unhandled error:", error);
    return jsonResponse(500, { error: "Unexpected server error" });
  }
});
