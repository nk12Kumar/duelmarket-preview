/* DuelMarket — data layer
   Real card reference data comes from YGOPRODeck's public API (no key needed).
   Seller offers (price, condition, edition, language, stock) are generated
   deterministically for this preview and clearly marked as demo data in the UI.
   Swapping the offer generator for a real listings API later touches only this file.
*/

const API = 'https://db.ygoprodeck.com/api/v7/cardinfo.php';
const CATALOG_KEY = 'dm.catalog.v3';
const CATALOG_TTL = 1000 * 60 * 60 * 12; // re-price after 12h

/* ---------- the reference pool we browse without waiting on the network ---------- */

const POOL_QUERIES = [
  { archetype: 'Blue-Eyes', num: 20 },
  { archetype: 'Dark Magician', num: 20 },
  { archetype: 'Elemental HERO', num: 20 },
  { archetype: 'Cyber Dragon', num: 20 },
  { archetype: 'Utopia', num: 20 },
  { archetype: 'Stardust', num: 20 },
  { archetype: 'Odd-Eyes', num: 20 },
  { archetype: 'Sky Striker', num: 20 },
  { archetype: 'Dragonmaid', num: 18 },
  { archetype: 'Traptrix', num: 17 },
  { archetype: 'Exodia', num: 14 },
  { archetype: 'Branded', num: 20 },
  { type: 'Ritual Monster', num: 12 },
  { type: 'Ritual Effect Monster', num: 12 },
];

/* ---------- HTTP with backoff ---------- */

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJSON(url, { retries = 2, signal } = {}) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, { signal, headers: { Accept: 'application/json' } });
      if (res.status === 400) {
        const body = await res.json().catch(() => null);
        // YGOPRODeck answers 400 with an {error} body for "no card found".
        // Anything else is a query bug worth seeing in the console.
        if (body?.error && !/no card matching/i.test(body.error)) console.warn('[DuelMarket] API:', body.error);
        return body?.data ? body : { data: [] };
      }
      if (res.status === 429 || res.status >= 500) throw new Error('http ' + res.status);
      if (!res.ok) throw new Error('http ' + res.status);
      return await res.json();
    } catch (err) {
      if (err.name === 'AbortError') throw err;
      if (attempt === retries) throw err;
      await sleep(600 * (attempt + 1) + Math.random() * 300);
    }
  }
  return { data: [] };
}

function queryURL(params) {
  const u = new URL(API);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, String(v));
  return u.toString();
}

/* ---------- slim reference card ---------- */

function cleanText(t) {
  if (!t) return '';
  return t
    .replace(/^''|''$/g, '')
    .replace(/\r/g, '')
    .trim();
}

function slimCard(c) {
  const sets = (c.card_sets || [])
    .map((s) => ({
      n: s.set_name,
      c: s.set_code,
      r: s.set_rarity,
      p: Number(s.set_price) || 0,
    }))
    .slice(0, 10);

  const cm = Number(c.card_prices?.[0]?.cardmarket_price) || 0;

  return {
    id: c.id,
    name: c.name,
    type: c.type,
    frame: c.frameType,
    desc: cleanText(c.desc),
    atk: c.atk ?? null,
    def: c.def ?? null,
    level: c.level ?? null,
    linkval: c.linkval ?? null,
    race: c.race || '',
    attr: c.attribute || '',
    arch: c.archetype || '',
    sets,
    cm,
    img: c.card_images?.[0]?.image_url || '',
    thumb: c.card_images?.[0]?.image_url_small || '',
  };
}

/* ---------- listing generation (preview data, clearly labelled in UI) ---------- */

export const SELLERS = [
  { id: 's1', name: 'Kartenwerk Berlin', city: 'Berlin', rating: 4.94, sales: 12480, ship: 1 },
  { id: 's2', name: 'Duel Store Köln', city: 'Köln', rating: 4.88, sales: 8210, ship: 1 },
  { id: 's3', name: 'Nordlicht Cards', city: 'Hamburg', rating: 4.91, sales: 15620, ship: 2 },
  { id: 's4', name: 'Cardhaus München', city: 'München', rating: 4.82, sales: 5310, ship: 1 },
  { id: 's5', name: 'Rheinland Collectables', city: 'Düsseldorf', rating: 4.96, sales: 21890, ship: 1 },
  { id: 's6', name: 'Leipzig Kartenkeller', city: 'Leipzig', rating: 4.75, sales: 2740, ship: 3 },
];

export const CONDITIONS = [
  { key: 'NM', label: 'Near Mint', short: 'NM', factor: 1.0, note: 'Looks pack-fresh' },
  { key: 'EX', label: 'Excellent', short: 'EX', factor: 0.86, note: 'Very light edge wear' },
  { key: 'GD', label: 'Good', short: 'GD', factor: 0.72, note: 'Visible surface wear' },
  { key: 'PL', label: 'Played', short: 'PL', factor: 0.55, note: 'Playable, marked' },
  { key: 'PO', label: 'Poor', short: 'PO', factor: 0.4, note: 'Collector filler' },
];

