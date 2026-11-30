// Portfolio pieces shown on the home page; Billy manages them in the dashboard.
import { db, must, uuid } from './supabase.js';
import { shrinkImage } from '../utils/images.js';

export async function publishedWorks() {
  if (!db) return null;
  const { data, error } = await db.from('works').select('*').eq('published', true).order('sort', { ascending: true });
  return error ? null : data;
}

export async function allWorks() {
  return must(await db.from('works').select('*').order('sort', { ascending: true }));
}

export async function addWork({ file, title, category, medium }) {
  const id = uuid();
  const big = await shrinkImage(file, 1800);
  const small = await shrinkImage(file, 800);
  const pub = (p) => db.storage.from('gallery').getPublicUrl(p).data.publicUrl;
  must(await db.storage.from('gallery').upload(`works/${id}.jpg`, big, { contentType: 'image/jpeg' }));
  must(await db.storage.from('gallery').upload(`works/${id}-sm.jpg`, small, { contentType: 'image/jpeg' }));
  const { data: last } = await db.from('works').select('sort').order('sort', { ascending: false }).limit(1);
  must(
    await db.from('works').insert({
      id,
      title,
      category,
      medium: medium || null,
      image_url: pub(`works/${id}.jpg`),
      thumb_url: pub(`works/${id}-sm.jpg`),
      sort: (last?.[0]?.sort || 0) + 1,
      published: true,
    }),
  );
}

export async function updateWork(id, patch) {
  must(await db.from('works').update(patch).eq('id', id));
}

export async function deleteWork(w) {
  if (w.image_url.includes('/storage/')) await db.storage.from('gallery').remove([`works/${w.id}.jpg`, `works/${w.id}-sm.jpg`]);
  must(await db.from('works').delete().eq('id', w.id));
}
