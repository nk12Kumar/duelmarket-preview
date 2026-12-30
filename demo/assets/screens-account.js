/* DuelMarket — account, checkout, orders, seller screens */

import { catalog, getCard, searchRemote } from './data.js';
import * as api from './api.js';
import { forgetRealListings } from './screens-shop.js';

const forgetCardListings = (cardId) => forgetRealListings(cardId);
const forgetAllCardListings = () => forgetRealListings();
import {
  store,
  cartTotals,
  clearCart,
  placeOrder,
  orderById,
  orderProgress,
  orderStatusLabel,
  orderTrackingNumber,
  ORDER_STATUSES,
  SHIPPING_METHODS,
  PAYMENT_METHODS,
  addressById,
  saveAddress,
  signIn,
  signOut,
  addListing,
  removeListing,
  mergeWishlist,
  updateListing,
  myOffers,
  allOffers,
  eur,
  dateDE,
  dateShortDE,
  dateTimeDE,
  relTime,
  adoptServerOrder,
  replaceOrders,
  replaceAddresses,
  FREE_SHIPPING,
  SHIPPING_FEE,
} from './store.js';
import {
  esc,
  escAttr,
  icon,
  badge,
  tile,
  emptyState,
  sectionHeader,
  sheet,
  toast,
  closeSheet,
  stars,
  skeletonGrid,
  requestRender,
} from './ui.js';

/* ---------- shared ---------- */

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

function backBar(title = '', right = '') {
  return `
    <div class="bar plain">
      <button class="icon-btn ghost" data-act="back" aria-label="Back">${icon('back')}</button>
      <div class="grow" style="font-size:16.5px;font-weight:680;letter-spacing:-.01em">${esc(title)}</div>
      ${right}
    </div>`;
}

const menuRow = (ic, label, sub, href, act = '') => `
  <a class="menu-item" ${act ? `data-act="${act}"` : ''} href="${href || '#'}">
    <span class="menu-ico">${icon(ic)}</span>
    <span class="menu-label">${esc(label)}${sub ? `<span class="menu-sub" style="display:block">${esc(sub)}</span>` : ''}</span>
    <span class="menu-arrow">${icon('chevron')}</span>
  </a>`;

const note = (text, tone = '') => `<div class="note ${tone}">${icon('info')}<div>${text}</div></div>`;

/* ---------- profile ---------- */

export function ProfileScreen() {
  const account = store.account;
  const orders = store.orders;
  const activeOrders = orders.filter((o) => orderProgress(o) < ORDER_STATUSES.length - 1);

  const body = `
    <div class="screen">
      ${
        account
          ? `<div class="profile-head">
               <div class="avatar">${esc((account.name || 'A').slice(0, 1).toUpperCase())}</div>
               <div class="grow">
                 <div class="profile-name">${esc(account.name)}</div>
                 <div class="profile-mail">${esc(account.email)}</div>
                 <div style="margin-top:5px;display:flex;gap:5px;flex-wrap:wrap">
                   ${badge('Buyer', 'gold')}
                   ${api.isServer() ? badge('Server account', 'good') : badge('On this device', 'violet')}
                   ${activeOrders.length ? badge(`${activeOrders.length} order${activeOrders.length === 1 ? '' : 's'} in progress`, 'good') : ''}
                 </div>
               </div>
             </div>`
          : `<div class="pad" style="padding-top:6px">
               <div class="panel" style="text-align:left">
                 <div style="font-size:17px;font-weight:720;letter-spacing:-.02em">Welcome to DuelMarket</div>
                 <div style="color:var(--muted);font-size:13.5px;margin-top:4px;line-height:1.5">Sign in to keep your cart, wishlist and orders together on this device.</div>
                 <a class="btn btn-primary" href="#/signin" style="margin-top:14px">Sign in or create account</a>
               </div>
             </div>`
      }

      <div class="pad" style="margin-top:16px">
        <div class="row" style="gap:10px">
          ${[
            ['Orders', orders.length, '#/orders'],
            ['Wishlist', store.wishlist.length, '#/wishlist'],
            ['Listings', store.myListings.length, '#/seller'],
          ]
            .map(
              ([label, n, href]) => `
            <a class="panel" href="${href}" style="flex:1;padding:12px;text-align:center">
              <div style="font-size:20px;font-weight:760;font-variant-numeric:tabular-nums">${n}</div>
              <div style="font-size:11px;color:var(--muted);margin-top:2px">${label}</div>
            </a>`
            )
            .join('')}
        </div>
      </div>

      ${
        activeOrders.length
          ? `<div class="pad" style="margin-top:16px">
              <div class="sec-title" style="font-size:15px;margin-bottom:8px">On the way</div>
              ${activeOrders.slice(0, 2).map((o) => orderCard(o)).join('')}
            </div>`
          : ''
      }

      <div class="menu" style="margin-top:18px">
        ${
          api.isServer()
            ? menuRow(
                'bell',
                'Notifications',
                notifState.unread ? `${notifState.unread} unread` : 'Order updates and sales',
                '#/notifications'
              )
            : ''
        }
        ${menuRow('box', 'My orders', 'Tracking, receipts and past purchases', '#/orders')}
        ${menuRow('pin', 'Delivery addresses', `${store.addresses.length} saved`, '#/addresses')}
        ${menuRow('tag', 'Seller dashboard', 'List your own cards for sale', '#/seller')}
        ${menuRow('bell', 'Settings', 'Notifications and data', '#/settings')}
        ${menuRow('info', 'Help & about', 'How this preview works', '#/about')}
        ${account ? `<button class="menu-item" data-act="sign-out"><span class="menu-ico">${icon('logout')}</span><span class="menu-label">Sign out</span></button>` : ''}
      </div>

      <div class="pad" style="margin-top:20px">
        ${note('This is a preview build. Your account, cart and orders are stored on this device only — nothing is uploaded anywhere.')}
      </div>
      <div style="height:22px"></div>
    </div>`;

  return {
    tabs: true,
    topbar: topbar({ eyebrow: account ? 'Signed in' : 'Guest', title: 'Profile' }),
    body,
    after: () => {
      if (account) syncOrders().then((ok) => ok && requestRender());
      if (account && api.isServer()) refreshUnread();
    },
  };
}

/* ---------- orders ---------- */

function orderCard(o) {
  const idx = Math.min(orderProgress(o), ORDER_STATUSES.length - 1);
  const pct = Math.round((idx / (ORDER_STATUSES.length - 1)) * 100);
  const count = o.items.reduce((s, i) => s + i.qty, 0);
  return `
    <a class="order-card" href="#/order/${encodeURIComponent(o.id)}">
      <div class="order-top">
        <div>
          <div class="order-no">${esc(o.id)}</div>
          <div class="order-status" style="margin-top:3px">${esc(orderStatusLabel(o))}</div>
          <div style="font-size:11.5px;color:var(--faint);margin-top:2px">${dateDE(o.createdAt)} · ${count} card${count === 1 ? '' : 's'} · ${eur(o.total)}</div>
        </div>
        <div style="text-align:right">
          ${idx >= ORDER_STATUSES.length - 1 ? badge('Delivered', 'good') : badge(pct + '%', 'gold')}
        </div>
      </div>
      <div class="thumbs">
        ${o.items.slice(0, 4).map((i) => `<img class="art" src="${escAttr(i.thumb)}" alt="" loading="lazy">`).join('')}
        ${o.items.length > 4 ? `<div class="more">+${o.items.length - 4}</div>` : ''}
      </div>
      <div class="trackbar" style="margin:14px 0 0"><div class="fill" style="width:${Math.max(4, pct)}%"></div></div>
    </a>`;
}

export async function syncOrders() {
  if (!api.isServer() || !api.currentUser()) return false;
  try {
    replaceOrders(await api.myOrders());
    return true;
  } catch {
    return false;
  }
}

export function OrdersScreen() {
  const orders = store.orders;
  const body = `
    <div class="screen">
      <div class="pad" style="padding-top:4px">
        ${
          orders.length
            ? orders.map(orderCard).join('')
            : emptyState({
                ic: 'box',
                title: 'No orders yet',
                text: 'Once you check out, every order shows up here with live tracking.',
                action: { href: '#/explore', text: 'Start browsing' },
              })
        }
      </div>
      <div style="height:20px"></div>
    </div>`;
  return {
    tabs: false,
    topbar: backBar('My orders'),
    body,
    after: () => {
      syncOrders().then((ok) => ok && requestRender());
    },
  };
}


/** how the buyer pays: the seller's own details, the exact amount and the order number as reference */
const ibanPretty = (iban) => String(iban || '').replace(/(.{4})/g, '$1 ').trim();

function paymentPanel(order) {
  const pay = order.payment || {};
  const payees = pay.payees || [];
  const isBank = pay.id === 'bank';
  const paid = !!pay.buyerPaidAt;
  const confirmed = !!pay.confirmedAt;
  const row = (label, value) =>
    `<div class="row between" style="gap:12px;font-size:13.5px;padding:7px 0;border-bottom:1px solid var(--line)">
       <span style="color:var(--muted);flex:none">${label}</span>
       <span style="text-align:right;font-weight:650;word-break:break-all;font-variant-numeric:tabular-nums">${value}</span>
     </div>`;
  const copy = (value, what) =>
    `<button class="btn btn-ghost btn-sm" data-act="copy" data-value="${escAttr(value)}" aria-label="Copy ${what}" style="height:30px;padding:0 10px;font-size:12px">Copy</button>`;

  const blocks = payees
    .map((p) => {
      const detail = isBank
        ? p.iban
          ? `${row('Account holder', esc(p.holder))}${row('IBAN', `${esc(ibanPretty(p.iban))} ${copy(p.iban, 'IBAN')}`)}${
              p.bic ? row('BIC', esc(p.bic)) : ''
            }`
          : `<div class="note">${icon('info')}<div>${esc(p.name)} has not added bank details. Pay by PayPal or message the seller.</div></div>`
        : p.paypal
        ? `${row('PayPal address', `${esc(p.paypal)} ${copy(p.paypal, 'PayPal address')}`)}${row('Pay to', esc(p.name))}<div class="note" style="margin-top:8px">${icon('info')}<div>Choose <b>“Friends &amp; Family”</b> only if the seller asks for it — otherwise the seller covers the fee.</div></div>`
        : `<div class="note">${icon('info')}<div>${esc(p.name)} has not added a PayPal address. Pay by bank transfer instead.</div></div>`;
      return `<div style="margin-bottom:10px"><div style="font-size:12px;color:var(--faint);text-transform:uppercase;letter-spacing:.08em;font-weight:700;margin-bottom:4px">${esc(p.name)}</div>${detail}</div>`;
    })
    .join('');

  const amount = `${eur(order.total)}`;
  const ref = order.id;

  return `
    <div class="panel" style="margin-top:12px">
      <div class="panel-title">${confirmed ? 'Payment' : paid ? 'Waiting for the seller' : 'Pay ' + amount}</div>
      ${
        confirmed
          ? `<div class="note" style="margin:0">${icon('check')}<div>Payment confirmed by the seller on ${dateTimeDE(pay.confirmedAt)}.${pay.buyerReference ? ` Reference: ${esc(pay.buyerReference)}.` : ''}</div></div>`
          : paid
          ? `<div class="note" style="margin:0">${icon('clock')}<div>You marked this as paid on ${dateTimeDE(pay.buyerPaidAt)}. The seller checks their account and confirms — you get a notification.</div></div>`
          : `<div style="font-size:13px;color:var(--muted);line-height:1.55;margin-bottom:10px">
               Send <b style="color:var(--text)">${amount}</b> to the seller${payees.length > 1 ? 's' : ''} below and use <b style="color:var(--text)">${esc(ref)}</b> as the reference, so it can be matched.
             </div>
             ${blocks}
             ${row('Amount', amount)}
             ${row('Reference', `${esc(ref)} ${copy(ref, 'reference')}`)}
             <button class="btn btn-primary" data-act="order-paid" data-id="${escAttr(order.id)}" style="width:100%;margin-top:12px">I have paid</button>`
      }
    </div>`;
}

