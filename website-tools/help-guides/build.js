// Builds the two Kronara push-notification guides (Android, iPhone) from one template.
const fs = require("fs"), path = require("path");

const css = `
:root{color-scheme:light dark;--bg:light-dark(#faf9f6,#111111);--ink:light-dark(#161616,#efece6);--mut:light-dark(#5d5a55,#a9a49b);--line:light-dark(#e6e2da,#2a2a2a);--card:light-dark(#ffffff,#1a1a1a);--gold:#d9ae68;--gold2:light-dark(#9a6f2a,#e6c288);--night:#0e0e0f}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
html{scroll-padding-top:24px}
body{margin:0;background:var(--bg);color:var(--ink);font:16.5px/1.6 Montserrat,system-ui,-apple-system,"Segoe UI",sans-serif;overflow-x:clip}
h1,h2{font-family:"Playfair Display",Georgia,serif;font-weight:600;line-height:1.08;margin:0}
h1{font-size:clamp(34px,5.4vw,54px)}
h2{font-size:clamp(26px,3.4vw,36px);margin-bottom:6px}
h3{font-size:17px;margin:0 0 4px}
p{margin:0 0 12px}
a{color:var(--gold2)}
.band{padding-block:clamp(30px,5vw,68px);padding-left:max(5vw,16px,env(safe-area-inset-left,0px));padding-right:max(5vw,16px,env(safe-area-inset-right,0px))}
.wrap{max-width:1180px;margin:0 auto}
.hero{background:var(--night);color:#f3efe7}
.hero .wrap{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);gap:clamp(24px,5vw,64px);align-items:center}
.brand{display:flex;align-items:center;gap:10px;text-decoration:none;font-weight:600;letter-spacing:.02em;color:var(--gold);margin-bottom:clamp(22px,4vw,44px)}
.brand svg{width:26px;height:26px}
.lead{font-size:clamp(17px,1.8vw,19px);color:#d6d0c4;max-width:34em;margin-top:18px}
.must{margin-top:24px;display:flex;gap:14px;align-items:flex-start;background:#1b1a17;border:1px solid #3a3326;border-radius:14px;padding:16px 18px;max-width:36em}
.must b{color:var(--gold)}
.must .k{color:#fff}  /* on-screen labels in the dark box: --ink was dark on dark */
.must svg{flex:none;width:28px;height:28px;margin-top:2px}
.phones{display:flex;justify-content:center;align-items:flex-end;gap:0;justify-self:center;width:100%;max-width:440px}
.phone{width:56%;filter:drop-shadow(0 30px 40px rgba(0,0,0,.55))}
.phones .phone+.phone{margin-left:-12%;transform:translateY(28px)}
.jump{display:flex;flex-wrap:wrap;gap:8px;margin-top:22px}
.jump a{color:#f3efe7;text-decoration:none;border:1px solid #3d3d3d;border-radius:999px;padding:9px 16px;font-size:14px;font-weight:600}
.jump a:hover,.jump a:focus-visible{border-color:var(--gold);color:var(--gold);outline:none}
section+section{border-top:1px solid var(--line)}
.sec{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);gap:clamp(20px,4vw,56px)}
.sec .intro p{color:var(--mut)}
.tag{display:inline-block;font-size:13px;font-weight:700;color:var(--gold2);margin-bottom:10px}
ol.steps{list-style:none;margin:0;padding:0;display:grid;gap:12px;counter-reset:s}
ol.steps li{counter-increment:s;display:grid;grid-template-columns:40px minmax(0,1fr);gap:14px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px 18px}
ol.steps li::before{content:counter(s);width:36px;height:36px;border-radius:50%;background:var(--gold);color:#1a1408;font-weight:700;display:grid;place-items:center;font-size:16px}
ol.steps p{margin:0;color:var(--mut);font-size:15.5px}
.k{font-weight:700;color:var(--ink);white-space:nowrap}
.ic{display:inline-block;vertical-align:-4px;width:20px;height:20px;margin:0 2px}
.note{margin-top:14px;font-size:15px;color:var(--mut);border-left:3px solid var(--gold);padding:4px 0 4px 14px}
.fix{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:14px}
.fix div{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:18px}
.alert{border:2px solid #c0392b;background:rgba(192,57,43,.09);color:inherit;border-radius:14px;padding:16px 18px;margin:0 0 22px;line-height:1.55}.alert b{color:#c0392b;display:block;font-size:16.5px;margin-bottom:4px}
.heroshot{justify-self:center;width:62%;max-width:300px;border:7px solid #1c1c1e;border-radius:30px;overflow:hidden;box-shadow:0 30px 40px rgba(0,0,0,.55);margin:0}.heroshot img{display:block;width:100%}
.fix .last{grid-column:1/-1;border:2px solid var(--gold2)}
.fix .os{display:block;font-size:12.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--gold2);margin-bottom:6px}
.subh{font-size:19px;margin:26px 0 12px}.subh:first-child{margin-top:0}
.fix p{color:var(--mut);font-size:15.5px;margin:0}
.both{background:light-dark(#f1ede4,#18160f)}
.both .wrap{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(20px,4vw,48px);align-items:center}
.apps{display:flex;gap:14px;flex-wrap:wrap}
.app{flex:1 1 160px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px;display:flex;gap:12px;align-items:center}
.app i{flex:none;width:46px;height:46px;border-radius:12px;display:grid;place-items:center;background:var(--night);color:var(--gold);font-style:normal;font-weight:700;font-family:"Playfair Display",serif;font-size:20px}
.app small{display:block;color:var(--mut);font-size:13.5px;line-height:1.35}
footer{background:var(--night);color:#a9a49b;font-size:14px}
footer .wrap{display:flex;flex-wrap:wrap;gap:10px 24px;justify-content:space-between;align-items:center}
footer b{color:var(--gold)}
.shots{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,170px),220px));gap:18px;margin-top:22px;justify-content:start}
.shots figure{margin:0}
.shots .fr{border:7px solid #1c1c1e;border-radius:30px;overflow:hidden;background:#1c1c1e;box-shadow:0 14px 30px rgba(0,0,0,.18)}
.shots img{display:block;width:100%;height:auto}
.shots figcaption{font-size:14px;color:var(--mut);margin-top:10px;line-height:1.45}
.shots figcaption b{color:var(--ink)}
@media(max-width:600px){.app{flex-basis:100%}.shots{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:820px){.hero .wrap,.sec,.both .wrap{grid-template-columns:minmax(0,1fr)}.phones{max-width:340px}}
`;

