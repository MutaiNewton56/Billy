-- Starting data: the admin account and the initial gallery.
-- Change the admin email here if Billy uses a different one.

insert into public.admins (email) values ('billyjordan94@gmail.com')
on conflict do nothing;

-- Start the gallery with the pieces already on the site (only if empty)
insert into public.works (title, category, medium, image_url, thumb_url, sort)
select * from (values
  ('Laughter, in Graphite',            'art',   'Charcoal & graphite on paper',  '/images/art-portrait-framed.jpg', '/images/art-portrait-framed-sm.jpg', 1),
  ('Morning Light',                    'photo', 'Portrait photography',          '/images/photo-portrait-red.jpg',  '/images/photo-portrait-red-sm.jpg',  2),
  ('The Elder of the Plains',          'art',   'Graphite & pastel',             '/images/art-elephant.jpg',        '/images/art-elephant-sm.jpg',        3),
  ('Hands That Remember',              'photo', 'Event & cultural photography',  '/images/photo-heritage.jpg',      '/images/photo-heritage-sm.jpg',      4),
  ('Highland Ram',                     'art',   'Graphite & watercolour ground', '/images/art-ram.jpg',             '/images/art-ram-sm.jpg',             5),
  ('Colours of the Gathering',         'photo', 'Event photography',             '/images/photo-event-elder.jpg',   '/images/photo-event-elder-sm.jpg',   6),
  ('Delivered — A Portrait Comes Home','art',   'Commissioned portrait, framed', '/images/art-portrait-client.jpg', '/images/art-portrait-client-sm.jpg', 7),
  ('Standing Witness',                 'photo', 'Street & documentary',          '/images/photo-street-bw.jpg',     '/images/photo-street-bw-sm.jpg',     8),
  ('Burgundy Hour',                    'photo', 'Studio portrait',               '/images/photo-portrait-suit.jpg', '/images/photo-portrait-suit-sm.jpg', 9)
) as v(title, category, medium, image_url, thumb_url, sort)
where not exists (select 1 from public.works);
