// The portfolio. To add a piece: drop two copies of the image in
// public/images/ (a large one ~1800px and a "-sm" one ~800px), then add
// an entry here. `category` is either 'art' or 'photo'.
export const works = [
  {
    id: 'framed-portrait',
    title: 'Laughter, in Graphite',
    category: 'art',
    medium: 'Charcoal & graphite on paper',
    image: 'art-portrait-framed',
    span: 'tall',
  },
  {
    id: 'red-portrait',
    title: 'Morning Light',
    category: 'photo',
    medium: 'Portrait photography',
    image: 'photo-portrait-red',
    span: 'tall',
  },
  {
    id: 'elephant',
    title: 'The Elder of the Plains',
    category: 'art',
    medium: 'Graphite & pastel',
    image: 'art-elephant',
    span: 'tall',
  },
  {
    id: 'heritage',
    title: 'Hands That Remember',
    category: 'photo',
    medium: 'Event & cultural photography',
    image: 'photo-heritage',
    span: 'wide',
  },
  {
    id: 'ram',
    title: 'Highland Ram',
    category: 'art',
    medium: 'Graphite & watercolour ground',
    image: 'art-ram',
    span: 'tall',
  },
  {
    id: 'elder',
    title: 'Colours of the Gathering',
    category: 'photo',
    medium: 'Event photography',
    image: 'photo-event-elder',
    span: 'tall',
  },
  {
    id: 'client',
    title: 'Delivered — A Portrait Comes Home',
    category: 'art',
    medium: 'Commissioned portrait, framed',
    image: 'art-portrait-client',
    span: 'tall',
  },
  {
    id: 'street',
    title: 'Standing Witness',
    category: 'photo',
    medium: 'Street & documentary',
    image: 'photo-street-bw',
    span: 'tall',
  },
  {
    id: 'suit',
    title: 'Burgundy Hour',
    category: 'photo',
    medium: 'Studio portrait',
    image: 'photo-portrait-suit',
    span: 'wide',
  },
];

export const img = (name, size = 'sm') =>
  `/images/${name}${size === 'sm' ? '-sm' : ''}.jpg`;
