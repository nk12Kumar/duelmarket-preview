/* DuelMarket — router, interactions, boot */

import { catalog, loadCatalog, getCard, bestOffer } from './data.js';
import * as api from './api.js';
import {
  store,
  subscribe,
  cartTotals,
  toggleWishlist,
  inWishlist,
  addToCart,
  setQty,
  removeLine,
  clearCart,
  allOffers,
  signOut,
  removeListing,
  updateListing,
  mergeWishlist,
  replaceAddresses,
  mergeServerCart,
  eur,
} from './store.js';
import { toast, sheet, closeSheet, icon, esc, escAttr, bus } from './ui.js';

import {
  HomeScreen,
  ExploreScreen,
  SearchScreen,
  CardScreen,
  WishlistScreen,
  CartScreen,
  filtersSheet,
  sortSheet,
  setExploreField,
  exploreQueryPatch,
  setDetailTab,
  moreResults,
} from './screens-shop.js';

import {
  ProfileScreen,
  OrdersScreen,
  OrderScreen,
  NotificationsScreen,
  CheckoutScreen,
  checkoutStep,
  captureCheckoutForm,
  submitOrder,
  SignInScreen,
  forgotPasswordSheet,
  sendResetLink,
  submitAuth,
  AddressesScreen,
  addressSheet,
  submitAddress,
  SettingsScreen,
  AboutScreen,
  SellerScreen,
  newListingSheet,
  saveListingFromSheet,
  editListingSheet,
  sellerDraft,
  setCheckoutField,
  saleStatusSheet,
  saveSaleStatus,
  updateListingAny,
  deleteListingAny,
  resetSellerCache,
  reviewSheet,
  pickReviewStar,
  sendReview,
  pickCheckoutShipping,
  markOrderPaidById,
  markOrderArrivedById,
  confirmPaymentById,
  saveSellerPayment,
  saveNewPassword,
  ResetScreen,
  addShippingOption,
  deleteShippingOption,
} from './screens-account.js';

/* ---------- routes ---------- */

const SCREENS = {
  home: HomeScreen,
  explore: ExploreScreen,
  search: SearchScreen,
  card: CardScreen,
  wishlist: WishlistScreen,
  cart: CartScreen,
  profile: ProfileScreen,
  orders: OrdersScreen,
  order: OrderScreen,
  notifications: NotificationsScreen,
  checkout: CheckoutScreen,
  signin: SignInScreen,
  reset: ResetScreen,
  addresses: AddressesScreen,
  settings: SettingsScreen,
  about: AboutScreen,
  seller: SellerScreen,
};

export function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [path, qs] = raw.split('?');
  const parts = path.split('/').filter(Boolean);
  return {
    name: parts[0] || 'home',
    param: parts[1] ? decodeURIComponent(parts[1]) : '',
    query: Object.fromEntries(new URLSearchParams(qs || '')),
  };
}

const ROOT_TABS = new Set(['home', 'explore', 'wishlist', 'cart', 'profile']);

let lastKey = '';
let lastScroll = 0;

function go(hash, { replace = false } = {}) {
  if (replace) {
    history.replaceState(null, '', hash);
    render();
    return;
  }
  if (location.hash === hash) render();
  else location.hash = hash;
}

const renderStamps = [];
function tooManyRenders() {
  const t = Date.now();
  renderStamps.push(t);
  while (renderStamps.length && t - renderStamps[0] > 2000) renderStamps.shift();
  return renderStamps.length > 25;
}

