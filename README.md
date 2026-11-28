# billyarts — Graphite & Light

Portfolio, art-commission requests and photography bookings for billyarts, the studio of Billy Rotich,
realism artist and photographer in Nairobi. Built with [Vite](https://vite.dev),
plain HTML, CSS and JavaScript. No frameworks.

## Run it

```bash
npm install
npm run dev       # local dev server at http://localhost:5173
npm run build     # production build in dist/
npm run preview   # preview the production build
```

## Pages

| Page | File | What it does |
| --- | --- | --- |
| Home | `index.html` | Hero, filterable gallery with lightbox, about, services, process |
| Commission | `commission.html` | Clients describe a drawing: style, size, subjects, reference photos, needed-by date, delivery, framing, budget |
| Booking | `booking.html` | Clients book event photography: event type, date (calendar), start time, coverage, venue, guests, extras |

## Where to change things

| To change… | Edit |
| --- | --- |
| Phone, WhatsApp, email, Instagram | `src/config.js` |
| Gallery pieces (titles, order, category) | `src/data/works.js` + images in `public/images/` |
| Styles, sizes, turnaround days, budgets, event types, extras | `src/data/options.js` |
| Dates Billy is already booked | `bookedDates` in `src/data/options.js` |
| Colours & fonts | top of `src/styles/base.css` |

### Adding artwork

1. Save two versions of the image in `public/images/`:
   `my-piece.jpg` (about 1800px on the long side) and `my-piece-sm.jpg` (about 800px).
2. Add an entry to `src/data/works.js` with `image: 'my-piece'` and `category: 'art'` or `'photo'`.

## How requests reach Billy

Out of the box, submitting a form shows a confirmation with a reference number
(e.g. `BR-C-7K3Q`) and a **Send on WhatsApp** button that opens a chat with Billy
with the full brief pre-written. An email link is offered too.

To also have requests arrive by email automatically, copy `.env.example` to `.env` and either:

- **Web3Forms (free):** get an access key at web3forms.com with Billy's email and set `VITE_WEB3FORMS_KEY`.
- **Formspree or similar:** set `VITE_FORM_ENDPOINT` to the form URL. This also sends the reference photos as attachments (on plans that support files).

Form progress is saved in the visitor's browser, so a long brief isn't lost if they leave the page.

## Deploying

Run `npm run build` and upload the `dist/` folder to any static host
(Netlify, Vercel, Cloudflare Pages, GitHub Pages). If you use `.env` keys, add the
same variables in the host's dashboard.