const logo = `<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="2" y="2" width="28" height="28" rx="8" fill="none" stroke="#d9ae68" stroke-width="2.4"/><path d="M11 9v14M11 16l9-7M13.5 14l7 9" fill="none" stroke="#d9ae68" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const bell = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" fill="none" stroke="#d9ae68" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 20.5a2 2 0 0 0 4 0" fill="none" stroke="#d9ae68" stroke-width="1.8" stroke-linecap="round"/></svg>`;
const shareIc = `<svg class="ic" viewBox="0 0 24 24" aria-label="Share"><path d="M12 3v12M8 7l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 11H6a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>`;
const dotsIc = `<svg class="ic" viewBox="0 0 24 24" aria-label="Menu"><circle cx="12" cy="5" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="19" r="2" fill="currentColor"/></svg>`;

// Phone drawings: a device body with a screen, a notification on top, and the key menu.
function iphoneArt() {
  const rows = [["Copy", 0], ["Add to Reading List", 0], ["Add to Home Screen", 1], ["Add Bookmark", 0]];
  return `<svg class="phone" viewBox="0 0 300 600" role="img" aria-label="An iPhone showing Safari's Share menu with Add to Home Screen picked, and a class reminder notification at the top">
  <defs><linearGradient id="bz" x1="0" x2="1"><stop offset="0" stop-color="#3a3a3c"/><stop offset="1" stop-color="#1c1c1e"/></linearGradient>
  <linearGradient id="sc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2924"/><stop offset="1" stop-color="#141311"/></linearGradient></defs>
  <rect x="6" y="4" width="288" height="592" rx="52" fill="url(#bz)"/><rect x="10" y="8" width="280" height="584" rx="48" fill="#0b0b0c"/>
  <rect x="18" y="16" width="264" height="568" rx="40" fill="url(#sc)"/>
  <rect x="112" y="26" width="76" height="22" rx="11" fill="#000"/>
  <text x="40" y="44" fill="#f2efe8" font-size="14" font-weight="600" font-family="Montserrat,sans-serif">9:41</text>
  <g transform="translate(30 66)"><rect width="240" height="64" rx="18" fill="#f4f1ea" opacity=".96"/>
   <rect x="12" y="13" width="38" height="38" rx="10" fill="#0e0e0f"/><text x="31" y="39" text-anchor="middle" fill="#d9ae68" font-size="19" font-family="Playfair Display,serif" font-weight="700">K</text>
   <text x="60" y="29" fill="#161616" font-size="12.5" font-weight="700" font-family="Montserrat,sans-serif">Your studio</text><text x="214" y="29" text-anchor="end" fill="#77736b" font-size="10.5" font-family="Montserrat,sans-serif">now</text>
   <text x="60" y="47" fill="#3e3b36" font-size="11.5" font-family="Montserrat,sans-serif">Class starts in 1 hour</text></g>
  <rect x="34" y="152" width="232" height="120" rx="14" fill="#232220"/><rect x="50" y="170" width="120" height="10" rx="5" fill="#3b3833"/><rect x="50" y="190" width="190" height="8" rx="4" fill="#33302b"/><rect x="50" y="206" width="160" height="8" rx="4" fill="#33302b"/><rect x="50" y="236" width="80" height="22" rx="11" fill="#d9ae68" opacity=".85"/>
  <g transform="translate(18 300)"><rect width="264" height="284" rx="28" fill="#f2efe8"/><rect x="112" y="8" width="40" height="5" rx="2.5" fill="#c9c4ba"/>
   ${rows.map(([t, on], i) => `<g transform="translate(14 ${30 + i * 52})"><rect width="236" height="44" rx="12" fill="${on ? "#d9ae68" : "#fff"}"/><text x="16" y="28" fill="${on ? "#1a1408" : "#2a2824"}" font-size="14" font-weight="${on ? 700 : 500}" font-family="Montserrat,sans-serif">${t}</text>${on ? `<rect x="200" y="11" width="22" height="22" rx="6" fill="none" stroke="#1a1408" stroke-width="2"/><path d="M211 16v12M205 22h12" stroke="#1a1408" stroke-width="2" stroke-linecap="round"/>` : ""}</g>`).join("")}
  </g></svg>`;
}
function androidArt() {
  const rows = [["New tab", 0], ["Bookmarks", 0], ["Add to Home screen", 1], ["Share…", 0], ["Settings", 0]];
  return `<svg class="phone" viewBox="0 0 300 600" role="img" aria-label="An Android phone showing Chrome's menu with Add to Home screen picked, and a class reminder notification at the top">
  <defs><linearGradient id="bza" x1="0" x2="1"><stop offset="0" stop-color="#3b3b3b"/><stop offset="1" stop-color="#1a1a1a"/></linearGradient>
  <linearGradient id="sca" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2824"/><stop offset="1" stop-color="#121110"/></linearGradient></defs>
  <rect x="8" y="4" width="284" height="592" rx="38" fill="url(#bza)"/><rect x="12" y="8" width="276" height="584" rx="34" fill="#0b0b0c"/>
  <rect x="18" y="14" width="264" height="572" rx="28" fill="url(#sca)"/><circle cx="150" cy="30" r="7" fill="#000"/>
  <text x="36" y="36" fill="#f2efe8" font-size="13" font-weight="600" font-family="Montserrat,sans-serif">9:41</text>
  <rect x="30" y="52" width="196" height="32" rx="16" fill="#2f2d29"/><text x="46" y="72" fill="#b9b3a7" font-size="11.5" font-family="Montserrat,sans-serif">yourstudio.app</text>
  <g fill="#f2efe8"><circle cx="252" cy="60" r="2.6"/><circle cx="252" cy="68" r="2.6"/><circle cx="252" cy="76" r="2.6"/></g>
  <rect x="34" y="100" width="232" height="110" rx="14" fill="#232220"/><rect x="50" y="118" width="120" height="10" rx="5" fill="#3b3833"/><rect x="50" y="138" width="180" height="8" rx="4" fill="#33302b"/><rect x="50" y="170" width="80" height="22" rx="11" fill="#d9ae68" opacity=".85"/>
  <g transform="translate(96 88)"><rect width="176" height="${rows.length * 46 + 16}" rx="14" fill="#f2efe8"/>
   ${rows.map(([t, on], i) => `<g transform="translate(8 ${8 + i * 46})"><rect width="160" height="40" rx="10" fill="${on ? "#d9ae68" : "transparent"}"/><text x="14" y="25" fill="${on ? "#1a1408" : "#2a2824"}" font-size="13" font-weight="${on ? 700 : 500}" font-family="Montserrat,sans-serif">${t}</text></g>`).join("")}
  </g>
  <g transform="translate(30 400)"><rect width="240" height="74" rx="18" fill="#f4f1ea" opacity=".96"/>
   <rect x="12" y="16" width="40" height="40" rx="20" fill="#0e0e0f"/><text x="32" y="43" text-anchor="middle" fill="#d9ae68" font-size="19" font-family="Playfair Display,serif" font-weight="700">K</text>
   <text x="62" y="32" fill="#161616" font-size="12.5" font-weight="700" font-family="Montserrat,sans-serif">Your studio · now</text>
   <text x="62" y="51" fill="#3e3b36" font-size="11.5" font-family="Montserrat,sans-serif">Your shift swap was approved</text></g>
  <rect x="110" y="566" width="80" height="5" rx="2.5" fill="#6d6a64"/></svg>`;
}

const shots = list => list && list.length ? `<div class="shots">${list.map(([src, alt, cap]) => `<figure><div class="fr"><img src="${src}" alt="${alt}" width="390" height="844" loading="lazy"></div><figcaption>${cap}</figcaption></figure>`).join("")}</div>` : "";
let SITE = false;
// ── The guides, grouped by who they're for. Add a new guide here and it shows in the menu on every page and on /help/. ──
const GUIDES = [
  { slug: "staff-app-notifications", title: "Staff app notifications guide", short: "Notifications in the staff app" },
  { slug: "sign-in-to-class", title: "Signing in to class with the tag", short: "Sign in to class with a tap" },
  { slug: "booking-app-notifications", title: "Booking app notifications guide", short: "Notifications in the booking app" },
  { slug: "tenants-front-desk", title: "Tenants: show the front desk when you're in", short: "Show the front desk when you're in" }
];
const SPECS = fs.existsSync(path.join(__dirname, "specs")) ? fs.readdirSync(path.join(__dirname, "specs")).filter(f => f.endsWith(".json")).sort().map(f => JSON.parse(fs.readFileSync(path.join(__dirname, "specs", f), "utf8"))) : [];
// Only guides listed in ready.txt are built (others may still be being written).
const READY = fs.existsSync(path.join(__dirname, "ready.txt")) ? fs.readFileSync(path.join(__dirname, "ready.txt"), "utf8").split(/\s+/).filter(Boolean) : null;
if (READY) SPECS.splice(0, SPECS.length, ...SPECS.filter(sp => READY.includes(sp.slug)));
const GROUPS = [
  { name: "Staff", slugs: ["staff-app-notifications", "sign-in-to-class"] },
  { name: "Students", slugs: ["booking-app-notifications", "sign-in-to-class"] },
  { name: "Tenants", slugs: ["tenants-front-desk"] }
];
for (const sp of SPECS) {
  GUIDES.push({ slug: sp.slug, title: sp.title, short: sp.short });
  for (const gname of [].concat(sp.group)) { let g = GROUPS.find(x => x.name === gname); if (!g) { g = { name: gname, slugs: [] }; GROUPS.push(g); } g.slugs.push(sp.slug); }
}
const navCss = `.hnav{position:sticky;top:0;z-index:50;background:rgba(14,14,14,.92);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-bottom:1px solid rgba(255,255,255,.08)}
.hnav-in{max-width:1120px;margin:0 auto;padding:10px clamp(18px,4vw,40px);display:flex;align-items:center;justify-content:space-between;gap:12px;position:relative}
.hnav-brand{display:flex;align-items:center;gap:9px;color:#e9c987;font-weight:600;text-decoration:none;font-size:15px}.hnav-brand svg{width:26px;height:26px}
.hnav-btn{font:inherit;font-weight:600;font-size:14px;color:#f3efe6;background:transparent;border:1px solid rgba(255,255,255,.22);border-radius:999px;padding:8px 16px;cursor:pointer;display:flex;align-items:center;gap:8px}
.hnav-btn:hover,.hnav-btn[aria-expanded=true]{border-color:#e9c987;color:#e9c987}
.hnav-panel{position:absolute;right:clamp(18px,4vw,40px);top:calc(100% + 8px);width:min(620px,calc(100vw - 36px));background:#1a1a1a;border:1px solid rgba(255,255,255,.12);border-radius:18px;padding:18px;box-shadow:0 24px 50px rgba(0,0,0,.5);display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:14px 22px}
.hnav-panel[hidden]{display:none}
.hnav-g h4{margin:0 0 6px;font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;color:#a79a80}
.hnav-g a{display:block;padding:7px 10px;margin:0 -10px;border-radius:10px;color:#f3efe6;text-decoration:none;font-size:14.5px;line-height:1.35}
.hnav-g a:hover{background:rgba(255,255,255,.06)}.hnav-g a[aria-current=page]{color:#e9c987;font-weight:700;background:rgba(233,201,135,.08)}
.hnav-all{grid-column:1/-1;border-top:1px solid rgba(255,255,255,.1);padding-top:12px}.hnav-all a{color:#e9c987;font-weight:700;text-decoration:none;font-size:14px}
@media (max-width:600px){.hnav-panel{left:18px;right:18px;width:auto}}`;
function navHtml(current) {
  const by = Object.fromEntries(GUIDES.map(g => [g.slug, g]));
  return `<nav class="hnav" aria-label="Help guides"><div class="hnav-in">
<a class="hnav-brand" href="/help/">${logo}<span>Kronara help</span></a>
<button class="hnav-btn" type="button" aria-expanded="false" aria-controls="hnavPanel"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>All guides</button>
<div class="hnav-panel" id="hnavPanel" hidden>${GROUPS.map(gr => `<div class="hnav-g"><h4>${gr.name}</h4>${gr.slugs.map(sl => `<a href="/help/${sl}"${sl === current ? ' aria-current="page"' : ""}>${by[sl].short}</a>`).join("")}</div>`).join("")}<div class="hnav-all"><a href="/help/">Help home →</a></div></div>
</div></nav>
<script>(function(){var b=document.querySelector(".hnav-btn"),p=document.getElementById("hnavPanel");function set(o){p.hidden=!o;b.setAttribute("aria-expanded",o?"true":"false");}
b.addEventListener("click",function(e){e.stopPropagation();set(p.hidden);});document.addEventListener("click",function(e){if(!p.hidden&&!p.contains(e.target))set(false);});
document.addEventListener("keydown",function(e){if(e.key==="Escape")set(false);});})();</script>`;
}
function page(o) {
  const steps = list => `<ol class="steps">${list.map(([h, p]) => `<li><div><h3>${h}</h3><p>${p}</p></div></li>`).join("")}</ol>`;
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${o.title}${SITE ? " · Kronara" : ""}</title>${SITE ? `<meta name="description" content="${o.search}"><link rel="icon" href="/favicon-32.png">` : ""}
<meta name="claude:search" content="${o.search}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&family=Playfair+Display:wght@600;700&display=swap" rel="stylesheet">
<style>${css}${SITE ? navCss : ""}</style></head><body>
${SITE ? navHtml((GUIDES.find(g => g.title === o.title) || {}).slug) : ""}
<header class="band hero"><div class="wrap"><div>
${SITE ? "" : `<div class="brand">${logo}<span>Kronara help</span></div>`}
<h1>${o.h1}</h1>
<p class="lead">${o.lead}</p>
${o.must ? `<div class="must">${bell}<div>${o.must}</div></div>` : ""}
<nav class="jump" aria-label="On this page">${o.jump.map(([id, t]) => `<a href="#${id}">${t}</a>`).join("")}</nav>
</div>${o.art}</div></header>
<main>
${o.sections.map(s => `<section class="band" id="${s.id}"><div class="wrap sec"><div class="intro"><span class="tag">${s.tag}</span><h2>${s.h}</h2>${s.intro}</div><div>${s.alert ? `<div class="alert"><b>${s.alert[0]}</b> ${s.alert[1]}</div>` : ""}${s.body.call ? s.body() : steps(s.body)}${s.note ? `<p class="note">${s.note}</p>` : ""}${shots(s.shots)}</div></div></section>`).join("\n")}
${o.other || ""}
${SITE ? `<section class="band both"><div class="wrap" style="display:block"><span class="tag">More help</span><p style="margin-top:8px"><a href="/help/" style="color:var(--gold2);font-weight:700">See every Kronara guide →</a></p></div></section>` : ""}
</main>
<footer class="band"><div class="wrap"><span><b>Kronara</b> · runs your studio's staff and student apps</span><span>Still stuck? Ask Kora in the app, then tap Talk to a human.</span></div></footer>
</body></html>`;
}


const iosSteps = [["Open your studio's app link in Safari","Use the link your studio sent you and sign in."],["Tap Share","Tap ${shareIc} at the bottom of the screen (at the top on iPad). On newer iOS it may sit behind the ⋯ button."],["Tap <span class='k'>Add to Home Screen</span>","Scroll down the list if you don't see it. If there's an <span class='k'>Open as Web App</span> switch, leave it on. Then tap <span class='k'>Add</span>."],["Open it from the new icon","Close Safari and tap your studio's icon on the Home Screen. Always open it from there from now on. It has its own sign-in, so you may need to sign in once more."]].map(([a,b]) => [a, b.replace("${shareIc}", shareIc)]);
const androidSteps = bar => [["Open your studio's app link in Chrome", "Use the link your studio sent you and sign in."],
  ["Tap <span class='k'>Install</span> on the bar at the bottom", "The bar says <span class='k'>" + bar + "</span>. Chrome then asks once more, so tap <span class='k'>Install</span> again."],
  ["No bar? Use Chrome's menu", "Tap " + dotsIc + " at the top right of Chrome, then <span class='k'>Add to Home screen</span> or <span class='k'>Install app</span>."],
  ["Open it from the new icon", "Find your studio's icon on your Home screen or in your app drawer, and open it from there from now on."]];
const fixes = extra => `<div class="fix">
  <div><span class="os">iPhone</span><h3>Opened from Safari?</h3><p>Notifications never work in a Safari tab. Close it and use the icon on your Home Screen. No icon? Go back to the iPhone install steps.</p></div>
  <div><span class="os">iPhone</span><h3>Allow them for the app</h3><p>Open the <b>Settings</b> app, scroll down to your studio's app, tap <b>Notifications</b> and turn on <b>Allow Notifications</b>. You need iOS 16.4 or later (Settings, General, About).</p></div>
  <div><span class="os">iPhone</span><h3>Focus is on</h3><p>A Focus like Sleep or Work holds notifications. Swipe down from the top right and turn it off, or add your studio's app to its allowed apps.</p></div>
  <div><span class="os">Android</span><h3>Allow them for the app</h3><p>Press and hold the app's icon, tap <b>App info</b>, then <b>Notifications</b>, and turn them all on. Then swipe the app away in Recents and open it again.</p></div>
  <div><span class="os">Android</span><h3>Tapped Block by mistake?</h3><p>In Chrome: ⋮, <b>Settings</b>, <b>Site settings</b>, <b>All sites</b>, your studio's address, <b>Delete data &amp; reset permissions</b>. Then sign in again and turn notifications back on.</p></div>
  <div><span class="os">Android</span><h3>Battery saving</h3><p>Some phones put apps to sleep. On Samsung: Settings, <b>Battery</b>, <b>Background usage limits</b>, and take Chrome and your studio's app off the sleeping lists.</p></div>
  <div><span class="os">Both</span><h3>New phone, or removed the app?</h3><p>Notifications belong to one phone and one install. After a new phone, a reset, or adding the app again, sign in and turn them on again.</p></div>${extra || ""}<div class="last"><span class="os">Still nothing?</span><h3>Remove the app and add it again</h3><p>If you've done all of this and they still don't come through, start fresh. Press and hold the app's icon on your home screen. On iPhone tap <b>Remove App</b>, then <b>Delete from Home Screen</b>. On Android tap <b>Uninstall</b> (or drag it to <b>Uninstall</b>). Then install it again with the steps for your phone above, sign in, and turn notifications on again. This fixes most of the stubborn cases.</p></div></div>`;
const must = "<b>iPhone: add the app to your Home Screen first. This is required.</b> iPhones only send notifications from an app on the Home Screen, never from a browser tab. <b>Android:</b> installing it is optional, but more reliable.";
const jump = [["iphone", "Install on iPhone"], ["android", "Install on Android"], ["turn-on", "Turn on notifications"], ["fix", "Not getting them?"]];
const art = '<div class="phones">' + iphoneArt() + androidArt() + '</div>';
const other = (tag, h, p) => `<section class="band both"><div class="wrap"><div><span class="tag">${tag}</span><h2>${h}</h2><p style="color:var(--mut)">${p}</p></div><div class="apps"><div class="app"><i>S</i><div><b>Staff app</b><small>Shifts, hours, team chat, and booking your own classes</small></div></div><div class="app"><i>B</i><div><b>Booking app</b><small>For students: classes, passes, reminders</small></div></div></div></div></section>`;


function buildAll(site) {
  SITE = site;

  const tapPhone = [["iPhone", "Unlock it and hold the <b>top edge</b> of the phone against the sticker for a second. A banner pops up at the top: tap it."],
                    ["Android", "Unlock it and hold the <b>middle of the back</b> of the phone against the sticker. If nothing happens, turn on NFC: Settings, Connected devices (or Connections), <b>NFC</b>."]];
  const tapFix = (extra) => `<div class="fix">
    <div><span class="os">iPhone</span><h3>Nothing happens</h3><p>The phone has to be unlocked, and the reader is at the top edge, not the middle. iPhone XS and newer read stickers by themselves. On older iPhones, add <b>NFC Tag Reader</b> to Control Centre and tap it first.</p></div>
    <div><span class="os">Android</span><h3>Nothing happens</h3><p>NFC is probably off: Settings, Connected devices (or Connections), <b>NFC</b>. Phone cases with a metal plate or card wallet can block it too.</p></div>
    <div><span class="os">Both</span><h3>It says “Tap the sticker”</h3><p>You opened the page from a bookmark or your history. Each tap carries a fresh code, so tap the sticker itself every time.</p></div>
    <div><span class="os">Both</span><h3>Signed in as someone else</h3><p>Tap <b>Not you? Sign out</b> and sign in with your own email or username and password.</p></div>${extra || ""}</div>`;
  
  const signin = page({
    title: "Signing in to class with the tag",
    search: "A Kronara help guide for students and staff: checking in to class by tapping the studio's check-in sticker with an iPhone or Android phone, how staff use the same tap to put the class they teach on their time card, and fixes for common problems.",
    h1: "Sign in to class with a tap",
    lead: "Hold your phone to the check-in sticker at the studio and you're signed in. Students are checked in to their class. Staff get the class they teach on their time card.",
    must: "<b>Staff: tapping in is the only way your time card fills itself in.</b> If you don't tap, the class won't be on your time card and you'll have to add it by hand.",
    jump: [["first", "The first time"], ["students", "Students"], ["staff", "Staff"], ["fix", "Not working?"]],
    art: '<figure class="heroshot"><img src="img/tap-student.webp" alt="The check-in page saying You\'re checked in!"></figure>',
    sections: [
      { id: "first", tag: "Part one", h: "The first time", intro: "<p>Once per phone. After that it's one tap.</p>",
        body: [["Find the check-in sticker", "It's by the front desk or the door of the studio."],
               ...tapPhone.map(([a, b]) => ["Tap it: " + a, b]),
               ["Sign in once", "The check-in page opens. Sign in with the email or username and password you use for the studio's app. Your phone stays signed in for 60 days, so next time there's nothing to type."]] },
      { id: "students", tag: "Part two", h: "Students", intro: "<p>For anyone booked into a class.</p>",
        body: [["Tap the sticker when you arrive", "You're checked in to the class you're booked into. You'll see <span class='k'>You're checked in!</span>"],
               ["Booked into more than one class today?", "They're listed underneath. Tap <span class='k'>Check in</span> next to each, or <span class='k'>Check in to all</span>."],
               ["It says “See the front desk”", "That class can't be checked in from your phone, for example when something needs sorting with your pass. Pop over to the desk."]],
        shots: [["img/tap-student.webp", "The check-in page saying You're checked in! with a second class below and its Check in button", "<b>Checked in.</b> Later classes today are listed with their own button."]] },
      { id: "staff", tag: "Part three", h: "Staff", intro: "<p>The same tap, when you're teaching.</p>",
        body: [["Tap the sticker when you arrive to teach", "Under <span class='k'>Teaching today?</span>, your class goes straight onto your time card at your rate for it. You'll see <span class='k'>Added to your time card</span>."],
               ["Covering someone else's class?", "Tap <span class='k'>I'm covering this</span>, then <span class='k'>Yes, I'm covering</span>. The class moves to you on the schedule, and the person scheduled and the managers are told. Students aren't emailed."],
               ["No rate for that class yet?", "It's still added. Then it asks what you make an hour for it, with a switch to save that as your rate for the class. Tap <span class='k'>Later</span> to add it on your time card instead."],
               ["No tap, no time card entry", "Tapping in is the only way your time card fills itself in. Forgot? Add the class to your time card by hand in the staff app."]],
        note: "Taking a class yourself? The same tap checks you in as a student too.",
        shots: [["img/tap-teach.webp", "The check-in page showing Teaching today? with one class Added to your time card and another with an I'm covering this button", "<b>Teaching today?</b> Your class is added. Covering? Tap the button."]] },
      { id: "fix", tag: "Part four", h: "Not working?", intro: "<p>Most problems are one of these.</p>", body: () => tapFix() }
    ]
  });
  
  const tenant = page({
    title: "Tenants: show the front desk when you're in",
    search: "A Kronara help guide for tenants who rent space at a studio: letting the front desk know you're in, with a client or out by tapping the check-in sticker or from your portal, and syncing a Google, Outlook or Apple calendar so appointments show you as with a client. Only the times are shared.",
    h1: "Let the front desk know you're in",
    lead: "Front desk sees who's upstairs, who's with a client and who's gone, so they know who to send up and when to lock the doors. Tap the sticker, or let your calendar do it.",
    must: "<b>Only the times are shared.</b> If you sync a calendar, the studio reads when you're busy and nothing else: not what the appointment is, who it's with, where, or any notes.",
    jump: [["tap", "Tap the sticker"], ["buttons", "From your portal"], ["calendar", "Sync your calendar"], ["off", "Turning it off"]],
    art: '<figure class="heroshot"><img src="img/tenant-tap.webp" alt="You rent space here, with In the studio, With a client and Out buttons"></figure>',
    sections: [
      { id: "tap", tag: "Part one", h: "Tap the sticker", intro: "<p>The quickest way, using the studio's check-in sticker.</p>",
        body: [...tapPhone.map(([a, b]) => ["Tap it: " + a, b]),
               ["Sign in the first time", "Use the email and password for your tenant portal. Your phone stays signed in after that."],
               ["Pick how you are", "Under <span class='k'>You rent space here</span>, tap <span class='k'>In the studio</span>, <span class='k'>With a client</span> or <span class='k'>Out</span>. Add how long you'll be if you know."],
               ["Leaving? Tap Out", "Front desk then knows you've gone. Everyone resets at the end of the studio day anyway."]],
        shots: [["img/tenant-tap.webp", "The check-in page for a tenant: You rent space here, with In the studio, With a client and Out", "<b>After a tap.</b> One button tells the front desk."]] },
      { id: "buttons", tag: "Part two", h: "From your portal", intro: "<p>No sticker handy? The same buttons are on your tenant portal, and on Home in the staff app if you're also on staff.</p>",
        body: [["Open your tenant portal", "Use the link the studio sent you. If you're on staff too, open Home in the staff app."],
               ["Find <span class='k'>In the studio</span>", "Tap <span class='k'>In the studio</span>, <span class='k'>With a client</span> or <span class='k'>Out</span>, and pick how long you'll be."]],
        shots: [["img/tenant-status.webp", "The In the studio card with the three buttons, an until time, the Show the front desk switch and Sync your work calendar", "<b>The In the studio card</b>, with the calendar sync below."]] },
      { id: "calendar", tag: "Part three", h: "Sync your calendar", intro: "<p>Optional. While one of your appointments is on, front desk sees <b>With a client</b> even if you don't tap.</p>",
      alert: ["🔒 The studio only ever sees the date and time.", "Nothing else from your calendar is read or kept: not the appointment's name, who it's with, where it is, or any notes. Front desk sees “With a client until 3:00” and your busy times for the next 7 days, and that's all."],
        body: [["Open <span class='k'>Sync your work calendar</span>", "On the In the studio card, tap <span class='k'>Set up</span>."],
               ["Copy your calendar's link", "<b>Google:</b> on a computer, Google Calendar, ⚙ Settings, your calendar under “Settings for my calendars”, <i>Integrate calendar</i>, copy <i>Secret address in iCal format</i>.<br><b>Outlook:</b> Settings, Calendar, Shared calendars, <i>Publish a calendar</i>, choose <i>Can view when I'm busy</i>, Publish, copy the <i>ICS</i> link.<br><b>Apple (iCloud):</b> in the Calendar app, share the calendar as a <i>Public Calendar</i> and copy the link."],
               ["Paste it and tap <span class='k'>Connect</span>", "It checks the link straight away. Once connected, front desk sees “With a client until 3:00” during an appointment, and can tap your name to see your busy times for the next 7 days: the times only."],
               ["Change or stop it any time", "Tap <span class='k'>Change</span> to paste a new link, or <span class='k'>Disconnect</span>."]],
        shots: [["img/tenant-calendar.webp", "Sync your work calendar opened, with the We only take the times note, the steps for Google, Outlook and Apple, and the Connect button", "<b>Set up</b> shows the steps and the privacy note."]] },
      { id: "off", tag: "Part four", h: "Turning it off", intro: "<p>It's on unless you turn it off.</p>",
        body: [["Switch off <span class='k'>Show the front desk when I'm in</span>", "It's on the In the studio card. Front desk then sees that you've opted out, so they won't expect updates from you."],
               ["Changed your mind?", "Switch it back on. Nothing else needs setting up again, unless you disconnected your calendar."]] }
    ]
  });
  
  const staff = page({
    title: "Staff app notifications guide",
    search: "A Kronara help guide for staff: installing the studio's staff app on an iPhone or Android phone, then turning on push notifications, sending a test, and fixing common problems. Real screenshots of the staff app in Staff view.",
    h1: "Notifications in the staff app",
    lead: "Hear about shift offers, covers, messages and pay the moment they happen. It takes about two minutes, once on each phone.",
    must, jump: [["iphone", "Install on iPhone"], ["android", "Install on Android"], ["turn-on", "Turn on notifications"], ["chat", "Chat check"], ["fix", "Not getting them?"]], art,
    sections: [
      { id: "iphone", tag: "Part one", h: "Install on iPhone", intro: "<p>Use <b>Safari</b>. The app shows a tip at the bottom with the same steps.</p>", body: iosSteps,
        shots: [["img/ios-staff-install.webp", "The staff app in Safari with the Install on your iPhone tip at the bottom", "<b>On iPhone</b>, the tip says what to tap."]] },
      { id: "android", tag: "Part two", h: "Install on Android", intro: "<p>Use <b>Chrome</b>. Samsung Internet works too, with the same menu under ☰.</p>", body: androidSteps("Install this app"),
        shots: [["img/android-staff-install.webp", "The staff app with the Install this app bar and its Install button at the bottom", "<b>On Android</b>, tap Install."]] },
      { id: "turn-on", tag: "Part three", h: "Turn on notifications", intro: "<p>Do this in the installed app, signed in as yourself.</p>",
        body: [["Tap <span class='k'>Turn on notifications</span>", "It's on the card at the top of Home. Or tap your picture at the top right, then <span class='k'>Alerts</span>, and switch on <span class='k'>Push notifications</span>."],
               ["Tap <span class='k'>Allow</span>", "Your phone asks once whether the app may send notifications."],
               ["Send yourself a test", "On Alerts, tap <span class='k'>Send a test notification to me</span>. It should arrive within a few seconds."],
               ["Pick what you hear about", "Further down Alerts, each kind of notification has its own switch."]],
        shots: [["img/staff-push-home.webp", "Staff app Home with the cards asking to turn on notifications for this device", "<b>Home.</b> Tap Turn on notifications."],
                ["img/staff-alerts.webp", "Staff app Alerts with the Push notifications switch and the Send a test notification to me button", "<b>Alerts.</b> The switch and the test button."]] },
      { id: "chat", tag: "Quick check", h: "Not getting chat notifications?", intro: "<p>Chat tells you itself. Open it and look at the top.</p>",
        body: [["Tap <span class='k'>Chat</span>", "It's in the bar along the bottom of the app."],
               ["Look at the bell at the top", "If it's red and says <span class='k'>Off</span>, chat notifications aren't reaching this phone, and the line underneath says why."],
               ["Tap the fix it offers", "Usually <span class='k'>Turn them on for this device</span>. Then tap the bell to see your chat switches, and <span class='k'>Send me a test</span>."],
               ["No red bell?", "Then chat notifications are on for this phone. If they still don't show, work through the list below."]],
        shots: [["img/staff-chat-off.webp", "The staff app Chat screen with a red bell saying Off and the line You won't receive notifications for chat, Turn them on for this device", "<b>Red bell, Off:</b> this phone won't get chat notifications. Tap the link to fix it."]] },
      { id: "fix", tag: "Part four", h: "Not getting them?", intro: "<p>Work down these in order. Most phones are fixed by the first one for their kind.</p>", body: () => fixes() }
    ],
    other: other("Take classes too?", "Booking is built in", "You can book your own classes inside the staff app, so there's no second app to install. This guide is all you need.")
  });
  
  const booking = page({
    title: "Booking app notifications guide",
    search: "A Kronara help guide for students: installing the studio's booking app on an iPhone or Android phone, then turning on push notifications for class reminders, sending a test, and fixing common problems. Real screenshots of the booking app.",
    h1: "Notifications in the booking app",
    lead: "Get class reminders, waitlist spots and class changes the moment they happen. It takes about two minutes, once on each phone.",
    must, jump, art,
    sections: [
      { id: "iphone", tag: "Part one", h: "Install on iPhone", intro: "<p>Use <b>Safari</b>. The app shows a bar at the bottom with the same steps.</p>", body: iosSteps,
        shots: [["img/ios-student-install.webp", "The booking app in Safari with the Add to your home screen bar, saying tap Share then Add to Home Screen", "<b>On iPhone</b>, the bar says what to tap."]] },
      { id: "android", tag: "Part two", h: "Install on Android", intro: "<p>Use <b>Chrome</b>. Samsung Internet works too, with the same menu under ☰.</p>", body: androidSteps("Add to your home screen"),
        shots: [["img/android-student-install.webp", "The booking app with the Add to your home screen bar and its Install button", "<b>On Android</b>, tap Install."]] },
      { id: "turn-on", tag: "Part three", h: "Turn on notifications", intro: "<p>Do this in the installed app, signed in as yourself.</p>",
        body: [["Tap your picture", "It's at the top right. Then tap <span class='k'>Notifications &amp; preferences</span>."],
               ["Switch on <span class='k'>Push notifications (this device)</span>", "Your phone asks once whether the app may send notifications. Tap <span class='k'>Allow</span>."],
               ["Send yourself a test", "Tap <span class='k'>Send me a test notification</span>. It should arrive within a few seconds."],
               ["Pick what you hear about", "Class reminders, class changes and waitlist spots each have their own switch on the same screen, and you can pick how long before class to be reminded."]],
        shots: [["img/student-menu.webp", "The booking app menu after tapping your picture, with Notifications and preferences at the bottom", "<b>Tap your picture</b>, then Notifications &amp; preferences."],
                ["img/student-push.webp", "Notifications and preferences with the Push notifications (this device) switch and the Send me a test notification button", "<b>Switch it on</b>, then send a test."]] },
      { id: "fix", tag: "Part four", h: "Not getting them?", intro: "<p>Work down these in order. Most phones are fixed by the first one for their kind.</p>", body: () => fixes() }
    ],
    other: other("Work at the studio?", "Use the staff app instead", "Staff don't need this app. The staff app has booking built in, so install that one and follow the staff app guide.")
  });
  
  
  const fromSpecs = {};
  for (const sp of SPECS) fromSpecs[sp.slug] = page(Object.assign({}, sp, {
    art: sp.heroImg ? '<figure class="heroshot"><img src="' + sp.heroImg + '" alt=""></figure>' : '<div class="phones">' + iphoneArt() + androidArt() + '</div>'
  }));
  return Object.assign({ staff, booking, signin, tenant }, fromSpecs);
}
const out = __dirname;
const A = buildAll(false);
for (const [k, v] of Object.entries(A)) fs.writeFileSync(path.join(out, k + ".html"), v);
const B = buildAll(true);
fs.mkdirSync(path.join(out, "site"), { recursive: true });
const names = { staff: "staff-app-notifications", booking: "booking-app-notifications", signin: "sign-in-to-class", tenant: "tenants-front-desk" }; for (const sp of SPECS) names[sp.slug] = sp.slug;
for (const [k, v] of Object.entries(B)) fs.writeFileSync(path.join(out, "site", names[k] + ".html"), v);
console.log("built", Object.keys(A).join(", "));

// ── kronara.app/help/ index ──
const cards = [
  ["staff-app-notifications", "For staff", "Notifications in the staff app", "Install the staff app on iPhone or Android, turn on notifications, and check Chat when messages aren't coming through.", "img/staff-chat-off.webp"],
  ["sign-in-to-class", "Students & staff", "Sign in to class with a tap", "Tap the check-in sticker to check in. For staff, it's what puts the class you teach on your time card.", "img/tap-teach.webp"],
  ["tenants-front-desk", "For tenants", "Let the front desk know you're in", "Tap in, out or with a client, and sync your calendar so appointments show by themselves. Only the times are shared.", "img/tenant-status.webp"],
  ["booking-app-notifications", "For students", "Notifications in the booking app", "Install the booking app and turn on class reminders, waitlist spots and class changes.", "img/student-push.webp"]
];
for (const sp of SPECS) cards.push([sp.slug, "", sp.short, sp.card.desc, sp.card.img]);
const helpIndex = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Help · Kronara</title>
<meta name="description" content="Kronara help: step-by-step guides for staff, students and tenants using their studio's Kronara apps.">
<link rel="icon" href="/favicon-32.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&family=Playfair+Display:wght@600;700&display=swap" rel="stylesheet">
<style>${css}${navCss}
.hgroup{margin:0 0 14px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:var(--gold2)}.hgroup:not(:first-child){margin-top:40px}
.hgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:18px}
.hcard{display:flex;flex-direction:column;background:var(--card);border:1px solid var(--line);border-radius:18px;overflow:hidden;text-decoration:none;color:inherit;transition:transform .15s ease,box-shadow .15s ease}
.hcard:hover{transform:translateY(-2px);box-shadow:0 14px 30px rgba(0,0,0,.12)}
.hcard .pic{height:190px;overflow:hidden;background:#141414;display:flex;justify-content:center;padding-top:18px}
.hcard .pic img{width:58%;border:5px solid #1c1c1e;border-bottom:0;border-radius:20px 20px 0 0;align-self:flex-start}
.hcard .txt{padding:18px 20px 22px}.hcard h3{margin:6px 0 8px;font-size:18px}.hcard p{margin:0;color:var(--mut);font-size:14.5px;line-height:1.55}
.hcard .go{margin-top:12px;font-weight:700;color:var(--gold2);font-size:14px}
</style></head><body>
${navHtml("")}
<header class="band hero"><div class="wrap" style="display:block"><div>
<h1>How can we help?</h1>
<p class="lead">Short guides with real screenshots, for everyone who uses their studio's Kronara apps: staff, students and tenants.</p>
</div></div></header>
<main><section class="band"><div class="wrap" style="display:block">
${GROUPS.map(gr => `<h2 class="hgroup">For ${gr.name.toLowerCase()}</h2><div class="hgrid">${gr.slugs.map(sl => cards.find(c => c[0] === sl)).map(([slug, tag, h, p, img]) => `<a class="hcard" href="/help/${slug}"><div class="pic"><img src="/help/${gr.name === "Students" && slug === "sign-in-to-class" ? "img/tap-student.webp" : img}" alt="" loading="lazy"></div><div class="txt"><h3>${h}</h3><p>${p}</p><div class="go">Read the guide →</div></div></a>`).join("")}</div>`).join("")}
</div></section></main>
<footer class="band"><div class="wrap"><span><b>Kronara</b> · runs your studio's staff and student apps</span><span>Still stuck? Ask Kora in the app, then tap Talk to a human.</span></div></footer>
</body></html>`;
fs.writeFileSync(path.join(out, "site", "index.html"), helpIndex);
console.log("help index built");
