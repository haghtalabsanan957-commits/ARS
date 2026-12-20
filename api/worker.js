/**
 * ARS API Worker
 * Public read endpoints only. Authentication, wallet mutations and admin actions
 * are intentionally not exposed until a real identity provider is configured.
 */
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, OPTIONS",
    "access-control-allow-headers": "content-type, authorization"
  }
});

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204 });
    if (url.pathname === "/api/health" && request.method === "GET") {
      return json({ ok: true, service: "ARS API", version: "0.1.0" });
    }
    if (url.pathname === "/api/games" && request.method === "GET") {
      if (!env.DB) return json({ error: "Database binding is not configured" }, 503);
      const { results } = await env.DB.prepare(
        "SELECT id, slug, title, description, category, price_coins, cover_url, is_featured, is_published FROM games WHERE is_published = 1 ORDER BY is_featured DESC, created_at DESC LIMIT 100"
      ).all();
      return json({ games: results });
    }
    return json({ error: "Not found" }, 404);
  }
};
