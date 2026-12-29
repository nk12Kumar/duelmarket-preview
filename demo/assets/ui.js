/* DuelMarket — view helpers */

export const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
export const escAttr = esc;
export { esc as h };

export const ICONS = {
  search: '<circle cx="11" cy="11" r="6.5" stroke="currentColor" stroke-width="1.8"/><path d="m16 16 4 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  close: '<path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  back: '<path d="M15 5 8 12l7 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  chevron: '<path d="m9 5 7 7-7 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  chevronDown: '<path d="m6 9 6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  heart: '<path d="M12 20s-7.2-4.35-7.2-9.1A4.2 4.2 0 0 1 12 8.1a4.2 4.2 0 0 1 7.2 2.8C19.2 15.65 12 20 12 20Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  heartFill: '<path d="M12 20s-7.2-4.35-7.2-9.1A4.2 4.2 0 0 1 12 8.1a4.2 4.2 0 0 1 7.2 2.8C19.2 15.65 12 20 12 20Z" fill="currentColor"/>',
  cart: '<path d="M3.5 4h2l2.2 10.2a1.6 1.6 0 0 0 1.6 1.3h8.1a1.6 1.6 0 0 0 1.6-1.2L20.5 7H6.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  shop: '<path d="M4 9h16l-1 11H5L4 9Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M8.5 9V6.5a3.5 3.5 0 0 1 7 0V9" stroke="currentColor" stroke-width="1.7"/>',
  check: '<path d="m5 13 4.5 4.5L19 7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  truck: '<path d="M3 7h9v9H3zM12 10h4l3 3v3h-7" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="7" cy="18" r="1.6" stroke="currentColor" stroke-width="1.5"/><circle cx="16.5" cy="18" r="1.6" stroke="currentColor" stroke-width="1.5"/>',
  box: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9" stroke="currentColor" stroke-width="1.7"/>',
  user: '<circle cx="12" cy="8.5" r="4" stroke="currentColor" stroke-width="1.7"/><path d="M4.5 20.5c.9-3.6 3.9-5.5 7.5-5.5s6.6 1.9 7.5 5.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  pin: '<path d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0C5.5 15.4 12 21 12 21Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="10" r="2.4" stroke="currentColor" stroke-width="1.7"/>',
  card: '<rect x="3" y="5.5" width="18" height="13" rx="3" stroke="currentColor" stroke-width="1.7"/><path d="M3 10h18" stroke="currentColor" stroke-width="1.7"/>',
  sliders: '<path d="M5 7h14M5 17h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="9" cy="7" r="2" stroke="currentColor" stroke-width="1.8"/><circle cx="15" cy="17" r="2" stroke="currentColor" stroke-width="1.8"/>',
  sort: '<path d="M7 5v14m0 0-3-3m3 3 3-3M17 19V5m0 0-3 3m3-3 3 3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  star: '<path d="m12 4 2.4 5 5.6.8-4 4 .9 5.4-4.9-2.6L7.1 19l.9-5.4-4-4 5.6-.8L12 4Z" fill="currentColor"/>',
  plus: '<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  minus: '<path d="M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l.8 12.5h9.4L17.5 7" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
  info: '<circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="1.7"/><path d="M12 11v5.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="7.8" r="1" fill="currentColor"/>',
  lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2.5" stroke="currentColor" stroke-width="1.7"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" stroke="currentColor" stroke-width="1.7"/>',
  logout: '<path d="M14 5h4v14h-4M10 8l-4 4 4 4M6 12h8" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
  camera: '<path d="M3.5 8.5h3l1.5-2h8l1.5 2h3v10h-17z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.4" stroke="currentColor" stroke-width="1.7"/>',
  tag: '<path d="M11 3.5H4.5V10l9 9 6.5-6.5-9-9Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="8" cy="7" r="1.3" fill="currentColor"/>',
  chart: '<path d="M4 19V9m5 10V5m5 14v-7m5 7V8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  bell: '<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 2h-14l1.5-2Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M10 19.5a2 2 0 0 0 4 0" stroke="currentColor" stroke-width="1.7"/>',
  shield: '<path d="m12 3 7 3v5.5c0 4.4-3 7.6-7 9.5-4-1.9-7-5.1-7-9.5V6l7-3Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
  sparkle: '<path d="m12 4 1.8 4.7L18.5 10l-4.7 1.8L12 16.5l-1.8-4.7L5.5 10l4.7-1.3L12 4Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  fang: '<path d="M5 6h14l-2.2 8.6a5.2 5.2 0 0 1-9.6 0L5 6Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M8.2 10h7.6" stroke="currentColor" stroke-width="1.6"/>',
  ring: '<circle cx="9.4" cy="12" r="4.4" stroke="currentColor" stroke-width="1.7"/><circle cx="14.6" cy="12" r="4.4" stroke="currentColor" stroke-width="1.7"/>',
  wave: '<path d="M4 9c2.2-2.4 4.4-2.4 6.6 0s4.4 2.4 6.6 0M4 14.5c2.2-2.4 4.4-2.4 6.6 0s4.4 2.4 6.6 0" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  stack: '<circle cx="12" cy="6.4" r="1.5" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="1.5" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="17.6" r="1.5" stroke="currentColor" stroke-width="1.5"/>',
  chain: '<path d="M10.5 8.5 8 11a2.9 2.9 0 0 0 4.1 4.1l2.5-2.5M13.5 15.5 16 13a2.9 2.9 0 0 0-4.1-4.1L9.4 11.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  flame: '<path d="M12 3.5c3 3 5 5.4 5 8.6a5 5 0 0 1-10 0c0-1.6.7-2.9 1.8-4.2.4 1.3 1 2 2 2.3-.4-2.4-.3-4.4 1.2-6.7Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
};

