# website-tools

Build and screenshot tooling for the Kronara marketing site (`../docs`).

## Site build
- `npm run build:css` recompiles Tailwind into `docs/assets/tailwind.css`. Run it after adding or changing any Tailwind classes in `docs/*.html`.
- `node og-card.js` regenerates the social share card.
- Deploy with `npx wrangler deploy` from the repo root.

## Product screenshots (demo tenant: demo.kronara.app)
Screenshots come from the demo tenant, which holds only fake data. Themes: staff/admin app uses `luxe-gold-light` (light) and `kronara` (dark); the member app uses `kronara-light` / `kronara-dark`.

1. `node login-session.js https://demo.kronara.app admin` - opens a browser so you sign in; saves the session to `.sessions/` (git-ignored). Never put credentials in scripts.
2. Seed fake data if the demo is empty (each writes to the live demo, so run them yourself):
   `create-screenshot-users.js` (via `railway run --service spawn6`), then `seed-1-foundation.js`, `seed-2-people-and-schedule.js`, `seed-3-extras.js`. Seeding switches the demo's email test mode ON, and that should stay on.
   Seed state (fake members and their PINs) lives in `shots-out/seed-state.json` (git-ignored).
   Before capturing, make sure the demo runs the current app (it may be on update hold or asleep; resume it from the dashboard) and has recent data: if staff reports or payroll look empty, run `SEED_HOURS_FROM=<day after the last logged hours> node seed-hours-refresh.js`.
3. `node capture-app.js desktop` and `node capture-app.js mobile` write PNGs to `shots-out/final/` (`<name>.png` light, `<name>-dark.png` dark).
4. Convert to WebP into `docs/assets/screenshots/` (desktop: 1600px wide, quality 80).