function render({ keepScroll = false } = {}) {
  if (tooManyRenders()) {
    console.warn('[DuelMarket] render storm blocked — a screen is repainting itself');
    return;
  }
  const route = parseHash();
  const screen = SCREENS[route.name];
  if (!screen) {
    // an unknown or stale link must say so instead of quietly showing the shop
    document.getElementById('topbar').innerHTML = `<div class="bar plain"><a class="icon-btn ghost" href="#/home" aria-label="Home">${icon('back')}</a><div class="grow">Page not found</div></div>`;
    document.getElementById('view').innerHTML = `<div class="screen"><div class="pad" style="padding-top:10px">
      <div class="panel" style="text-align:center;padding:26px 18px">
        <div style="font-size:34px;margin-bottom:8px">🃏</div>
        <div style="font-size:16px;font-weight:700">There is nothing at #/${esc(route.name)}</div>
        <div style="color:var(--muted);font-size:13px;margin-top:6px;line-height:1.5">The link may be old, or mistyped. The shop is one tap away.</div>
        <a class="btn btn-primary" href="#/home" style="margin-top:14px">Back to home</a>
      </div>
    </div></div>`;
    document.getElementById('tabbar').hidden = true;
    return;
  }
  const view = document.getElementById('view');
  const bar = document.getElementById('topbar');
  const tabsEl = document.getElementById('tabbar');
  const y = keepScroll ? lastScroll : 0;

  let out;
  try {
    out = screen(route);
  } catch (err) {
    console.error('[DuelMarket] screen failed', route, err);
    out = {
      tabs: false,
      topbar: `<div class="bar plain"><button class="icon-btn ghost" data-act="back">${icon('back')}</button><div class="grow">Something broke</div></div>`,
      body: `<div class="pad" style="margin-top:20px"><div class="note">${icon('info')}<div>${esc(
        err.message
      )}</div></div><a class="btn btn-secondary" href="#/home" style="margin-top:12px">Back to home</a></div>`,
    };
  }

  bar.innerHTML = out.topbar || '';
  view.innerHTML = out.body || '';
  view.classList.toggle('no-tabs', !out.tabs);
  tabsEl.hidden = !out.tabs;

  const key = route.name + '/' + route.param;
  if (key !== lastKey || !keepScroll) {
    window.scrollTo({ top: y, behavior: 'auto' });
  }
  lastKey = key;

  markTabs(route.name);
  paintBadges();
  closeSheet(true);
  out.after?.(view);
}

let accountSyncedFor = null;

/** cart writes go to the account when the offer is a real server listing */
function accountCartReady(offerId) {
  return api.isServer() && api.currentUser() && String(offerId).startsWith('srv-');
}

function pushCartAdd(offerId) {
  if (!accountCartReady(offerId)) return;
  const line = store.cart.find((l) => l.offerId === offerId);
  if (!line) return;
  api.cartAdd(line.snap.serverId, line.qty).catch(() => {});
}

function pushCartQty(offerId) {
  if (!accountCartReady(offerId)) return;
  const line = store.cart.find((l) => l.offerId === offerId);
  const serverId = String(offerId).slice(4);
  const call = line ? api.cartSet(serverId, line.qty) : api.cartRemove(serverId);
  call.catch(() => {});
}

function syncAccount() {
  const user = api.currentUser();
  if (!user || accountSyncedFor === user.id) return;
  accountSyncedFor = user.id;
  api
    .myWishlist()
    .then((ids) => {
      mergeWishlist(ids);
      paintBadges();
    })
    .catch(() => {});
  api
    .myAddresses()
    .then((list) => {
      if (replaceAddresses(list)) render({ keepScroll: true });
    })
    .catch(() => {});
  api
    .myCart()
    .then((items) => {
      if (mergeServerCart(items)) {
        paintBadges();
        render({ keepScroll: true });
      }
    })
    .catch(() => {});
}

