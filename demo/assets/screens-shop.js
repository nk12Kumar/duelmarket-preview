/* DuelMarket — shop screens: home, explore, search, card, wishlist, cart */

import {
  catalog,
  CATEGORIES,
  getCard,
  attributes,
  archetypes,
  rarities,
  setNames,
  searchRemote,
  bestOffer,
  fetchCardById,
} from './data.js';
import { api, isServer, listingsForCard } from './api.js';
import {
  store,
  allOffers,
  addToCart,
  cartTotals,
  toggleWishlist,
  inWishlist,
  rememberOffers,
  serverOffers,
  eur,
  eurShort,
  subscribe,
} from './store.js';
import {
  esc,
  escAttr,
  icon,
  badge,
  cardArt,
  tile,
  rowScroll,
  sectionHeader,
  emptyState,
  skeletonRow,
  skeletonGrid,
  stars,
  frameLabel,
  sheet,
  toast,
  closeSheet,
  requestRender,
} from './ui.js';

/* ---------- shared bits ---------- */

const offers = (c) => allOffers(c);
const priceOf = (c) => {
  const o = offers(c);
  return o.length ? o[0].price : 0;
};

function hashOf(v) {
  let h = 2166136261 >>> 0;
  const s = String(v);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}
function seededShuffle(list, seed) {
  const out = [...list];
  let a = hashOf(seed);
  const rnd = () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function priceBadge(c) {
  const o = offers(c);
  if (!o.length) return '';
  return eurShort(o[0].price);
}

/** cheapest market reference across the printings a card is offered in */
function marketFrom(c) {
  const list = offers(c);
  const vals = list.map((o) => o.market).filter(Boolean);
  return vals.length ? Math.min(...vals) : 0;
}

/** cheapest near-mint offer, or null */
function nearMintPrice(c) {
  const o = offers(c)
    .filter((x) => x.condition === 'NM')
    .sort((a, b) => a.price - b.price)[0];
  return o ? o.price : null;
}

function topbar({ eyebrow = '', title = '', sub = '', right = '', extra = '', plain = false }) {
  return `
    <div class="bar ${plain ? 'plain' : ''}">
      ${
        plain
          ? extra
          : `<div class="bar-row">
              <div class="grow">
                ${eyebrow ? `<div class="bar-eyebrow">${esc(eyebrow)}</div>` : ''}
                <h1 class="bar-title">${esc(title)}</h1>
                ${sub ? `<div class="bar-sub">${esc(sub)}</div>` : ''}
              </div>
              ${right}
            </div>
            ${extra}`
      }
    </div>`;
}

const searchLink = (q = '') => `
  <a class="search" href="#/search" role="search" style="margin-top:12px">
    ${icon('search')}
    <span class="placeholder">${esc(q || 'Search cards, sets, archetypes')}</span>
  </a>`;

function backBar(title = '', right = '') {
  return `
    <div class="bar plain">
      <button class="icon-btn ghost" data-act="back" aria-label="Back">${icon('back')}</button>
      <div class="grow" style="font-size:16.5px;font-weight:680;letter-spacing:-.01em">${esc(title)}</div>
      ${right}
    </div>`;
}

/* ---------- home ---------- */

const HERO_NAMES = [
  'Dark Magician',
  'Blue-Eyes White Dragon',
  'Exodia the Forbidden One',
  'Red-Eyes Black Dragon',
  'Elemental HERO Neos',
  'Stardust Dragon',
  'Dark Magician Girl',
  'Cyber Dragon',
  'Jinzo',
  'Kuriboh',
];

function featuredCards() {
  const found = [];
  for (const n of HERO_NAMES) {
    const c = catalog.cards.find((x) => x.name === n);
    if (c) found.push(c);
    if (found.length >= 3) break;
  }
  if (found.length >= 3) return found;
  const rest = [...catalog.cards].sort((a, b) => priceOf(b) - priceOf(a));
  for (const c of rest) {
    if (!found.includes(c)) found.push(c);
    if (found.length >= 3) break;
  }
  return found;
}

export function HomeScreen() {
  if (catalog.status === 'error') {
    return {
      tabs: true,
      topbar: topbar({ eyebrow: 'Yu-Gi-Oh! marketplace', title: 'DuelMarket' }),
      body: `<div class="pad" style="margin-top:20px">
        <div class="note">
          ${icon('info')}
          <div>We could not reach the card database. Check your internet connection — the app retries when you tap below.</div>
        </div>
        <a class="btn btn-secondary" href="#/home?retry=1" data-act="reload-catalog" style="margin-top:14px">Try again</a>
      </div>`,
    };
  }

  if (catalog.status !== 'ready' || !catalog.cards.length) {
    return {
      tabs: true,
      topbar: topbar({ eyebrow: 'Loading card database', title: 'DuelMarket', extra: searchLink() }),
      body: `<div style="margin-top:18px">
        <div class="pad"><div class="skeleton" style="height:196px;border-radius:22px"></div></div>
        <div class="sec">${sectionHeader('Featured cards', 'Fetching live market prices…')}${skeletonRow(3)}</div>
        <div class="sec">${sectionHeader('Popular categories')}${skeletonRow(3)}</div>
        ${skeletonGrid(4)}
      </div>`,
    };
  }

  const featured = featuredCards();

  const all = catalog.cards;
  const withOffers = all.filter((c) => offers(c).length);

  // recognizable (archetype) cards you can still get near mint for small money
  const nearMint = withOffers
    .filter((c) => c.arch && nearMintPrice(c) !== null && nearMintPrice(c) <= 10)
    .sort((a, b) => nearMintPrice(b) - nearMintPrice(a))
    .slice(0, 10);

  const cheap = withOffers.filter((c) => priceOf(c) <= 5).sort((a, b) => priceOf(a) - priceOf(b)).slice(0, 10);

  const collector = withOffers.filter((c) => priceOf(c) >= 40).sort((a, b) => priceOf(b) - priceOf(a)).slice(0, 10);

  const archs = archetypes().slice(0, 8);

  // recommendations: same archetypes as the wishlist / cart, else popular pick
  const taste = new Set([
    ...store.wishlist.map((id) => getCard(id)?.arch).filter(Boolean),
    ...store.cart.map((l) => getCard(l.cardId)?.arch).filter(Boolean),
  ]);
  let reco = withOffers.filter((c) => taste.has(c.arch) && !inWishlist(c.id));
  if (reco.length < 4) {
    reco = seededShuffle(withOffers, 'day-' + new Date().toISOString().slice(0, 10)).slice(0, 10);
  } else {
    reco = reco.slice(0, 10);
  }

  const body = `
    <div class="screen">
      <div class="heroscroll" id="heroscroll">
        ${featured
          .map(
            (c) => `
          <a class="hero" href="#/card/${c.id}">
            <span class="hero-body">
              <span class="hero-kicker">Featured card</span>
              <span class="hero-title">${esc(c.name)}</span>
              <span class="hero-price">from ${esc(eur(priceOf(c)))}</span>
              <span class="hero-cta">View offers ${icon('chevron', '', 13)}</span>
            </span>
            <img class="hero-art" src="${escAttr(c.img)}" alt="" loading="eager" decoding="async">
          </a>`
          )
          .join('')}
      </div>
      <div class="dots" role="tablist" aria-label="Featured cards">
        ${featured
          .map(
            (c, i) => `<button class="dot ${i === 0 ? 'on' : ''}" role="tab" data-act="hero-dot" data-i="${i}"
              aria-label="Featured card ${i + 1}: ${escAttr(c.name)}" aria-selected="${i === 0}"></button>`
          )
          .join('')}
      </div>

      <div class="sec" style="margin-top:18px">
        <div class="sec-head"><div class="sec-title">Shop by card type</div>
          <a class="sec-link" href="#/explore">All filters</a>
        </div>
        <div class="cats">
          ${CATEGORIES.filter((c) => ['monster', 'spell', 'trap', 'fusion', 'synchro', 'xyz', 'link', 'ritual', 'effect'].includes(c.key))
            .slice(0, 6)
            .map(
              (cat) => `
            <a class="cat" href="#/explore?cat=${cat.key}">
              <span class="cat-ico">${icon(
                { monster: 'fang', spell: 'sparkle', trap: 'shield', fusion: 'ring', synchro: 'wave', xyz: 'stack', link: 'chain', ritual: 'flame', effect: 'sparkle' }[cat.key] || 'card'
              )}</span>
              <span>
                <span class="cat-name">${esc(cat.label)}</span>
                <span class="cat-count">${all.filter(cat.match).length} cards</span>
              </span>
            </a>`
            )
            .join('')}
        </div>
      </div>

      ${
        nearMint.length
          ? `<div class="sec">
              ${sectionHeader('Near Mint under €10', 'Clean copies that will not break the budget', {
                href: '#/explore?cond=NM&max=10',
                text: 'See all',
              })}
              <div class="hscroll">${nearMint
                .map((c, i) => tile(c, { price: eurShort(nearMintPrice(c)), saved: 'on', cls: 'tile-h', eager: i < 3 }))
                .join('')}</div>
            </div>`
          : ''
      }

      <div class="sec">
        ${sectionHeader('Under €5', 'Playsets without the splurge', { href: '#/explore?max=5' })}
        <div class="hscroll">${cheap.map((c, i) => tile(c, { price: priceBadge(c), saved: 'on', cls: 'tile-h', eager: i < 3 })).join('')}</div>
      </div>

      ${
        collector.length
          ? `<div class="sec">
              ${sectionHeader("Collector's shelf", 'High-end printings', { href: '#/explore?min=40' })}
              <div class="hscroll">${collector.map((c, i) => tile(c, { price: priceBadge(c), saved: 'on', cls: 'tile-h', eager: i < 3 })).join('')}</div>
            </div>`
          : ''
      }

      <div class="sec">
        ${sectionHeader('Popular archetypes', '', { href: '#/explore' })}
        <div class="chips">
          ${archs
            .map(
              ([name, n]) =>
                `<a class="chip" href="#/explore?arch=${encodeURIComponent(name)}">${esc(name)} <span class="count">${n}</span></a>`
            )
            .join('')}
        </div>
      </div>

      <div class="sec">
        ${sectionHeader(taste.size ? 'Because you saved' : 'Recommended for you', taste.size ? 'Based on your wishlist' : 'Picked from live listings')}
        <div class="grid-2">${reco.slice(0, 6).map((c, i) => tile(c, { price: priceBadge(c), saved: 'on', eager: i < 2 })).join('')}</div>
      </div>

      <div class="pad" style="margin-top:22px">
        <div class="note">
          ${icon('info')}
          <div>Card details, sets and reference prices come live from the YGOPRODeck card database. Seller offers are demo listings for this preview build.</div>
        </div>
      </div>
    </div>`;

  const after = (root) => {
    const strip = root.querySelector('#heroscroll');
    const dots = [...root.querySelectorAll('.dot')];
    if (!strip || !dots.length) return;
    let raf = 0;
    strip.addEventListener(
      'scroll',
      () => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          const i = Math.round(strip.scrollLeft / strip.clientWidth);
          dots.forEach((d, n) => {
            d.classList.toggle('on', n === i);
            d.setAttribute('aria-selected', n === i ? 'true' : 'false');
          });
        });
      },
      { passive: true }
    );
  };

  return {
    after,
    tabs: true,
    topbar: topbar({
      eyebrow: 'Yu-Gi-Oh! marketplace',
      title: 'DuelMarket',
      sub: 'Ships from Berlin · prices in EUR',
      right: `<a class="icon-btn" href="#/profile" aria-label="Profile">${icon('user')}</a>`,
      extra: searchLink(),
    }),
    body,
  };
}

