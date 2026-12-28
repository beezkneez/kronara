// kronara.app Worker. Everything is static files from docs/ except
// POST /api/demo-request, which emails a demo request (or, with kind:"waitlist",
// a waitlist sign-up) to the Kronara inbox
// through Resend (the same provider and sending domain kronara-admin uses).
//
// Secrets / vars (set with `npx wrangler secret put RESEND_API_KEY`):
//   RESEND_API_KEY  required; without it the endpoint answers 503 and the
//                   page falls back to opening the visitor's email app.
//   DEMO_INBOX      optional, default admin@kronara.app
//   DEMO_FROM       optional, default "Kronara Website <noreply@kronara.app>"
//   SOURCES_KEY     secret the dashboard sends to read GET /api/sources (32+ chars)
//   REFERRAL_HOOK_URL     optional, https://start.kronara.app/r-api/site-lead
//   REFERRAL_HOOK_SECRET  optional secret, the same as the dashboard's; with both
//                   set, a demo request from a partner's link (?ref=CODE) is also
//                   sent to the dashboard as that partner's lead.
// D1 binding SOURCES: visit and lead counts by source (src/sources.js, migrations/).

import { trackPage, leadSources, recordLead, sourcesReport } from "./sources.js";

const MAX = { name: 120, email: 200, phone: 40, business: 160, size: 40, notes: 3000, short: 120 };

const clip = (v, n) => String(v == null ? "" : v).trim().slice(0, n);
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

// Light per-instance throttle: a handful of requests per IP per 10 minutes.
// Not a hard guarantee (instances don't share it), but it blunts a script
// hammering the form from one address.
const hits = new Map();
function throttled(ip) {
  const now = Date.now(), win = 10 * 60 * 1000;
  const list = (hits.get(ip) || []).filter((t) => now - t < win);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 5;
}

// A referral partner's code from their link: letters and numbers, 3 to 20.
function refCode(v) {
  const c = String(v == null ? "" : v).trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  return /^[A-Z0-9]{3,20}$/.test(c) ? c : "";
}

// Tell the dashboard about a lead from a partner's link, after the visitor
// already has their answer. Never fails their request.
function sendReferralLead(env, ctx, f) {
  if (!env.REFERRAL_HOOK_URL || !env.REFERRAL_HOOK_SECRET) return;
  const p = fetch(env.REFERRAL_HOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-kronara-hook": env.REFERRAL_HOOK_SECRET },
    body: JSON.stringify({ code: f.ref, name: f.name, business: f.business, email: f.email, phone: f.phone, message: f.notes }),
  }).then((r) => { if (!r.ok) console.error("referral hook", r.status); }).catch((e) => console.error("referral hook", e && e.message));
  if (ctx && ctx.waitUntil) ctx.waitUntil(p);
}

