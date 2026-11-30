# server/

Everything that runs **outside the browser**. Today that's the Supabase database:
tables, security rules and file storage. Later it will also hold server functions
(M-Pesa payments, notifications).

```
server/
├── supabase/
│   ├── migrations/            ← the database, built up in numbered steps
│   │   ├── 20261129000001_core_tables.sql     tables + helper functions
│   │   ├── 20261129000002_security_rules.sql  who can read/change what (RLS)
│   │   └── 20261129000003_storage.sql         photo buckets + their rules
│   ├── seed.sql               ← admin email + starting gallery
│   ├── setup.sql              ← GENERATED: all of the above in one file
│   └── functions/             ← future server code (Supabase Edge Functions)
└── scripts/
    └── build-setup-sql.mjs    ← rebuilds setup.sql (npm run db:bundle)
```

## First-time setup

Paste `supabase/setup.sql` into **Supabase → SQL Editor → Run**. It's safe to run again.

## Changing the database later

Never edit an old migration that has already been run. Instead:

1. Add a new file in `supabase/migrations/` whose name starts with a later timestamp,
   e.g. `20270115000001_add_invoices.sql`.
2. Run **only that file** in the Supabase SQL Editor (or `npx supabase db push` if you use the CLI).
3. Run `npm run db:bundle` so `setup.sql` stays complete for fresh installs.
4. If you added a status or request type, update `client/src/services/status.js` and
   `client/src/services/supabase.js` (`TABLE`) to match.

### Using the Supabase CLI (optional, for teams)

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF   # run inside server/
npx supabase db push                               # applies new migrations
```

## Admins

Admin access is the `admins` table (email list). To add someone:

```sql
insert into public.admins (email) values ('assistant@example.com');
```