/* ---------- explore ---------- */

const exploreState = {
  cat: '',
  arch: '',
  attr: '',
  rarity: '',
  set: '',
  cond: '',
  max: 0,
  min: 0,
  sort: 'relevance',
  limit: 40,
};

let lastFilterSig = '';

function readFilters(q) {
  if ('cat' in q) exploreState.cat = q.cat;
  if ('arch' in q) exploreState.arch = q.arch;
  if ('attr' in q) exploreState.attr = q.attr;
  if ('rarity' in q) exploreState.rarity = q.rarity;
  if ('set' in q) exploreState.set = q.set;
  if ('cond' in q) exploreState.cond = q.cond;
  if ('max' in q) exploreState.max = Number(q.max) || 0;
  if ('min' in q) exploreState.min = Number(q.min) || 0;
  exploreState.sort = q.sort || exploreState.sort;
  if (q.reset) Object.assign(exploreState, { cat: '', arch: '', attr: '', rarity: '', set: '', cond: '', max: 0, min: 0, sort: 'relevance' });
}

function applyFilters(cards) {
  let out = cards;
  const cat = CATEGORIES.find((c) => c.key === exploreState.cat);
  if (cat) out = out.filter(cat.match);
  if (exploreState.arch) out = out.filter((c) => c.arch === exploreState.arch);
  if (exploreState.attr) out = out.filter((c) => c.attr === exploreState.attr);
  if (exploreState.rarity) out = out.filter((c) => offers(c).some((o) => o.rarity === exploreState.rarity));
  if (exploreState.set) out = out.filter((c) => c.sets.some((s) => s.n === exploreState.set));
  if (exploreState.cond) out = out.filter((c) => offers(c).some((o) => o.condition === exploreState.cond));
  if (exploreState.min) out = out.filter((c) => priceOf(c) >= exploreState.min);
  if (exploreState.max) out = out.filter((c) => priceOf(c) <= exploreState.max);

  switch (exploreState.sort) {
    case 'price-asc':
      out = [...out].sort((a, b) => priceOf(a) - priceOf(b));
      break;
    case 'price-desc':
      out = [...out].sort((a, b) => priceOf(b) - priceOf(a));
      break;
    case 'name':
      out = [...out].sort((a, b) => a.name.localeCompare(b.name));
      break;
    default:
      out = [...out].sort((a, b) => Number(!!b.arch) - Number(!!a.arch) || a.name.localeCompare(b.name));
  }
  return out;
}