export const icon = (name, cls = '', size = 18) =>
  `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true">${ICONS[name] || ''}</svg>`;

/* ---------- small pieces ---------- */

export const badge = (text, tone = '') => `<span class="badge ${tone}">${esc(text)}</span>`;

export function cardArt(card, { price = null, flag = '', saved = false, lazy = true, big = false } = {}) {
  const src = big ? card.img : card.thumb || card.img;
  return `
    <div class="art">
      <img src="${escAttr(src)}" alt="${escAttr(card.name)} card" ${lazy ? 'loading="lazy"' : ''} decoding="async"
           class="loading" onload="this.classList.remove('loading')" onerror="this.style.opacity=.25">
      ${flag ? `<span class="art-flag ${flag.tone || ''}">${esc(flag.text)}</span>` : ''}
      ${price != null ? `<span class="art-pill">${esc(price)}</span>` : ''}
      ${
        saved
          ? `<button class="heart-btn ${saved === 'on' ? 'on' : ''}" data-act="wish" data-id="${card.id}"
               aria-label="Save ${escAttr(card.name)} to wishlist">${icon('heart', '')}</button>`
          : ''
      }
    </div>`;
}

export function tile(card, { price, flag, saved, cls = '', eager = false } = {}) {
  const sub = [card.attr, card.race].filter(Boolean).join(' · ');
  // A div (not a button) so the wishlist button inside the artwork stays valid markup.
  // The price sits under the name: overlay pills hid the card's own effect text.
  return `
    <div class="tile ${cls}" data-nav="#/card/${card.id}" role="button" tabindex="0"
         aria-label="${escAttr(card.name)}">
      ${cardArt(card, { flag, saved, lazy: !eager })}
      <div class="tile-name">${esc(card.name)}</div>
      <div class="tile-foot">
        ${price ? `<span class="tile-price">${esc(price)}</span>` : ''}
        <span class="tile-sub">${esc(sub || card.type)}</span>
      </div>
    </div>`;
}

export function rowScroll(cards, opts = {}) {
  return `<div class="hscroll">${cards.map((c) => tile(c, { ...opts, cls: 'tile-h' })).join('')}</div>`;
}

export function sectionHeader(title, sub = '', link = {}) {
  return `
    <div class="sec-head">
      <div>
        <div class="sec-title">${esc(title)}</div>
        ${sub ? `<div class="sec-sub">${esc(sub)}</div>` : ''}
      </div>
      ${link.href ? `<a class="sec-link" href="${link.href}">${esc(link.text || 'See all')}</a>` : ''}
    </div>`;
}

export function emptyState({ ic = 'box', title, text, action }) {
  return `
    <div class="empty">
      <div class="empty-ico">${icon(ic)}</div>
      <div class="empty-title">${esc(title)}</div>
      <div class="empty-text">${text}</div>
      ${action ? `<a class="btn btn-primary" href="${action.href}">${esc(action.text)}</a>` : ''}
    </div>`;
}

