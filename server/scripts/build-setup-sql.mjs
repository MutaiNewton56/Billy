// Combines every migration (in order) + seed.sql into server/supabase/setup.sql,
// a single file you can paste into Supabase → SQL Editor.
// Run with:  npm run db:bundle
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'supabase');
const migrations = readdirSync(join(dir, 'migrations')).filter((f) => f.endsWith('.sql')).sort();

let out = `-- =====================================================================
--  billyarts: full database setup (GENERATED, do not edit by hand)
--  Built from server/supabase/migrations/* and seed.sql by
--  "npm run db:bundle". Paste into Supabase → SQL Editor → Run.
--  Safe to run more than once.
-- =====================================================================\n\n`;

for (const f of migrations) out += `-- ---------- migrations/${f} ----------\n` + readFileSync(join(dir, 'migrations', f), 'utf8') + '\n';
out += `-- ---------- seed.sql ----------\n` + readFileSync(join(dir, 'seed.sql'), 'utf8');

writeFileSync(join(dir, 'setup.sql'), out);
console.log(`setup.sql written (${migrations.length} migrations + seed)`);