export function ExploreScreen(route) {
  readFilters(route.query || {});
  const ready = catalog.status === 'ready';

  const active = [
    exploreState.cat && { k: 'cat', label: CATEGORIES.find((c) => c.key === exploreState.cat)?.label },
    exploreState.arch && { k: 'arch', label: exploreState.arch },
    exploreState.attr && { k: 'attr', label: exploreState.attr },
    exploreState.rarity && { k: 'rarity', label: exploreState.rarity },
    exploreState.set && { k: 'set', label: exploreState.set },
    exploreState.cond && { k: 'cond', label: exploreState.cond },
    exploreState.min && { k: 'min', label: `from ${eur(exploreState.min)}` },
    exploreState.max && { k: 'max', label: `up to ${eur(exploreState.max)}` },
  ].filter(Boolean);

  const sig = JSON.stringify([
    exploreState.cat, exploreState.arch, exploreState.attr, exploreState.rarity,
    exploreState.set, exploreState.cond, exploreState.min, exploreState.max, exploreState.sort,
  ]);
  if (sig !== lastFilterSig) {
    const prev = lastFilterSig;
    lastFilterSig = sig;
    if (prev) exploreState.limit = 40;
  }

  const list = ready ? applyFilters(catalog.cards) : [];
  const shown = list.slice(0, exploreState.limit);
  const sortLabel =
    { relevance: 'Relevance', 'price-asc': 'Price ↑', 'price-desc': 'Price ↓', name: 'Name' }[
      exploreState.sort
    ] || 'Relevance';

  const body = `
    <div class="screen">
      <div class="filter-bar">
        <button class="sort-btn" data-act="filters">${icon('sliders')} Filters${active.length ? ` · ${active.length}` : ''}</button>
        <button class="sort-btn" data-act="sort">${icon('sort')} ${esc(sortLabel)}</button>
        ${active
          .map((a) => `<button class="chip on" data-act="clear-filter" data-key="${a.k}">${esc(a.label)} ${icon('close').replace('<svg', '<svg style="width:11px;height:11px"')}</button>`)
          .join('')}
        ${active.length > 1 ? `<a class="chip ghost" href="#/explore?reset=1">Clear all</a>` : ''}
      </div>

      <div class="pad" style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px">
        <div style="font-size:13px;color:var(--muted)">${ready ? `${list.length} card${list.length === 1 ? '' : 's'}` : 'Loading…'}</div>
        ${ready ? `<div style="font-size:11.5px;color:var(--faint)">Live card data · EUR</div>` : ''}
      </div>

      ${
        !ready
          ? skeletonGrid(8)
          : list.length
          ? `<div class="grid-2">${shown
              .map((c, i) => tile(c, { price: priceBadge(c), saved: 'on', eager: i < 6 }))
              .join('')}</div>
             ${
               list.length > shown.length
                 ? `<div class="pad" style="margin-top:16px">
                      <button class="btn btn-secondary" data-act="more-results">Show ${Math.min(
                        40,
                        list.length - shown.length
                      )} more · ${list.length - shown.length} left</button>
                    </div>`
                 : ''
             }`
          : emptyState({
              ic: 'search',
              title: 'No cards match',
              text: 'Try removing a filter or widening the price range.',
              action: { href: '#/explore?reset=1', text: 'Clear filters' },
            })
      }

      <div class="sec">
        ${sectionHeader('Browse by archetype')}
        <div class="chips">
          ${(ready ? archetypes() : [])
            .slice(0, 14)
            .map(
              ([name, n]) =>
                `<a class="chip ${exploreState.arch === name ? 'on' : ''}" href="#/explore?arch=${encodeURIComponent(name)}">${esc(name)} <span class="count">${n}</span></a>`
            )
            .join('')}
        </div>
      </div>
      <div style="height:20px"></div>
    </div>`;

  return {
    tabs: true,
    after: () => {},
    topbar: topbar({
      eyebrow: 'Browse the shop',
      title: 'Explore',
      extra: searchLink(),
    }),
    body,
  };
}

