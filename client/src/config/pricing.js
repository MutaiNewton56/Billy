// ============================================================================
//  billyarts price list: the ONE place prices live.
//  The Pricing page, the form estimates and Billy's dashboard all read this.
//  Change a number here and it changes everywhere.
// ============================================================================

/* ----------------------------- Drawings ---------------------------------- */
// Price in KES by paper size and number of people in the drawing.
// A combination that isn't listed shows as "custom quote".
export const artPrices = {
  A4: { 1: 5000 },
  A3: { 1: 10000, 2: 15000 },
  A2: { 1: 20000, 2: 30000, 3: 45000 },
  A1: { 1: 30000, 2: 45000, 3: 60000 },
  A0: { 1: 40000 },
};

export const artTerms = {
  depositPct: 50,
  notes: ['50% deposit required to start your piece', 'Free delivery within Nairobi CBD'],
};

/** Price for a size + number of people, or null when it needs a custom quote. */
export function artPrice(size, people) {
  return artPrices[size]?.[people] ?? null;
}
/** Lowest price for a size (for "from KSh …" labels). */
export function artFrom(size) {
  const v = Object.values(artPrices[size] || {});
  return v.length ? Math.min(...v) : null;
}
/** Most people listed for a size. */
export function artMaxPeople(size) {
  const k = Object.keys(artPrices[size] || {}).map(Number);
  return k.length ? Math.max(...k) : null;
}

/* ---------------------------- Photography -------------------------------- */
// `hours` pre-fills the coverage on the booking form; `event` pre-selects the event type.
export const weddingPackages = [
  {
    id: 'wedding-bronze',
    name: 'Bronze',
    price: 50000,
    event: 'Wedding',
    hours: 10,
    image: 'wedding-walk',
    items: [
      '1 photographer & 1 videographer',
      'Full-day coverage',
      'All edited photos in a private online gallery',
      'Full video documentary of the day',
      '2–3 social media reels (Instagram / TikTok)',
    ],
  },
  {
    id: 'wedding-silver',
    name: 'Silver',
    price: 65000,
    event: 'Wedding',
    hours: 10,
    image: 'wedding-couple',
    items: [
      'Everything in Bronze',
      '1 photographer & 2 videographers',
      'Documentary-style interviews with the couple & key guests',
      '4–5 social media reels',
      'Cinematic YouTube trailer',
      'Drone coverage',
      '1 A2 mounted portrait',
      'Behind-the-scenes highlights',
    ],
  },
  {
    id: 'wedding-gold',
    name: 'Gold',
    price: 80000,
    event: 'Wedding',
    hours: 10,
    image: 'wedding-reception',
    featured: true,
    items: [
      'Everything in Silver',
      '2 photographers & 2 videographers',
      '2 highlight videos (3–5 minutes)',
      'Full wedding documentary, ceremony to reception',
      '2 A2 mounted portraits',
      'Pre-wedding consultation & planning session',
      'Free engagement shoot',
    ],
  },
];

export const sessionPackages = [
  {
    id: 'session-personal',
    name: 'Personal',
    price: 5000,
    event: 'Portrait session',
    hours: 1,
    items: ['10 high-end edited images', '3 normal edited images', '2 outfit changes', '1-hour session'],
  },
  {
    id: 'session-couple',
    name: 'Couple',
    price: 8000,
    event: 'Portrait session',
    hours: 1,
    items: ['10 high-end edited images', '5 normal edited images', '2 outfit changes', '1-hour session'],
  },
  {
    id: 'session-bump',
    name: 'Baby bump',
    price: 6500,
    event: 'Portrait session',
    hours: 2,
    items: ['10 high-end edited images', 'Free A4 photo mount', '3 outfit changes', '2-hour session'],
  },
  {
    id: 'session-family',
    name: 'Family',
    price: 11500,
    event: 'Portrait session',
    hours: 2,
    items: ['12 high-end edited images', 'All raw images', '3 outfit changes', '2-hour session', 'Free A4 photo mount'],
  },
  {
    id: 'session-ceremony',
    name: 'Engagement & ceremony',
    subtitle: 'Engagement · Pre-wedding · Civil wedding · Nikkah · Traditional wedding (photos only)',
    price: 19999,
    event: 'Cultural ceremony',
    hours: 2,
    featured: true,
    items: ['15 high-end edited images', 'All normal edited photos', 'Free A4 photo mount', '1 A2 & 1 A3 photo mount', '2 outfit changes', '2-hour session'],
  },
];

export const allPackages = [...weddingPackages, ...sessionPackages];
export const findPackage = (id) => allPackages.find((p) => p.id === id) || null;
export const isWedding = (id) => weddingPackages.some((p) => p.id === id);

// Add-ons a client can tick on the booking form. `price` is added to the estimate.
export const photoExtras = [
  { value: 'Evening party coverage', price: 20000, sub: 'Weddings are covered until 6:30 pm. Add the evening party.' },
  { value: 'Live streaming', price: 40000, sub: 'Stream the ceremony for guests who can’t attend' },
  { value: 'Drone coverage', price: 15000, sub: 'Aerial photos & video (included in Silver and Gold)' },
];

export const photoNotes = [
  'Weddings are covered from the start until 6:30 pm.',
  'Free transport for the crew and equipment within Nairobi.',
  'Engagement shoots within Nairobi: KSh 1,000 transport.',
  'Destination weddings are charged according to logistics.',
  'Any fee for using outdoor locations is paid by the client.',
  'Wedding photos are delivered 2–4 weeks after the wedding; album photos are artistically finished before printing.',
];

export const weddingPaymentTerms = [
  { pct: 40, when: 'To book the date', note: 'Non-refundable' },
  { pct: 50, when: 'One month before the wedding', note: '60% refundable if you cancel' },
  { pct: 10, when: 'After your photos & videos are delivered', note: '' },
];
export const photoDepositPct = 40;
