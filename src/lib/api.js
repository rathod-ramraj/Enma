import axios from 'axios';

const USE_PROXY =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

export const API_BASE = USE_PROXY ? '/enma-api/api' : 'https://api.enma.lol/api';
export const USERDATA_BASE = USE_PROXY ? '/enma-api/userdata' : 'https://api.enma.lol/userdata';

export const api = axios.create();

// --- ada.wasm payload decoder ---
let wasmPromise = null;
let wasmExports = null;
let wasmMemory = null;
let fnRun = null;
let fnAlloc = null;
let fnOutPtr = null;

async function initWasm() {
  const [wasmRes, manifestRes] = await Promise.all([fetch('/ada.wasm'), fetch('/ada.manifest')]);
  const [wasmBuf, manifest] = await Promise.all([wasmRes.arrayBuffer(), manifestRes.json()]);
  const seed = manifest.s;
  const decodeName = (arr) =>
    String.fromCharCode(...arr.map((c, idx) => c ^ ((seed >> (idx & 15)) & 255)));

  fnRun = decodeName(manifest.r);
  fnAlloc = decodeName(manifest.i);
  fnOutPtr = decodeName(manifest.o);

  const { instance } = await WebAssembly.instantiate(wasmBuf, {
    env: { abort: () => {} },
  });
  wasmExports = instance.exports;
  wasmMemory = wasmExports.memory;
}

function ensureWasm() {
  return wasmPromise || (wasmPromise = initWasm());
}

