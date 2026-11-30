# billyarts

Website, client accounts and studio dashboard for **billyarts**, the studio of Billy Rotich,
a realism artist and photographer in Nairobi.

- **client/**: everything that runs in the browser (Vite + plain JavaScript)
- **server/**: the database, security rules and file storage (Supabase), plus future server functions

## Quick start

```bash
npm install          # installs everything (run from this folder)
npm run dev          # http://localhost:5173
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Run the site locally with live reload |
| `npm run build` | Build the site into `client/dist/` for hosting |
| `npm run preview` | Preview the built site |
| `npm run db:bundle` | Rebuild `server/supabase/setup.sql` after changing migrations |

## Project layout

```
billy/
├── package.json                 root scripts (npm workspaces)
├── client/                      THE WEBSITE + DASHBOARD
│   ├── index.html               home page
│   ├── commission.html          request a drawing
│   ├── booking.html             book a photographer
│   ├── pricing.html             price list
│   ├── login.html               passwordless sign-in
│   ├── account.html             client's order tracker
│   ├── admin.html               Billy's studio dashboard
│   ├── public/                  images, logo, icons (served as-is)
│   ├── .env.example             copy to .env and add keys
│   └── src/
│       ├── config/              ← EDIT THESE: no coding needed
│       │   ├── site.js            contact details, WhatsApp, M-Pesa
│       │   ├── pricing.js         ALL PRICES (drawings, packages, add-ons, terms)
│       │   ├── form-options.js    styles, sizes, turnaround days, event types…
│       │   └── static-gallery.js  fallback gallery before the database is set up
│       ├── services/            all data access (one file per area)
│       │   ├── supabase.js        connection
│       │   ├── auth.js            sign-in / sign-out / is admin
│       │   ├── requests.js        commissions, bookings, photos, messages
│       │   ├── gallery.js         portfolio pieces
│       │   ├── availability.js    blocked days
│       │   ├── status.js          status pipeline + labels clients see
│       │   ├── notify.js          WhatsApp / email hand-off
│       │   └── index.js           exports everything above
│       ├── components/          reusable UI: header/footer, calendar, form widgets
│       ├── utils/               small helpers: dates, formatting, images, drafts
│       ├── pages/               one folder per page
│       │   ├── home/  commission/  booking/  login/  account/
│       │   └── admin/
│       │       ├── main.js        sign-in check, tabs, routing
│       │       ├── context.js     shared state + helpers
│       │       ├── whatsapp.js    message templates
│       │       ├── icons.js
│       │       └── views/         overview, requests, request-drawer, calendar, gallery
│       └── styles/
│           ├── tokens.css         ← colours & fonts (brand)
│           ├── base.css           shared by all pages
│           ├── home.css  forms.css  app.css
└── server/                      THE DATABASE (see server/README.md)
    ├── supabase/
    │   ├── migrations/          numbered database changes
    │   ├── seed.sql             admin email + starting gallery
    │   ├── setup.sql            all-in-one file to paste into Supabase
    │   └── functions/           future server code (M-Pesa, notifications)
    └── scripts/
```

### Where to change things

| To change… | Edit |
| --- | --- |
| Phone, WhatsApp, email, Instagram, M-Pesa | `client/src/config/site.js` |
| **Prices** (drawings, wedding packages, sessions, add-ons, deposit %) | `client/src/config/pricing.js` (updates the Pricing page, form estimates and suggested quotes) |
| Form choices (styles, sizes, turnaround days, event types) | `client/src/config/form-options.js` |
| Colours & fonts | `client/src/styles/tokens.css` |
| Status names and the hints clients see | `client/src/services/status.js` |
| WhatsApp message wording | `client/src/pages/admin/whatsapp.js` |
| Gallery pieces | the **Gallery** tab in the dashboard (no code) |
| Database tables / rules | add a new file in `server/supabase/migrations/` (see server/README.md) |

### Adding a new page

1. Create `client/my-page.html` (copy an existing one) with `<script type="module" src="/src/pages/my-page/main.js">`.
2. Create `client/src/pages/my-page/main.js`; import styles, `initPage()` from `components/layout.js`, and data from `services/index.js`.
3. Add it to `build.rollupOptions.input` in `client/vite.config.js`.

## What the platform does

| Page | Who | What |
| --- | --- | --- |
| `/` | Everyone | Hero, gallery (managed from the dashboard), about, services |
| `/commission.html` | Clients | Request a drawing: style, size, reference photos, needed-by date, delivery; shows the price as they choose |
| `/pricing.html` | Everyone | Drawing prices, wedding packages, photo sessions, add-ons, payment terms |
| `/booking.html` | Clients | Book a photographer: pick a package, see the running total, unavailable days are blocked |
| `/login.html` | Clients & Billy | Passwordless sign-in (emailed link or 6-digit code) |
| `/account.html` | Clients | Status tracker, quote & payment, progress photos, messages |
| `/admin.html` | Billy | **Today** (what needs attention), **Commissions** & **Bookings** (status, quotes, one-tap WhatsApp, photos, messages, notes), **Calendar** (block days), **Gallery** (upload & arrange work) |

The dashboard is built for a phone. Open `/admin.html` and choose **Add to Home Screen**.

## Setup (one time, about 10 minutes)

The site works without this step: forms then send the request to Billy on WhatsApp.

1. Create a free project at **supabase.com** (region: Frankfurt or Cape Town).
2. **SQL Editor → New query**: paste `server/supabase/setup.sql`, then **Run**.
   It makes `billyjordan94@gmail.com` the admin (change it in `server/supabase/seed.sql` first if needed).
3. **Project Settings → API**: copy the *Project URL* and *anon public* key into
   `client/.env` (copy it from `client/.env.example`).
4. **Authentication → URL Configuration**: set the *Site URL* to your domain (or `http://localhost:5173`),
   and add `http://localhost:5173/**` and `https://YOUR-DOMAIN/**` to *Redirect URLs*.
5. *(Recommended)* **Authentication → Email Templates → Magic Link**: add `{{ .Token }}` so emails also show a 6-digit code.
6. Before launch, connect an email sender (Resend, Brevo or Gmail) under **Authentication → SMTP Settings**.
   The built-in sender only allows a few emails per hour.
7. Restart `npm run dev`. Billy signs in at `/login.html` and lands in the dashboard.

Optional:
- `VITE_WEB3FORMS_KEY` in `client/.env` emails Billy a copy of each new request.
- `mpesa` in `client/src/config/site.js` shows clients how to pay deposits.

## How data is protected

The database itself enforces these rules (`server/supabase/migrations/…_security_rules.sql`):
- Anyone can **submit** a request. No one can read requests without signing in.
- Clients see **only their own** requests, photos and messages.
- Only emails in the `admins` table can see everything and make changes.
- Client photos are private and are shown only through short-lived links.

## Deploying

`npm run build`, then upload `client/dist/` to Netlify, Vercel or Cloudflare Pages
(on those hosts: *base directory* `client`, *build command* `npm run build`, *publish directory* `dist`).
Add the `VITE_…` keys in the host's settings, and add the live domain to Supabase's redirect URLs.
