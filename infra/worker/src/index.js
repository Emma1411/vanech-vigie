export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) {
      return new Response("Not found", { status: 404 });
    }
    const ip = request.headers.get("cf-connecting-ip") ?? "inconnu";
    const { success } = await env.LIMITER.limit({ key: ip });
    if (!success) {
      return new Response("Trop de requêtes", { status: 429 });
    }
    const headers = new Headers(request.headers);
    headers.set("x-proxy-secret", env.PROXY_SECRET);
    headers.set("x-client-ip", ip);
    return fetch(new URL(url.pathname + url.search, env.ORIGIN_URL), {
      method: request.method,
      headers,
      body: request.body,
      redirect: "manual",
    });
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(
      fetch(new URL("/api/internal/run-watches", env.ORIGIN_URL), {
        method: "POST",
        headers: { "x-proxy-secret": env.PROXY_SECRET, "x-cron-secret": env.CRON_SECRET },
      }),
    );
  },
};
