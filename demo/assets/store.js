/* DuelMarket — client state
   Everything a shopper does is stored on this device (localStorage) so the
   preview build works with no server. Cart lines and orders keep a snapshot of
   the offer, so a reload — or a price change in the card database — can never
   turn a placed order into missing data.
*/

import { getCard, offersFor, offerById, SELLERS } from './data.js';

const KEY = 'dm.state.v1';
const FREE_SHIPPING = 50;
const SHIPPING_FEE = 2.49;

export const DEFAULT_ADDRESS = {
  id: 'addr-home',
  label: 'Home',
  firstName: 'Alex',
  lastName: 'Mertens',
  street: 'Kastanienallee 24',
  zip: '10435',
  city: 'Berlin',
  country: 'Deutschland',
  phone: '+49 170 1234567',
};

// Sellers charge a 2,49 € base rate per parcel (free from 50 € of cards from
// that seller). The method picked at checkout only adds a surcharge on top, so
// the cart estimate and the final total never contradict each other.
export const SHIPPING_METHODS = [
  { id: 'dhl-standard', name: 'DHL Standard', note: '2–3 working days', price: 0, days: 3 },
  { id: 'dhl-paket', name: 'DHL Paket (tracked)', note: '1–2 working days, signature', price: 2, days: 2 },
  { id: 'express', name: 'Express overnight', note: 'Next working day by 12:00', price: 6.5, days: 1 },
];

/* Cardmarket model: the buyer pays the seller directly, we never touch the money */
export const PAYMENT_METHODS = [
  {
    id: 'bank',
    name: 'Bank transfer (SEPA)',
    note: 'You get the seller’s IBAN and send the total with the order number',
    icon: 'bank',
  },
  {
    id: 'paypal',
    name: 'PayPal',
    note: 'You get the seller’s PayPal address and pay from your account',
    icon: 'paypal',
  },
  {
    id: 'card',
    name: 'Card',
    note: 'Card payments arrive once Stripe is connected',
    icon: 'card',
    disabled: true,
  },
];

export const ORDER_STATUSES = [
  { key: 'placed', label: 'Order placed', desc: 'We received your order and told the seller.', at: 0 },
  { key: 'paid', label: 'Payment confirmed', desc: 'Payment authorised. Simulated in this preview.', at: 60 },
  { key: 'packing', label: 'Seller preparing shipment', desc: 'The cards are being checked, sleeved and packed.', at: 240 },
  { key: 'shipped', label: 'Shipped', desc: 'Handed to DHL. Your tracking number is live.', at: 600 },
  { key: 'transit', label: 'Out for delivery', desc: 'On the van to your address.', at: 1200 },
  { key: 'delivered', label: 'Delivered', desc: 'Enjoy the pulls — check the condition on arrival.', at: 1800 },
];

const empty = () => ({
  cart: [],
  wishlist: [],
  orders: [],
  addresses: [DEFAULT_ADDRESS],
  account: null, // { name, email, joined }
  myListings: [],
  settings: { notifications: true, marketing: false },
});

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    const parsed = JSON.parse(raw);
    return { ...empty(), ...parsed };
  } catch {
    return empty();
  }
}

export const store = load();

export const listeners = new Set();
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function emit() {
  save();
  for (const fn of listeners) fn();
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    /* storage full: the session still works */
  }
}

const uid = (p = 'id') => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/* ---------- offers: database + your own listings ---------- */

export function myOffers(cardId) {
  return store.myListings
    .filter((l) => l.cardId === Number(cardId))
    .map((l) => ({
      id: l.id,
      cardId: l.cardId,
      setName: l.setName || 'Your listing',
      setCode: l.setCode || '',
      rarity: l.rarity || 'Common',
      edition: l.edition || 'Unlimited',
      language: l.language || 'EN',
      languageLabel: l.language === 'DE' ? 'German' : l.language === 'JP' ? 'Japanese' : 'English',
      condition: l.condition,
      conditionLabel: conditionLabel(l.condition),
      conditionNote: l.note || '',
      price: Number(l.price) || 0,
      stock: Number(l.stock) || 0,
      seller: { id: 'me', name: 'You', city: 'Your shop', rating: 0, sales: 0, ship: 2 },
      shipsIn: 2,
      mine: true,
    }));
}