export function filtersSheet() {
  if (catalog.status !== 'ready') {
    toast('Filters unlock once the card database has loaded.', { warn: true });
    return;
  }
  const attrs = attributes().slice(0, 10);
  const rars = rarities().slice(0, 10);
  const sets = setNames().slice(0, 14);

  const body = `
    <div style="padding-top:4px">
      <div class="field">
        <label>Card type</label>
        <div class="chips" style="padding:0;flex-wrap:wrap">
          ${CATEGORIES.map(
            (c) =>
              `<button class="chip ${exploreState.cat === c.key ? 'on' : ''}" data-act="set-filter" data-key="cat" data-value="${c.key}">${esc(c.label)}</button>`
          ).join('')}
        </div>
      </div>

      <div class="field">
        <label>Attribute</label>
        <div class="chips" style="padding:0;flex-wrap:wrap">
          <button class="chip ${!exploreState.attr ? 'on' : ''}" data-act="set-filter" data-key="attr" data-value="">Any</button>
          ${attrs
            .map(
              ([a, n]) =>
                `<button class="chip ${exploreState.attr === a ? 'on' : ''}" data-act="set-filter" data-key="attr" data-value="${escAttr(a)}">${esc(a)} <span class="count">${n}</span></button>`
            )
            .join('')}
        </div>
      </div>

      <div class="field">
        <label>Condition</label>
        <div class="chips" style="padding:0;flex-wrap:wrap">
          <button class="chip ${!exploreState.cond ? 'on' : ''}" data-act="set-filter" data-key="cond" data-value="">Any</button>
          ${['NM', 'EX', 'GD', 'PL', 'PO']
            .map(
              (k) =>
                `<button class="chip ${exploreState.cond === k ? 'on' : ''}" data-act="set-filter" data-key="cond" data-value="${k}">${k}</button>`
            )
            .join('')}
        </div>
      </div>

      <div class="field">
        <label>Rarity</label>
        <div class="chips" style="padding:0;flex-wrap:wrap">
          <button class="chip ${!exploreState.rarity ? 'on' : ''}" data-act="set-filter" data-key="rarity" data-value="">Any</button>
          ${rars
            .map(
              ([r, n]) =>
                `<button class="chip ${exploreState.rarity === r ? 'on' : ''}" data-act="set-filter" data-key="rarity" data-value="${escAttr(r)}">${esc(r)}</button>`
            )
            .join('')}
        </div>
      </div>

      <div class="field">
        <label>Set / collection</label>
        <select data-act="select-filter" data-key="set">
          <option value="">Any set</option>
          ${sets
            .map(
              ([s, n]) =>
                `<option value="${escAttr(s)}" ${exploreState.set === s ? 'selected' : ''}>${esc(s)} (${n})</option>`
            )
            .join('')}
        </select>
      </div>

      <div class="field">
        <label>Price range <span style="color:var(--text-2);font-weight:600">${eur(exploreState.min)} – ${exploreState.max ? eur(exploreState.max) : 'any'}</span></label>
        <input class="slider" type="range" min="0" max="50" step="1" value="${exploreState.min}" data-act="min-range">
        <input class="slider" type="range" min="0" max="200" step="5" value="${exploreState.max}" data-act="max-range">
        <div class="hint">Top slider: minimum price. Bottom slider: maximum (0 = no limit).</div>
      </div>
    </div>`;

  sheet({
    title: 'Filters',
    body,
    foot: `<button class="btn btn-ghost" data-act="reset-filters" style="flex:1">Reset</button>
           <button class="btn btn-primary" data-act="apply-filters" style="flex:2">Show results</button>`,
    onMount(panel) {
      panel.addEventListener('input', (e) => {
        const t = e.target;
        if (t.dataset.act === 'min-range') exploreState.min = Number(t.value);
        if (t.dataset.act === 'max-range') exploreState.max = Number(t.value);
      });
      panel.addEventListener('change', (e) => {
        const t = e.target;
        if (t.dataset.act === 'select-filter') {
          exploreState[t.dataset.key] = t.value;
        }
      });
    },
  });
}

export function sortSheet() {
  const body = `
    <div class="stack">
      ${[
        ['relevance', 'Relevance'],
        ['price-asc', 'Price: low to high'],
        ['price-desc', 'Price: high to low'],
        ['name', 'Name A–Z'],
      ]
        .map(
          ([k, label]) => `
        <button class="radio-card ${exploreState.sort === k ? 'on' : ''}" data-act="set-sort" data-value="${k}">
          <span class="radio-dot"></span>
          <span class="radio-body"><span class="radio-title">${label}</span></span>
        </button>`
        )
        .join('')}
    </div>`;
  sheet({ title: 'Sort by', body });
}

/* ---------- search ---------- */

const RECENT_KEY = 'dm.recent.v1';
const recentSearches = () => {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
  } catch {
    return [];
  }
};
function pushRecent(q) {
  const r = [q, ...recentSearches().filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 6);
  localStorage.setItem(RECENT_KEY, JSON.stringify(r));
}

