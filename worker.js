/**
 * AI Command Centre - secure model gateway
 * Configure secrets in Cloudflare: GEMINI_API_KEY and GROQ_API_KEY.
 * Set ALLOWED_ORIGIN to your GitHub Pages origin.
 */
const cors = (origin) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Vary": "Origin"
});
export default {
  async fetch(request, env) {
    const siteOrigin = env.ALLOWED_ORIGIN || "https://grymredstone.github.io";
    const origin = request.headers.get("Origin") || "";
    const headers = cors(origin === siteOrigin ? siteOrigin : siteOrigin);
    if (request.method === "OPTIONS") return new Response(null, { headers });
    const url = new URL(request.url);
    if (url.pathname === "/health") return Response.json({ ok: true, service: "AI Command Centre gateway" }, { headers });
    if (url.pathname !== "/api/chat" || request.method !== "POST") return Response.json({ error: "Not found" }, { status: 404, headers });
    if (origin && origin !== siteOrigin) return Response.json({ error: "Origin not allowed" }, { status: 403, headers });
    try {
      const body = await request.json();
      const provider = body.provider === "groq" ? "groq" : "gemini";
      const message = String(body.message || "").trim().slice(0, 12000);
      const history = Array.isArray(body.history) ? body.history.slice(-10).map(m => ({
        role: m.role === "assistant" ? "assistant" : "user",
        content: String(m.content || "").slice(0, 4000)
      })) : [];
      if (!message) return Response.json({ error: "Please enter a message." }, { status: 400, headers });
      let answer = "";
      if (provider === "gemini") {
        if (!env.GEMINI_API_KEY) return Response.json({ error: "Gemini is not configured yet. Add GEMINI_API_KEY as a Worker secret." }, { status: 503, headers });
        const contents = [...history, { role: "user", parts: [{ text: message }] }].map(m => m.role === "assistant"
          ? { role: "model", parts: [{ text: m.content }] }
          : { role: "user", parts: [{ text: m.content || m.parts?.[0]?.text || "" }] });
        const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + encodeURIComponent(env.GEMINI_API_KEY), {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents, generationConfig: { temperature: 0.7, maxOutputTokens: 1500 } })
        });
        const data = await response.json();
        if (!response.ok) return Response.json({ error: data.error?.message || "Gemini request failed." }, { status: 502, headers });
        answer = data.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "No response returned.";
      } else {
        if (!env.GROQ_API_KEY) return Response.json({ error: "Groq is not configured yet. Add GROQ_API_KEY as a Worker secret." }, { status: 503, headers });
        const messages = [{ role: "system", content: "You are Jarvis, a helpful, clear and capable personal AI assistant. Be honest about what you can and cannot do." }, ...history, { role: "user", content: message }];
        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST", headers: { "Authorization": "Bearer " + env.GROQ_API_KEY, "Content-Type": "application/json" },
          body: JSON.stringify({ model: "llama-3.3-70b-versatile", messages, temperature: 0.7, max_tokens: 1500 })
        });
        const data = await response.json();
        if (!response.ok) return Response.json({ error: data.error?.message || "Groq request failed." }, { status: 502, headers });
        answer = data.choices?.[0]?.message?.content || "No response returned.";
      }
      return Response.json({ answer, provider }, { headers });
    } catch (error) {
      return Response.json({ error: "Gateway error. Check the Worker logs and try again." }, { status: 500, headers });
    }
  }
};