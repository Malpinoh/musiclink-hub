import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { recordFanlinkClick } from "./handler.ts";

interface GeoData {
  country: string | null;
  city: string | null;
  ip: string | null;
}

// Use ip-api.com for free geolocation (no API key required, 45 requests/min limit)
async function getGeoFromIP(ip: string): Promise<GeoData> {
  try {
    // Skip for localhost/private IPs
    if (ip === "127.0.0.1" || ip === "::1" || ip.startsWith("192.168.") || ip.startsWith("10.") || ip.startsWith("172.")) {
      console.log("Private/local IP detected, skipping geolocation");
      return { country: null, city: null, ip };
    }

    const response = await fetch(`http://ip-api.com/json/${ip}?fields=status,country,city`);
    
    if (!response.ok) {
      console.error("Geolocation API error:", response.status);
      return { country: null, city: null, ip };
    }

    const data = await response.json();


    if (data.status === "success") {
      return {
        country: data.country || null,
        city: data.city || null,
        ip,
      };
    }

    return { country: null, city: null, ip };
  } catch (error) {
    console.error("Error fetching geolocation:", error);
    return { country: null, city: null, ip };
  }
}

// Extract client IP from request headers
function getClientIP(req: Request): string {
  // Check various headers used by proxies/load balancers
  const cfConnectingIP = req.headers.get("cf-connecting-ip");
  if (cfConnectingIP) return cfConnectingIP;

  const xRealIP = req.headers.get("x-real-ip");
  if (xRealIP) return xRealIP;

  const xForwardedFor = req.headers.get("x-forwarded-for");
  if (xForwardedFor) {
    // Can contain multiple IPs, get the first (original client)
    return xForwardedFor.split(",")[0].trim();
  }

  return "unknown";
}

Deno.serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if(req.method!=="POST") return new Response(JSON.stringify({success:false,error:"Use POST."}),{status:405,headers:{...corsHeaders,"Content-Type":"application/json"}});
  try {
    const raw = await req.json();
    const schema=z.object({type:z.enum(["click","presave_action"]),id:z.string().uuid(),platform_name:z.string().max(64).nullable().optional(),tracking_event_id:z.string().uuid().optional(),user_agent:z.string().max(1000).optional(),device_type:z.string().max(32).optional(),attribution:z.record(z.string().max(1000)).optional()}).passthrough();
    const parsed=schema.safeParse(raw);
    if(!parsed.success) return new Response(JSON.stringify({success:false,error:"Invalid tracking request."}),{status:400,headers:{...corsHeaders,"Content-Type":"application/json"}});
    const body=parsed.data;
    const { type, id, platform_name, content_type, user_agent, device_type, action_type, email, spotify_user_id, spotify_access_token, spotify_refresh_token, token_expires_at, tiktok_attribution } = body;

    // Get client IP
    const clientIP = getClientIP(req);


    // Get geolocation from IP
    const geoData = await getGeoFromIP(clientIP);


    // Initialize Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    let result;

    if (type === "click") {
      const response=await recordFanlinkClick(body,supabase,geoData);
      return new Response(JSON.stringify(response),{status:response.status,headers:{...corsHeaders,"Content-Type":"application/json"}});
    } else if (type === "presave_action") {
      // Insert pre-save action with geo data
      const insertData: Record<string, unknown> = {
        pre_save_id: id,
        action_type: action_type || "presave",
        country: geoData.country,
        city: geoData.city,
        completed: true,
      };

      // Add optional fields
      if (email) insertData.email = email;
      if (spotify_user_id) insertData.spotify_user_id = spotify_user_id;
      if (spotify_access_token) insertData.spotify_access_token = spotify_access_token;
      if (spotify_refresh_token) insertData.spotify_refresh_token = spotify_refresh_token;
      if (token_expires_at) insertData.token_expires_at = token_expires_at;

      const { data, error } = await supabase.from("pre_save_actions").insert(insertData).select();

      if (error) {
        console.error("Error inserting pre-save action:", error);
        throw error;
      }
      result = data;
    } else {
      throw new Error("Invalid type. Must be 'click' or 'presave_action'");
    }

    return new Response(
      JSON.stringify({ success: true, data: result, geo: geoData }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error) {
    console.error("Error in track-geo function:", error);
    const errorMessage = "Tracking is temporarily unavailable.";
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 400,
      }
    );
  }
});
