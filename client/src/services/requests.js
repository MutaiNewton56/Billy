// Commissions and bookings: create, read, update, plus their files and messages.
// What each person can see is enforced by the database (see server/ security rules).
import { db, must, uuid, TABLE } from './supabase.js';
import { shrinkImage, safeFileName } from '../utils/images.js';

/* ---------- Create (public forms) ---------- */
export async function submitCommission(d, files = []) {
  const id = uuid();
  must(
    await db.from('commissions').insert({
      id,
      ref: d.ref,
      style: d.style,
      size: d.size,
      subjects: Number(d.subjects) || 1,
      description: d.description,
      occasion: d.occasion || null,
      needed_by: d.needed_by,
      delivery: d.delivery,
      address: d.address || null,
      framing: d.framing === 'Yes',
      budget: d.budget || null,
      name: d.name.trim(),
      email: d.email.trim().toLowerCase(),
      phone: d.phone.trim(),
      contact_pref: d.contact_pref || null,
      estimate: d.estimate || null,
    }),
  );
  // A failed photo shouldn't lose the request, so count failures instead of throwing.
  let failed = 0;
  for (const [i, f] of files.entries()) {
    try {
      const blob = await shrinkImage(f, 2400);
      const path = `commission/${id}/${i + 1}-${safeFileName(f.name)}`;
      must(await db.storage.from('references').upload(path, blob, { contentType: 'image/jpeg' }));
      must(await db.from('attachments').insert({ request_type: 'commission', request_id: id, bucket: 'references', path, file_name: f.name, kind: 'reference' }));
    } catch (e) {
      console.error(e);
      failed++;
    }
  }
  return { id, failed };
}

export async function submitBooking(d) {
  const id = uuid();
  must(
    await db.from('bookings').insert({
      id,
      ref: d.ref,
      event_type: d.event_type,
      event_name: d.event_name || null,
      event_date: d.date,
      start_time: d.start_time,
      hours: Number(d.hours),
      guests: d.guests || null,
      venue: d.venue.trim(),
      town: d.town.trim(),
      extras: d.extras || [],
      notes: d.notes || null,
      name: d.name.trim(),
      organisation: d.organisation || null,
      email: d.email.trim().toLowerCase(),
      phone: d.phone.trim(),
      heard: d.heard || null,
      package: d.package || null,
      estimate: d.estimate || null,
    }),
  );
  return { id };
}

/* ---------- Read / update ---------- */
export async function listRequests(type) {
  const order = type === 'commission' ? 'needed_by' : 'event_date';
  return must(await db.from(TABLE[type]).select('*').order(order, { ascending: true }));
}
export async function getRequest(type, id) {
  return must(await db.from(TABLE[type]).select('*').eq('id', id).single());
}
export async function updateRequest(type, id, patch) {
  must(await db.from(TABLE[type]).update(patch).eq('id', id));
}
export async function deleteRequest(type, id) {
  must(await db.from(TABLE[type]).delete().eq('id', id));
}

/* ---------- Files ---------- */
export async function listAttachments(type, id) {
  const rows = must(await db.from('attachments').select('*').eq('request_type', type).eq('request_id', id).order('created_at', { ascending: true }));
  for (const r of rows) {
    const { data } = await db.storage.from(r.bucket).createSignedUrl(r.path, 60 * 60);
    r.url = data?.signedUrl;
  }
  return rows;
}
export async function uploadProgress(type, id, file, kind = 'progress') {
  const blob = await shrinkImage(file, 2400);
  const path = `${type}/${id}/${Date.now()}-${safeFileName(file.name)}`;
  must(await db.storage.from('progress').upload(path, blob, { contentType: 'image/jpeg' }));
  must(await db.from('attachments').insert({ request_type: type, request_id: id, bucket: 'progress', path, file_name: file.name, kind }));
}
export async function deleteAttachment(row) {
  await db.storage.from(row.bucket).remove([row.path]);
  must(await db.from('attachments').delete().eq('id', row.id));
}

/* ---------- Messages ---------- */
export async function listMessages(type, id) {
  return must(await db.from('messages').select('*').eq('request_type', type).eq('request_id', id).order('created_at', { ascending: true }));
}
export async function sendMessage(type, id, body, sender) {
  must(await db.from('messages').insert({ request_type: type, request_id: id, body, sender }));
}
export async function markRead(type, id, sender) {
  await db.from('messages').update({ read_at: new Date().toISOString() }).eq('request_type', type).eq('request_id', id).eq('sender', sender).is('read_at', null);
}
export async function unreadFromClients() {
  return must(await db.from('messages').select('request_type, request_id').eq('sender', 'client').is('read_at', null));
}