export function allOffers(card) {
  if (!card) return [];
  return [...myOffers(card.id), ...offersFor(card)].sort((a, b) => a.price - b.price);
}

/** real listings fetched from the server, keyed by offer id */
export const serverOffers = new Map();

export function rememberOffers(list) {
  for (const o of list || []) serverOffers.set(o.id, o);
}

export function resolveOffer(offerId) {
  if (serverOffers.has(offerId)) return serverOffers.get(offerId);
  const mine = store.myListings.find((l) => l.id === offerId);
  if (mine) return myOffers(mine.cardId).find((o) => o.id === offerId) || null;
  const cardId = String(offerId).split('-')[0];
  return offerById(cardId, offerId);
}

function conditionLabel(key) {
  return (
    { NM: 'Near Mint', EX: 'Excellent', GD: 'Good', PL: 'Played', PO: 'Poor' }[key] || key
  );
}

function snapFor(offer) {
  return {
    name: getCard(offer.cardId)?.name || offer.setName,
    thumb: getCard(offer.cardId)?.thumb || '',
    price: offer.price,
    condition: offer.condition,
    conditionLabel: offer.conditionLabel || conditionLabel(offer.condition),
    language: offer.language,
    languageLabel: offer.languageLabel || offer.language,
    edition: offer.edition,
    setName: offer.setName,
    setCode: offer.setCode,
    rarity: offer.rarity,
    serverId: offer.serverId || null,
    real: !!offer.real,
    stock: offer.stock,
    sellerId: offer.seller.id,
    sellerName: offer.seller.name,
    sellerCity: offer.seller.city,
    sellerRating: offer.seller.rating,
  };
}

/* ---------- cart ---------- */

/** merge the account's cart into this device's cart (union, highest quantity wins) */
export function mergeServerCart(items = []) {
  if (!items.length) return false;
  let changed = false;
  for (const item of items) {
    const offer = item.listing;
    if (!offer || offer.mine) continue;
    rememberOffers([offer]);
    const existing = store.cart.find((l) => l.offerId === offer.id);
    if (existing) {
      const qty = Math.max(existing.qty, item.qty);
      if (qty !== existing.qty) {
        existing.qty = qty;
        changed = true;
      }
    } else {
      store.cart.push({ cardId: offer.cardId, offerId: offer.id, qty: item.qty, snap: snapFor(offer) });
      changed = true;
    }
  }
  if (changed) emit();
  return changed;
}

export function addToCart(offerId, qty = 1) {
  const offer = resolveOffer(offerId);
  if (!offer) return { ok: false, reason: 'This offer is no longer available.' };
  if (offer.mine) return { ok: false, reason: 'That is your own listing.' };

  const existing = store.cart.find((l) => l.offerId === offerId);
  const cap = Math.max(1, offer.stock);
  if (existing) {
    if (existing.qty >= cap) return { ok: false, reason: `Only ${cap} in stock from this seller.` };
    existing.qty = Math.min(cap, existing.qty + qty);
  } else {
    store.cart.push({ cardId: offer.cardId, offerId, qty: Math.min(cap, qty), snap: snapFor(offer) });
  }
  emit();
  return { ok: true, name: snapFor(offer).name };
}

export function setQty(offerId, qty) {
  const line = store.cart.find((l) => l.offerId === offerId);
  if (!line) return;
  const cap = Math.max(1, line.snap.stock || 1);
  if (qty <= 0) {
    store.cart = store.cart.filter((l) => l.offerId !== offerId);
  } else {
    line.qty = Math.min(qty, cap);
  }
  emit();
}

export function removeLine(offerId) {
  store.cart = store.cart.filter((l) => l.offerId !== offerId);
  emit();
}

export function clearCart() {
  store.cart = [];
  emit();
}