const LANGUAGES = [
  { key: 'EN', label: 'English', factor: 1.0 },
  { key: 'DE', label: 'German', factor: 1.04 },
  { key: 'FR', label: 'French', factor: 0.94 },
  { key: 'IT', label: 'Italian', factor: 0.94 },
  { key: 'JP', label: 'Japanese', factor: 1.28 },
];

const EDITIONS = [
  { key: '1st Edition', factor: 1.18 },
  { key: 'Unlimited', factor: 1.0 },
  { key: 'Limited Edition', factor: 1.24 },
];

function hash32(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const money = (n) => Math.round(n * 100) / 100;

/**
 * Offers for one reference card. Every offer is tied to a real set/rarity from
 * the card database; the condition/language/stock layer is preview data.
 */
export function offersFor(card) {
  if (card.__offers) return card.__offers;
  const rand = mulberry32(hash32(String(card.id)));

  const priced = card.sets.filter((s) => s.p > 0);
  const usable = (priced.length ? priced : card.sets).slice(0, 6);
  const base = card.cm || priced[0]?.p || 0.35;

  const count = usable.length === 0 ? 1 : 1 + Math.floor(rand() * 3); // 1..3 offers
  const usedSets = new Set();
  const usedSellers = new Set();
  const offers = [];

  for (let i = 0; i < count; i++) {
    let set = usable[Math.floor(rand() * usable.length)] || null;
    // spread across distinct printings where the card has several
    for (let tries = 0; set && usedSets.has(set.c) && tries < 6; tries++) {
      set = usable[Math.floor(rand() * usable.length)] || null;
    }
    if (set) usedSets.add(set.c);

    let seller = SELLERS[Math.floor(rand() * SELLERS.length)];
    for (let tries = 0; seller && usedSellers.has(seller.id) && tries < 8; tries++) {
      seller = SELLERS[Math.floor(rand() * SELLERS.length)];
    }
    usedSellers.add(seller.id);

    // cheapest offer is usually the played one, first offer is usually NM
    const condIdx = i === 0 ? Math.floor(rand() * 2) : Math.floor(rand() * CONDITIONS.length);
    const cond = CONDITIONS[condIdx];
    const lang = LANGUAGES[Math.floor(rand() * LANGUAGES.length)];
    const ed = EDITIONS[Math.floor(rand() * EDITIONS.length)];

    const setPrice = set?.p || base;
    const variance = 0.92 + rand() * 0.22;
    let price = setPrice * cond.factor * lang.factor * ed.factor * variance;
    if (price < 0.1) price = 0.1;

    const stock = 1 + Math.floor(rand() * 4);
    offers.push({
      id: `${card.id}-${i}`,
      cardId: card.id,
      setName: set?.n || 'Promo',
      setCode: set?.c || '',
      rarity: set?.r || 'Common',
      edition: ed.key,
      language: lang.key,
      languageLabel: lang.label,
      condition: cond.key,
      conditionLabel: cond.label,
      conditionNote: cond.note,
      price: money(price),
      market: money(setPrice), // Cardmarket price for this exact printing
      stock,
      seller,
      shipsIn: seller.ship,
    });
  }
  card.__offers = offers.sort((a, b) => a.price - b.price);
  return card.__offers;
}

export function bestOffer(card) {
  const o = offersFor(card);
  return o[0] || null;
}

export function offerById(cardId, offerId) {
  const card = getCard(cardId);
  if (!card) return null;
  return offersFor(card).find((o) => o.id === offerId) || null;
}

/* ---------- catalogue ---------- */

const state = {
  cards: [],
  byId: new Map(),
  loadedAt: 0,
  status: 'idle', // idle | loading | ready | error
  error: null,
};

export const catalog = state;

export function getCard(id) {
  return state.byId.get(Number(id)) || null;
}

function setCards(cards) {
  state.cards = cards;
  state.byId = new Map(cards.map((c) => [c.id, c]));
}

function readCache() {
  try {
    const raw = localStorage.getItem(CATALOG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.cards?.length) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(cards) {
  try {
    localStorage.setItem(CATALOG_KEY, JSON.stringify({ savedAt: Date.now(), cards }));
  } catch {
    /* storage full — browsing still works this session */
  }
}

/** Populate the browse pool. Cached for 12h so the first screen is instant. */
export async function loadCatalog({ force = false, onProgress } = {}) {
  if (state.status === 'loading') return state;
  const cached = readCache();
  const fresh = cached && Date.now() - cached.savedAt < CATALOG_TTL;

  if (cached && (fresh || !navigator.onLine)) {
    setCards(cached.cards);
    state.loadedAt = cached.savedAt;
    state.status = 'ready';
    if (fresh && !force) {
      onProgress?.(1);
      return state;
    }
  }

  state.status = 'loading';
  state.error = null;

  const seen = new Map();
  let done = 0;
  const total = POOL_QUERIES.length;

  const queue = [...POOL_QUERIES];
  const worker = async () => {
    while (queue.length) {
      const q = queue.shift();
      try {
        // the API rejects num= without offset=, even for offset 0
        const json = await getJSON(queryURL({ ...q, offset: 0 }));
        for (const raw of json.data || []) {
          if (!seen.has(raw.id)) seen.set(raw.id, raw);
        }
      } catch (err) {
        state.error = err;
      }
      done++;
      onProgress?.(done / total);
    }
  };

  await Promise.all([worker(), worker(), worker()]);

  if (seen.size === 0) {
    // network failed and nothing cached
    state.status = 'error';
    state.error = state.error || new Error('No card data');
    return state;
  }

  const cards = [...seen.values()]
    .map(slimCard)
    .filter((c) => c.name && c.name !== '???' && c.img)
    .sort((a, b) => a.name.localeCompare(b.name));

  setCards(cards);
  state.loadedAt = Date.now();
  state.status = 'ready';
  writeCache(cards);
  return state;
}

/* ---------- live search beyond the pool ---------- */

const searchCache = new Map();

export async function searchRemote(query, signal) {
  const q = query.trim();
  if (q.length < 3) return [];
  const key = q.toLowerCase();
  if (searchCache.has(key)) return searchCache.get(key);

  try {
    const json = await getJSON(queryURL({ fname: q }), { signal, retries: 1 });
    const cards = (json.data || [])
      .map(slimCard)
      .filter((c) => c.name && c.name !== '???' && c.img)
      .slice(0, 60);
    // merge into the live catalogue so detail screens can resolve them
    for (const c of cards) {
      if (!state.byId.has(c.id)) {
        state.cards.push(c);
        state.byId.set(c.id, c);
      }
    }
    searchCache.set(key, cards);
    return cards;
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    return [];
  }
}

/**
 * A link to a card that is not in the local catalogue yet: fetch that one card by id
 * and merge it, so a shared link never shows "card not found".
 */
export async function fetchCardById(id, signal) {
  const numeric = Number(String(id).replace(/\D/g, ''));
  if (!numeric) return null;
  const existing = state.byId.get(numeric);
  if (existing) return existing;

  try {
    const json = await getJSON(queryURL({ id: numeric }), { signal, retries: 1 });
    const card = (json.data || []).map(slimCard).find((c) => c.id === numeric);
    if (!card) return null;
    state.cards.push(card);
    state.byId.set(card.id, card);
    return card;
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    return null;
  }
}

/* ---------- browsing helpers ---------- */

export const CATEGORIES = [
  { key: 'monster', label: 'Monsters', match: (c) => c.frame.includes('monster') || ['normal', 'effect', 'ritual', 'fusion', 'synchro', 'xyz', 'link', 'token'].includes(c.frame) },
  { key: 'spell', label: 'Spells', match: (c) => c.frame.startsWith('spell') },
  { key: 'trap', label: 'Traps', match: (c) => c.frame.startsWith('trap') },
  { key: 'fusion', label: 'Fusion', match: (c) => c.frame.startsWith('fusion') },
  { key: 'synchro', label: 'Synchro', match: (c) => c.frame.startsWith('synchro') },
  { key: 'xyz', label: 'Xyz', match: (c) => c.frame.startsWith('xyz') },
  { key: 'link', label: 'Link', match: (c) => c.frame.startsWith('link') },
  { key: 'ritual', label: 'Ritual', match: (c) => c.frame.startsWith('ritual') },
  { key: 'pendulum', label: 'Pendulum', match: (c) => c.frame.includes('pendulum') },
  { key: 'normal', label: 'Normal', match: (c) => c.frame.startsWith('normal') },
  { key: 'effect', label: 'Effect', match: (c) => c.frame.startsWith('effect') },
];

export function countByCategory(key) {
  const cat = CATEGORIES.find((c) => c.key === key);
  if (!cat) return 0;
  return state.cards.filter(cat.match).length;
}

export function attributes() {
  const map = new Map();
  for (const c of state.cards) if (c.attr) map.set(c.attr, (map.get(c.attr) || 0) + 1);
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}

export function archetypes() {
  const map = new Map();
  for (const c of state.cards) if (c.arch) map.set(c.arch, (map.get(c.arch) || 0) + 1);
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}

export function rarities() {
  const map = new Map();
  for (const c of state.cards) {
    for (const s of c.sets) if (s.r) map.set(s.r, (map.get(s.r) || 0) + 1);
  }
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}

export function setNames() {
  const map = new Map();
  for (const c of state.cards) {
    for (const s of c.sets) if (s.n) map.set(s.n, (map.get(s.n) || 0) + 1);
  }
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}
