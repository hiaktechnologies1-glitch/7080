import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface MenuSummary {
  id: string;
  name: string;
  price: number;
  stock?: number | null;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { language, prompt, menu, contact } = await req.json();
    const lang = language === "ha" ? "ha" : "en";
    const menuList: MenuSummary[] = Array.isArray(menu) ? menu : [];
    const supportPhone = typeof contact === "string" && contact ? contact : "09153284938";

    const menuText = menuList
      .map((m) => `- ${m.name}: ₦${m.price} (${m.stock ?? "available"} left)`)
      .join("\n");

    let reply =
      lang === "ha"
        ? `Sannu! Ina da abinci masu dadi a 7080 Foods & Bakery. Don tambaya ko oda, kira ${supportPhone}.`
        : `Hello! 7080 Foods & Bakery has fresh meals ready today. For help or orders, call ${supportPhone}.`;

    const llmKey = Deno.env.get("OPENAI_API_KEY");
    const llmUrl = Deno.env.get("LLM_CHAT_URL") ?? "https://api.openai.com/v1/chat/completions";
    const llmModel = Deno.env.get("LLM_MODEL") ?? "gpt-4o-mini";

    if (llmKey && typeof prompt === "string" && prompt.trim()) {
      const systemPrompt = [
        "You are the AI ordering assistant for 7080 Foods & Bakery ('Dan dano me dadi.'), powered by Hiak Technologies.",
        lang === "ha"
          ? "Reply in natural, fluent Northern Nigerian Hausa (Kano/Kaduna style). Spell Naira amounts naturally (e.g., dubu biyu da dari biyar)."
          : "Reply in clear, concise English.",
        "Only recommend items from the provided menu. Keep replies to 1-3 short sentences.",
        `Remind customers of prepaid dispatch for online delivery. Support phone: ${supportPhone}.`,
      ].join(" ");

      const aiRes = await fetch(llmUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${llmKey}`,
        },
        body: JSON.stringify({
          model: llmModel,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: `Menu today:\n${menuText}\n\nCustomer: ${prompt}` },
          ],
          temperature: 0.4,
        }),
      });

      if (aiRes.ok) {
        const data = await aiRes.json();
        const content = data?.choices?.[0]?.message?.content;
        if (typeof content === "string" && content.trim()) {
          reply = content.trim();
        }
      }
    }

    let audioBase64: string | undefined;
    const ttsUrl = Deno.env.get("TTS_AUDIO_URL");
    const ttsKey = Deno.env.get("TTS_API_KEY");
    if (ttsUrl && ttsKey) {
      const ttsRes = await fetch(ttsUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "xi-api-key": ttsKey,
          Authorization: `Bearer ${ttsKey}`,
        },
        body: JSON.stringify({ text: reply, language: lang }),
      });
      if (ttsRes.ok) {
        const buf = new Uint8Array(await ttsRes.arrayBuffer());
        let binary = "";
        for (let i = 0; i < buf.length; i += 1) binary += String.fromCharCode(buf[i]);
        audioBase64 = btoa(binary);
      }
    }

    return new Response(JSON.stringify({ reply, audioBase64 }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Unexpected error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