/** after a seller ships: the buyer confirms the cards arrived */
function arrivalPanel(order) {
  if (!order.server) return '';
  const sent = order.status === 'shipped' || order.status === 'transit';
  if (!sent) return '';
  return `
    <div class="panel" style="margin-top:12px">
      <div class="panel-title">Did the cards arrive?</div>
      <div style="font-size:13px;color:var(--muted);line-height:1.55;margin-bottom:10px">
        The seller marked this order as sent${order.tracking ? ` (tracking ${esc(order.tracking)})` : ''}. Confirm when the envelope is in your hands — that closes the order and lets you rate the seller.
      </div>
      <button class="btn btn-primary" data-act="order-arrived" data-id="${escAttr(order.id)}" style="width:100%">Yes, they arrived</button>
    </div>`;
}

const orderFetches = new Set();

export function OrderScreen(route) {
  let order = orderById(route.param);

  // a link from a notification or an email arrives before the order list has synced
  if (!order && api.isServer() && api.currentUser() && !orderFetches.has(route.param)) {
    orderFetches.add(route.param);
    return {
      tabs: false,
      topbar: backBar('Order'),
      body: `<div class="screen"><div class="pad" style="padding-top:10px">
        <div class="panel" style="text-align:center;color:var(--muted);font-size:13px">Loading order ${esc(route.param)}…</div>
      </div></div>`,
      after: () => {
        api
          .getOrder(route.param)
          .then((fresh) => {
            adoptServerOrder(fresh);
            requestRender();
          })
          .catch(() => {
            orderFetches.delete(route.param);
            requestRender();
          });
      },
    };
  }

  if (!order) {
    if (api.isServer() && !api.currentUser()) {
      return {
        tabs: false,
        topbar: backBar('Order'),
        body: emptyState({
          ic: 'user',
          title: 'Sign in to see this order',
          text: `${route.param} belongs to an account. Sign in and it opens right here.`,
          action: { href: '#/signin', text: 'Sign in' },
        }),
      };
    }
    return {
      tabs: false,
      topbar: backBar('Order'),
      body: emptyState({ ic: 'box', title: 'Order not found', text: 'This order does not exist, or it was cancelled.', action: { href: '#/orders', text: 'All orders' } }),
    };
  }

  const idx = Math.min(orderProgress(order), ORDER_STATUSES.length - 1);
  const pct = Math.round((idx / (ORDER_STATUSES.length - 1)) * 100);
  const isServerOrder = !!order.server;
  const eventAt = new Map((order.events || []).map((ev) => [ev.status, ev.at]));
  const tracking = orderTrackingNumber(order);
  const isNew = route.query?.new === '1';
  const count = order.items.reduce((s, i) => s + i.qty, 0);
  const addr = order.address;

  const body = `
    <div class="screen">
      ${
        isNew
          ? `<div class="pad" style="padding-top:10px">
               <div class="success-mark">${icon('check')}</div>
               <div style="text-align:center;font-size:21px;font-weight:760;letter-spacing:-.02em">Order placed</div>
               <div style="text-align:center;color:var(--muted);font-size:13.5px;margin-top:6px;line-height:1.5">
                 Thanks${store.account ? `, ${esc(store.account.name.split(' ')[0])}` : ''}. The seller has been notified and will pack your cards next.
               </div>
             </div>`
          : ''
      }

      <div class="pad" style="margin-top:${isNew ? '18' : '6'}px">
        <div class="panel">
          <div class="row between" style="align-items:flex-start">
            <div>
              <div class="order-no">${esc(order.id)}</div>
              <div style="font-size:19px;font-weight:740;letter-spacing:-.02em;margin-top:3px">${esc(orderStatusLabel(order))}</div>
              <div style="font-size:12px;color:var(--muted);margin-top:3px">Placed ${dateTimeDE(order.createdAt)} · ${count} card${count === 1 ? '' : 's'} · ${eur(order.total)}</div>
            </div>
            ${isServerOrder ? badge('Live status', 'good') : badge('Demo tracking', 'violet')}
          </div>

          <div style="display:flex;align-items:center;gap:8px;margin-top:12px;padding:9px 11px;border-radius:11px;background:var(--gold-soft);border:1px solid var(--gold-line)">
            ${icon('truck')}
            <div style="font-size:12.5px;color:var(--text-2);white-space:nowrap">Arrives
              <b style="color:var(--text)">${dateShortDE(order.etaFrom)} – ${dateShortDE(order.etaTo)}</b>
            </div>
          </div>

          <div class="trackbar"><div class="fill" style="width:${Math.max(4, pct)}%"></div></div>

          <div class="timeline">
            <div class="tl-fill" id="tl-fill"></div>
            ${ORDER_STATUSES.map((s, i) => {
              const done = i < idx;
              const current = i === idx;
              const happenedAt = eventAt.get(s.key);
              const stamp = happenedAt
                ? dateTimeDE(happenedAt)
                : isServerOrder
                ? ''
                : i <= idx
                ? dateTimeDE(order.createdAt + s.at * 1000)
                : `expected ${dateTimeDE(order.createdAt + s.at * 1000)}`;
              return `
              <div class="tl-item ${done ? 'done' : ''} ${current ? 'current' : ''}">
                <div class="tl-dot"></div>
                <div class="tl-title">${esc(s.label)}</div>
                ${stamp ? `<div class="tl-time">${stamp}</div>` : ''}
                ${current ? `<div style="font-size:12px;color:var(--muted);margin-top:4px;line-height:1.45">${esc(s.desc)}</div>` : ''}
              </div>`;
            }).join('')}
          </div>
        </div>

        ${isServerOrder ? paymentPanel(order) + arrivalPanel(order) : ''}

        <div class="panel" style="margin-top:12px">
          <div class="panel-title">Delivery</div>
          <dl style="margin:0">
            <div class="kv"><dt>Estimated</dt><dd>${dateDE(order.etaFrom)} – ${dateDE(order.etaTo)}</dd></div>
            <div class="kv"><dt>Method</dt><dd>${esc(order.shippingMethod.name)}</dd></div>
            <div class="kv"><dt>Tracking</dt><dd style="font-variant-numeric:tabular-nums">${tracking ? esc(tracking) : 'Available once shipped'}</dd></div>
            <div class="kv"><dt>Ship to</dt><dd style="text-align:right">${esc(addr.firstName)} ${esc(addr.lastName)}<br>${esc(addr.street)}<br>${esc(addr.zip)} ${esc(addr.city)}</dd></div>
          </dl>
          ${
            tracking
              ? `<button class="btn btn-secondary btn-sm" style="width:100%;margin-top:10px" data-act="copy-tracking" data-value="${escAttr(tracking)}">Copy tracking number</button>`
              : ''
          }
        </div>

        <div class="panel" style="margin-top:12px">
          <div class="panel-title">${count} card${count === 1 ? '' : 's'} in ${order.groups.length} parcel${order.groups.length === 1 ? '' : 's'}</div>
          ${order.items
            .map(
              (i) => `
            <div class="line">
              <img class="art" src="${escAttr(i.thumb)}" alt="" loading="lazy">
              <div class="line-body">
                <div class="line-name">${esc(i.name)}</div>
                <div class="line-meta">${esc(i.conditionLabel)} · ${esc(i.languageLabel)} · ${esc(i.edition)}</div>
                <div class="line-meta">${esc(i.setCode || i.setName)} · from ${esc(i.sellerName)}</div>
              </div>
              <div style="text-align:right">
                <div class="line-price">${eur(i.price * i.qty)}</div>
                <div class="line-meta">×${i.qty}</div>
              </div>
            </div>`
            )
            .join('')}
        </div>

        <div class="panel totals" style="margin-top:12px">
          <div class="row"><span>Subtotal</span><span>${eur(order.subtotal)}</span></div>
          <div class="row"><span>Shipping</span><span>${order.shipping ? eur(order.shipping) : 'Free'}</span></div>
          <div class="row"><span>Paid with</span><span>${esc(order.payment.name)}</span></div>
          <div class="row total"><span>Total</span><span>${eur(order.total)}</span></div>
        </div>

        ${
          isServerOrder && idx === ORDER_STATUSES.length - 1
            ? order.reviewed
              ? `<div class="note" style="margin-top:12px">${icon('check')}<div>You rated this order. Thanks — it shows on the seller's listings.</div></div>`
              : `<div class="panel" style="margin-top:12px;text-align:center">
                   <div style="font-size:14px;font-weight:660;margin-bottom:6px">How did this seller do?</div>
                   <div style="font-size:12.5px;color:var(--muted);margin-bottom:12px;line-height:1.5">Your rating appears on their offers so the next buyer knows what to expect.</div>
                   <button class="btn btn-primary" data-act="rate-order" data-id="${escAttr(order.id)}">Rate this seller</button>
                 </div>`
            : ''
        }

        <div style="margin-top:12px">${
          isServerOrder
            ? note('This order lives on the DuelMarket server. The seller moves it forward — you get the real status, not a timer.')
            : note('Tracking in this preview advances automatically every few minutes so you can see the whole flow. Real DHL tracking connects in Phase 3.')
        }</div>

        <a class="btn btn-secondary" href="#/home" style="margin-top:14px">Continue shopping</a>
      </div>
      <div style="height:24px"></div>
      ${
        // the confirmation stays one tap away even when the details are long
        isServerOrder && order.payment && !order.payment.confirmedAt && !order.payment.buyerPaidAt
          ? `<div class="actionbar"><button class="btn btn-primary" data-act="order-paid" data-id="${escAttr(
              order.id
            )}">I have paid · ${eur(order.total)}</button></div>`
          : ''
      }
    </div>`;

  return {
    tabs: false,
    topbar: backBar('Track order'),
    body,
    after: () => {
      if (isServerOrder) {
        api
          .getOrder(order.id)
          .then((fresh) => {
            const changed =
              fresh.status !== order.status ||
              fresh.tracking !== order.tracking ||
              (fresh.events?.length || 0) !== (order.events?.length || 0);
            if (!changed) return;
            adoptServerOrder(fresh);
            if (location.hash.startsWith('#/order/')) requestRender();
          })
          .catch(() => {});
      }
      const fill = document.getElementById('tl-fill');
      if (!fill) return;
      const items = [...document.querySelectorAll('.tl-item')];
      const cur = items.findIndex((el) => el.classList.contains('current'));
      const done = cur >= 0 ? cur : items.length - 1;
      const dot = items[done]?.querySelector('.tl-dot');
      if (dot) fill.style.height = dot.offsetTop + 6 + 'px';
    },
  };
}

/* ---------- checkout ---------- */

const checkoutState = {
  step: 0,
  address: null,
  shippingId: 'dhl-paket',            // demo mode only
  shipping: {},                       // server mode: sellerId -> shipping option id
  paymentId: 'bank',
  error: '',
};

/* the seller's own shipping list and the ways they can be paid, cached per checkout */
const shipCache = { bySeller: new Map(), pay: new Map(), at: 0 };
const round2 = (n) => Math.round(n * 100) / 100;

/** what this parcel costs: the seller's chosen option, or a fallback while it loads */
function parcelFor(group) {
  if (!api.isServer()) {
    const m = SHIPPING_METHODS.find((x) => x.id === checkoutState.shippingId) || SHIPPING_METHODS[0];
    return { label: m.name, note: m.note, price: m.price, days: m.days, demo: true };
  }
  const options = shipCache.bySeller.get(Number(group.sellerId)) || [];
  const picked = options.find((o) => o.id === Number(checkoutState.shipping[group.sellerId])) || options[0];
  if (picked) return { id: picked.id, label: picked.label, note: `${picked.days} working days`, price: picked.price, days: picked.days };
  return {
    label: 'Standard post',
    note: 'the seller charges their own rate',
    price: group.subtotal >= FREE_SHIPPING ? 0 : SHIPPING_FEE,
    days: 3,
  };
}

/** can every seller in this cart be paid the way the buyer picked? */
function paymentPossible() {
  if (checkoutState.paymentId === 'card') return false;
  return cartTotals().groups.every((g) => {
    const pay = shipCache.pay.get(Number(g.sellerId));
    return pay ? !!pay[checkoutState.paymentId] : true; // unknown = do not block
  });
}

function paymentWarnings() {
  const missing = cartTotals().groups.filter((g) => {
    const pay = shipCache.pay.get(Number(g.sellerId));
    return pay && !pay[checkoutState.paymentId];
  });
  if (!missing.length) return '';
  const what = checkoutState.paymentId === 'bank' ? 'bank transfer' : 'PayPal';
  return `<div class="note" style="margin-top:12px">${icon('info')}<div><b>${esc(
    missing.map((g) => g.sellerName).join(', ')
  )}</b> has not added ${what} details yet. Switch to the other method, or write to the seller before ordering.</div></div>`;
}

export function pickCheckoutShipping(sellerId, optionId) {
  checkoutState.shipping[sellerId] = Number(optionId);
  return true;
}

function checkoutTotals() {
  const t = cartTotals();
  const parcels = t.groups.map((g) => ({ ...parcelFor(g), group: g }));
  const shipCost = t.itemCount ? round2(parcels.reduce((sum, p) => sum + p.price, 0)) : 0;
  const days = parcels.length ? Math.max(...parcels.map((p) => p.days || 3)) : 3;
  const shipMethod = parcels.length === 1 ? parcels[0] : { name: 'Seller shipping', note: `${parcels.length} parcels` };
  return { ...t, parcels, shipCost, days, shipMethod, grand: round2(t.subtotal + shipCost) };
}

export function CheckoutScreen(route) {
  const totals = checkoutTotals();
  if (!totals.itemCount) {
    return {
      tabs: false,
      topbar: backBar('Checkout'),
      body: emptyState({ ic: 'cart', title: 'Nothing to check out', text: 'Your cart is empty.', action: { href: '#/explore', text: 'Find cards' } }),
    };
  }

  checkoutState.step = Math.min(3, Math.max(0, Number(route.query?.step ?? checkoutState.step) || 0));
  if (!checkoutState.address) checkoutState.address = { ...addressById('addr-home') };

  if (api.isServer() && !api.currentUser()) {
    return {
      tabs: false,
      topbar: backBar('Checkout'),
      body: `<div class="screen">
        <div class="pad" style="padding-top:8px">
          ${emptyState({
            ic: 'user',
            title: 'Sign in to place this order',
            text: 'The seller needs to know who bought the card, so orders on this server belong to an account.',
            action: { href: '#/signin', text: 'Sign in or create account' },
          })}
          <div class="note" style="margin-top:14px">${icon('info')}<div>Your cart is saved and waits for you.</div></div>
        </div>
      </div>`,
    };
  }

  const step = checkoutState.step;
  const stepsBar = `<div class="steps" style="margin:0 18px 16px">
    ${[0, 1, 2, 3].map((i) => `<span class="st ${i < step ? 'done' : i === step ? 'on' : ''}"></span>`).join('')}
  </div>`;

  const addr = checkoutState.address;
  const invalid = checkoutState.error;

  /* step bodies */
  const addressStep = `
    <div class="pad">
      <div style="font-size:20px;font-weight:740;letter-spacing:-.02em;margin-bottom:4px">Delivery address</div>
      <div style="color:var(--muted);font-size:13px;margin-bottom:16px">Where should the cards go?</div>
      <form id="addr-form" novalidate>
        <div class="field-row">
          <div class="field"><label for="fn">First name</label><input id="fn" name="firstName" value="${escAttr(addr.firstName || '')}" autocomplete="given-name"></div>
          <div class="field"><label for="ln">Last name</label><input id="ln" name="lastName" value="${escAttr(addr.lastName || '')}" autocomplete="family-name"></div>
        </div>
        <div class="field"><label for="st">Street and number</label><input id="st" name="street" value="${escAttr(addr.street || '')}" autocomplete="street-address" placeholder="Kastanienallee 24"></div>
        <div class="field-row">
          <div class="field" style="flex:.8"><label for="zip">Postcode</label><input id="zip" name="zip" value="${escAttr(addr.zip || '')}" inputmode="numeric" maxlength="5" autocomplete="postal-code" placeholder="10435"></div>
          <div class="field" style="flex:1.4"><label for="city">City</label><input id="city" name="city" value="${escAttr(addr.city || '')}" autocomplete="address-level2" placeholder="Berlin"></div>
        </div>
        <div class="field"><label for="ph">Phone (for the courier)</label><input id="ph" name="phone" value="${escAttr(addr.phone || '')}" inputmode="tel" autocomplete="tel"></div>
        <div class="field">
          <label>Country</label>
          <select name="country"><option>Deutschland</option><option>Österreich</option><option>Schweiz</option></select>
        </div>
      </form>
      ${invalid ? `<div class="field err" style="margin-top:-4px">${esc(invalid)}</div>` : ''}
      ${note('We only ship inside Germany, Austria and Switzerland for now.')}
    </div>`;

  const shippingStep = (() => {
    if (!api.isServer()) {
      return `
    <div class="pad">
      <div style="font-size:20px;font-weight:740;letter-spacing:-.02em;margin-bottom:4px">Shipping method</div>
      <div style="color:var(--muted);font-size:13px;margin-bottom:16px">Every parcel is tracked and insured.</div>
      ${SHIPPING_METHODS.map(
        (m) => `
        <button class="radio-card ${checkoutState.shippingId === m.id ? 'on' : ''}" data-act="ship-method" data-value="${m.id}">
          <span class="radio-dot"></span>
          <span class="radio-body">
            <span class="radio-title">${esc(m.name)}</span>
            <span class="radio-sub">${esc(m.note)}</span>
          </span>
          <span class="radio-price">${m.price ? '+ ' + eur(m.price) : 'included'}</span>
        </button>`
      ).join('')}
      <div style="margin-top:14px">${note(
        `Base shipping is ${eur(SHIPPING_FEE)} per seller parcel, free from ${eur(FREE_SHIPPING)} of cards from that seller.`
      )}</div>
    </div>`;
    }

    const groups = totals.groups;
    return `
    <div class="pad">
      <div style="font-size:20px;font-weight:740;letter-spacing:-.02em;margin-bottom:4px">Shipping</div>
      <div style="color:var(--muted);font-size:13px;margin-bottom:14px">Each seller packs and sends their own cards, so every seller has their own postage.</div>
      ${groups
        .map((g) => {
          const options = shipCache.bySeller.get(Number(g.sellerId)) || [];
          const picked = parcelFor(g);
          return `
        <div class="panel" style="margin-bottom:12px">
          <div class="panel-title">${esc(g.sellerName)} <span style="color:var(--faint);font-weight:500">· ${g.items.reduce((n, l) => n + l.qty, 0)} card${g.items.reduce((n, l) => n + l.qty, 0) === 1 ? '' : 's'}</span></div>
          ${
            options.length
              ? options
                  .map(
                    (o) => `
            <button class="radio-card ${picked.id === o.id ? 'on' : ''}" data-act="ship-pick" data-seller="${g.sellerId}" data-value="${o.id}" style="margin-bottom:8px">
              <span class="radio-dot"></span>
              <span class="radio-body">
                <span class="radio-title">${esc(o.label)}</span>
                <span class="radio-sub">${o.days} working day${o.days === 1 ? '' : 's'}</span>
              </span>
              <span class="radio-price">${eur(o.price)}</span>
            </button>`
                  )
                  .join('')
              : `<div class="note">${icon('info')}<div>This seller has not set shipping rates yet — standard post at ${eur(picked.price)} applies.</div></div>`
          }
        </div>`;
        })
        .join('')}
    </div>`;
  })();

  const paymentStep = `
    <div class="pad">
      <div style="font-size:20px;font-weight:740;letter-spacing:-.02em;margin-bottom:4px">How do you want to pay?</div>
      <div style="color:var(--muted);font-size:13px;margin-bottom:14px">You pay the seller directly, like on Cardmarket. DuelMarket never holds your money.</div>
      ${PAYMENT_METHODS.map(
        (m) => `
        <button class="radio-card ${checkoutState.paymentId === m.id ? 'on' : ''}" data-act="pay-method" data-value="${m.id}" ${m.disabled ? 'disabled style="opacity:.5"' : ''}>
          <span class="radio-dot"></span>
          <span class="radio-body">
            <span class="radio-title">${esc(m.name)}</span>
            <span class="radio-sub">${esc(m.note)}</span>
          </span>
          ${m.disabled ? badge('Later', 'violet') : ''}
        </button>`
      ).join('')}
      ${
        checkoutState.paymentId !== 'card'
          ? `<div class="panel" style="margin-top:14px">
              <div class="panel-title">What happens next</div>
              <ol style="margin:0;padding-left:18px;font-size:13px;color:var(--muted);line-height:1.7">
                <li>You place the order and see the seller's ${
                  checkoutState.paymentId === 'bank' ? 'IBAN and the exact amount' : 'PayPal address and the exact amount'
                }.</li>
                <li>You send the money with the order number as the reference.</li>
                <li>You tap <b>“I have paid”</b>; the seller checks their account and confirms.</li>
                <li>The seller packs and sends the cards, then marks them as sent.</li>
                <li>You confirm they arrived and can rate the seller.</li>
              </ol>
            </div>`
          : ''
      }
      ${paymentWarnings()}
    </div>`;

  const reviewStep = `
    <div class="pad">
      <div style="font-size:20px;font-weight:740;letter-spacing:-.02em;margin-bottom:14px">Review your order</div>
      <div class="panel">
        <div class="panel-title">Delivering to</div>
        <div style="font-size:13.5px;line-height:1.55">
          ${esc(addr.firstName)} ${esc(addr.lastName)}<br>
          ${esc(addr.street)}<br>
          ${esc(addr.zip)} ${esc(addr.city)}, ${esc(addr.country)}
        </div>
        <button class="btn btn-ghost btn-sm" style="margin-top:10px" data-act="go-step" data-step="0">Change</button>
      </div>

      <div class="panel">
        <div class="panel-title">Shipping</div>
        ${totals.parcels
          .map(
            (p) => `<div class="row between" style="font-size:13.5px;margin-bottom:4px">
              <span>${esc(p.label)}${totals.parcels.length > 1 ? ` <span style="color:var(--faint)">· ${esc(p.group.sellerName)}</span>` : ''}</span>
              <span style="font-weight:700">${eur(p.price)}</span>
            </div>`
          )
          .join('')}
        <button class="btn btn-ghost btn-sm" style="margin-top:10px" data-act="go-step" data-step="1">Change</button>
      </div>

      <div class="panel">
        <div class="panel-title">Payment</div>
        <div class="row between" style="font-size:13.5px">
          <span>${esc(PAYMENT_METHODS.find((p) => p.id === checkoutState.paymentId)?.name || 'Bank transfer')}</span>
          <span style="color:var(--gold)">${api.isServer() ? 'You pay the seller' : 'Simulated'}</span>
        </div>
        <button class="btn btn-ghost btn-sm" style="margin-top:10px" data-act="go-step" data-step="2">Change</button>
      </div>

      <div class="panel">
        <div class="panel-title">${totals.itemCount} card${totals.itemCount === 1 ? '' : 's'}</div>
        ${totals.groups
          .flatMap((g) => g.items)
          .map(
            (l) => `
          <div class="line">
            <img class="art" src="${escAttr(l.snap.thumb)}" alt="" loading="lazy">
            <div class="line-body">
              <div class="line-name">${esc(l.snap.name)}</div>
              <div class="line-meta">${esc(l.snap.conditionLabel)} · ${esc(l.snap.languageLabel)} · ${esc(l.snap.sellerName)}</div>
            </div>
            <div style="text-align:right"><div class="line-price">${eur(l.snap.price * l.qty)}</div><div class="line-meta">×${l.qty}</div></div>
          </div>`
          )
          .join('')}
      </div>

      <div class="panel totals">
        <div class="row"><span>Subtotal</span><span>${eur(totals.subtotal)}</span></div>
        <div class="row"><span>Shipping</span><span>${eur(totals.shipCost)}</span></div>
        <div class="row total"><span>Total</span><span>${eur(totals.grand)}</span></div>
      </div>
      ${invalid ? `<div class="field err" style="margin-top:10px">${esc(invalid)}</div>` : ''}
    </div>`;

  const body = `
    <div class="screen">
      ${stepsBar}
      ${[addressStep, shippingStep, paymentStep, reviewStep][step]}
      <div class="actionbar">
        ${step > 0 ? `<button class="btn btn-secondary btn-icon" data-act="go-step" data-step="${step - 1}" aria-label="Back">${icon('back')}</button>` : ''}
        ${
          step < 3
            ? `<button class="btn btn-primary" data-act="checkout-next" data-step="${step}">Continue</button>`
            : `<button class="btn btn-primary" data-act="place-order">Place order · ${eur(totals.grand)}</button>`
        }
      </div>
    </div>`;

  return {
    tabs: false,
    topbar: backBar('Checkout', `<div style="font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums">${eur(totals.grand)}</div>`),
    body,
    after: () => {
      if (!api.isServer()) return;
      if (Date.now() - shipCache.at < 30000) return; // do not refetch on every repaint
      shipCache.at = Date.now();
      const groups = cartTotals().groups;
      Promise.all(
        groups.map(async (g) => {
          const [options, pay] = await Promise.all([
            api.sellerShipping(g.sellerId).catch(() => []),
            api.sellerPayMethods(g.sellerId).catch(() => null),
          ]);
          shipCache.bySeller.set(Number(g.sellerId), options || []);
          if (pay) shipCache.pay.set(Number(g.sellerId), pay);
          if (!checkoutState.shipping[g.sellerId] && options && options[0]) {
            checkoutState.shipping[g.sellerId] = options[0].id;
          }
        })
      ).then(() => requestRender());
    },
  };
}

export async function markOrderPaidById(orderId) {
  try {
    const fresh = await api.markOrderPaid(orderId, '');
    adoptServerOrder(fresh);
    toast('Thanks — the seller will confirm the payment');
    requestRender();
    return true;
  } catch (e) {
    toast(e.message || 'Could not update the order', { warn: true });
    return false;
  }
}

export async function markOrderArrivedById(orderId) {
  try {
    const fresh = await api.confirmOrderArrived(orderId);
    adoptServerOrder(fresh);
    toast('Order complete — thanks for confirming');
    requestRender();
    return true;
  } catch (e) {
    toast(e.message || 'Could not update the order', { warn: true });
    return false;
  }
}

/** seller side: money arrived in the account */
export async function confirmPaymentById(orderId, after) {
  try {
    await api.confirmOrderPayment(orderId);
    toast('Payment confirmed — you can pack and send now');
    if (after) await after();
    requestRender();
    return true;
  } catch (e) {
    toast(e.message || 'Could not confirm the payment', { warn: true });
    return false;
  }
}

export function checkoutStep(dir) {
  if (dir > 0) {
    const err = validateStep(checkoutState.step);
    if (err) {
      checkoutState.error = err;
      return false;
    }
    checkoutState.error = '';
  }
  checkoutState.step = Math.max(0, Math.min(3, dir));
  return true;
}

function validateStep(step) {
  const a = checkoutState.address;
  if (step === 0) {
    if (!a.firstName?.trim()) return 'Please add a first name.';
    if (!a.lastName?.trim()) return 'Please add a last name.';
    if (!a.street?.trim() || a.street.trim().length < 4) return 'Please add a street and house number.';
    if (!/^\d{5}$/.test(String(a.zip || '').trim())) return 'A German postcode has 5 digits.';
    if (!a.city?.trim()) return 'Please add a city.';
  }
  if (step === 1 && !api.isServer() && !checkoutState.shippingId) return 'Choose a shipping method.';
  if (step === 2) {
    const method = PAYMENT_METHODS.find((p) => p.id === checkoutState.paymentId);
    if (!method) return 'Choose a payment method.';
    if (method.disabled) return `${method.name} is not available yet — pick bank transfer or PayPal.`;
    if (api.isServer() && !paymentPossible()) {
      return 'The seller has not added payment details yet. Pick a different payment method or write to them.';
    }
  }
  return '';
}

/** read the visible form into checkoutState (call right before continuing) */
export function captureCheckoutForm(root) {
  const form = root.querySelector('#addr-form');
  if (form) {
    const data = Object.fromEntries(new FormData(form).entries());
    checkoutState.address = { ...checkoutState.address, ...data, id: checkoutState.address.id || 'addr-home' };
    saveAddress(checkoutState.address);
  }
  const ccn = root.querySelector('#ccn');
  if (ccn) {
    checkoutState.card = {
      number: ccn.value.trim(),
      exp: root.querySelector('#exp')?.value.trim() || '',
      cvc: root.querySelector('#cvc')?.value.trim() || '',
      name: root.querySelector('#ccname')?.value.trim() || '',
    };
  }
}

export async function submitOrder() {
  const err = validateStep(3) || validateStep(2) || validateStep(0);
  if (err) {
    checkoutState.error = err;
    return null;
  }

  if (api.isServer()) {
    const items = store.cart
      .filter((l) => l.snap.serverId)
      .map((l) => ({ listingId: l.snap.serverId, qty: l.qty }));
    if (!items.length) {
      checkoutState.error = 'These cards are not sold on this server any more. Please add them again.';
      return null;
    }
    try {
      const shipping = {};
      for (const g of cartTotals().groups) {
        const parcel = parcelFor(g);
        if (parcel.id) shipping[g.sellerId] = parcel.id;
      }
      const order = await api.createOrder({
        items,
        address: checkoutState.address,
        shipping,
        paymentId: checkoutState.paymentId,
      });
      clearCart();
      adoptServerOrder(order);
      checkoutState.step = 0;
      checkoutState.error = '';
      // keep the delivery address on the account so it is there next time
      const { id: _ignored, ...addr } = checkoutState.address;
      api
        .createAddress(addr)
        .then((list) => replaceAddresses(list))
        .catch(() => {});
      return order;
    } catch (e) {
      checkoutState.error = e.message || 'The order could not be placed.';
      return null;
    }
  }

  const order = placeOrder({
    address: checkoutState.address,
    shippingId: checkoutState.shippingId,
    paymentId: checkoutState.paymentId,
  });
  if (order) {
    checkoutState.step = 0;
    checkoutState.error = '';
  }
  return order;
}

/* ---------- sign in ---------- */

export function SignInScreen() {
  const body = `
    <div class="screen">
      <div class="pad" style="padding-top:6px">
        <div style="font-size:24px;font-weight:770;letter-spacing:-.03em">Your DuelMarket account</div>
        <div style="color:var(--muted);font-size:13.5px;margin-top:6px;line-height:1.5">One account for your cart, wishlist, orders and selling cards.</div>
        <div style="margin-top:10px">${
          api.isServer()
            ? badge('Connected to your server', 'good')
            : badge('Preview mode · this device only', 'violet')
        }</div>

        <div class="segmented" style="margin:18px 0 16px">
          <button class="on" data-act="auth-tab" data-value="in">Sign in</button>
          <button data-act="auth-tab" data-value="up">Create account</button>
        </div>

        <form id="auth-form" novalidate>
          <div class="field" id="name-field" hidden>
            <label for="an">Your name</label>
            <input id="an" name="name" autocomplete="name" placeholder="Alex Mertens">
          </div>
          <div class="field">
            <label for="ae">Email</label>
            <input id="ae" name="email" type="email" inputmode="email" autocomplete="email" placeholder="you@example.com">
          </div>
          <div class="field">
            <label for="ap">Password</label>
            <input id="ap" name="password" type="password" autocomplete="current-password" placeholder="At least 8 characters">
            <div class="hint">Stored only as a check on this device — no password is sent anywhere.</div>
          </div>
          <div class="field err" id="auth-err" hidden></div>
        </form>

        <button class="btn btn-primary" data-act="auth-submit" style="margin-top:6px">Sign in</button>
        <button class="btn btn-ghost btn-sm" style="width:100%;margin-top:12px" data-act="forgot-password">Forgot your password?</button>

        <div style="margin-top:18px">${note('Preview accounts live on this device. Real email + password accounts with confirmation mails arrive with the account server in Phase 2.')}</div>
      </div>
      <div style="height:20px"></div>
    </div>`;

  return { tabs: false, topbar: backBar('Account'), body };
}

export function forgotPasswordSheet() {
  if (!api.isServer()) {
    sheet({
      title: 'Reset your password',
      body: `<div style="font-size:14px;line-height:1.6;color:var(--text-2)">
        Password reset by email needs the account server.
        <br><br>
        In this preview your account lives only on this device, so there is nothing to reset. If you want a fresh start, open <b>Settings → Clear preview data</b>.
      </div>`,
      foot: `<button class="btn btn-primary" data-act="close-sheet">Got it</button>`,
    });
    return;
  }
  sheet({
    title: 'Reset your password',
    body: `
      <div class="field">
        <label for="rq">Email on the account</label>
        <input id="rq" type="email" inputmode="email" placeholder="you@example.com" autocomplete="email">
        <div class="hint">We send a link that works once, for one hour.</div>
      </div>
      <div class="field err" id="rq-err" hidden></div>
      <div id="rq-ok" hidden>${note('If that email has an account, the reset link is on its way.')}</div>`,
    foot: `<button class="btn btn-primary" data-act="send-reset">Send reset link</button>`,
  });
}

export async function sendResetLink() {
  const input = document.querySelector('#rq');
  const err = document.querySelector('#rq-err');
  const ok = document.querySelector('#rq-ok');
  const button = document.querySelector('[data-act="send-reset"]');
  const email = input?.value.trim() || '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    err.hidden = false;
    err.textContent = 'Please enter a valid email address.';
    return false;
  }
  if (button) button.disabled = true;
  try {
    await api.resetRequest(email);
    if (err) err.hidden = true;
    if (ok) ok.hidden = false;
    if (button) button.textContent = 'Sent';
    return true;
  } catch (e) {
    err.hidden = false;
    err.textContent = e.message || 'Could not send the link.';
    if (button) button.disabled = false;
    return false;
  }
}

export async function submitAuth(root, mode) {
  const email = root.querySelector('#ae')?.value.trim() || '';
  const pass = root.querySelector('#ap')?.value || '';
  const name = root.querySelector('#an')?.value.trim() || '';
  const errBox = root.querySelector('#auth-err');
  const fail = (msg) => {
    if (errBox) {
      errBox.hidden = false;
      errBox.textContent = msg;
    }
    return false;
  };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail('Please enter a valid email address.');
  if (pass.length < 8) return fail('Passwords need at least 8 characters.');
  if (mode === 'up' && !name) return fail('Please tell us your name.');

  if (api.isServer()) {
    try {
      if (mode === 'up') await api.register({ name, email, password: pass });
      else await api.login({ email, password: pass });
      signIn({ name: api.currentUser()?.name || name || email.split('@')[0], email });
      return true;
    } catch (err) {
      return fail(err.message || 'Could not sign you in.');
    }
  }

  signIn({ name: mode === 'up' ? name : name || email.split('@')[0], email });
  return true;
}



/* ---------- the screen behind a password reset link ---------- */

export function ResetScreen(route) {
  if (!api.isServer()) {
    return {
      tabs: false,
      topbar: backBar('New password'),
      body: `<div class="screen"><div class="pad" style="padding-top:8px">${emptyState({
        ic: 'lock',
        title: 'Reset needs the account server',
        text: 'In this preview your account lives in this browser, so there is no password to reset.',
        action: { href: '#/signin', text: 'Back to sign in' },
      })}</div></div>`,
    };
  }

  const token = String(route.query?.token || '').trim();
  if (!token) {
    return {
      tabs: false,
      topbar: backBar('New password'),
      body: `<div class="screen"><div class="pad" style="padding-top:8px">${emptyState({
        ic: 'lock',
        title: 'This link is incomplete',
        text: 'The reset link must carry its token. Request a fresh one from the sign-in screen — links expire after one hour and work only once.',
        action: { href: '#/signin', text: 'Request a new link' },
      })}</div></div>`,
    };
  }

  const body = `
    <div class="screen">
      <div class="pad" style="padding-top:8px">
        <div style="font-size:22px;font-weight:760;letter-spacing:-.025em">Choose a new password</div>
        <div style="color:var(--muted);font-size:13.5px;margin-top:6px;line-height:1.5">
          This link works once. After saving, sign in with the new password.
        </div>
        <form id="reset-form" novalidate style="margin-top:18px">
          <div class="field">
            <label for="rp1">New password</label>
            <input id="rp1" type="password" autocomplete="new-password" placeholder="At least 8 characters">
          </div>
          <div class="field">
            <label for="rp2">Repeat password</label>
            <input id="rp2" type="password" autocomplete="new-password" placeholder="Same again">
          </div>
        </form>
        <div class="field err" id="reset-err" hidden></div>
      </div>
      <div class="actionbar">
        <button class="btn btn-primary" data-act="save-reset" data-token="${escAttr(token)}">Save new password</button>
      </div>
    </div>`;

  return { tabs: false, topbar: backBar('New password'), body };
}

export async function saveNewPassword(view) {
  const token = view.querySelector('[data-act="save-reset"]')?.dataset.token || '';
  const p1 = view.querySelector('#rp1')?.value || '';
  const p2 = view.querySelector('#rp2')?.value || '';
  const err = view.querySelector('#reset-err');
  const fail = (msg) => {
    if (err) {
      err.hidden = false;
      err.textContent = msg;
    }
    return false;
  };
  if (p1.length < 8) return fail('Use at least 8 characters.');
  if (p1 !== p2) return fail('The two passwords do not match.');
  try {
    await api.resetPassword(token, p1);
    toast('Password changed — sign in with the new one');
    // leave the single-use token out of the URL
    location.hash = '#/signin';
    return true;
  } catch (e) {
    return fail(e.message || 'That link is no longer valid. Request a new one.');
  }
}

/* ---------- seller: how buyers pay me, and what I charge for postage ---------- */

const moneyState = { payment: null, options: null, at: 0, error: '', saved: false };

export async function loadSellerMoney(force = false) {
  if (!api.isServer() || !api.currentUser()) return false;
  if (!force && Date.now() - moneyState.at < 20000) return true;
  try {
    const [payment, options] = await Promise.all([api.myPaymentDetails(), api.myShippingOptions()]);
    moneyState.payment = payment;
    moneyState.options = options;
    moneyState.at = Date.now();
    requestRender();
    return true;
  } catch {
    return false;
  }
}

export function SellerMoneyScreen() {
  if (!api.isServer()) {
    return {
      tabs: false,
      topbar: backBar('Payment & shipping'),
      body: `<div class="screen"><div class="pad">${emptyState({
        ic: 'bank',
        title: 'Only on your own server',
        text: 'Bank details and postage rates belong to a real seller account. In this preview there is nobody to pay.',
      })}</div></div>`,
    };
  }
  if (!api.currentUser()) {
    return {
      tabs: false,
      topbar: backBar('Payment & shipping'),
      body: `<div class="screen"><div class="pad">${emptyState({
        ic: 'user',
        title: 'Sign in first',
        text: 'Your bank details are tied to your seller account.',
        action: { href: '#/signin', text: 'Sign in' },
      })}</div></div>`,
    };
  }

  const pay = moneyState.payment || { iban: '', bic: '', holder: store.account?.name || '', paypal: '' };
  const options = moneyState.options || [];
  const ready = !!(pay.iban || pay.paypal);

  const body = `
    <div class="screen">
      <div class="pad" style="padding-top:6px">
        ${
          ready
            ? badge('Buyers can pay you', 'good')
            : badge('Buyers cannot pay you yet', 'warn')
        }
        <div style="font-size:12.5px;color:var(--muted);line-height:1.55;margin-top:10px">
          Buyers send the money straight to you — by bank transfer or PayPal — and you confirm when it arrives.
          Nothing is held by DuelMarket.
        </div>

        <div class="panel" style="margin-top:16px">
          <div class="panel-title">Bank transfer</div>
          <div class="field"><label for="s-holder">Account holder</label><input id="s-holder" value="${escAttr(pay.holder || '')}" autocomplete="name"></div>
          <div class="field"><label for="s-iban">IBAN</label><input id="s-iban" value="${escAttr(pay.iban || '')}" placeholder="DE89 3704 0044 0532 0130 00" autocapitalize="characters"></div>
          <div class="field" style="margin-bottom:0"><label for="s-bic">BIC (optional)</label><input id="s-bic" value="${escAttr(pay.bic || '')}" placeholder="COBADEFFXXX" autocapitalize="characters"></div>
        </div>

        <div class="panel">
          <div class="panel-title">PayPal</div>
          <div class="field" style="margin-bottom:0"><label for="s-paypal">PayPal address (email)</label><input id="s-paypal" value="${escAttr(pay.paypal || '')}" inputmode="email" placeholder="you@example.com"></div>
        </div>

        ${moneyState.error ? `<div class="field err">${esc(moneyState.error)}</div>` : ''}
        ${moneyState.saved ? `<div class="note" style="color:var(--good)">${icon('check')}<div>Saved. Buyers now see these details at checkout.</div></div>` : ''}
        <button class="btn btn-primary" data-act="save-seller-payment" style="width:100%">Save payment details</button>

        <div class="sec-title" style="margin:26px 0 8px;font-size:15px">What I charge for postage</div>
        <div style="font-size:12.5px;color:var(--muted);line-height:1.55;margin-bottom:12px">
          Buyers pick one of these when they check out. Keep them realistic — a rate that is too high loses the sale.
        </div>
        ${
          options.length
            ? options
                .map(
                  (o) => `
            <div class="row between" style="padding:10px 0;border-bottom:1px solid var(--line)">
              <div>
                <div style="font-size:13.5px;font-weight:650">${esc(o.label)}</div>
                <div style="font-size:11.5px;color:var(--faint)">${o.days} working day${o.days === 1 ? '' : 's'}</div>
              </div>
              <div class="row" style="gap:10px">
                <span style="font-weight:700;font-variant-numeric:tabular-nums">${eur(o.price)}</span>
                <button class="btn btn-ghost btn-sm" data-act="del-ship-option" data-id="${o.id}" aria-label="Remove ${escAttr(o.label)}" style="height:30px;width:30px;padding:0">×</button>
              </div>
            </div>`
                )
                .join('')
            : `<div class="note">${icon('info')}<div>No rates yet. Add one below — buyers fall back to standard post until you do.</div></div>`
        }

        <div class="panel" style="margin-top:12px">
          <div class="panel-title">Add a postage option</div>
          <div class="field"><label for="ns-label">Name</label><input id="ns-label" placeholder="DHL Päckchen"></div>
          <div class="field-row">
            <div class="field"><label for="ns-price">Price €</label><input id="ns-price" inputmode="decimal" placeholder="3,99"></div>
            <div class="field"><label for="ns-days">Days</label><input id="ns-days" inputmode="numeric" placeholder="3"></div>
          </div>
          <button class="btn btn-secondary" data-act="add-ship-option" style="width:100%;margin-top:4px">Add option</button>
        </div>
      </div>
      <div style="height:22px"></div>
    </div>`;

  return {
    tabs: false,
    topbar: backBar('Payment & shipping'),
    body,
    after: () => {
      loadSellerMoney();
    },
  };
}

export async function saveSellerPayment(root) {
  const iban = root.querySelector('#s-iban')?.value || '';
  const bic = root.querySelector('#s-bic')?.value || '';
  const holder = root.querySelector('#s-holder')?.value || '';
  const paypal = root.querySelector('#s-paypal')?.value || '';
  moneyState.error = '';
  moneyState.saved = false;
  try {
    await api.savePaymentDetails({ iban, bic, holder, paypal });
    moneyState.saved = true;
    moneyState.at = 0;
    await loadSellerMoney(true);
    toast('Payment details saved');
    return true;
  } catch (e) {
    moneyState.error = e.message || 'Could not save those details.';
    requestRender();
    return false;
  }
}

export async function addShippingOption(root) {
  const label = root.querySelector('#ns-label')?.value || '';
  const price = (root.querySelector('#ns-price')?.value || '').replace(',', '.');
  const days = root.querySelector('#ns-days')?.value || '3';
  try {
    moneyState.options = await api.addShippingOption({ label, price: Number(price), days: Number(days) });
    moneyState.at = Date.now();
    toast('Postage option added');
    requestRender();
    return true;
  } catch (e) {
    toast(e.message || 'Could not add that option', { warn: true });
    return false;
  }
}

export async function deleteShippingOption(id) {
  try {
    moneyState.options = await api.removeShippingOption(Number(id));
    moneyState.at = Date.now();
    toast('Option removed', { warn: true });
    requestRender();
    return true;
  } catch (e) {
    toast(e.message || 'Could not remove that option', { warn: true });
    return false;
  }
}

/* ---------- reviews ---------- */

const reviewDraft = { rating: 0 };

export function reviewSheet(orderId) {
  reviewDraft.rating = 0;
  sheet({
    title: 'Rate this order',
    body: `
      <div style="font-size:13.5px;color:var(--muted);line-height:1.5;margin-bottom:14px">
        How did it go with ${esc(orderId)}? Your review shows on the seller's offers, so it helps the next buyer.
      </div>
      <div id="review-stars" style="display:flex;gap:8px;margin-bottom:16px">
        ${[1, 2, 3, 4, 5]
          .map(
            (n) =>
              `<button data-act="review-star" data-value="${n}" aria-label="${n} star${n === 1 ? '' : 's'}"
                 style="width:44px;height:44px;border-radius:12px;border:1px solid var(--line);
                        background:var(--ink-2);display:grid;place-items:center;color:var(--faint)">
                 ${icon('star')}
               </button>`
          )
          .join('')}
      </div>
      <div class="field">
        <label for="review-text">Anything to add? (optional)</label>
        <textarea id="review-text" placeholder="Well packed, arrived in three days…"></textarea>
      </div>
      <div class="field err" id="review-err" hidden></div>`,
    foot: `<button class="btn btn-ghost" data-act="close-sheet" style="flex:1">Cancel</button>
           <button class="btn btn-primary" data-act="send-review" data-id="${escAttr(orderId)}" style="flex:2">Send review</button>`,
  });
}

export function pickReviewStar(n) {
  reviewDraft.rating = Number(n);
  document.querySelectorAll('[data-act="review-star"]').forEach((b) => {
    const on = Number(b.dataset.value) <= reviewDraft.rating;
    b.style.color = on ? 'var(--gold)' : 'var(--faint)';
    b.style.background = on ? 'var(--gold-soft)' : 'var(--ink-2)';
    b.style.borderColor = on ? 'var(--gold-line)' : 'var(--line)';
  });
}

export async function sendReview(orderId) {
  const err = document.querySelector('#review-err');
  const text = document.querySelector('#review-text')?.value.trim() || '';
  if (!reviewDraft.rating) {
    if (err) {
      err.hidden = false;
      err.textContent = 'Pick a star rating first.';
    }
    return false;
  }
  try {
    await api.createReview({ orderId, rating: reviewDraft.rating, text });
    closeSheet();
    toast('Thanks — your review is live');
    api
      .getOrder(orderId)
      .then((fresh) => {
        adoptServerOrder(fresh);
        if (location.hash.startsWith('#/order/')) requestRender();
      })
      .catch(() => {});
    return true;
  } catch (e) {
    if (err) {
      err.hidden = false;
      err.textContent = e.message || 'Could not send the review.';
    }
    return false;
  }
}

/* ---------- notifications ---------- */

const notifState = { list: null, unread: 0, at: 0 };

async function loadNotifications() {
  if (!api.isServer() || !api.currentUser()) return false;
  try {
    const { notifications, unread } = await api.myNotifications();
    notifState.list = notifications;
    notifState.unread = unread;
    notifState.at = Date.now();
    return true;
  } catch {
    notifState.list = notifState.list || [];
    return false;
  }
}

export const unreadNotifications = () => (api.isServer() ? notifState.unread : 0);

const NOTIF_ICON = { sale: 'tag', status: 'truck', system: 'bell' };

export function NotificationsScreen() {
  if (!api.isServer()) {
    return {
      tabs: false,
      topbar: backBar('Notifications'),
      body: `<div class="screen"><div class="pad" style="padding-top:8px">${emptyState({
        ic: 'bell',
        title: 'Notifications need the server',
        text: 'In this preview nothing is sent to you. Against a DuelMarket server you get a message here when a seller ships your order or when someone buys your card.',
      })}</div></div>`,
    };
  }

  if (!api.currentUser()) {
    return {
      tabs: false,
      topbar: backBar('Notifications'),
      body: `<div class="screen"><div class="pad" style="padding-top:8px">${emptyState({
        ic: 'user',
        title: 'Sign in to see notifications',
        text: 'Messages belong to your account, so you need to be signed in.',
        action: { href: '#/signin', text: 'Sign in' },
      })}</div></div>`,
    };
  }

  const list = notifState.list;
  const body = `
    <div class="screen">
      <div class="pad" style="padding-top:6px">
        ${
          list === null
            ? `<div class="panel" style="text-align:center;color:var(--muted);font-size:13px">Loading…</div>`
            : list.length
            ? list
                .map(
                  (n) => `
              <a class="order-card" href="${escAttr(n.link || '#/profile')}" style="${n.read ? 'opacity:.72' : ''}">
                <div class="row" style="align-items:flex-start;gap:12px">
                  <span class="menu-ico" style="flex:none">${icon(NOTIF_ICON[n.kind] || 'bell')}</span>
                  <span class="grow">
                    <span style="display:block;font-size:13.5px;line-height:1.45;color:var(--text)">${esc(n.text)}</span>
                    <span style="display:block;font-size:11.5px;color:var(--faint);margin-top:4px">${relTime(n.at)}</span>
                  </span>
                  ${n.read ? '' : `<span style="width:8px;height:8px;border-radius:50%;background:var(--gold);flex:none;margin-top:6px"></span>`}
                </div>
              </a>`
                )
                .join('')
            : `<div class="panel" style="text-align:center;padding:26px 18px">
                 <div style="font-size:14px;font-weight:660">Nothing yet</div>
                 <div style="font-size:12.5px;color:var(--muted);margin-top:5px;line-height:1.5">When an order is placed, shipped or delivered, the message lands here.</div>
               </div>`
        }
        <div style="margin-top:14px">${note('Messages are kept on the server with your account. Email copies are written to data/outbox on the server until a mail service is connected.')}</div>
      </div>
      <div style="height:20px"></div>
    </div>`;

  return {
    tabs: false,
    topbar: backBar('Notifications'),
    body,
    after: () => {
      const stale = Date.now() - notifState.at > 8000;
      loadNotifications().then((ok) => {
        if (!ok) return;
        if (location.hash.startsWith('#/notifications')) requestRender();
        api.markNotificationsRead().then(() => {
          notifState.unread = 0;
          notifState.list = (notifState.list || []).map((n) => ({ ...n, read: true }));
        }).catch(() => {});
      });
      return stale;
    },
  };
}

/** profile menu badge: fetch the unread count when the profile opens */
export function refreshUnread() {
  if (!api.isServer() || !api.currentUser()) return Promise.resolve(0);
  return loadNotifications().then(() => {
    requestRender();
    return notifState.unread;
  });
}

/* ---------- addresses ---------- */

export function AddressesScreen() {
  const list = store.addresses;
  const body = `
    <div class="screen">
      <div class="pad" style="padding-top:6px">
        ${list
          .map(
            (a) => `
          <div class="panel" style="margin-bottom:10px">
            <div class="row between">
              <div style="font-size:14px;font-weight:680">${esc(a.label || 'Address')}</div>
              <button class="btn btn-ghost btn-sm" data-act="edit-address" data-id="${escAttr(a.id)}">Edit</button>
            </div>
            <div style="font-size:13px;color:var(--text-2);line-height:1.55;margin-top:6px">
              ${esc(a.firstName)} ${esc(a.lastName)}<br>${esc(a.street)}<br>${esc(a.zip)} ${esc(a.city)}<br>${esc(a.country)}
            </div>
            ${a.phone ? `<div style="font-size:12px;color:var(--faint);margin-top:6px">${esc(a.phone)}</div>` : ''}
          </div>`
          )
          .join('')}
        <button class="btn btn-secondary" data-act="edit-address" data-id="">Add another address</button>
        <div style="margin-top:14px">${note('Addresses are stored on this device for faster checkout.')}</div>
      </div>
      <div style="height:20px"></div>
    </div>`;
  return {
    tabs: false,
    topbar: backBar('Delivery addresses'),
    body,
    after: () => {
      if (!api.isServer() || !api.currentUser()) return;
      api
        .myAddresses()
        .then((list) => {
          if (replaceAddresses(list) && location.hash.startsWith('#/addresses')) requestRender();
        })
        .catch(() => {});
    },
  };
}

export function addressSheet(id) {
  const a = store.addresses.find((x) => x.id === id) || {
    id: '',
    label: 'Home',
    firstName: '',
    lastName: '',
    street: '',
    zip: '',
    city: '',
    country: 'Deutschland',
    phone: '',
  };
  sheet({
    title: id ? 'Edit address' : 'New address',
    body: `
      <form id="addr-sheet" novalidate>
        <div class="field"><label for="al">Label</label><input id="al" name="label" value="${escAttr(a.label || 'Home')}" placeholder="Home, Work…"></div>
        <div class="field-row">
          <div class="field"><label for="afn">First name</label><input id="afn" name="firstName" value="${escAttr(a.firstName || '')}"></div>
          <div class="field"><label for="aln">Last name</label><input id="aln" name="lastName" value="${escAttr(a.lastName || '')}"></div>
        </div>
        <div class="field"><label for="ast">Street and number</label><input id="ast" name="street" value="${escAttr(a.street || '')}"></div>
        <div class="field-row">
          <div class="field" style="flex:.8"><label for="az">Postcode</label><input id="az" name="zip" inputmode="numeric" maxlength="5" value="${escAttr(a.zip || '')}"></div>
          <div class="field" style="flex:1.4"><label for="ac">City</label><input id="ac" name="city" value="${escAttr(a.city || '')}"></div>
        </div>
        <div class="field"><label for="aph">Phone</label><input id="aph" name="phone" inputmode="tel" value="${escAttr(a.phone || '')}"></div>
        <div class="field err" id="addr-err" hidden></div>
      </form>`,
    foot: `<button class="btn btn-ghost" data-act="close-sheet" style="flex:1">Cancel</button>
           <button class="btn btn-primary" data-act="save-address" data-id="${escAttr(id || '')}" style="flex:2">Save</button>`,
  });
}

export function submitAddress(root, id) {
  const form = root.querySelector('#addr-sheet');
  if (!form) return false;
  const data = Object.fromEntries(new FormData(form).entries());
  const err = root.querySelector('#addr-err');
  const fail = (m) => {
    err.hidden = false;
    err.textContent = m;
    return false;
  };
  if (!data.firstName.trim() || !data.lastName.trim()) return fail('First and last name are required.');
  if (!data.street.trim()) return fail('Street is required.');
  if (!/^\d{5}$/.test(data.zip.trim())) return fail('Postcode must have 5 digits.');
  if (!data.city.trim()) return fail('City is required.');
  saveAddress({ ...data, id: id || undefined });
  closeSheet();
  toast('Address saved');

  if (api.isServer() && api.currentUser()) {
    const payload = { ...data, id: undefined };
    const push = /^\d+$/.test(String(id)) ? api.updateAddress(id, payload) : api.createAddress(payload);
    push
      .then((list) => {
        replaceAddresses(list);
        if (location.hash.startsWith('#/addresses')) requestRender();
      })
      .catch(() => toast('Saved on this device; the server did not take it', { warn: true }));
  }
  return true;
}

/* ---------- settings / about ---------- */

export function SettingsScreen() {
  const s = store.settings;
  const body = `
    <div class="screen">
      <div class="menu" style="padding-top:10px">
        <label class="menu-item" style="cursor:pointer">
          <span class="menu-ico">${icon('bell')}</span>
          <span class="menu-label">Order notifications<span class="menu-sub" style="display:block">Status changes for your parcels</span></span>
          <input type="checkbox" data-act="toggle-setting" data-key="notifications" ${s.notifications ? 'checked' : ''} style="width:44px;height:26px;accent-color:var(--gold)">
        </label>
        <label class="menu-item" style="cursor:pointer">
          <span class="menu-ico">${icon('tag')}</span>
          <span class="menu-label">Card recommendations<span class="menu-sub" style="display:block">Based on your wishlist</span></span>
          <input type="checkbox" data-act="toggle-setting" data-key="marketing" ${s.marketing ? 'checked' : ''} style="width:44px;height:26px;accent-color:var(--gold)">
        </label>
        <div class="menu-item">
          <span class="menu-ico">${icon('card')}</span>
          <span class="menu-label">Currency<span class="menu-sub" style="display:block">Euro (EUR) — fixed for the German market</span></span>
        </div>
        <a class="menu-item" href="#/addresses"><span class="menu-ico">${icon('pin')}</span><span class="menu-label">Delivery addresses</span><span class="menu-arrow">${icon('chevron')}</span></a>
        <button class="menu-item" data-act="clear-data"><span class="menu-ico" style="color:var(--bad)">${icon('trash')}</span><span class="menu-label">Clear preview data<span class="menu-sub" style="display:block">Cart, orders, wishlist and account</span></span></button>
      </div>
      <div class="pad" style="margin-top:16px">
        ${note('Notification permission is asked only when the notification service exists (Phase 3). The toggles here are saved now so the preference travels with your account later.')}
      </div>
      <div style="height:20px"></div>
    </div>`;
  return { tabs: false, topbar: backBar('Settings'), body };
}

export function AboutScreen() {
  const body = `
    <div class="screen">
      <div class="pad" style="padding-top:10px">
        <div class="panel">
          <div style="font-size:17px;font-weight:740;letter-spacing:-.02em">DuelMarket · preview build</div>
          <div style="font-size:12.5px;color:var(--muted);margin-top:4px">Version 0.2 · buyer app, seller shop, payment by bank transfer or PayPal</div>
          <div style="font-size:13.5px;line-height:1.6;color:var(--text-2);margin-top:12px">
            A marketplace for physical Yu-Gi-Oh! cards, built for the German market. Browse real cards, compare offers, fill a cart and follow an order — the shopping flow is complete.
          </div>
        </div>

        <div class="panel">
          <div class="panel-title">What is real</div>
          <ul style="font-size:13.5px;line-height:1.65;color:var(--text-2);display:grid;gap:6px">
            <li>• Every card name, effect text, set, rarity and image comes live from the YGOPRODeck card database.</li>
            <li>• Reference prices are Cardmarket prices for that printing.</li>
            <li>• Cart maths, stock limits, shipping rules and totals.</li>
          </ul>
        </div>

        <div class="panel">
          <div class="panel-title">What is simulated here</div>
          <ul style="font-size:13.5px;line-height:1.65;color:var(--text-2);display:grid;gap:6px">
            <li>• Seller offers (price, condition, language, stock) are generated demo data.</li>
            <li>• Nobody takes money: a real order waits for your bank transfer or PayPal payment to the seller.</li>
            <li>• In this preview the tracking timer stands in for the seller.</li>
          </ul>
        </div>

        <div class="panel">
          <div class="panel-title">Paying a seller</div>
          <div style="font-size:13px;line-height:1.6;color:var(--text-2)">
            You pay the seller directly, like on Cardmarket: bank transfer with the order number as the
            reference, or PayPal to the address the seller entered. DuelMarket never holds the money and
            does not take a commission in this preview.
          </div>
        </div>

        <div class="panel">
          <div class="panel-title">Legal</div>
          <div style="font-size:12.5px;line-height:1.6;color:var(--muted)">
            Yu-Gi-Oh! is a trademark of Konami. This is an independent project, not affiliated with or
            endorsed by Konami. Card names, effect text and images are used to identify the physical cards
            being sold; seller photographs of their own copies take priority where they exist.<br><br>
            Rights holder or brand with a complaint about a listing or an image? Write to
            <b>takedown@duelmarket.local</b> with the card, the listing and what should change. We remove or
            correct it, and tell you what we did.
          </div>
        </div>

        <div class="panel">
          <div class="panel-title">Next phases</div>
          <div style="font-size:13.5px;line-height:1.7;color:var(--text-2)">
            Done — browsing, cart, checkout, accounts, seller listings with photos, orders, ratings,<br>
            notifications, bank transfer and PayPal between buyer and seller<br>
            Next — card payments through Stripe, carrier labels, German interface, collection manager
          </div>
        </div>

        <div style="font-size:11px;color:var(--faint);margin-top:14px;line-height:1.5">
          Card data and images © YGOPRODeck contributors. Built with vanilla SwiftUI-style web tech so it runs on any iPhone today.
        </div>
      </div>
      <div style="height:22px"></div>
    </div>`;
  return { tabs: false, topbar: backBar('Help & about'), body };
}

/* ---------- seller ---------- */

export const sellerDraft = {
  cardId: null,
  condition: 'NM',
  language: 'EN',
  edition: 'Unlimited',
  price: '',
  stock: '1',
  note: '',
  photoFile: null,
};

/* data for the server-mode dashboard */
const sellerState = { listings: null, stats: null, sales: [], loading: false, error: null, at: 0 };
let sellerInFlight = null;

function loadSellerData() {
  if (!api.isServer()) return Promise.resolve();
  if (sellerInFlight) return sellerInFlight; // one request at a time, shared by every caller
  sellerInFlight = (async () => {
    sellerState.loading = true;
    try {
      const mine = await api.myListings();
      sellerState.listings = mine.listings;
      sellerState.stats = mine.stats;
      sellerState.sales = await api.mySales().catch(() => []);
      sellerState.error = null;
    } catch (err) {
      sellerState.error = err.message || 'Could not load your shop.';
      sellerState.listings = sellerState.listings || [];
    } finally {
      sellerState.loading = false;
      sellerState.at = Date.now();
      sellerInFlight = null;
    }
  })();
  return sellerInFlight;
}

export function resetSellerCache() {
  sellerState.listings = null;
  sellerState.stats = null;
  sellerState.sales = [];
  sellerState.at = 0;
}

const STATUS_TEXT = {
  placed: 'Order placed',
  paid: 'Payment confirmed',
  packing: 'Preparing shipment',
  shipped: 'Shipped',
  transit: 'Out for delivery',
  delivered: 'Delivered',
};

export function SellerScreen(route) {
  if (route?.param === 'money') return SellerMoneyScreen();
  if (!api.isServer()) return demoSellerScreen();

  if (!api.currentUser()) {
    return {
      tabs: false,
      topbar: backBar('Seller dashboard'),
      body: `<div class="screen">
        <div class="pad" style="padding-top:8px">
          ${emptyState({
            ic: 'shop',
            title: 'Sign in to sell',
            text: 'Selling needs an account on this DuelMarket server, so buyers can see who they are buying from.',
            action: { href: '#/signin', text: 'Sign in or create account' },
          })}
        </div>
      </div>`,
      after: () => {
        api.refreshUser().then((u) => {
          if (u) requestRender();
        });
      },
    };
  }

  const fresh = Date.now() - sellerState.at < 15000;
  const listings = sellerState.listings || [];
  const stats = sellerState.stats || { active: 0, stock: 0, sold: 0 };
  const sales = sellerState.sales || [];

  const body = `
    <div class="screen">
      <div class="pad" style="padding-top:6px">
        ${note(`Your shop is live on this server as <b>${esc(api.currentUser().shopName || api.currentUser().name)}</b>. Listings you publish are visible to every buyer.`)}
      </div>

      <div class="pad" style="margin-top:12px">
        <div class="row" style="gap:10px">
          ${[
            ['Live listings', stats.active],
            ['Cards in stock', stats.stock],
            [stats.sold === 1 ? 'Card sold' : 'Cards sold', stats.sold],
          ]
            .map(
              ([label, v]) => `<div class="panel" style="flex:1;padding:12px;text-align:center">
                <div style="font-size:17px;font-weight:740;font-variant-numeric:tabular-nums">${v}</div>
                <div style="font-size:10.5px;color:var(--muted);margin-top:2px">${label}</div>
              </div>`
            )
            .join('')}
        </div>
      </div>

      <div class="pad" style="margin-top:14px">
        <button class="btn btn-primary" data-act="new-listing">${icon('plus')} List a card</button>
      </div>

      ${
        sellerState.error
          ? `<div class="pad" style="margin-top:12px"><div class="note gold">${icon('info')}<div>${esc(sellerState.error)}</div></div></div>`
          : ''
      }

      <div class="pad" style="margin-top:18px">
        <div class="sec-title" style="font-size:15px;margin-bottom:10px">Your listings</div>
        ${
          !sellerState.listings && !fresh
            ? `<div class="panel" style="text-align:center;color:var(--muted);font-size:13px">Loading your shop…</div>`
            : listings.length
            ? listings
                .map(
                  (l) => `
              <div class="cart-group">
                <div class="line" style="border:0;padding:0;margin:0">
                  ${
                    l.photo || l.image || getCard(l.cardId)?.thumb
                      ? `<img class="art" src="${escAttr(l.photo || l.image || getCard(l.cardId)?.thumb)}" alt="" loading="lazy">`
                      : '<div class="art"></div>'
                  }
                  <div class="line-body">
                    <div class="line-name">${esc(l.cardName)}</div>
                    <div class="line-meta">${esc(l.conditionLabel)} · ${esc(l.languageLabel)} · ${esc(l.edition)}</div>
                    <div class="line-meta">${esc(l.setCode || l.setName || '')} ${l.status !== 'active' ? '· ' + esc(l.status) : ''}</div>
                    <div class="row between" style="margin-top:8px">
                      <span class="line-price">${eur(l.price)} <span style="color:var(--faint);font-weight:500">· ${l.stock} in stock</span></span>
                      <span class="row" style="gap:4px">
                        <button class="icon-btn ghost" style="width:32px;height:32px" data-act="edit-listing" data-id="${l.id}" aria-label="Edit">${icon('sliders')}</button>
                        <button class="icon-btn ghost" style="width:32px;height:32px;color:var(--bad)" data-act="del-listing" data-id="${l.id}" aria-label="Delete">${icon('trash')}</button>
                      </span>
                    </div>
                  </div>
                </div>
              </div>`
                )
                .join('')
            : `<div class="panel" style="text-align:center;padding:24px 18px">
                 <div style="font-size:14px;font-weight:660">No listings yet</div>
                 <div style="font-size:12.5px;color:var(--muted);margin-top:4px;line-height:1.5">List your first card — it takes about a minute. Buyers see your price, condition, language and photo right away.</div>
               </div>`
        }
      </div>

      <div class="pad" style="margin-top:18px">
        <a class="menu-item" href="#/seller/money" style="border-radius:14px">
          <span class="menu-ico">${icon('bank')}</span>
          <span class="menu-label">Payment &amp; postage
            <span class="menu-sub">Where buyers send the money, and what you charge to post</span>
          </span>
          <span class="menu-chev">${icon('chev')}</span>
        </a>
      </div>

      <div class="pad" style="margin-top:20px">
        <div class="sec-title" style="font-size:15px;margin-bottom:10px">Sales</div>
        ${
          sales.length
            ? sales
                .map(
                  (sale) => `
              <div class="order-card" style="cursor:default">
                <div class="order-top">
                  <div>
                    <div class="order-no">${esc(sale.id)}</div>
                    <div class="order-status" style="margin-top:3px">${esc(sale.card_name)} × ${sale.qty}</div>
                    <div style="font-size:11.5px;color:var(--faint);margin-top:2px">${dateDE(sale.created_at)} · ${eur(sale.price_cents / 100)}</div>
                  </div>
                  ${badge(STATUS_TEXT[sale.status] || sale.status, sale.status === 'delivered' ? 'good' : 'gold')}
                </div>
                ${
                  sale.status === 'placed' && !sale.confirmed_at
                    ? sale.buyer_paid_at
                      ? `<div style="font-size:12px;color:var(--good);margin-top:8px">The buyer says the money is on its way.</div>
                         <button class="btn btn-primary btn-sm" style="width:100%;margin-top:8px" data-act="confirm-sale-payment" data-id="${escAttr(sale.id)}">Confirm payment received</button>`
                      : `<div style="font-size:12px;color:var(--faint);margin-top:8px">Waiting for the buyer to pay ${eur(sale.total_cents / 100)}.</div>`
                    : sale.status !== 'delivered'
                    ? `<button class="btn btn-secondary btn-sm" style="width:100%;margin-top:10px" data-act="sale-status" data-id="${escAttr(sale.id)}" data-status="${escAttr(sale.status)}">Update shipping status</button>`
                    : ''
                }
              </div>`
                )
                .join('')
            : `<div class="panel" style="text-align:center;padding:22px 18px">
                 <div style="font-size:13.5px;color:var(--muted);line-height:1.5">Nothing sold yet. When someone buys one of your cards, the order appears here and you can move it to “shipped”.</div>
               </div>`
        }
      </div>
      <div style="height:22px"></div>
    </div>`;

  return {
    tabs: false,
    topbar: backBar('Seller dashboard'),
    body,
    after: () => {
      if (fresh) return;
      loadSellerData().then(() => {
        if (location.hash.startsWith('#/seller')) requestRender();
      });
    },
  };
}

/** the device-only seller preview used when no server is reachable */
function demoSellerScreen() {
  const listings = store.myListings;
  const totalStock = listings.reduce((sum, l) => sum + (Number(l.stock) || 0), 0);
  const value = listings.reduce((sum, l) => sum + (Number(l.price) || 0) * (Number(l.stock) || 0), 0);

  const body = `
    <div class="screen">
      <div class="pad" style="padding-top:6px">
        ${note('Seller preview. Listings you create are saved on this device and appear on the card page under “Your listing”. Start the DuelMarket server to sell for real.')}
      </div>

      <div class="pad" style="margin-top:12px">
        <div class="row" style="gap:10px">
          ${[
            ['Listings', listings.length],
            ['Cards in stock', totalStock],
            ['List value', eur(value)],
          ]
            .map(
              ([label, v]) => `<div class="panel" style="flex:1;padding:12px;text-align:center">
                <div style="font-size:17px;font-weight:740;font-variant-numeric:tabular-nums">${v}</div>
                <div style="font-size:10.5px;color:var(--muted);margin-top:2px">${label}</div>
              </div>`
            )
            .join('')}
        </div>
      </div>

      <div class="pad" style="margin-top:14px">
        <button class="btn btn-primary" data-act="new-listing">${icon('plus')} List a card</button>
      </div>

      <div class="pad" style="margin-top:18px">
        <div class="sec-title" style="font-size:15px;margin-bottom:10px">Your listings</div>
        ${
          listings.length
            ? listings
                .map((l) => {
                  const card = getCard(l.cardId);
                  return `
              <div class="cart-group">
                <div class="line" style="border:0;padding:0;margin:0">
                  <img class="art" src="${escAttr(card?.thumb || '')}" alt="" loading="lazy">
                  <div class="line-body">
                    <div class="line-name">${esc(card?.name || 'Card')}</div>
                    <div class="line-meta">${esc(l.condition)} · ${esc(l.language)} · ${esc(l.edition)}</div>
                    <div class="line-meta">${esc(l.setName || '')} ${l.setCode ? '· ' + esc(l.setCode) : ''}</div>
                    <div class="row between" style="margin-top:8px">
                      <span class="line-price">${eur(l.price)} <span style="color:var(--faint);font-weight:500">· ${l.stock} in stock</span></span>
                      <span class="row" style="gap:4px">
                        <button class="icon-btn ghost" style="width:32px;height:32px" data-act="edit-listing" data-id="${l.id}" aria-label="Edit">${icon('sliders')}</button>
                        <button class="icon-btn ghost" style="width:32px;height:32px;color:var(--bad)" data-act="del-listing" data-id="${l.id}" aria-label="Delete">${icon('trash')}</button>
                      </span>
                    </div>
                  </div>
                </div>
              </div>`;
                })
                .join('')
            : `<div class="panel" style="text-align:center;padding:24px 18px">
                 <div style="font-size:14px;font-weight:660">No listings yet</div>
                 <div style="font-size:12.5px;color:var(--muted);margin-top:4px;line-height:1.5">List a card to see how the seller side works.</div>
               </div>`
        }
      </div>

      <div class="pad" style="margin-top:18px">
        <div class="sec-title" style="font-size:15px;margin-bottom:10px">Seller settings</div>
        <div class="panel">
          <dl style="margin:0">
            <div class="kv"><dt>Shop name</dt><dd>Your shop (preview)</dd></div>
            <div class="kv"><dt>Payouts</dt><dd style="color:var(--muted)">Needs Stripe (Phase 3)</dd></div>
            <div class="kv"><dt>Shipping labels</dt><dd style="color:var(--muted)">Needs DHL (Phase 3)</dd></div>
          </dl>
        </div>
      </div>
      <div style="height:22px"></div>
    </div>`;

  return { tabs: false, topbar: backBar('Seller dashboard'), body };
}

/** pick the next status for one of your sales */
export function saleStatusSheet(orderId, current) {
  const flow = ['placed', 'paid', 'packing', 'shipped', 'transit', 'delivered'];
  const next = flow.slice(flow.indexOf(current) + 1);
  if (!next.length) {
    toast('This order is already delivered.');
    return;
  }
  sheet({
    title: 'Update shipping status',
    body: `
      <div style="font-size:13.5px;color:var(--muted);line-height:1.5;margin-bottom:12px">Order ${esc(orderId)} is currently <b style="color:var(--text)">${esc(STATUS_TEXT[current] || current)}</b>. Moving it forward notifies the buyer.</div>
      <div class="field">
        <label>Next status</label>
        <select id="sale-status">
          ${next.map((k) => `<option value="${k}">${STATUS_TEXT[k] || k}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label>Tracking number (optional)</label>
        <input id="sale-tracking" placeholder="DHL Sendungsnummer">
        <div class="hint">Buyers see it on their order page as soon as you add it.</div>
      </div>
      <div class="field err" id="sale-err" hidden></div>`,
    foot: `<button class="btn btn-ghost" data-act="close-sheet" style="flex:1">Cancel</button>
           <button class="btn btn-primary" data-act="save-sale-status" data-id="${escAttr(orderId)}" style="flex:2">Update</button>`,
  });
}