export function SearchScreen(route) {
  const q = (route.query?.q || '').trim();
  const results = q ? localSearch(q) : [];

  const body = `
    <div class="screen">
      <div class="bar plain" style="gap:10px">
        <button class="icon-btn ghost" data-act="back" aria-label="Back">${icon('back')}</button>
        <div class="search-field">
          ${icon('search')}
          <input id="q" aria-label="Search cards" type="search" placeholder="Card name, e.g. Blue-Eyes" value="${escAttr(q)}"
                 autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="search" role="searchbox">
          ${q ? `<button class="clear-btn" data-act="clear-q" aria-label="Clear">${icon('close')}</button>` : ''}
        </div>
      </div>

      <div id="search-body">
        ${
          !q
            ? `
          <div class="pad" style="margin-top:6px">
            <div class="sec-title" style="font-size:15px;margin-bottom:10px">Search the whole card database</div>
            <div class="chips" style="padding:0;flex-wrap:wrap">
              ${['Blue-Eyes', 'Dark Magician', 'Exodia', 'Cyber Dragon', 'Jinzo', 'Kuriboh']
                .map((s) => `<button class="chip" data-act="quick-search" data-q="${escAttr(s)}">${esc(s)}</button>`)
                .join('')}
            </div>
            ${
              recentSearches().length
                ? `<div class="sec-title" style="font-size:15px;margin:22px 0 6px">Recent</div>
                   ${recentSearches()
                     .map(
                       (r) => `<button class="menu-item" data-act="quick-search" data-q="${escAttr(r)}" style="width:100%">
                         <span class="menu-ico">${icon('search')}</span>
                         <span class="menu-label">${esc(r)}</span>
                         <span class="menu-arrow">${icon('chevron')}</span>
                       </button>`
                     )
                     .join('')}`
                : ''
            }
          </div>`
            : results.length
            ? `<div class="pad" style="margin:4px 0 12px;font-size:13px;color:var(--muted)">${results.length} match${results.length === 1 ? '' : 'es'} in the shop</div>
               <div class="grid-2">${results.map((c) => tile(c, { price: priceBadge(c), saved: 'on' })).join('')}</div>
               <div id="remote-results"></div>`
            : `<div id="remote-results"><div class="pad" style="margin-top:8px"><div class="row" style="color:var(--muted);font-size:13px">${icon('search')} Searching the full card database…</div></div></div>`
        }
      </div>
    </div>`;

  return {
    tabs: false,
    body,
    after: (root) => {
      const input = root.querySelector('#q');
      const remoteBox = root.querySelector('#remote-results');
      input?.focus({ preventScroll: true });
      if (input && q) input.setSelectionRange(q.length, q.length);

      let timer = null;
      let controller = null;

      input?.addEventListener('input', () => {
        const value = input.value.trim();
        clearTimeout(timer);
        controller?.abort();
        if (!value) {
          renderSearchBody('', root);
          return;
        }
        renderResults(localSearch(value), [], value, root);
        if (value.length >= 3) {
          timer = setTimeout(async () => {
            controller = new AbortController();
            const remote = await searchRemote(value, controller.signal).catch(() => []);
            if (input.value.trim() !== value) return;
            renderResults(localSearch(value), remote, value, root);
          }, 400);
        }
      });

      input?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          const value = input.value.trim();
          if (value) {
            pushRecent(value);
            input.blur();
          }
        }
      });
    },
  };
}

function renderSearchBody(q, root) {
  const body = root.querySelector('#search-body');
  if (!body) return;
  if (!q) {
    body.innerHTML = `<div class="pad" style="margin-top:6px">
      <div class="sec-title" style="font-size:15px;margin-bottom:10px">Start typing a card name</div>
      <div style="color:var(--muted);font-size:13.5px;line-height:1.5">We search the live card database, so any printed card can be found — not only the ones already in the shop.</div>
    </div>`;
    return;
  }
  renderResults(localSearch(q), [], q, root);
}

function localSearch(q) {
  const needle = q.toLowerCase();
  const scored = [];
  for (const c of catalog.cards) {
    const name = c.name.toLowerCase();
    let score = -1;
    if (name === needle) score = 100;
    else if (name.startsWith(needle)) score = 80;
    else if (name.includes(needle)) score = 60;
    else if (c.arch.toLowerCase().includes(needle)) score = 30;
    else if (c.race.toLowerCase().includes(needle)) score = 10;
    if (score > 0) scored.push({ c, score });
  }
  return scored.sort((a, b) => b.score - a.score || a.c.name.localeCompare(b.c.name)).slice(0, 40).map((x) => x.c);
}

/** local hits and live-database hits in one result list */
function renderResults(local, remote, q, root) {
  const body = root.querySelector('#search-body');
  if (!body) return;

  const localIds = new Set(local.map((c) => c.id));
  const extra = remote.filter((c) => !localIds.has(c.id));
  const total = local.length + extra.length;

  if (!total) {
    body.innerHTML = q
      ? `<div class="pad" style="margin-top:16px">
          <div class="empty" style="padding:26px 12px">
            <div class="empty-ico">${icon('search')}</div>
            <div class="empty-title">No card called “${esc(q)}”</div>
            <div class="empty-text">Check the spelling — official English card names work best.</div>
          </div>
        </div>`
      : '';
    return;
  }

  const grid = (cards) => `<div class="grid-2">${cards
    .map((c) => tile(c, { price: priceBadge(c), saved: 'on' }))
    .join('')}</div>`;

  body.innerHTML = `
    <div class="pad" style="margin:2px 0 12px;font-size:13px;color:var(--muted)">
      ${total} card${total === 1 ? '' : 's'} for “${esc(q)}”
    </div>
    ${local.length ? grid(local) : ''}
    ${
      extra.length
        ? `<div class="sec" style="margin-top:18px">
             ${sectionHeader('More in the card database', `${extra.length} more printing${extra.length === 1 ? '' : 's'}`)}
             ${grid(extra)}
           </div>`
        : ''
    }`;
}

/* ---------- card detail ---------- */

const detailTab = { id: null, tab: 'offers' };

/* real listings pulled from the DuelMarket server, per card */
const realListings = new Map();
export const realListingsCache = realListings;

export function forgetRealListings(cardId) {
  if (cardId) realListings.delete(Number(cardId));
  else realListings.clear();
}

const cardFetches = new Set();