export function cartGroups() {
  const groups = new Map();
  for (const line of store.cart) {
    const key = line.snap.sellerId;
    if (!groups.has(key)) {
      groups.set(key, {
        sellerId: key,
        sellerName: line.snap.sellerName,
        sellerCity: line.snap.sellerCity,
        items: [],
        subtotal: 0,
        shipping: 0,
      });
    }
    const g = groups.get(key);
    g.items.push(line);
    g.subtotal += line.snap.price * line.qty;
  }
  for (const g of groups.values()) {
    g.shipping = g.subtotal >= FREE_SHIPPING ? 0 : SHIPPING_FEE;
  }
  return [...groups.values()];
}

export function cartTotals() {
  const groups = cartGroups();
  const subtotal = groups.reduce((s, g) => s + g.subtotal, 0);
  const shipping = groups.reduce((s, g) => s + g.shipping, 0);
  const itemCount = store.cart.reduce((s, l) => s + l.qty, 0);
  return {
    subtotal: round(subtotal),
    shipping: round(shipping),
    total: round(subtotal + shipping),
    itemCount,
    groups,
    freeShippingLeft: round(Math.max(0, FREE_SHIPPING - subtotal)),
  };
}

/* ---------- wishlist ---------- */

export function toggleWishlist(cardId) {
  const id = Number(cardId);
  const i = store.wishlist.indexOf(id);
  if (i >= 0) store.wishlist.splice(i, 1);
  else store.wishlist.unshift(id);
  emit();
  return i < 0; // true = now saved
}
export const inWishlist = (id) => store.wishlist.includes(Number(id));

/** wishlist from the account: union with what is already on this device */
export function mergeWishlist(cardIds = []) {
  const set = new Set([...store.wishlist, ...cardIds.map(Number).filter(Boolean)]);
  const next = [...set];
  const changed = next.length !== store.wishlist.length;
  store.wishlist = next;
  if (changed) emit();
  return changed;
}

/** replace the device address book with the account's one */
export function replaceAddresses(list = []) {
  if (!list.length) return false;
  store.addresses = list.map((a) => ({
    id: String(a.id),
    label: a.label || 'Home',
    firstName: a.firstName || '',
    lastName: a.lastName || '',
    street: a.street || '',
    zip: a.zip || '',
    city: a.city || '',
    country: a.country || 'Deutschland',
    phone: a.phone || '',
  }));
  emit();
  return true;
}

/* ---------- account ---------- */

export function signIn({ name, email }) {
  store.account = { name: name || email.split('@')[0], email, joined: Date.now() };
  emit();
}

export function signOut() {
  store.account = null;
  emit();
}

export function savedAddresses() {
  return store.addresses;
}

export function saveAddress(addr) {
  const existing = store.addresses.find((a) => a.id === addr.id);
  if (existing) Object.assign(existing, addr);
  else store.addresses.push({ ...addr, id: addr.id || uid('addr') });
  emit();
}

export function addressById(id) {
  return store.addresses.find((a) => a.id === id) || store.addresses[0] || null;
}

/* ---------- orders ---------- */