export function skeletonRow(n = 3) {
  return `<div class="hscroll">${Array.from({ length: n })
    .map(
      () => `<div class="tile-h">
        <div class="skeleton sk-art"></div>
        <div class="skeleton sk-line" style="margin-top:9px"></div>
        <div class="skeleton sk-line w45" style="margin-top:6px;height:9px"></div>
      </div>`
    )
    .join('')}</div>`;
}

export function skeletonGrid(n = 6) {
  return `<div class="grid-2">${Array.from({ length: n })
    .map(
      () => `<div>
        <div class="skeleton sk-art"></div>
        <div class="skeleton sk-line" style="margin-top:9px"></div>
        <div class="skeleton sk-line w45" style="margin-top:6px;height:9px"></div>
      </div>`
    )
    .join('')}</div>`;
}

export function stars(rating) {
  if (!rating) return '';
  const full = Math.round(rating);
  return `<span class="stars" title="${rating} / 5">${'★'.repeat(full)}${'☆'.repeat(5 - full)}</span>`;
}

export function frameLabel(card) {
  const map = {
    normal: 'Normal Monster',
    effect: 'Effect Monster',
    ritual: 'Ritual Monster',
    fusion: 'Fusion Monster',
    synchro: 'Synchro Monster',
    xyz: 'Xyz Monster',
    link: 'Link Monster',
    spell: 'Spell Card',
    trap: 'Trap Card',
    token: 'Token',
  };
  const base = card.frame.replace('_pendulum', '');
  const label = map[base] || card.type;
  return card.frame.includes('pendulum') ? `${label} · Pendulum` : label;
}

/* ---------- render requests ----------
   Async work (server fetches) asks the router to repaint without importing it. */

export const bus = new EventTarget();
export const requestRender = () => bus.dispatchEvent(new Event('rerender'));

/* ---------- toast ---------- */

export function toast(message, { warn = false, ms = 2400 } = {}) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast ${warn ? 'warn' : ''}`;
  el.innerHTML = `${icon(warn ? 'info' : 'check')}<span>${esc(message)}</span>`;
  root.appendChild(el);
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => el.remove(), 260);
  }, ms);
}

/* ---------- bottom sheet ---------- */

let openSheet = null;

export function sheet({ title, body, foot = '', onMount, size = 'auto' }) {
  closeSheet(true);
  const root = document.getElementById('sheet-root');

  const scrim = document.createElement('div');
  scrim.className = 'scrim';
  const panel = document.createElement('div');
  panel.className = 'sheet';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', title || 'Sheet');
  panel.innerHTML = `
    <div class="sheet-grab"></div>
    <div class="sheet-head">
      <div class="sheet-title">${esc(title || '')}</div>
      <button class="icon-btn ghost" data-act="close-sheet" aria-label="Close">${icon('close')}</button>
    </div>
    <div class="sheet-body">${body}</div>
    ${foot ? `<div class="sheet-foot">${foot}</div>` : ''}
  `;
  root.append(scrim, panel);
  document.body.style.overflow = 'hidden';

  requestAnimationFrame(() => {
    scrim.classList.add('on');
    panel.classList.add('on');
  });

  scrim.addEventListener('click', () => closeSheet());
  panel.addEventListener('click', (e) => {
    if (e.target.closest('[data-act="close-sheet"]')) closeSheet();
  });

  const escHandler = (e) => {
    if (e.key === 'Escape') closeSheet();
  };
  document.addEventListener('keydown', escHandler);

  openSheet = {
    panel,
    close() {
      document.removeEventListener('keydown', escHandler);
      scrim.classList.remove('on');
      panel.classList.remove('on');
      setTimeout(() => {
        scrim.remove();
        panel.remove();
      }, 320);
      document.body.style.overflow = '';
      openSheet = null;
    },
  };

  onMount?.(panel);
  return openSheet;
}

export function closeSheet(immediate = false) {
  if (!openSheet) return;
  if (immediate) {
    document.body.style.overflow = '';
    document.getElementById('sheet-root').innerHTML = '';
    openSheet = null;
  } else {
    openSheet.close();
  }
}

export const isSheetOpen = () => !!openSheet;