export async function saveSaleStatus(orderId) {
  const status = document.querySelector('#sale-status')?.value;
  const tracking = document.querySelector('#sale-tracking')?.value.trim() || null;
  const err = document.querySelector('#sale-err');
  try {
    await api.advanceOrder(orderId, status, tracking);
    closeSheet();
    sellerState.at = 0;
    await loadSellerData();
    toast('Buyer notified');
    requestRender();
    return true;
  } catch (e) {
    if (err) {
      err.hidden = false;
      err.textContent = e.message || 'Could not update the order.';
    }
    return false;
  }
}

export function newListingSheet() {
  sellerDraft.cardId = null;
  sellerDraft.price = '';
  sellerDraft.stock = '1';
  sellerDraft.note = '';
  sellerDraft.condition = 'NM';
  sellerDraft.language = 'EN';

  sheet({
    title: 'List a card',
    body: `
      <div style="padding-top:2px">
        <div class="field">
          <label>Which card are you selling?</label>
          <div id="pick-wrap">
            <div class="search-field">
              ${icon('search')}
              <input id="pick-q" type="search" placeholder="Search card name…" autocomplete="off" autocapitalize="none">
            </div>
            <div id="pick-results" style="margin-top:10px"></div>
          </div>
          <div id="picked" hidden></div>
        </div>

        <div class="field">
          <label>Condition</label>
          <div class="chips" style="padding:0;flex-wrap:wrap" id="cond-chips">
            ${['NM', 'EX', 'GD', 'PL', 'PO']
              .map(
                (k) =>
                  `<button class="chip ${k === 'NM' ? 'on' : ''}" data-act="draft-cond" data-value="${k}">${
                    { NM: 'Near Mint', EX: 'Excellent', GD: 'Good', PL: 'Played', PO: 'Poor' }[k]
                  }</button>`
              )
              .join('')}
          </div>
        </div>

        <div class="field">
          <label>Language</label>
          <div class="chips" style="padding:0;flex-wrap:wrap" id="lang-chips">
            ${['EN', 'DE', 'FR', 'IT', 'JP']
              .map((k) => `<button class="chip ${k === 'EN' ? 'on' : ''}" data-act="draft-lang" data-value="${k}">${k}</button>`)
              .join('')}
          </div>
        </div>

        <div class="field">
          <label>Edition</label>
          <select id="draft-edition">
            <option>Unlimited</option><option>1st Edition</option><option>Limited Edition</option>
          </select>
        </div>

        <div class="field-row">
          <div class="field"><label>Price (EUR)</label><input id="draft-price" inputmode="decimal" placeholder="12,50"></div>
          <div class="field" style="flex:.7"><label>Stock</label><input id="draft-stock" inputmode="numeric" value="1"></div>
        </div>
        <div class="field"><label>Note for buyers (optional)</label><textarea id="draft-note" placeholder="Small scratch on the back, sleeve included…"></textarea></div>
        ${
          api.isServer()
            ? `<div class="field">
                 <label for="draft-photo">Photo of your copy (optional)</label>
                 <input id="draft-photo" type="file" accept="image/jpeg,image/png,image/webp" capture="environment"
                        style="padding:11px 12px;height:auto;font-size:14px">
                 <div class="hint">Shows buyers the actual card they get. JPEG or PNG, up to 6 MB.</div>
                 <div id="draft-photo-preview" style="margin-top:8px"></div>
               </div>`
            : ''
        }
        <div class="field err" id="draft-err" hidden></div>
      </div>`,
    foot: `<button class="btn btn-ghost" data-act="close-sheet" style="flex:1">Cancel</button>
           <button class="btn btn-primary" data-act="save-listing" style="flex:2">Publish listing</button>`,
    onMount(panel) {
      wireCardPicker(panel);
      const input = panel.querySelector('#draft-photo');
      input?.addEventListener('change', () => {
        const file = input.files?.[0];
        const box = panel.querySelector('#draft-photo-preview');
        sellerDraft.photoFile = file || null;
        if (!box) return;
        box.innerHTML = '';
        if (!file) return;
        if (file.size > 6_000_000) {
          box.innerHTML = '<div class="field err">That photo is larger than 6 MB.</div>';
          sellerDraft.photoFile = null;
          return;
        }
        const img = document.createElement('img');
        img.src = URL.createObjectURL(file);
        img.alt = 'Your photo';
        img.style.cssText = 'width:96px;border-radius:8px;border:1px solid var(--line)';
        box.appendChild(img);
      });
    },
  });
}

