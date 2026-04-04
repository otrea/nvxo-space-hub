import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const dailyApiKey = Deno.env.get("VITE_DAILY_API_KEY");
  if (!dailyApiKey) {
    return new Response(JSON.stringify({ error: "Daily API key not configured" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const { roomName } = await req.json();
    if (!roomName) {
      return new Response(JSON.stringify({ error: "roomName required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Sanitize room name for Daily (lowercase, alphanumeric + hyphens, max 41 chars)
    const sanitized = roomName.replace(/[^a-zA-Z0-9-]/g, "-").toLowerCase().slice(0, 41);

    // Try to get existing room
    const getRes = await fetch(`https://api.daily.co/v1/rooms/${sanitized}`, {
      headers: { Authorization: `Bearer ${dailyApiKey}` },
    });

    if (getRes.ok) {
      const room = await getRes.json();
      return new Response(JSON.stringify({ url: room.url, name: room.name }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Create room
    const createRes = await fetch("https://api.daily.co/v1/rooms", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${dailyApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: sanitized,
        properties: {
          enable_chat: false,
          max_participants: 20,
          exp: Math.floor(Date.now() / 1000) + 3600, // 1 hour
        },
      }),
    });

    if (!createRes.ok) {
      const err = await createRes.text();
      throw new Error(`Daily API error: ${err}`);
    }

    const room = await createRes.json();
    return new Response(JSON.stringify({ url: room.url, name: room.name }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
