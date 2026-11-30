// Pre-written WhatsApp messages so Billy never types the same thing twice.
// Edit the wording here.
import { site } from '../../config/site.js';
import { prettyDate } from '../../utils/dates.js';
import { money, waNumber } from '../../services/index.js';
import { first } from './context.js';

/* WhatsApp message templates so Billy never types the same thing twice */
export function waText(type, r, kind = 'hello') {
  const name = first(r.name);
  const what = type === 'commission' ? `your ${r.style.toLowerCase()} (${r.size})` : `your ${r.event_type.toLowerCase()} on ${prettyDate(r.event_date)}`;
  const track = `\n\nYou can follow everything here: ${location.origin}/account.html (sign in with ${r.email}).`;
  const pay = site.mpesa?.number ? ` via M-Pesa ${site.mpesa.type} ${site.mpesa.number}${site.mpesa.type === 'Paybill' ? `, account ${r.ref}` : ''}` : '';
  switch (kind) {
    case 'quote':
      return `Hi ${name}, Billy here from billyarts. Thank you for your request (${r.ref}).\n\nThe total for ${what} is ${money(r.quote_amount)}.${r.deposit_amount ? ` A deposit of ${money(r.deposit_amount)} secures your ${type === 'commission' ? 'slot' : 'date'}${pay}.` : ''}${track}`;
    case 'deposit':
      return `Hi ${name}, I've received your deposit for ${r.ref}. Thank you! ${type === 'commission' ? "I'll share progress photos as the piece comes along." : "Your date is confirmed. Looking forward to it!"}${track}`;
    case 'ready':
      return `Hi ${name}, great news: ${what} is finished and ready! ${r.delivery === 'Collect in Nairobi' ? 'When would you like to collect it?' : "Let's arrange delivery."}${track}`;
    case 'delivered':
      return type === 'booking'
        ? `Hi ${name}, your photos are ready!${r.gallery_url ? ` Here's your gallery: ${r.gallery_url}` : ''}${track}`
        : `Hi ${name}, I hope you love your piece! It was a pleasure drawing it. If you have a moment, I'd be grateful for a photo of it on your wall.`;
    default:
      return `Hi ${name}, Billy here from billyarts, about your request ${r.ref}.`;
  }
}
export const waLink = (r, text) => `https://wa.me/${waNumber(r.phone)}?text=${encodeURIComponent(text)}`;