function b64ToBytes(str) {
  const bin = atob(str);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

async function decryptPayload(encoded) {
  await ensureWasm();
  const bytes = b64ToBytes(encoded.trim());
  const ptr = wasmExports[fnAlloc]() >>> 0;
  new Uint8Array(wasmMemory.buffer, ptr, bytes.length).set(bytes);
  const outLen = wasmExports[fnRun](ptr, bytes.length) >>> 0;
  if (outLen === 0) throw new Error('decrypt failed');
  const outPtr = wasmExports[fnOutPtr]() >>> 0;
  const slice = new Uint8Array(wasmMemory.buffer, outPtr, outLen).slice();
  return new TextDecoder().decode(slice);
}

ensureWasm().catch(() => {});

api.interceptors.response.use(
  async (res) => {
    if (typeof res.data !== 'string') return res;
    const trimmed = res.data.trim();
    if (!trimmed || !/^[A-Za-z0-9+/=\s]+$/.test(trimmed)) return res;
    const plain = await decryptPayload(trimmed);
    res.data = JSON.parse(plain);
    return res;
  },
  async (err) => {
    const res = err?.response;
    if (res && typeof res.data === 'string') {
      const trimmed = res.data.trim();
      if (trimmed && /^[A-Za-z0-9+/=\s]+$/.test(trimmed)) {
        try {
          res.data = JSON.parse(await decryptPayload(trimmed));
        } catch {
          // ignore decode failure on error body
        }
      }
    }
    if (res?.data?.code === 'ANILIST_DOWN' && window.location.pathname !== '/outage') {
      window.location.href = '/outage';
    }
    return Promise.reject(err);
  }
);

// --- Content API helpers ---
export async function fetchHomeInfo() {
  const res = await api.get(API_BASE);
  if (!res.data.results || Object.keys(res.data.results).length === 0) return null;
  const {
    spotlights,
    trending,
    topTen,
    today,
    topAiring,
    mostPopular,
    mostFavorite,
    latestCompleted,
    latestEpisode,
    topUpcoming,
    recentlyAdded,
    genres,
  } = res.data.results;
  return {
    spotlights,
    trending,
    topten: topTen,
    todaySchedule: today,
    top_airing: topAiring,
    most_popular: mostPopular,
    most_favorite: mostFavorite,
    latest_completed: latestCompleted,
    latest_episode: latestEpisode,
    top_upcoming: topUpcoming,
    recently_added: recentlyAdded,
    genres,
  };
}

export async function fetchAnimeInfo(id, random = false) {
  try {
    if (random) {
      const rnd = await api.get(`${API_BASE}/random/id`);
      return (await api.get(`${API_BASE}/info?id=${rnd.data.results}`)).data.results;
    }
    return (await api.get(`${API_BASE}/info?id=${id}`)).data.results;
  } catch (err) {
    console.error('Error fetching anime info:', err);
    return err;
  }
}

export async function fetchRandomId() {
  const res = await api.get(`${API_BASE}/random/id`);
  return res.data.results;
}

export async function fetchCategory(path, page) {
  try {
    return (await api.get(`${API_BASE}/${path}?page=${page}`)).data.results;
  } catch (err) {
    console.error('Error fetching category info:', err);
    return err;
  }
}

export async function fetchProducer(id, page) {
  try {
    return (await api.get(`${API_BASE}/producer/${id}?page=${page}`)).data.results;
  } catch (err) {
    console.error('Error fetching producer info:', err);
    return err;
  }
}

export async function fetchSearchResults(keyword, page = 1) {
  try {
    return (await api.get(`${API_BASE}/search?keyword=${keyword}&page=${page}`)).data.results;
  } catch (err) {
    console.error('Error fetching search info:', err);
    return err;
  }
}

export async function fetchSearchSuggestions(keyword) {
  try {
    return (await api.get(`${API_BASE}/search/suggest?keyword=${keyword}`)).data.results;
  } catch (err) {
    console.error('Error fetching search suggestions:', err);
    return err;
  }
}

export async function fetchTopSearch() {
  try {
    const cached = localStorage.getItem('topSearch');
    if (cached) {
      const { data, timestamp } = JSON.parse(cached);
      if (Date.now() - timestamp <= 7 * 24 * 60 * 60 * 1000) return data;
    }
    const { data } = await api.get(`${API_BASE}/top-search`);
    const results = data?.results || [];
    if (results.length) {
      localStorage.setItem('topSearch', JSON.stringify({ data: results, timestamp: Date.now() }));
      return results;
    }
    return [];
  } catch (err) {
    console.error('Error fetching top search data:', err);
    return null;
  }
}

export async function fetchQtipInfo(id) {
  try {
    return (await api.get(`${API_BASE}/qtip/${id}`)).data.results;
  } catch (err) {
    console.error('Error fetching qtip info:', err);
    return null;
  }
}

export async function fetchScheduleDay(date) {
  try {
    return (await api.get(`${API_BASE}/schedule?date=${date}`)).data.results;
  } catch (err) {
    console.error(err);
    return err;
  }
}

export async function getCachedSchedule(date) {
  const cached = localStorage.getItem(`schedule-${date}`);
  if (cached) return JSON.parse(cached) || [];
  const res = await fetchScheduleDay(date);
  const items = Array.isArray(res) ? res : [];
  localStorage.setItem(`schedule-${date}`, JSON.stringify(items));
  return items;
}

export async function fetchEpisodes(id) {
  try {
    return (await api.get(`${API_BASE}/episodes/${id}`)).data.results;
  } catch (err) {
    console.error('Error fetching episodes:', err);
    return err;
  }
}

export async function fetchServers(id, ep) {
  try {
    return (await api.get(`${API_BASE}/servers/${id}?ep=${ep}`)).data.results;
  } catch (err) {
    console.error(err);
    return err;
  }
}

export async function fetchStream(id, ep, server, type) {
  try {
    const params = new URLSearchParams({ id: `${id}?ep=${ep}`, server, type });
    return (await api.get(`${API_BASE}/stream?${params.toString()}`)).data.results;
  } catch (err) {
    console.error('Error fetching stream info:', err);
    return err;
  }
}

export async function fetchNextSchedule(id) {
  try {
    return (await api.get(`${API_BASE}/schedule/${id}`)).data.results;
  } catch (err) {
    console.error('Error fetching next episode schedule:', err);
    return err;
  }
}

export async function fetchCharacters(id, page) {
  try {
    return (await api.get(`${API_BASE}/character/list/${id}?page=${page}`)).data.results;
  } catch (err) {
    console.error('Error fetching character list:', err);
    return err;
  }
}

export async function fetchDownloadLinks(anilistId) {
  const res = await api.get(`${API_BASE}/download/${anilistId}`);
  return res.data?.results?.episodes || [];
}

// --- Auth-aware fetch + Userdata API ---
let unauthCount = 0;
let lastUnauthTs = 0;

export function emitLogout(reason = 'Session expired') {
  window.dispatchEvent(new CustomEvent('auth:logout', { detail: { reason } }));
}

export async function authFetch(url, options = {}) {
  const res = await fetch(url, options);
  if (res.status === 401 || res.status === 403) {
    const now = Date.now();
    if (now - lastUnauthTs > 10000) unauthCount = 0;
    unauthCount++;
    lastUnauthTs = now;
    if (unauthCount >= 3) {
      emitLogout('Your session has expired. Please login again.');
      throw new Error('Session expired');
    }
    throw new Error('Request unauthorized');
  }
  if (res.ok) unauthCount = 0;
  return res;
}

export const userApi = {
  async addToFavorites(item) {
    const token = localStorage.getItem('token');
    if (!token) throw new Error('Not authenticated');
    const res = await authFetch(`${USERDATA_BASE}/api/user/favorites`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        animeId: item.id,
        animeTitle: item.title,
        animeImage: item.poster,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to add to favorites');
    return { success: true, message: data.message };
  },

  async removeFromFavorites(id) {
    const token = localStorage.getItem('token');
    if (!token) throw new Error('Not authenticated');
    const res = await authFetch(`${USERDATA_BASE}/api/user/favorites/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to remove from favorites');
    return { success: true, message: data.message };
  },

  async addToWatchlist(item) {
    const token = localStorage.getItem('token');
    if (!token) throw new Error('Not authenticated');
    const res = await authFetch(`${USERDATA_BASE}/api/user/watchlist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        animeId: item.id,
        animeTitle: item.title,
        animeImage: item.poster,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to add to watchlist');
    return { success: true, message: data.message };
  },

  async removeFromWatchlist(id) {
    const token = localStorage.getItem('token');
    if (!token) throw new Error('Not authenticated');
    const res = await authFetch(`${USERDATA_BASE}/api/user/watchlist/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to remove from watchlist');
    return { success: true, message: data.message };
  },

  async getFavoriteStatus(id) {
    try {
      const token = localStorage.getItem('token');
      if (!token) return { isFavorite: false };
      const res = await authFetch(`${USERDATA_BASE}/api/user/favorites/status/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.ok ? await res.json() : { isFavorite: false };
    } catch {
      return { isFavorite: false };
    }
  },

  async getWatchlistStatus(id) {
    try {
      const token = localStorage.getItem('token');
      if (!token) return { isInWatchlist: false };
      const res = await authFetch(`${USERDATA_BASE}/api/user/watchlist/status/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.ok ? await res.json() : { isInWatchlist: false };
    } catch {
      return { isInWatchlist: false };
    }
  },
};