export function CardScreen(route) {
  const card = getCard(route.param);

  // a shared link can arrive before the catalogue knows the card: fetch the one card
  if (!card && !cardFetches.has(String(route.param))) {
    cardFetches.add(String(route.param));
    return {
      tabs: false,
      topbar: backBar('Card'),
      body: `<div class="screen"><div class="pad" style="padding-top:10px">
        <div class="panel" style="text-align:center;color:var(--muted);font-size:13px">Looking up this card…</div>
      </div></div>`,
      after: () => {
        fetchCardById(route.param)
          .then((found) => {
            if (found && location.hash.startsWith('#/card/')) requestRender();
            else cardFetches.delete(String(route.param));
          })
          .catch(() => cardFetches.delete(String(route.param)));
      },
    };
  }

  if (!card) {
    return {
      tabs: false,
      topbar: backBar('Card'),
      body: emptyState({
        ic: 'search',
        title: 'Card not found',
        text: 'This card is not in the shop yet. Search the database to find it.',
        action: { href: '#/search', text: 'Search cards' },
      }),
    };
  }
  if (detailTab.id !== card.id) {
    detailTab.id = card.id;
    detailTab.tab = 'offers';
  }

  const serverMode = isServer();
  const fetching = serverMode && !realListings.has(card.id);
  const offersList = serverMode ? realListings.get(card.id) || [] : offers(card);
  const saved = inWishlist(card.id);
  // you cannot buy your own listing, so the buy buttons follow the first offer that is not yours
  const cheapest = offersList.find((o) => !o.mine) || null;
  const market = serverMode ? 0 : marketFrom(card);

  const statBlocks = [];
  if (card.atk != null) statBlocks.push(['ATK', card.atk]);
  if (card.def != null) statBlocks.push(['DEF', card.def]);
  if (card.level != null) statBlocks.push([card.frame.startsWith('xyz') ? 'Rank' : 'Level', card.level]);
  if (card.linkval != null) statBlocks.push(['Link', card.linkval]);

  const offerHTML = offersList.length
    ? offersList
        .map((o) => {
          const inCart = store.cart.find((l) => l.offerId === o.id);
          return `
        <div class="offer" data-offer="${o.id}">
          <div class="offer-top">
            <div>
              <div class="offer-cond">${esc(o.conditionLabel)} ${o.mine ? badge('Your listing', 'violet') : ''}</div>
              <div class="offer-seller">${o.mine ? 'You' : esc(o.seller.name)} ${stars(o.seller.rating)} ${
            o.mine
              ? ''
              : o.seller.rating
              ? `<span>· ${Number(o.seller.rating).toFixed(1)}${
                  o.seller.reviews ? ` (${o.seller.reviews})` : ''
                }${o.seller.sales ? ` · ${o.seller.sales} sale${o.seller.sales === 1 ? '' : 's'}` : ''}</span>`
              : `<span>· new seller</span>`
          }</div>
            </div>
            <div class="offer-price">${eur(o.price)}</div>
          </div>
          <div class="offer-tags">
            ${badge(o.edition, o.edition === '1st Edition' ? 'gold' : '')}
            ${badge(o.languageLabel)}
            ${badge(o.rarity, 'violet')}
            ${badge(o.setCode || 'Promo', 'mono')}
          </div>
          <div class="offer-foot">
            <div class="offer-stock">${o.stock <= 2 ? `Only ${o.stock} left` : `${o.stock} in stock`} · ships in ${o.shipsIn}–${o.shipsIn + 1} days</div>
            ${
              o.mine
                ? `<a class="btn btn-secondary btn-sm" href="#/seller">Manage</a>`
                : inCart
                ? `<div class="stepper">
                     <button data-act="qty" data-offer="${o.id}" data-delta="-1" aria-label="One less">−</button>
                     <span class="qty">${inCart.qty}</span>
                     <button data-act="qty" data-offer="${o.id}" data-delta="1" aria-label="One more" ${inCart.qty >= o.stock ? 'disabled' : ''}>+</button>
                   </div>`
                : `<button class="btn btn-secondary btn-sm" data-act="add" data-offer="${o.id}">Add</button>`
            }
          </div>
        </div>`;
        })
        .join('')
    : fetching
    ? `<div class="panel" style="text-align:center;color:var(--muted);font-size:13px">Loading offers from DuelMarket…</div>`
    : `<div class="note gold">${icon('info')}<div>${
        serverMode
          ? 'No seller is stocking this card at the moment. Save it to your wishlist and check back.'
          : 'No seller is stocking this card right now. Save it to your wishlist to find it later.'
      }</div></div>`;

  const setsRows = card.sets
    .map(
      (s) => `<div class="kv"><dt style="display:flex;gap:6px;align-items:center">${esc(s.c || '—')}</dt>
      <dd>${esc(s.r || '—')} ${s.p ? `<span style="color:var(--gold);font-weight:700">${eur(s.p)}</span>` : ''}</dd></div>`
    )
    .join('');

  const tabs = `
    <div class="segmented" style="margin:0 18px 14px">
      <button class="${detailTab.tab === 'offers' ? 'on' : ''}" data-act="detail-tab" data-tab="offers">Offers ${offersList.length ? `(${offersList.length})` : ''}</button>
      <button class="${detailTab.tab === 'text' ? 'on' : ''}" data-act="detail-tab" data-tab="text">Card text</button>
      <button class="${detailTab.tab === 'sets' ? 'on' : ''}" data-act="detail-tab" data-tab="sets">Printings</button>
    </div>`;

  const panel =
    detailTab.tab === 'offers'
      ? `<div class="pad">
           <div class="row between" style="margin-bottom:10px">
             <div style="font-size:12.5px;color:var(--muted)">${esc(
               serverMode && fetching ? 'Checking sellers…' : o_sizeLabel(offersList)
             )}</div>
             ${
               market
                 ? `<div style="font-size:11.5px;color:var(--faint)">Market ref. from ${eur(market)}</div>`
                 : ''
             }
           </div>
           ${
             cheapest
               ? `<button class="btn btn-secondary" data-act="buy-now" data-offer="${cheapest.id}" style="margin-bottom:10px">
                    Buy now · ${eur(cheapest.price)}
                  </button>`
               : ''
           }
           ${offerHTML}
           <div class="note" style="margin-top:12px">${icon('info')}<div>${
             serverMode
               ? 'These offers come from real seller accounts on this DuelMarket server. Card facts come from the live card database.'
               : 'Prices and conditions are demo listings for this preview. Card facts come from the live card database.'
           }</div></div>
         </div>`
      : detailTab.tab === 'text'
      ? `<div class="pad">
           <div class="panel">
             <div class="panel-title">Card effect</div>
             <div class="effect">${esc(card.desc || 'No effect text recorded for this card.')}</div>
           </div>
           <div class="panel">
             <div class="panel-title">Card facts</div>
             <dl style="margin:0">
               <div class="kv"><dt>Type</dt><dd>${esc(frameLabel(card))}</dd></div>
               ${card.race ? `<div class="kv"><dt>${card.frame.includes('spell') || card.frame.includes('trap') ? 'Property' : 'Monster type'}</dt><dd>${esc(card.race)}</dd></div>` : ''}
               ${card.attr ? `<div class="kv"><dt>Attribute</dt><dd>${esc(card.attr)}</dd></div>` : ''}
               ${card.arch ? `<div class="kv"><dt>Archetype</dt><dd>${esc(card.arch)}</dd></div>` : ''}
               ${card.level != null ? `<div class="kv"><dt>${card.frame.startsWith('xyz') ? 'Rank' : 'Level'}</dt><dd>${card.level}</dd></div>` : ''}
               ${card.linkval != null ? `<div class="kv"><dt>Link rating</dt><dd>${card.linkval}</dd></div>` : ''}
               <div class="kv"><dt>Card ID</dt><dd>${card.id}</dd></div>
             </dl>
           </div>
         </div>`
      : `<div class="pad">
           <div class="panel">
             <div class="panel-title">Printings in the database</div>
             <dl style="margin:0">${setsRows || '<div style="color:var(--muted);font-size:13px">No set data recorded.</div>'}</dl>
           </div>
           <div class="note" style="margin-top:12px">${icon('info')}<div>Set prices are Cardmarket reference prices for a near-mint copy of that printing.</div></div>
         </div>`;

  const body = `
    <div class="screen">
      <div class="pad" style="padding-top:6px">
        <div class="detail-art">
          <div class="art" style="border-radius:12px">
            <img src="${escAttr(card.img)}" alt="${escAttr(card.name)}" decoding="async" class="loading"
                 onload="this.classList.remove('loading')" onerror="this.style.opacity=.2">
          </div>
        </div>
      </div>

      <div class="detail-head">
        <h2 class="detail-name">${esc(card.name)}</h2>
        <div class="detail-sub">${esc(frameLabel(card))}${card.arch ? ' · ' + esc(card.arch) : ''}</div>
        <div class="detail-stats">
          ${statBlocks.map(([k, v]) => `<div class="stat"><div class="stat-k">${k}</div><div class="stat-v">${v}</div></div>`).join('')}
          <div class="stat"><div class="stat-k">from</div><div class="stat-v" style="color:var(--gold)">${cheapest ? eur(cheapest.price) : '—'}</div></div>
        </div>
      </div>

      <div style="height:18px"></div>
      ${tabs}
      ${panel}

      <div class="pad" style="margin-top:14px">
        <div style="font-size:11px;color:var(--faint);line-height:1.5">
          Card data and images: YGOPRODeck · ${offersList.length ? `${offersList.length} seller offer${offersList.length === 1 ? '' : 's'}` : 'no offers'} · prices include VAT
        </div>
      </div>

      <div class="actionbar">
        <button class="icon-btn ${saved ? 'on' : ''}" data-act="wish" data-id="${card.id}"
                aria-label="${saved ? 'Remove from wishlist' : 'Save to wishlist'}"
                style="width:52px;height:52px;border-radius:15px;${saved ? 'color:var(--bad);background:var(--bad-soft);border-color:rgba(255,100,120,.4)' : ''}">
          ${saved ? icon('heartFill').replace('<path', '<path fill="none"') : icon('heart')}
        </button>
        <button class="btn btn-primary" data-act="add" data-offer="${cheapest?.id || ''}" ${cheapest ? '' : 'disabled'}>
          ${
            cheapest
              ? `Add to cart · ${eur(cheapest.price)}`
              : offersList.length
              ? 'Your listing'
              : 'Out of stock'
          }
        </button>
      </div>
    </div>`;

  const after = (root) => {
    if (!serverMode || realListings.has(card.id)) return;
    listingsForCard(card.id)
      .then((list) => {
        realListings.set(card.id, list);
        rememberOffers(list);
        if (location.hash === `#/card/${card.id}`) requestRender();
      })
      .catch(() => {
        realListings.set(card.id, []);
        if (location.hash === `#/card/${card.id}`) requestRender();
      });
  };

  return {
    tabs: false,
    after,
    topbar: backBar('Card details', `<button class="icon-btn ghost" data-act="share-card" data-id="${card.id}" aria-label="Share">${icon('tag')}</button>`),
    body,
  };
}

