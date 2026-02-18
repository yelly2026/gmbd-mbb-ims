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

type StudentUsePayload = {
  pin?: string;
  item_id?: string;
  quantity?: number;
  student_name?: string;
  student_id?: string | null;
  experiment?: string | null;
  notes?: string | null;
};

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
    const body = (await req.json().catch(() => ({}))) as StudentUsePayload;
    const pin = normalizePin(body.pin);
    const itemId = body.item_id?.trim();
    const quantity = Number(body.quantity);
    const studentName = body.student_name?.trim();

    if (!pin) return jsonResponse(400, { error: "Invalid PIN format" });
    if (!itemId) return jsonResponse(400, { error: "item_id is required" });
    if (!studentName) return jsonResponse(400, { error: "student_name is required" });
    if (!Number.isFinite(quantity) || quantity <= 0) {
      return jsonResponse(400, { error: "quantity must be greater than 0" });
    }

    const { data: settings, error: settingsError } = await supabaseAdmin
      .from("lab_settings")
      .select("id, pin_expires_at, lab_pin_hash")
      .eq("singleton", true)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (settingsError) {
      console.error("student-use-item settings error:", settingsError);
      return jsonResponse(500, { error: "Failed to validate PIN" });
    }

    if (!settings?.lab_pin_hash) {
      return jsonResponse(400, { error: "Lab PIN is not configured" });
    }

    if (settings.pin_expires_at && new Date(settings.pin_expires_at) < new Date()) {
      return jsonResponse(403, { error: "Lab PIN has expired" });
    }

    const isValidPin = bcrypt.compareSync(pin, settings.lab_pin_hash);
    if (!isValidPin) {
      return jsonResponse(401, { error: "Invalid PIN" });
    }

    const idempotencyKey = req.headers.get("x-idempotency-key")?.trim() || crypto.randomUUID();

    const { data, error } = await supabaseAdmin.rpc("rpc_safe_use_item", {
      p_item_id: itemId,
      p_quantity_to_use: quantity,
      p_used_by_name: studentName,
      p_used_by_id: null,
      p_notes: body.notes?.trim() ?? "",
      p_source: "student_mode",
      p_student_id: body.student_id?.trim() || null,
      p_experiment: body.experiment?.trim() || null,
      p_idempotency_key: idempotencyKey,
    });

    if (error) {
      console.error("student-use-item rpc error:", error);
      return jsonResponse(400, {
        error: error.message || "Failed to record student usage",
      });
    }

    return jsonResponse(200, {
      success: true,
      idempotency_key: idempotencyKey,
      result: data,
    });
  } catch (error) {
    console.error("student-use-item unhandled error:", error);
    return jsonResponse(500, { error: "Unexpected server error" });
  }
});