/** inline card search inside the listing sheet */
function wireCardPicker(panel) {
  const input = panel.querySelector('#pick-q');
  const box = panel.querySelector('#pick-results');
  if (!input || !box) return;

  const grid = (list) => `
    <div class="grid-2" style="padding:0;gap:10px">
      ${list
        .slice(0, 12)
        .map(
          (c) => `<button class="tile" data-act="choose-card" data-id="${c.id}" style="text-align:left">
            <div class="art"><img src="${escAttr(c.thumb)}" alt="" loading="lazy"></div>
            <div class="tile-name" style="font-size:12px">${esc(c.name)}</div>
          </button>`
        )
        .join('')}
    </div>`;

  const show = (list) => {
    box.innerHTML = list.length
      ? grid(list)
      : `<div style="color:var(--muted);font-size:13px;padding:6px 0">No match. Try the English card name.</div>`;
  };

  show(catalog.status === 'ready' ? catalog.cards.slice(0, 6) : []);

  let timer = null;
  input.addEventListener('input', () => {
    const v = input.value.trim().toLowerCase();
    clearTimeout(timer);
    if (!v) {
      show(catalog.cards.slice(0, 6));
      return;
    }
    const local = catalog.cards.filter((c) => c.name.toLowerCase().includes(v));
    show(local.slice(0, 12));
    if (!local.length && v.length >= 3) {
      timer = setTimeout(async () => {
        const remote = await searchRemote(v);
        if (input.value.trim().toLowerCase() === v) show(remote);
      }, 400);
    }
  });
}