function markTabs(name) {
  const active = ROOT_TABS.has(name) ? name : '';
  document.querySelectorAll('#tabbar .tab').forEach((a) => {
    const on = a.dataset.tab === active;
    a.classList.toggle('active', on);
    if (on) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}

function paintBadges() {
  const totals = cartTotals();
  const cart = document.querySelector('[data-badge="cart"]');
  const wish = document.querySelector('[data-badge="wishlist"]');
  if (cart) {
    cart.hidden = !totals.itemCount;
    cart.textContent = totals.itemCount > 9 ? '9+' : String(totals.itemCount);
  }
  if (wish) {
    wish.hidden = !store.wishlist.length;
    wish.textContent = store.wishlist.length > 9 ? '9+' : String(store.wishlist.length);
  }
}

function syncHearts(cardId) {
  const on = inWishlist(cardId);
  document.querySelectorAll(`[data-act="wish"][data-id="${cardId}"]`).forEach((b) => {
    b.classList.toggle('on', on);
    b.setAttribute('aria-label', on ? 'Remove from wishlist' : 'Save to wishlist');
    if (b.classList.contains('heart-btn')) {
      b.innerHTML = on
        ? '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 20s-7.2-4.35-7.2-9.1A4.2 4.2 0 0 1 12 8.1a4.2 4.2 0 0 1 7.2 2.8C19.2 15.65 12 20 12 20Z" fill="currentColor"/></svg>'
        : '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 20s-7.2-4.35-7.2-9.1A4.2 4.2 0 0 1 12 8.1a4.2 4.2 0 0 1 7.2 2.8C19.2 15.65 12 20 12 20Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
    }
  });
}

/* ---------- explore hash helpers ---------- */

function exploreHash(patch = {}) {
  const route = parseHash();
  const q = { ...(route.name === 'explore' ? route.query : {}), ...patch };
  Object.keys(q).forEach((k) => {
    if (q[k] === '' || q[k] === null || q[k] === undefined || q[k] === 0) delete q[k];
  });
  const qs = new URLSearchParams(q).toString();
  return '#/explore' + (qs ? '?' + qs : '');
}

/* ---------- interactions ---------- */

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const nav = e.target.closest?.('[data-nav][tabindex]');
  if (nav) {
    e.preventDefault();
    go(nav.dataset.nav);
  }
});

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (el) {
    const act = el.dataset.act;
    const keepDefault = ['wish', 'close-sheet', 'toggle-setting'].includes(act);
    if (!keepDefault) e.preventDefault();
    Promise.resolve(handle(act, el, e)).catch((err) => {
      console.error('[DuelMarket] action failed:', act, err);
      toast('That did not work. Please try again.', { warn: true });
    });
    return;
  }

  const nav = e.target.closest('[data-nav]');
  if (nav) {
    e.preventDefault();
    go(nav.dataset.nav);
    return;
  }
  // a hash link to the current screen still needs to refresh it
  const link = e.target.closest('a[href^="#/"]');
  if (link && link.getAttribute('href') === location.hash) {
    e.preventDefault();
    render();
  }
});

