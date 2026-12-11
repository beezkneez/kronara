// Where kronara.app visitors come from (Jud 2026-12-11).
//
// Every page a person opens passes through the Worker, so the Worker notes the
// source once per visit and remembers it in a first-party cookie:
//   ?ref=<x>            a "Powered by Kronara" link (a studio's website/app)
//   ?utm_source=<x>     a tagged ad or post link (plus utm_campaign)
//   Referer             another website linking here
//   none of these       "direct"
// kr_src = the first source this browser came from (90 days),
// kr_last = the latest one; a demo request or waitlist sign-up carries both.
// Counts go to the D1 database bound as SOURCES (day x source visits, and one
// row per lead with its source), read by the dashboard through GET /api/sources
// with Authorization: Bearer SOURCES_KEY.

const SESSION_MIN = 30;
const FIRST_DAYS = 90;
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|whatsapp|telegram|discord|curl|wget|python|headless|lighthouse|monitor|uptime/i;

export function cleanSource(v) {
  return String(v == null ? "" : v).trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "")
    .replace(/[^a-z0-9._:\- ]/g, "").replace(/\s+/g, "-").slice(0, 80);
}

export function readCookie(request, name) {
  const m = (request.headers.get("Cookie") || "").match(new RegExp("(?:^|;\\s*)" + name + "=([^;]*)"));
  if (!m) return "";
  try { return cleanSource(decodeURIComponent(m[1])); } catch { return ""; }
}

// The source this request brings, or "" when it brings none (a click within kronara.app).
export function sourceOf(url, referer) {
  const q = url.searchParams;
  const ref = cleanSource(q.get("ref"));
  if (ref) return ref;
  const utm = cleanSource(q.get("utm_source"));
  if (utm) { const c = cleanSource(q.get("utm_campaign")); return c ? `${utm}/${c}` : utm; }
  let host = "";
  try { host = new URL(referer).hostname.toLowerCase().replace(/^www\./, ""); } catch {}
  if (host && host !== "kronara.app") return cleanSource(host);
  return "";
}

const isPage = (request, url) =>
  request.method === "GET" &&
  (request.headers.get("Accept") || "").includes("text/html") &&
  !url.pathname.startsWith("/api/") &&
  !/\.(png|jpe?g|gif|svg|webp|ico|css|js|txt|xml|json|map|woff2?)$/i.test(url.pathname) &&
  !BOT.test(request.headers.get("User-Agent") || "");

const today = () => new Date().toISOString().slice(0, 10);

// Called for every request before the page is served; returns the response with cookies set.
export async function trackPage(request, url, env, ctx, response) {
  if (!isPage(request, url)) return response;
  const ctype = response.headers.get("Content-Type") || "";
  if (!ctype.includes("text/html") || response.status !== 200) return response;

  const brought = sourceOf(url, request.headers.get("Referer") || "");
  const inSession = /(?:^|;\s*)kr_sess=1/.test(request.headers.get("Cookie") || "");
  // A new visit: no visit in the last 30 minutes, or arriving again through a tagged link.
  const newVisit = !inSession || !!brought;
  if (!newVisit) return response;
  const source = brought || "direct";

  if (env.SOURCES && ctx) {
    ctx.waitUntil(env.SOURCES.prepare(
      "INSERT INTO visits (day, source, n) VALUES (?1, ?2, 1) ON CONFLICT(day, source) DO UPDATE SET n = n + 1"
    ).bind(today(), source).run().catch((e) => console.error("sources visit", e && e.message)));
  }

  const out = new Response(response.body, response);
  const base = "; Path=/; Secure; SameSite=Lax";
  out.headers.append("Set-Cookie", `kr_sess=1; Max-Age=${SESSION_MIN * 60}${base}`);
  if (brought) {
    if (!readCookie(request, "kr_src")) out.headers.append("Set-Cookie", `kr_src=${encodeURIComponent(brought)}; Max-Age=${FIRST_DAYS * 86400}${base}`);
    out.headers.append("Set-Cookie", `kr_last=${encodeURIComponent(brought)}; Max-Age=${FIRST_DAYS * 86400}${base}`);
  }
  return out;
}

// The sources a form sender came from: first and latest, from the cookies.
export function leadSources(request) {
  const first = readCookie(request, "kr_src");
  const last = readCookie(request, "kr_last");
  return { first: first || "direct", last: last && last !== first ? last : "" };
}

export function recordLead(env, ctx, kind, src, business) {
  if (!env.SOURCES || !ctx) return;
  ctx.waitUntil(env.SOURCES.prepare(
    "INSERT INTO leads (at, kind, source, last_source, business) VALUES (?1, ?2, ?3, ?4, ?5)"
  ).bind(new Date().toISOString(), kind, src.first, src.last || null, String(business || "").slice(0, 160) || null)
    .run().catch((e) => console.error("sources lead", e && e.message)));
}

function sameKey(got, key) {
  if (key.length < 32 || got.length !== key.length) return false;
  const e = new TextEncoder();
  return crypto.subtle.timingSafeEqual(e.encode(got), e.encode(key));
}

// GET /api/sources?days=90 for the dashboard.
export async function sourcesReport(request, env, url) {
  const key = env.SOURCES_KEY || "";
  const got = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const j = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  if (!key || !env.SOURCES) return j({ ok: false, error: "not configured" }, 503);
  if (!sameKey(got, key)) return j({ ok: false, error: "unauthorized" }, 401);
  const days = Math.min(Math.max(parseInt(url.searchParams.get("days"), 10) || 90, 1), 730);
  const since = new Date(Date.now() - (days - 1) * 86400000).toISOString().slice(0, 10);
  const v = await env.SOURCES.prepare(
    "SELECT source, SUM(n) AS visits, MIN(day) AS first_day, MAX(day) AS last_day FROM visits WHERE day >= ?1 GROUP BY source"
  ).bind(since).all();
  const l = await env.SOURCES.prepare(
    "SELECT source, kind, COUNT(*) AS n, MAX(at) AS last_at FROM leads WHERE at >= ?1 GROUP BY source, kind"
  ).bind(since).all();
  const recent = await env.SOURCES.prepare(
    "SELECT at, kind, source, last_source, business FROM leads WHERE at >= ?1 ORDER BY at DESC LIMIT 25"
  ).bind(since).all();
  const by = new Map();
  const row = (s) => by.get(s) || (by.set(s, { source: s, visits: 0, demo: 0, waitlist: 0, lastDay: "" }), by.get(s));
  for (const r of v.results || []) { const x = row(r.source); x.visits = r.visits; x.lastDay = r.last_day; }
  for (const r of l.results || []) {
    const x = row(r.source); x[r.kind === "waitlist" ? "waitlist" : "demo"] += r.n;
    const d = String(r.last_at || "").slice(0, 10); if (d > x.lastDay) x.lastDay = d;
  }
  const sources = [...by.values()].sort((a, b) => (b.demo + b.waitlist) - (a.demo + a.waitlist) || b.visits - a.visits);
  return j({ ok: true, days, since, sources, recentLeads: recent.results || [] });
}
