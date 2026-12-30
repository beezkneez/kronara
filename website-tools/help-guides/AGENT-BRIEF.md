# Brief: writing a Kronara help guide

You are writing one or two step-by-step help guides for the Kronara studio apps, with real screenshots.
They go on kronara.app/help next to four finished ones. Read one finished guide to match the tone:
`C:\Users\judbe\AppData\Local\Temp\claude\s\701887104325\scratchpad\guides\site\sign-in-to-class.html`
(and the builder `...\guides\build.js` if you want to see how a spec becomes a page).

## Where things are
- App code (READ ONLY: never edit, commit or push anything there): `C:\dev\Aradia Staff\aradia-chat-reply`
  - Staff app screens: `client/<area>/*.js|html`; server routes: `server/<area>/*.js`; member/booking app: `member/`.
  - `docs/CODE_MAP.md` maps features to files. `docs/kb/*.md` is the in-app assistant's knowledge base: a good start, but check claims against the code.
- Staging staff app: https://staging.kronara.app (add `?look=off`). Booking app: https://book-staging.kronara.app
- NEVER open or touch live sites (aradiafitness.app, aradia.kronara.app, any non-staging host).

## Facts
- Describe only what the code really does today. If a feature is behind a studio switch or permission, say so in the guide in plain words ("Your studio may need to turn this on" / "Only trainers see this").
- If something is only on staging and not live yet, say so in your report (not in the guide).
- Before writing a step, find the actual button/label text in the code and use it exactly.

## Writing style
- Plain, short sentences for people who aren't technical. Second person ("Tap…", "You'll see…").
- Exact on-screen labels go in `<span class='k'>Label</span>`; emphasis in `<b>`.
- Say "your studio", never a studio's name. Say "password", never PIN. The admin area is called **Staff** on screen (write "Staff → Team → …", never "Admin → …"). Any AI feature is **Kora**, never Claude.
- Each section: 2–5 steps. Each guide: 3–5 sections. Keep it skimmable.

## Screenshots (chrome-devtools MCP tools; load them with ToolSearch)
1. `new_page` with `isolatedContext` set to the context name you were given (keeps you separate from other agents). Always pass your `pageId`.
2. `emulate`: viewport `390x844x3,mobile,touch`, userAgent `Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1`, colorScheme light.
3. Sign in: on https://staging.kronara.app/?look=off run `evaluate_script` with `sourcePath` = `C:\Users\judbe\AppData\Local\Temp\claude\s\701887104325\scratchpad\slogin.js`. Do NOT read, print or copy that file: it holds a password. It returns "ok ADMIN". Then reload.
4. After load (wait ~4 s): `setTheme_('aradia', true)` (dark Aradia theme; the `true` means it isn't saved to the account).
   - **Staff guides:** switch to Staff view with `_staffViewToggle_()` (wait ~6 s; you become the test staff member "Avery Test-Instructor"), then set the theme again. Leave with `exitImpersonation_()` only when done.
   - **Manager guides:** stay signed in as the admin.
   - Navigate with the app's own functions where possible (`go('home')`, `go('chat')`, `go('portal')` …; find them in the code).
5. Before EVERY screenshot, clean up:
   - Hide fixed overlays: beta testing tab, Kora button, `#bookingTestBanner`, `#impersonateBanner`, install bars/tips, toasts, debug "freeze" badges, reminder or onboarding pop-ups, any overlay/modal not part of the step.
   - Hide or replace anything showing real people: real staff/student names, emails, phone numbers, the "Hours outstanding" card, "N staff haven't submitted" rows. Where a list needs names to make sense, edit the DOM to fictional names (e.g. "Sam R.", "Jordan K.").
   - Look at a quick low-quality jpeg first; only save when it is clean.
6. Save with `take_screenshot` format `webp`, quality 72, to `C:\Users\judbe\AppData\Local\Temp\claude\s\701887104325\scratchpad\guides\img\<slug>-<n>.webp`. 2–4 shots per guide.
- You may change STAGING data only when a screen needs something in it (e.g. give the test staff member a class today). Keep it minimal, never send real emails/texts/pushes, never touch payments or Stripe, and list every change in your report (undo it if it would confuse anyone).

## Output
Write one JSON file per guide to `C:\Users\judbe\AppData\Local\Temp\claude\s\701887104325\scratchpad\guides\specs\<slug>.json`:

```json
{
  "slug": "staff-community",
  "group": "Staff",
  "title": "Community: posts and news from your studio",
  "short": "Community and studio news",
  "search": "One or two sentences describing the guide for search engines.",
  "h1": "Community",
  "lead": "One or two sentences: what this is and why it helps.",
  "must": "<b>Optional highlighted box.</b> Use only for the one thing people get wrong.",
  "jump": [["read", "Reading posts"], ["post", "Posting"]],
  "heroImg": "img/staff-community-1.webp",
  "sections": [
    { "id": "read", "tag": "Part one", "h": "Reading posts", "intro": "<p>One line.</p>",
      "body": [["Step title with <span class='k'>Label</span>", "What to do and what you'll see."]],
      "note": "Optional small note under the steps.",
      "alert": ["Optional red box title", "Optional red box text"],
      "shots": [["img/staff-community-1.webp", "Alt text describing the screenshot", "<b>Caption.</b> Short."]] }
  ],
  "card": { "desc": "One sentence for the card on the Help home.", "img": "img/staff-community-1.webp" }
}
```
`must`, `note`, `alert` are optional. `jump` ids must match section ids. Valid JSON only (escape quotes; use ’ or &rsquo; for apostrophes inside text if easier).

Then check it builds: `node C:\Users\judbe\AppData\Local\Temp\claude\s\701887104325\scratchpad\guides\build.js` must print "built". (Other agents write their own spec files at the same time; only touch your own.)

## Report back (short)
- Files written. Anything you weren't sure was true. Features you found switched off by default or only for some roles. Every staging change you made. Anything that looked broken in the app.

## Booking app (student guides) — use this instead of steps 3–4
- Open https://book-staging.kronara.app/?app=1 in your own isolatedContext with the iPhone emulation above.
- Sign in: `evaluate_script` with `sourcePath` = `C:\Users\judbe\AppData\Local\Temp\claude\s\701887104325\scratchpad\mlogin2.js` (do NOT read or print it; it holds a password), then reload.
- Use the studio's own design: `localStorage.removeItem('m_ds2_mode')` then reload (black header, white body, red).
- Close the "Before your first class" pop-up with its **Later** button. Hide `#youTip` ("Tap your photo" tip), `.mbadge-staff` (a Staff badge: this account is also staff), the beta tab and Kora button.
- Navigation lives on the `MEMBER` object (e.g. `MEMBER.settings('prefs')`); find the method names in `member/`.
- Group for these guides: "Students". Never complete a purchase, booking payment, gift card purchase or anything that charges a card, even on staging: screenshot up to the pay step and stop. Booking a free/included class on staging is fine if you cancel it afterwards; list it in your report.

## Manager guides
- Group "Managers". Stay signed in as the admin (no Staff view). The booking-side admin pages are under **Booking** in the staff app; the admin area is called **Staff** on screen.
- Prefer screenshots of forms filled in but NOT saved. If you must save something on staging to show a list, name it clearly as an example ("Example: Spring Workshop"), and delete it afterwards unless deleting would also need payments. Never refund, charge, respond to a dispute, issue a real gift card, or send emails/texts to students.
- Where a page needs a permission, say which one in plain words ("Managers with the Gift cards permission").
