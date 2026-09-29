// Creates two flagged DEMO logins (an admin and a staff member) on the demo tenant for screenshots.
// Run by YOU (it writes to the live demo database):
//   railway link -p spawn6-time   (already done)
//   railway run --service spawn6 node create-screenshot-users.js
// PINs are random and written ONLY to website-tools/.sessions/demo-credentials.txt (git-ignored).
// Everything is is_demo=TRUE, so:  DELETE FROM users WHERE is_demo AND email LIKE 'screenshots-%';
const { Pool } = require('../../aradia-time/node_modules/pg');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const cs = process.env.DATABASE_PUBLIC_URL || process.env.DATABASE_URL;
const pool = new Pool({ connectionString: cs, connectionTimeoutMillis: 12000, ssl: { rejectUnauthorized: false } });
const pin = () => String(crypto.randomInt(100000, 999999));

(async () => {
  const t = await pool.query(`SELECT id FROM tenants WHERE slug='default' LIMIT 1`);
  if (!t.rows.length) throw new Error("No 'default' tenant found - is this the demo project?");
  const tid = t.rows[0].id;
  // Safety check: only proceed on the demo tenant (it has the seeded @demo.kronara.app staff).
  const demo = (await pool.query(`SELECT count(*)::int n FROM users WHERE tenant_id=$1 AND email LIKE '%@demo.kronara.app'`, [tid])).rows[0].n;
  if (!demo) throw new Error('No @demo.kronara.app users found - refusing to write. Wrong project?');

  const accounts = [
    { email: 'screenshots-admin@demo.kronara.app', name: 'Demo Admin', type: 'Admin' },
    { email: 'screenshots-staff@demo.kronara.app', name: 'Demo Staff', type: 'Employee' },
  ];
  const lines = [];
  for (const a of accounts) {
    const p = pin();
    await pool.query(
      `INSERT INTO users (tenant_id, email, name, type, pin, username, is_active, is_demo, is_superuser, email_reports)
       VALUES ($1,$2,$3,$4,$5,$6,TRUE,TRUE,FALSE,FALSE)
       ON CONFLICT (tenant_id, email) DO UPDATE SET pin=EXCLUDED.pin, type=EXCLUDED.type, is_active=TRUE, is_demo=TRUE`,
      [tid, a.email, a.name, a.type, p, a.email.split('@')[0]]);
    lines.push(`${a.type}: ${a.email}  PIN ${p}`);
  }
  const dir = path.join(__dirname, '.sessions');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'demo-credentials.txt'), lines.join('\n') + '\n');
  console.log('Created/updated 2 demo logins. Credentials saved to website-tools/.sessions/demo-credentials.txt');
  await pool.end();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });
