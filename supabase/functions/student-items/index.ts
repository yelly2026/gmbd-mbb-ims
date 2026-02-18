import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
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
    const query = typeof body?.query === "string" ? body.query.trim() : "";
    const itemId = typeof body?.item_id === "string" ? body.item_id.trim() : "";

    let dbQuery = supabaseAdmin
      .from("items")
      .select("id,name,category,quantity,unit,room_area,storage_type,storage_number,position,location,minimum_stock,expiration_date,status,supplier,project_fund_source")
      .eq("status", "active")
      .order("name", { ascending: true })
      .limit(200);

    if (itemId) {
      dbQuery = dbQuery.eq("id", itemId).limit(1);
    }

    const { data, error } = await dbQuery;
    if (error) {
      console.error("student-items query error:", error);
      return jsonResponse(500, { error: "Failed to load items" });
    }

    const items = (data || []).filter((item) => {
      if (!query) return true;
      const q = query.toLowerCase();
      return (
        item.name?.toLowerCase().includes(q) ||
        item.location?.toLowerCase().includes(q) ||
        item.room_area?.toLowerCase().includes(q) ||
        item.supplier?.toLowerCase().includes(q) ||
        item.project_fund_source?.toLowerCase().includes(q)
      );
    });

    return jsonResponse(200, { items });
  } catch (error) {
    console.error("student-items unhandled error:", error);
    return jsonResponse(500, { error: "Unexpected server error" });
  }
});

