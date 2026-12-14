export const SITE_NAME = 'Enma';
export const SITE_ORIGIN = 'https://www.enma.lol';
export const OG_IMAGE = `${SITE_ORIGIN}/homepage.webp`;

export const SPRING = { type: 'spring', stiffness: 420, damping: 34 };

export const CATEGORY_ROUTES = [
  'genre/action',
  'genre/adventure',
  'genre/comedy',
  'genre/drama',
  'genre/ecchi',
  'genre/fantasy',
  'genre/horror',
  'genre/mahou-shoujo',
  'genre/mecha',
  'genre/music',
  'genre/mystery',
  'genre/psychological',
  'genre/romance',
  'genre/sci-fi',
  'genre/slice-of-life',
  'genre/sports',
  'genre/supernatural',
  'genre/thriller',
  'top-airing',
  'most-popular',
  'most-favorite',
  'completed',
  'recently-updated',
  'recently-added',
  'top-upcoming',
  'subbed-anime',
  'dubbed-anime',
  'movie',
  'special',
  'ova',
  'ona',
  'tv',
];

export function proxyImage(url) {
  if (!url) return '';
  if (url.includes('anilist.co') || url.includes('s4.anilist.co')) {
    return url;
  }
  return `https://wsrv.nl/?url=${encodeURIComponent(url)}`;
}

export function getWatchUrl(id) {
  if (!id) return '/';
  try {
    const history = JSON.parse(localStorage.getItem('enma-watchhistory') || '{}');
    const epId = history[id]?.episodeId;
    if (epId) return `/watch/${id}?ep=${epId}`;
  } catch {
    // ignore storage errors
  }
  return `/watch/${id}`;
}

export function formatDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
}

export function isChristmasSeason(date = new Date()) {
  const m = date.getMonth();
  const d = date.getDate();
  return (m === 10 && d >= 6) || m === 11;
}

export function isHalloweenSeason(date = new Date()) {
  const m = date.getMonth();
  const d = date.getDate();
  return (m === 9 && d >= 20) || (m === 10 && d === 1);
}

export function isDecember(date = new Date()) {
  return date.getMonth() === 11;
}

export function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) ?? fallback : fallback;
  } catch {
    return fallback;
  }
}

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