function o_sizeLabel(list) {
  if (!list.length) return 'No offers';
  const sellers = new Set(list.map((o) => o.seller.id)).size;
  return `${list.length} offer${list.length === 1 ? '' : 's'} from ${sellers} seller${sellers === 1 ? '' : 's'}`;
}

/* ---------- wishlist ---------- */

export function WishlistScreen() {
  const cards = store.wishlist.map((id) => getCard(id)).filter(Boolean);
  const body = `
    <div class="screen">
      ${
        cards.length
          ? `<div class="pad" style="margin:4px 0 14px;display:flex;justify-content:space-between;align-items:center">
               <div style="font-size:13px;color:var(--muted)">${cards.length} saved card${cards.length === 1 ? '' : 's'}</div>
               <button class="chip ${'on'}" data-act="wish-add-all">Add cheapest of each</button>
             </div>
             <div class="grid-2">${cards.map((c) => tile(c, { price: priceBadge(c), saved: 'on' })).join('')}</div>
             <div class="pad" style="margin-top:18px"><div class="note">${icon('info')}<div>Wishlist is saved on this device. Stock alerts for saved cards arrive with the notification service in Phase 3.</div></div></div>`
          : emptyState({
              ic: 'heart',
              title: 'Nothing saved yet',
              text: 'Tap the heart on any card to keep an eye on it. We use your wishlist to recommend cards you might like.',
              action: { href: '#/explore', text: 'Browse cards' },
            })
      }
      <div style="height:18px"></div>
    </div>`;
  return {
    tabs: true,
    topbar: topbar({ eyebrow: 'Saved for later', title: 'Wishlist' }),
    body,
  };
}