export async function saveListingFromSheet(root) {
  const err = root.querySelector('#draft-err');
  const fail = (m) => {
    if (err) {
      err.hidden = false;
      err.textContent = m;
    }
    return false;
  };
  if (!sellerDraft.cardId) return fail('Pick a card first.');
  const priceRaw = root.querySelector('#draft-price').value;
  const price = Number(String(priceRaw).replace(',', '.'));
  if (!price || price <= 0) return fail('Enter a price above 0.');
  const stockRaw = Number(root.querySelector('#draft-stock').value);
  if (!stockRaw || stockRaw < 1) return fail('Stock must be at least 1.');

  const card = getCard(sellerDraft.cardId);
  const set = card?.sets?.[0];
  const edition = root.querySelector('#draft-edition').value;
  const note = root.querySelector('#draft-note').value.trim();

  if (api.isServer()) {
    try {
      let photo = null;
      if (sellerDraft.photoFile) photo = await api.uploadPhoto(sellerDraft.photoFile);
      await api.createListing({
        cardId: sellerDraft.cardId,
        cardName: card?.name || 'Card',
        cardImage: card?.thumb || card?.img || null,
        setName: set?.n || '',
        setCode: set?.c || '',
        rarity: set?.r || '',
        condition: sellerDraft.condition,
        language: sellerDraft.language,
        edition,
        price,
        stock: Math.min(99, stockRaw),
        note,
        photo,
      });
      closeSheet();
      sellerState.at = 0;
      await loadSellerData();
      forgetCardListings(sellerDraft.cardId);
      toast('Listing is live for buyers');
      requestRender();
      return true;
    } catch (e) {
      return fail(e.message || 'Could not publish that listing.');
    }
  }

  addListing({
    cardId: sellerDraft.cardId,
    condition: sellerDraft.condition,
    language: sellerDraft.language,
    edition,
    price: Math.round(price * 100) / 100,
    stock: Math.min(99, stockRaw),
    note,
    setName: set?.n || '',
    setCode: set?.c || '',
    rarity: set?.r || 'Common',
  });
  closeSheet();
  toast('Listing published to your preview shop');
  return true;
}