async function demoRequest(request, env, ctx) {
  if (!env.RESEND_API_KEY) return json({ ok: false, error: "not configured" }, 503);

  // Only accept posts from our own pages.
  const origin = request.headers.get("Origin") || "";
  if (origin && !/^https:\/\/(www\.)?kronara\.app$/.test(origin)) return json({ ok: false, error: "bad origin" }, 403);

  let d;
  try { d = await request.json(); } catch { return json({ ok: false, error: "bad json" }, 400); }
  if (!d || typeof d !== "object") return json({ ok: false, error: "bad json" }, 400);

  // Honeypot: a hidden field real people never fill. Pretend success.
  if (clip(d.company_website, 200)) return json({ ok: true });

  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (throttled(ip)) return json({ ok: false, error: "slow down" }, 429);

  const f = {
    name: clip(d.name, MAX.name),
    email: clip(d.email, MAX.email),
    phone: clip(d.phone, MAX.phone),
    business: clip(d.business, MAX.business),
    staffSize: clip(d.staffSize, MAX.size),
    memberSize: clip(d.memberSize, MAX.size),
    whichDemo: clip(d.whichDemo, MAX.short) || "Both",
    interests: Array.isArray(d.interests) ? d.interests.slice(0, 10).map((x) => clip(x, MAX.short)).filter(Boolean) : [],
    notes: clip(d.notes, MAX.notes),
    heard: clip(d.heard, MAX.short),
    link: clip(d.link, MAX.short),
    waitlist: d.kind === "waitlist",
    businessType: clip(d.businessType, MAX.short),
    locations: clip(d.locations, MAX.size),
    education: clip(d.education, MAX.size),
    ref: refCode(d.ref),
  };
  if (!f.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) return json({ ok: false, error: "name and email required" }, 400);

  const rows = f.waitlist ? [
    ["Name", f.name],
    ["Email", f.email],
    ["Business", f.business],
    ["Type of business", f.businessType],
    ["Locations", f.locations],
    ["Education portal", f.education],
    ["Notes", f.notes],
  ] : [
    ["Name", f.name],
    ["Email", f.email],
    ["Phone", f.phone],
    ["Business", f.business],
    ["Staff size", f.staffSize],
    ["Member size", f.memberSize],
    ["Demo requested", f.whichDemo],
    ["Interested in", f.interests.join(", ")],
    ["Notes", f.notes],
    ["Heard about us", f.heard],
  ];
  // Where they first came from (and most recently, if different): src/sources.js.
  if (f.ref) rows.push(["Referred by", f.ref + " (referral partner)"]);
  const src = leadSources(request);
  rows.push(["Came from", src.first]);
  if (src.last) rows.push(["Latest visit from", src.last]);
  const country = request.headers.get("CF-IPCountry") || "";
  const city = (request.cf && request.cf.city) || "";
  const where = [city, country].filter(Boolean).join(", ");
  if (where) rows.push(["Sent from", where]);

  const text = rows.map(([k, v]) => `${k}: ${v || "-"}`).join("\n") + "\n\nReply to this email to answer them directly.";
  const html =
    `<table style="font:14px/1.5 -apple-system,Segoe UI,Arial,sans-serif;border-collapse:collapse">` +
    rows.map(([k, v]) =>
      `<tr><td style="padding:4px 14px 4px 0;color:#666;vertical-align:top;white-space:nowrap">${esc(k)}</td>` +
      `<td style="padding:4px 0;white-space:pre-wrap">${v ? esc(v) : "&ndash;"}</td></tr>`).join("") +
    `</table><p style="font:13px -apple-system,Segoe UI,Arial,sans-serif;color:#666">Reply to this email to answer them directly.</p>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: env.DEMO_FROM || "Kronara Website <noreply@kronara.app>",
      to: [env.DEMO_INBOX || "admin@kronara.app"],
      reply_to: f.email,
      subject: (f.waitlist
        ? `Waitlist: ${f.name}${f.business ? " (" + f.business + ")" : ""}`
        : `Demo Access Request: ${f.whichDemo} — ${f.name}${f.business ? " (" + f.business + ")" : ""}`).replace(/\s+/g, " "),
      text,
      html,
    }),
  });
  if (!res.ok) {
    console.error("Resend", res.status, (await res.text().catch(() => "")).slice(0, 300));
    return json({ ok: false, error: "send failed" }, 502);
  }
  recordLead(env, ctx, f.waitlist ? "waitlist" : "demo", src, f.business);
  if (f.ref) sendReferralLead(env, ctx, f);
  return json({ ok: true });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    // One address for search engines: www.kronara.app -> kronara.app.
    if (url.hostname === "www.kronara.app") {
      url.hostname = "kronara.app";
      return Response.redirect(url.toString(), 301);
    }
    // The workers.dev address is only for the dashboard's /api/sources call.
    if (url.hostname.endsWith(".workers.dev") && url.pathname !== "/api/sources") {
      return Response.redirect("https://kronara.app" + url.pathname + url.search, 301);
    }
    if (url.pathname === "/api/demo-request") {
      if (request.method !== "POST") return json({ ok: false, error: "POST only" }, 405);
      try { return await demoRequest(request, env, ctx); }
      catch (e) { console.error("demo-request", e && e.stack || e); return json({ ok: false, error: "server error" }, 500); }
    }
    if (url.pathname === "/api/sources") {
      if (request.method !== "GET") return json({ ok: false, error: "GET only" }, 405);
      try { return await sourcesReport(request, env, url); }
      catch (e) { console.error("sources", e && e.stack || e); return json({ ok: false, error: "server error" }, 500); }
    }
    const res = await env.ASSETS.fetch(request);
    try { return await trackPage(request, url, env, ctx, res); }
    catch (e) { console.error("track", e && e.stack || e); return res; }
  },
};