const money = (n) => Math.round((Number(n) || 0) * 100) / 100;
function round(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

export function placeOrder({ address, shippingId, paymentId }) {
  const totals = cartTotals();
  if (!store.cart.length) return null;
  const method = SHIPPING_METHODS.find((m) => m.id === shippingId) || SHIPPING_METHODS[0];
  // base per-seller shipping (already in totals) + the method surcharge
  const shipping = round(totals.shipping + method.price);
  const created = Date.now();
  const n = store.orders.length + 1;
  const order = {
    id: `DM-${new Date(created).getFullYear()}-${String(1000 + n).slice(-4)}`,
    createdAt: created,
    items: store.cart.map((l) => ({ ...l.snap, cardId: l.cardId, qty: l.qty })),
    groups: totals.groups.map((g) => ({
      sellerName: g.sellerName,
      sellerCity: g.sellerCity,
      items: g.items.length,
      shipping: g.shipping,
    })),
    subtotal: totals.subtotal,
    shipping,
    total: round(totals.subtotal + shipping),
    address,
    shippingMethod: method,
    payment: PAYMENT_METHODS.find((p) => p.id === paymentId) || PAYMENT_METHODS[0],
    statusIndex: 0,
    etaFrom: created,
    etaTo: created + method.days * 86400000,
    tracking: null,
    demo: true,
  };
  store.orders.unshift(order);
  store.cart = [];
  emit();
  return order;
}

/** Demo tracking: the timeline advances on its own so the flow can be seen. */
export function orderProgress(order) {
  if (order.server) return Math.max(0, Math.min(ORDER_STATUSES.length - 1, order.statusIndex || 0));
  const elapsed = (Date.now() - order.createdAt) / 1000;
  let index = 0;
  for (let i = 0; i < ORDER_STATUSES.length; i++) {
    if (elapsed >= ORDER_STATUSES[i].at) index = i;
  }
  return index;
}

export function orderStatusLabel(order) {
  return ORDER_STATUSES[Math.min(orderProgress(order), ORDER_STATUSES.length - 1)].label;
}

export function orderTrackingNumber(order) {
  if (orderProgress(order) < 3) return null;
  if (order.tracking) return order.tracking;
  const digits = String(order.id).replace(/\D/g, '').padStart(10, '0');
  order.tracking = `00340434${digits}${digits.slice(0, 4)}`;
  return order.tracking;
}

/** turn a server order into the shape the order screen already renders */
export function adoptServerOrder(o) {
  const days = o.shippingMethod?.days || 3;
  const adapted = {
    ...o,
    server: true,
    demo: false,
    etaFrom: o.createdAt,
    etaTo: o.createdAt + days * 86400000,
    groups: o.groups?.length
      ? o.groups
      : [{ sellerName: o.items?.[0]?.sellerName || 'Seller', sellerCity: '', shipping: o.shipping }],
  };
  const i = store.orders.findIndex((x) => x.id === o.id);
  if (i >= 0) store.orders[i] = adapted;
  else store.orders.unshift(adapted);
  emit();
  return adapted;
}

export function replaceOrders(list) {
  const server = list.map((o) => {
    const days = o.shippingMethod?.days || 3;
    return {
      ...o,
      server: true,
      demo: false,
      etaFrom: o.createdAt,
      etaTo: o.createdAt + days * 86400000,
      groups: o.groups?.length
        ? o.groups
        : [{ sellerName: o.items?.[0]?.sellerName || 'Seller', sellerCity: '', shipping: o.shipping }],
    };
  });
  const local = store.orders.filter((o) => !o.server);
  store.orders = [...server, ...local].sort((a, b) => b.createdAt - a.createdAt);
  emit();
}

export function orderById(id) {
  return store.orders.find((o) => o.id === id) || null;
}

export function ordersCount() {
  return store.orders.length;
}

/* ---------- seller preview ---------- */

export function addListing(listing) {
  const id = uid('mine');
  store.myListings.unshift({ ...listing, id, createdAt: Date.now() });
  emit();
  return id;
}

export function removeListing(id) {
  store.myListings = store.myListings.filter((l) => l.id !== id);
  emit();
}

export function updateListing(id, patch) {
  const l = store.myListings.find((x) => x.id === id);
  if (l) Object.assign(l, patch);
  emit();
}

/* ---------- formatting ---------- */

export const eur = (n) =>
  new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(n) || 0);

export const eurShort = (n) => {
  const v = Number(n) || 0;
  if (v >= 1000) return eur(v);
  return `${v.toFixed(2).replace('.', ',')} €`;
};

export const dateDE = (ts) =>
  new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(ts));

/** short day+month for the delivery estimate, so it never wraps mid-date */
export const dateShortDE = (ts) => {
  const d = new Date(ts);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return new Intl.DateTimeFormat('de-DE', {
    day: '2-digit',
    month: 'short',
    ...(sameYear ? {} : { year: '2-digit' }),
  }).format(d);
};

export const dateTimeDE = (ts) =>
  new Intl.DateTimeFormat('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ts));

export const relTime = (ts) => {
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
};

export const SELLER_COUNT = SELLERS.length;
export { FREE_SHIPPING, SHIPPING_FEE };