/** server ids look like srv-12, local ones like mine-abc */
export async function updateListingAny(root, offerId) {
  const price = Number(String(root.querySelector('#el-price').value).replace(',', '.'));
  const stock = Number(root.querySelector('#el-stock').value) || 0;
  const condition = root.querySelector('#el-cond').value;
  if (!price || price <= 0) {
    toast('Enter a price above 0', { warn: true });
    return false;
  }

  if (api.isServer() && String(offerId).startsWith('srv-')) {
    try {
      await api.updateListing(Number(String(offerId).slice(4)), { price, stock, condition });
      closeSheet();
      sellerState.at = 0;
      await loadSellerData();
      forgetAllCardListings();
      toast('Listing updated');
      requestRender();
      return true;
    } catch (e) {
      toast(e.message || 'Could not update the listing', { warn: true });
      return false;
    }
  }

  updateListing(offerId, { price: Math.round(price * 100) / 100, stock, condition });
  closeSheet();
  toast('Listing updated');
  return true;
}

export async function deleteListingAny(offerId) {
  if (api.isServer() && String(offerId).startsWith('srv-')) {
    try {
      await api.deleteListing(Number(String(offerId).slice(4)));
      sellerState.at = 0;
      await loadSellerData();
      forgetAllCardListings();
      toast('Listing deleted', { warn: true });
      requestRender();
      return true;
    } catch (e) {
      toast(e.message || 'Could not delete the listing', { warn: true });
      return false;
    }
  }
  removeListing(offerId);
  toast('Listing deleted', { warn: true });
  return true;
}

export function editListingSheet(id) {
  const l = store.myListings.find((x) => x.id === id);
  if (!l) return;
  sheet({
    title: 'Edit listing',
    body: `
      <div style="padding-top:4px">
        <div class="field"><label>Price (EUR)</label><input id="el-price" inputmode="decimal" value="${String(l.price).replace('.', ',')}"></div>
        <div class="field"><label>Stock</label><input id="el-stock" inputmode="numeric" value="${l.stock}"></div>
        <div class="field"><label>Condition</label>
          <select id="el-cond">${['NM', 'EX', 'GD', 'PL', 'PO']
            .map((k) => `<option value="${k}" ${l.condition === k ? 'selected' : ''}>${k}</option>`)
            .join('')}</select>
        </div>
      </div>`,
    foot: `<button class="btn btn-ghost" data-act="close-sheet" style="flex:1">Cancel</button>
           <button class="btn btn-primary" data-act="update-listing" data-id="${id}" style="flex:2">Save</button>`,
  });
}

/* ---------- helpers the router uses to drive checkout state ---------- */

export function setCheckoutField(key, value) {
  checkoutState[key] = value;
  checkoutState.error = '';
}
