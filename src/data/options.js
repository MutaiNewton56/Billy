// Everything a client can pick in the two forms. Billy can edit freely.

/* ---------------- Commissions ---------------- */
export const artStyles = [
  { value: 'Graphite portrait', label: 'Graphite portrait', sub: 'Fine pencil realism, black & white', image: 'art-portrait-framed' },
  { value: 'Charcoal portrait', label: 'Charcoal portrait', sub: 'Deep blacks, dramatic light', image: 'art-portrait-client' },
  { value: 'Wildlife piece', label: 'Wildlife & animals', sub: 'Pets, safari, nature', image: 'art-elephant' },
  { value: 'Colour / pastel accents', label: 'Colour accents', sub: 'Graphite with pastel or watercolour ground', image: 'art-ram' },
];

// days = typical studio time Billy needs for this size (single subject).
export const artSizes = [
  { value: 'A4', label: 'A4', sub: '21 × 29.7 cm', w: 21, h: 29.7, days: 7 },
  { value: 'A3', label: 'A3', sub: '29.7 × 42 cm', w: 29.7, h: 42, days: 10 },
  { value: 'A2', label: 'A2', sub: '42 × 59.4 cm', w: 42, h: 59.4, days: 14 },
  { value: 'A1', label: 'A1', sub: '59.4 × 84.1 cm', w: 59.4, h: 84.1, days: 21 },
];
export const extraDaysPerSubject = 3;
export const framingExtraDays = 2;

export const occasions = ['A gift', 'Birthday', 'Wedding / anniversary', 'Memorial / tribute', 'For my own home', 'Business / office', 'Other'];

export const deliveryMethods = [
  { value: 'Collect in Nairobi', label: 'Collect', sub: 'From Billy in Nairobi', needsAddress: false, days: 0 },
  { value: 'Delivery within Kenya', label: 'Deliver in Kenya', sub: 'Courier to your door', needsAddress: true, days: 2 },
  { value: 'International shipping', label: 'Ship abroad', sub: 'Tracked international courier', needsAddress: true, days: 7 },
];

export const budgets = ['Not sure yet — advise me', 'Under KSh 10,000', 'KSh 10,000 – 20,000', 'KSh 20,000 – 40,000', 'KSh 40,000+'];

/* ---------------- Photography ---------------- */
export const eventTypes = [
  { value: 'Wedding', label: 'Wedding', icon: '❦' },
  { value: 'Corporate event', label: 'Corporate', icon: '◈' },
  { value: 'Birthday / party', label: 'Celebration', icon: '✦' },
  { value: 'Graduation', label: 'Graduation', icon: '◇' },
  { value: 'Cultural ceremony', label: 'Ceremony', icon: '❖' },
  { value: 'Concert / show', label: 'Concert', icon: '♪' },
  { value: 'Portrait session', label: 'Portraits', icon: '◐' },
  { value: 'Other', label: 'Something else', icon: '+' },
];

export const coverage = [
  { value: 2, label: '2 hrs', sub: 'Short event' },
  { value: 4, label: '4 hrs', sub: 'Half day' },
  { value: 6, label: '6 hrs', sub: 'Most events' },
  { value: 10, label: '10 hrs', sub: 'Full day' },
];

export const guestCounts = ['Fewer than 30', '30 – 100', '100 – 250', '250 – 500', '500+'];

export const extras = [
  { value: 'Same-day sneak peeks', sub: 'A handful of edited images within 24 hours' },
  { value: 'Printed photos', sub: 'Professional prints of your favourites' },
  { value: 'Photo album', sub: 'A bound, designed keepsake album' },
  { value: 'Second photographer', sub: 'Two angles, nothing missed' },
  { value: 'Charcoal portrait from the day', sub: 'Billy draws one moment from your event' },
];

export const heardFrom = ['Instagram', 'Friend / family', 'Saw Billy at an event', 'Google', 'WhatsApp status', 'Other'];

// Dates Billy is already booked (YYYY-MM-DD). They show as unavailable on the calendar.
export const bookedDates = [];