async function handle(act, el, e) {
  const view = document.getElementById('view');
  const sheetEl = el.closest('.sheet') || document.getElementById('sheet-root');

  switch (act) {
    /* ---------- navigation ---------- */
    case 'back':
      if (history.length > 1) history.back();
      else go('#/home');
      return true;

    case 'reload-catalog':
      e.preventDefault();
      toast('Reloading the card database…');
      loadCatalog({ force: true }).then(() => render());
      return true;

    /* ---------- wishlist & cart ---------- */
    case 'wish': {
      e.preventDefault();
      const id = Number(el.dataset.id);
      const added = toggleWishlist(id);
      syncHearts(id);
      paintBadges();
      toast(added ? 'Saved to wishlist' : 'Removed from wishlist', { warn: !added });
      if (api.isServer() && api.currentUser()) {
        (added ? api.wishlistAdd(id) : api.wishlistRemove(id)).catch(() => {
          toast('Wishlist could not reach the server', { warn: true });
        });
      }
      return true;
    }

    case 'add': {
      e.preventDefault();
      const offerId = el.dataset.offer;
      if (!offerId) return true;
      const res = addToCart(offerId, 1);
      paintBadges();
      if (!res.ok) {
        toast(res.reason || 'Could not add that card', { warn: true });
      } else {
        toast(`${res.name} added to cart`);
        // a blocked vibration logs an error in some browsers; only buzz on a real tap
        if (navigator.vibrate && navigator.userActivation?.isActive) navigator.vibrate(8);
        pushCartAdd(offerId);
        render({ keepScroll: true });
      }
      return true;
    }

    case 'buy-now': {
      e.preventDefault();
      const offerId = el.dataset.offer;
      const res = addToCart(offerId, 1);
      paintBadges();
      if (!res.ok) {
        toast(res.reason || 'Could not add that card', { warn: true });
        return true;
      }
      go('#/checkout');
      return true;
    }

    case 'qty': {
      e.preventDefault();
      const offerId = el.dataset.offer;
      const delta = Number(el.dataset.delta);
      const line = store.cart.find((l) => l.offerId === offerId);
      if (line) setQty(offerId, line.qty + delta);
      else if (delta > 0) addToCart(offerId, 1);
      paintBadges();
      pushCartQty(offerId);
      render({ keepScroll: true });
      return true;
    }

    case 'line-qty': {
      e.preventDefault();
      const offerId = el.dataset.offer;
      const delta = Number(el.dataset.delta);
      const line = store.cart.find((l) => l.offerId === offerId);
      if (!line) return true;
      setQty(offerId, line.qty + delta);
      paintBadges();
      pushCartQty(offerId);
      render({ keepScroll: true });
      return true;
    }

    case 'line-remove': {
      e.preventDefault();
      removeLine(el.dataset.offer);
      paintBadges();
      pushCartQty(el.dataset.offer);
      render({ keepScroll: true });
      toast('Removed from cart', { warn: true });
      return true;
    }

    case 'clear-cart': {
      e.preventDefault();
      sheet({
        title: 'Empty your cart?',
        body: `<div style="font-size:14px;color:var(--text-2);line-height:1.6">This removes all ${cartTotals().itemCount} cards from your cart.</div>`,
        foot: `<button class="btn btn-ghost" data-act="close-sheet" style="flex:1">Keep them</button>
               <button class="btn btn-danger" data-act="confirm-clear-cart" style="flex:1">Empty cart</button>`,
      });
      return true;
    }

    case 'confirm-clear-cart': {
      clearCart();
      closeSheet();
      paintBadges();
      render();
      toast('Cart emptied');
      return true;
    }

    case 'wish-add-all': {
      e.preventDefault();
      let added = 0;
      let skipped = 0;
      for (const id of store.wishlist) {
        const card = getCard(id);
        const offer = card && bestOffer(card);
        if (!offer) {
          skipped++;
          continue;
        }
        const r = addToCart(offer.id, 1);
        if (r.ok) added++;
        else skipped++;
      }
      paintBadges();
      toast(
        added ? `Added ${added} card${added === 1 ? '' : 's'} to cart${skipped ? `, ${skipped} unavailable` : ''}` : 'Nothing could be added',
        { warn: !added }
      );
      return true;
    }

    /* ---------- explore filters ---------- */
    case 'filters':
      e.preventDefault();
      filtersSheet();
      return true;

    case 'sort':
      e.preventDefault();
      sortSheet();
      return true;

    case 'set-filter': {
      e.preventDefault();
      const key = el.dataset.key;
      const value = el.dataset.value;
      // reflect the choice immediately inside the sheet
      el.parentElement.querySelectorAll('.chip').forEach((c) => c.classList.remove('on'));
      el.classList.add('on');
      setExploreField(key, value);
      return true;
    }

    case 'set-sort': {
      e.preventDefault();
      setExploreField('sort', el.dataset.value);
      closeSheet();
      go(exploreHash({ sort: el.dataset.value }), { replace: true });
      return true;
    }

    case 'apply-filters': {
      e.preventDefault();
      closeSheet();
      go(exploreHash({ ...exploreQueryPatch() }), { replace: true });
      toast('Filters applied');
      return true;
    }

    case 'reset-filters': {
      e.preventDefault();
      closeSheet();
      go('#/explore?reset=1', { replace: true });
      return true;
    }

    case 'clear-filter': {
      e.preventDefault();
      go(exploreHash({ [el.dataset.key]: null }));
      return true;
    }

    /* ---------- search ---------- */
    case 'quick-search': {
      e.preventDefault();
      const q = el.dataset.q;
      const input = document.querySelector('#q');
      if (input) {
        input.value = q;
        input.dispatchEvent(new Event('input'));
      }
      return true;
    }

    case 'clear-q': {
      e.preventDefault();
      const input = document.querySelector('#q');
      if (input) {
        input.value = '';
        input.dispatchEvent(new Event('input'));
        input.focus();
      }
      return true;
    }

    case 'hero-dot': {
      e.preventDefault();
      const strip = document.getElementById('heroscroll');
      const i = Number(el.dataset.i);
      if (strip) {
        const first = strip.querySelector('.hero');
        const step = first ? first.getBoundingClientRect().width + 12 : strip.clientWidth;
        strip.scrollTo({ left: i * step, behavior: 'smooth' });
        // reflect the choice immediately, even if the smooth scroll is skipped
        document.querySelectorAll('.dots .dot').forEach((d, n) => {
          d.classList.toggle('on', n === i);
          d.setAttribute('aria-selected', n === i ? 'true' : 'false');
        });
      }
      return true;
    }

    case 'more-results': {
      e.preventDefault();
      moreResults();
      render({ keepScroll: true });
      return true;
    }

    case 'detail-tab': {
      e.preventDefault();
      setDetailTab(el.dataset.tab);
      render({ keepScroll: true });
      return true;
    }

    case 'share-card': {
      e.preventDefault();
      const card = getCard(Number(el.dataset.id));
      const url = location.origin + location.pathname + `#/card/${el.dataset.id}`;
      if (navigator.share && card) {
        navigator.share({ title: card.name, text: `${card.name} on DuelMarket`, url }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(() => toast('Link copied'));
      } else {
        toast('Sharing is not available here', { warn: true });
      }
      return true;
    }

    /* ---------- checkout ---------- */
    case 'go-step': {
      e.preventDefault();
      captureCheckoutForm(view);
      checkoutStep(Number(el.dataset.step));
      go('#/checkout?step=' + el.dataset.step);
      return true;
    }

    case 'checkout-next': {
      e.preventDefault();
      captureCheckoutForm(view);
      const next = Number(el.dataset.step) + 1;
      if (!checkoutStep(next)) {
        toast('Please check the highlighted fields', { warn: true });
        render({ keepScroll: true });
        return true;
      }
      go('#/checkout?step=' + next);
      return true;
    }

    case 'ship-method':
    case 'pay-method': {
      e.preventDefault();
      captureCheckoutForm(view);
      if (act === 'ship-method') setCheckoutField('shippingId', el.dataset.value);
      else setCheckoutField('paymentId', el.dataset.value);
      render({ keepScroll: true });
      return true;
    }

    case 'place-order': {
      e.preventDefault();
      el.disabled = true;
      el.textContent = 'Placing order…';
      captureCheckoutForm(view);
      const order = await submitOrder();
      if (!order) {
        el.disabled = false;
        el.textContent = 'Try again';
        toast('Something in the order needs attention', { warn: true });
        render({ keepScroll: true });
        return true;
      }
      paintBadges();
      go('#/order/' + encodeURIComponent(order.id) + '?new=1');
      return true;
    }

    case 'copy-tracking': {
      e.preventDefault();
      if (navigator.clipboard) navigator.clipboard.writeText(el.dataset.value).then(() => toast('Tracking number copied'));
      return true;
    }

    /* ---------- account ---------- */
    case 'auth-tab': {
      e.preventDefault();
      const mode = el.dataset.value;
      el.parentElement.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === el));
      const nameField = document.querySelector('#name-field');
      if (nameField) nameField.hidden = mode !== 'up';
      const submit = document.querySelector('[data-act="auth-submit"]');
      if (submit) submit.textContent = mode === 'up' ? 'Create account' : 'Sign in';
      document.querySelector('#auth-form').dataset.mode = mode;
      return true;
    }

    case 'auth-submit': {
      e.preventDefault();
      const mode = document.querySelector('#auth-form')?.dataset.mode || 'in';
      el.disabled = true;
      el.textContent = mode === 'up' ? 'Creating account…' : 'Signing in…';
      const ok = await submitAuth(view, mode);
      el.disabled = false;
      el.textContent = mode === 'up' ? 'Create account' : 'Sign in';
      if (ok) {
        toast(mode === 'up' ? 'Account created' : 'Welcome back');
        syncAccount();
        go('#/profile');
      }
      return true;
    }

    case 'send-reset': {
      e.preventDefault();
      await sendResetLink();
      return true;
    }

    case 'save-reset': {
      e.preventDefault();
      el.disabled = true;
      const ok = await saveNewPassword(view);
      if (!ok) el.disabled = false;
      return true;
    }

    case 'ship-pick': {
      e.preventDefault();
      pickCheckoutShipping(el.dataset.seller, el.dataset.value);
      render({ keepScroll: true });
      return true;
    }

    case 'order-paid': {
      e.preventDefault();
      el.disabled = true;
      const ok = await markOrderPaidById(el.dataset.id);
      if (!ok) el.disabled = false;
      return true;
    }

    case 'order-arrived': {
      e.preventDefault();
      el.disabled = true;
      const ok = await markOrderArrivedById(el.dataset.id);
      if (!ok) el.disabled = false;
      return true;
    }

    case 'confirm-sale-payment': {
      e.preventDefault();
      el.disabled = true;
      const ok = await confirmPaymentById(el.dataset.id, async () => {
        resetSellerCache();
        render({ keepScroll: true });
      });
      if (!ok) el.disabled = false;
      return true;
    }

    case 'save-seller-payment': {
      e.preventDefault();
      el.disabled = true;
      const ok = await saveSellerPayment(view);
      el.disabled = false;
      return true;
    }

    case 'add-ship-option': {
      e.preventDefault();
      await addShippingOption(view);
      return true;
    }

    case 'del-ship-option': {
      e.preventDefault();
      await deleteShippingOption(el.dataset.id);
      return true;
    }

    case 'rate-order': {
      e.preventDefault();
      reviewSheet(el.dataset.id);
      return true;
    }

    case 'review-star': {
      e.preventDefault();
      pickReviewStar(el.dataset.value);
      return true;
    }

    case 'send-review': {
      e.preventDefault();
      el.disabled = true;
      const ok = await sendReview(el.dataset.id);
      if (!ok) el.disabled = false;
      return true;
    }

    case 'sale-status': {
      e.preventDefault();
      saleStatusSheet(el.dataset.id, el.dataset.status);
      return true;
    }

    case 'save-sale-status': {
      e.preventDefault();
      el.disabled = true;
      await saveSaleStatus(el.dataset.id);
      el.disabled = false;
      return true;
    }

    case 'forgot-password':
      e.preventDefault();
      forgotPasswordSheet();
      return true;

    case 'sign-out':
      e.preventDefault();
      (async () => {
        try {
          await api.logout();
        } catch {
          /* offline: still clear the local mirror */
        }
        signOut();
        accountSyncedFor = null;
        resetSellerCache();
        render();
        toast('Signed out');
      })();
      return true;

    case 'edit-address':
      e.preventDefault();
      addressSheet(el.dataset.id);
      return true;

    case 'save-address': {
      e.preventDefault();
      const panel = el.closest('.sheet');
      if (submitAddress(panel, el.dataset.id)) render({ keepScroll: true });
      return true;
    }

    case 'toggle-setting': {
      const key = el.dataset.key;
      store.settings[key] = el.checked;
      try {
        localStorage.setItem('dm.state.v1', JSON.stringify(store));
      } catch {}
      toast(`${key === 'notifications' ? 'Order notifications' : 'Recommendations'} ${el.checked ? 'on' : 'off'}`);
      return true;
    }

    case 'clear-data':
      e.preventDefault();
      sheet({
        title: 'Clear preview data?',
        body: `<div style="font-size:14px;color:var(--text-2);line-height:1.6">
            This deletes your cart, wishlist, orders, addresses and account from this device, and reloads the app with fresh demo data.
            <br><br>Your orders will be gone for good.
          </div>`,
        foot: `<button class="btn btn-ghost" data-act="close-sheet" style="flex:1">Cancel</button>
               <button class="btn btn-danger" data-act="confirm-clear-data" style="flex:1">Clear everything</button>`,
      });
      return true;

    case 'confirm-clear-data':
      localStorage.removeItem('dm.state.v1');
      localStorage.removeItem('dm.catalog.v3');
      location.hash = '#/home';
      location.reload();
      return true;

    /* ---------- seller ---------- */
    case 'new-listing':
      e.preventDefault();
      newListingSheet();
      return true;

    case 'choose-card': {
      e.preventDefault();
      pickCard(Number(el.dataset.id));
      return true;
    }

    case 'unpick-card': {
      e.preventDefault();
      sellerDraft.cardId = null;
      const picked = document.querySelector('#picked');
      const wrap = document.querySelector('#pick-wrap');
      if (picked) {
        picked.hidden = true;
        picked.innerHTML = '';
      }
      if (wrap) wrap.hidden = false;
      return true;
    }

    case 'draft-cond':
    case 'draft-lang': {
      e.preventDefault();
      const key = act === 'draft-cond' ? 'condition' : 'language';
      sellerDraft[key] = el.dataset.value;
      el.parentElement.querySelectorAll('.chip').forEach((c) => c.classList.remove('on'));
      el.classList.add('on');
      return true;
    }

    case 'save-listing': {
      e.preventDefault();
      el.disabled = true;
      const panel = el.closest('.sheet');
      const ok = await saveListingFromSheet(panel);
      if (!ok) el.disabled = false;
      else render({ keepScroll: true });
      return true;
    }

    case 'del-listing': {
      e.preventDefault();
      const id = el.dataset.id;
      sheet({
        title: 'Delete listing?',
        body: `<div style="font-size:14px;color:var(--text-2);line-height:1.6">The listing is removed from your preview shop and from the card page.</div>`,
        foot: `<button class="btn btn-ghost" data-act="close-sheet" style="flex:1">Keep</button>
               <button class="btn btn-danger" data-act="confirm-del-listing" data-id="${escAttr(id)}" style="flex:1">Delete</button>`,
      });
      return true;
    }

    case 'confirm-del-listing': {
      e.preventDefault();
      await deleteListingAny(el.dataset.id);
      closeSheet();
      render({ keepScroll: true });
      return true;
    }

    case 'edit-listing': {
      e.preventDefault();
      editListingSheet(el.dataset.id);
      return true;
    }

    case 'update-listing': {
      e.preventDefault();
      await updateListingAny(el.closest('.sheet'), el.dataset.id);
      render({ keepScroll: true });
      return true;
    }

    case 'close-sheet':
      closeSheet();
      return true;

    default:
      return false;
  }
}

