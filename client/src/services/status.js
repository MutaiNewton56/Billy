// Status pipeline for each request type.
// `label` = what Billy sees, `client` + `hint` = what the client sees.
// The keys must match the CHECK constraints in server/supabase/migrations.

export const STATUS = {
  commission: [
    { key: 'new', label: 'New request', client: 'Received', hint: 'Billy is reviewing your brief' },
    { key: 'quoted', label: 'Quote sent', client: 'Quote ready', hint: 'Check the quote and pay the deposit to book your slot' },
    { key: 'deposit_paid', label: 'Deposit paid', client: 'Booked in', hint: 'Your slot is reserved' },
    { key: 'in_progress', label: 'Drawing', client: 'Being drawn', hint: 'Billy is working on your piece' },
    { key: 'ready', label: 'Ready', client: 'Ready', hint: 'Finished, ready for collection or delivery' },
    { key: 'delivered', label: 'Delivered', client: 'Delivered', hint: 'Enjoy your artwork' },
  ],
  booking: [
    { key: 'new', label: 'New request', client: 'Received', hint: 'Billy is checking his availability' },
    { key: 'quoted', label: 'Quote sent', client: 'Quote ready', hint: 'Pay the deposit to confirm your date' },
    { key: 'confirmed', label: 'Confirmed', client: 'Confirmed', hint: 'Your date is locked in' },
    { key: 'shot', label: 'Shot, editing', client: 'Editing', hint: 'Photos are being edited' },
    { key: 'delivered', label: 'Gallery delivered', client: 'Delivered', hint: 'Your photos are ready' },
  ],
};

export const CANCELLED = { key: 'cancelled', label: 'Cancelled', client: 'Cancelled', hint: '' };

export const statusInfo = (type, key) => STATUS[type].find((s) => s.key === key) || CANCELLED;