/* ---------- cart ---------- */

export function CartScreen() {
  const totals = cartTotals();
  const groups = totals.groups;

  const body = `
    <div class="screen">
      ${
        groups.length
          ? `
        <div class="pad">
          ${
            totals.freeShippingLeft > 0
              ? `<div class="note gold" style="margin-bottom:12px">${icon('truck')}<div>Add ${eur(totals.freeShippingLeft)} more for free shipping per seller (from €50).</div></div>`
              : `<div class="note" style="margin-bottom:12px">${icon('check')}<div>Free shipping unlocked on every seller in this order.</div></div>`
          }
          ${groups
            .map(
              (g) => `
            <div class="cart-group">
              <div class="cart-shop">${icon('shop')} ${esc(g.sellerName)} ${
                g.sellerCity ? `<span style="color:var(--faint);font-weight:500">· ${esc(g.sellerCity)}</span>` : ''
              }
                <span style="margin-left:auto;font-weight:600;color:${g.shipping ? 'var(--text-2)' : 'var(--good)'}">${g.shipping ? `+ ${eur(g.shipping)} shipping` : 'Free shipping'}</span>
              </div>
              ${g.items
                .map(
                  (l) => `
                <div class="line">
                  <img class="art" src="${escAttr(l.snap.thumb)}" alt="" loading="lazy" onerror="this.style.opacity=.2">
                  <div class="line-body">
                    <div class="line-name">${esc(l.snap.name)}</div>
                    <div class="line-meta">${esc(l.snap.conditionLabel)} · ${esc(l.snap.languageLabel)} · ${esc(l.snap.edition)}</div>
                    <div class="line-meta" style="font-variant-numeric:tabular-nums">${esc(l.snap.setCode || l.snap.setName)} · ${esc(l.snap.rarity)}</div>
                    <div class="row between" style="margin-top:8px">
                      <div class="stepper">
                        <button data-act="line-qty" data-offer="${l.offerId}" data-delta="-1" aria-label="One less">−</button>
                        <span class="qty">${l.qty}</span>
                        <button data-act="line-qty" data-offer="${l.offerId}" data-delta="1" aria-label="One more" ${l.qty >= (l.snap.stock || 1) ? 'disabled' : ''}>+</button>
                      </div>
                      <div class="row" style="gap:10px">
                        <span class="line-price">${eur(l.snap.price * l.qty)}</span>
                        <button class="icon-btn ghost" style="width:26px;height:26px" data-act="line-remove" data-offer="${l.offerId}" aria-label="Remove">${icon('trash')}</button>
                      </div>
                    </div>
                  </div>
                </div>`
                )
                .join('')}
            </div>`
            )
            .join('')}

          <div class="panel totals" style="margin-top:14px">
            <div class="row"><span>Subtotal</span><span style="font-variant-numeric:tabular-nums">${eur(totals.subtotal)}</span></div>
            <div class="row"><span>Shipping (${groups.length} seller${groups.length === 1 ? '' : 's'})</span><span style="font-variant-numeric:tabular-nums">${totals.shipping ? eur(totals.shipping) : 'Free'}</span></div>
            <div class="row"><span>Buyer protection</span><span style="color:var(--good)">Included</span></div>
            <div class="row total"><span>Total</span><span>${eur(totals.total)}</span></div>
          </div>
          <div style="font-size:11px;color:var(--faint);margin-top:8px;line-height:1.5">All prices include 19 % VAT. Checkout is simulated in this preview — no payment is taken.</div>
        </div>

        <div class="actionbar">
          <a class="btn btn-primary" href="#/checkout">Checkout · ${eur(totals.total)}</a>
        </div>`
          : emptyState({
              ic: 'cart',
              title: 'Your cart is empty',
              text: 'Cards you add land here, grouped by seller so shipping is always clear.',
              action: { href: '#/explore', text: 'Find cards' },
            })
      }
      <div style="height:8px"></div>
    </div>`;

  return {
    tabs: true,
    topbar: topbar({
      eyebrow: totals.itemCount ? `${totals.itemCount} item${totals.itemCount === 1 ? '' : 's'}` : 'Ready when you are',
      title: 'Cart',
      right: groups.length
        ? `<button class="icon-btn ghost" data-act="clear-cart" aria-label="Empty cart">${icon('trash')}</button>`
        : '',
    }),
    body,
  };
}

/* ---------- helpers the router uses to drive screen state ---------- */

export function setExploreField(key, value) {
  if (key && key in exploreState) exploreState[key] = value;
}

export function moreResults() {
  exploreState.limit = (exploreState.limit || 40) + 40;
}

export function exploreQueryPatch() {
  return {
    cat: exploreState.cat,
    arch: exploreState.arch,
    attr: exploreState.attr,
    rarity: exploreState.rarity,
    set: exploreState.set,
    cond: exploreState.cond,
    min: exploreState.min || '',
    max: exploreState.max || '',
    sort: exploreState.sort,
  };
}

export function setDetailTab(tab) {
  detailTab.tab = tab;
}