/* ---------- boot ---------- */

export function boot() {
  bus.addEventListener('rerender', () => render({ keepScroll: true }));

  window.addEventListener('hashchange', () => {
    lastScroll = 0;
    render();
  });

  window.addEventListener('scroll', () => {
    lastScroll = window.scrollY;
  }, { passive: true });

  subscribe(() => paintBadges());

  if (!location.hash) history.replaceState(null, '', '#/home');
  render();

  // a DuelMarket server on this origin turns real accounts, listings and orders on
  api.detect().then((serverUp) => {
    if (serverUp && api.currentUser() && !store.account) {
      store.account = { name: api.currentUser().name, email: api.currentUser().email, joined: Date.now(), server: true };
    }
    if (serverUp && api.currentUser()) syncAccount();
    render({ keepScroll: true });
  });

  loadCatalog({
    onProgress: () => {
      if (catalog.status === 'loading') return;
    },
  }).then(() => {
    render({ keepScroll: true });
    // the first session check can lose a race with the catalogue burst; confirm once more
    if (api.isServer()) {
      api.refreshUser().then((user) => {
        if (user) syncAccount();
        render({ keepScroll: true });
      });
    }
  });

  // demo order tracking advances on a timer: refresh the screens that show it
  setInterval(() => {
    const r = parseHash();
    if (['order', 'orders', 'profile'].includes(r.name)) render({ keepScroll: true });
  }, 20000);

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

/* helpers used by screen modules through the bridge */
function pickCard(id) {
  const card = getCard(id);
  if (!card) return;
  sellerDraft.cardId = id;
  const wrap = document.querySelector('#pick-wrap');
  const picked = document.querySelector('#picked');
  if (!picked) return;
  if (wrap) wrap.hidden = true;
  picked.hidden = false;
  const offer = bestOffer(card);
  picked.innerHTML = `
    <div class="line" style="border:0;padding:0;margin:0">
      <img class="art" src="${escAttr(card.thumb)}" alt="" style="width:54px;border-radius:6px">
      <div class="line-body">
        <div class="line-name">${esc(card.name)}</div>
        <div class="line-meta">${esc(card.sets[0]?.c || '')} · ${esc(card.sets[0]?.r || '')}</div>
        <div class="line-meta">Market from ${offer ? esc(eur(offer.price)) : '—'}</div>
      </div>
      <button class="btn btn-ghost btn-sm" data-act="unpick-card">Change</button>
    </div>`;
  const priceInput = document.querySelector('#draft-price');
  if (priceInput && !priceInput.value && offer) priceInput.value = String(offer.price).replace('.', ',');
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
}
