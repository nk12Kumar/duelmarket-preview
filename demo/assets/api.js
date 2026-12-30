/* DuelMarket — API client
   The app runs in two modes:
     demo   — no server reachable: everything on this device (GitHub Pages build)
     server — /api/health answers: real accounts, real listings, real orders

   Every call falls back to demo mode if the server disappears mid-session, so a
   dropped connection never leaves the UI in a broken half-state.
*/

const state = {
  mode: 'demo',
  user: null,
  error: null,
};

export const api = state;

export const isServer = () => state.mode === 'server';
export const currentUser = () => state.user;

async function call(path, { method = 'GET', body, raw, contentType, timeout = 12000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(path, {
      method,
      credentials: 'include',
      signal: controller.signal,
      headers: raw ? { 'content-type': contentType } : body ? { 'content-type': 'application/json' } : {},
      body: raw ? body : body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }
    if (!res.ok) {
      const err = new Error(data?.error || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

/** Is a DuelMarket server serving this page? */
export async function detect() {
  try {
    const h = await call('/api/health', { timeout: 4000 });
    if (h?.ok && h.mode === 'server') {
      state.mode = 'server';
      await refreshUser();
      return true;
    }
  } catch {
    /* no server: stay in demo mode */
  }
  state.mode = 'demo';
  state.user = null;
  return false;
}

export async function refreshUser(attempt = 0) {
  if (state.mode !== 'server') return null;
  try {
    const { user } = await call('/api/auth/me', { timeout: 10000 });
    state.user = user;
    return state.user;
  } catch (err) {
    if (err.status === 401) {
      state.user = null;
      return null;
    }
    // network wobble while the shop is loading: try once more before giving up
    if (attempt < 1) return refreshUser(attempt + 1);
    return state.user;
  }
}

export async function register({ name, email, password }) {
  const { user } = await call('/api/auth/register', { method: 'POST', body: { name, email, password } });
  state.user = user;
  return user;
}

export async function login({ email, password }) {
  const { user } = await call('/api/auth/login', { method: 'POST', body: { email, password } });
  state.user = user;
  return user;
}

export async function logout() {
  try {
    await call('/api/auth/logout', { method: 'POST' });
  } finally {
    state.user = null;
  }
}

export async function resetRequest(email) {
  return call('/api/auth/reset-request', { method: 'POST', body: { email } });
}

export async function resetPassword(token, password) {
  return call('/api/auth/reset', { method: 'POST', body: { token, password } });
}

export async function saveShop(shopName, shopCity) {
  const { user } = await call('/api/me/shop', { method: 'POST', body: { shopName, shopCity } });
  state.user = user;
  return user;
}

/* ---------- listings ---------- */

export async function listingsForCard(cardId) {
  const { listings } = await call(`/api/cards/${encodeURIComponent(cardId)}/listings`, { timeout: 8000 });
  return listings;
}

export async function myListings() {
  return call('/api/listings/mine');
}

export async function createListing(payload) {
  const { listing } = await call('/api/listings', { method: 'POST', body: payload });
  return listing;
}

export async function updateListing(serverId, patch) {
  const { listing } = await call(`/api/listings/${serverId}`, { method: 'PATCH', body: patch });
  return listing;
}

export async function deleteListing(serverId) {
  return call(`/api/listings/${serverId}`, { method: 'DELETE' });
}

export async function uploadPhoto(file) {
  const type = file.type === 'image/png' ? 'image/png' : file.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
  const buf = await file.arrayBuffer();
  const { url } = await call('/api/uploads', {
    method: 'POST',
    body: buf,
    raw: true,
    contentType: type,
    timeout: 30000,
  });
  return url;
}

/* ---------- wishlist ---------- */

export async function myWishlist() {
  const { cardIds } = await call('/api/wishlist');
  return cardIds;
}

export async function wishlistAdd(cardId) {
  const { cardIds } = await call('/api/wishlist', { method: 'POST', body: { cardId: Number(cardId) } });
  return cardIds;
}

export async function wishlistRemove(cardId) {
  const { cardIds } = await call(`/api/wishlist/${Number(cardId)}`, { method: 'DELETE' });
  return cardIds;
}

/* ---------- saved addresses ---------- */

export async function myAddresses() {
  const { addresses } = await call('/api/addresses');
  return addresses;
}

export async function createAddress(address) {
  const { addresses } = await call('/api/addresses', { method: 'POST', body: address });
  return addresses;
}

export async function updateAddress(id, address) {
  const { addresses } = await call(`/api/addresses/${id}`, { method: 'PATCH', body: address });
  return addresses;
}

export async function deleteAddress(id) {
  const { addresses } = await call(`/api/addresses/${id}`, { method: 'DELETE' });
  return addresses;
}

/* ---------- notifications ---------- */

export async function myNotifications() {
  return call('/api/notifications');
}

export async function markNotificationsRead(id = null) {
  return call('/api/notifications/read', { method: 'POST', body: id ? { id } : {} });
}

/* ---------- seller money + shipping ---------- */

export async function sellerPayMethods(sellerId) {
  return call(`/api/sellers/${sellerId}/pay-methods`);
}

export async function sellerShipping(sellerId) {
  const { options } = await call(`/api/sellers/${sellerId}/shipping`);
  return options;
}

export async function myPaymentDetails() {
  const { payment } = await call('/api/seller/payment');
  return payment;
}

export async function savePaymentDetails(details) {
  return call('/api/seller/payment', { method: 'PUT', body: details });
}

export async function myShippingOptions() {
  const { options } = await call('/api/seller/shipping');
  return options;
}

export async function addShippingOption(option) {
  const { options } = await call('/api/seller/shipping', { method: 'POST', body: option });
  return options;
}

export async function editShippingOption(id, patch) {
  const { options } = await call(`/api/seller/shipping/${id}`, { method: 'PATCH', body: patch });
  return options;
}

export async function removeShippingOption(id) {
  const { options } = await call(`/api/seller/shipping/${id}`, { method: 'DELETE' });
  return options;
}

/* ---------- payment lifecycle ---------- */

export async function markOrderPaid(orderId, reference) {
  const { order } = await call(`/api/orders/${orderId}/paid`, { method: 'POST', body: { reference } });
  return order;
}

export async function confirmOrderPayment(orderId) {
  const { order } = await call(`/api/orders/${orderId}/confirm-payment`, { method: 'POST', body: {} });
  return order;
}

export async function confirmOrderArrived(orderId) {
  const { order } = await call(`/api/orders/${orderId}/arrived`, { method: 'POST', body: {} });
  return order;
}

/* ---------- reviews ---------- */

export async function createReview({ orderId, rating, text }) {
  return call('/api/reviews', { method: 'POST', body: { orderId, rating, text } });
}

export async function sellerReviews(sellerId) {
  return call(`/api/reviews/seller/${sellerId}`);
}

/* ---------- cart on the account ---------- */

export async function myCart() {
  const { items } = await call('/api/cart');
  return items;
}

export async function cartAdd(listingId, qty) {
  const { items } = await call('/api/cart', { method: 'POST', body: { listingId, qty } });
  return items;
}

export async function cartSet(listingId, qty) {
  const { items } = await call(`/api/cart/${listingId}`, { method: 'PATCH', body: { qty } });
  return items;
}

export async function cartRemove(listingId) {
  const { items } = await call(`/api/cart/${listingId}`, { method: 'DELETE' });
  return items;
}

/* ---------- orders ---------- */

/* shipping is a map of { sellerId: shippingOptionId } — each seller posts their own parcel */
export async function createOrder({ items, address, shipping, paymentId }) {
  const { order } = await call('/api/orders', { method: 'POST', body: { items, address, shipping, paymentId } });
  return order;
}

export async function myOrders() {
  const { orders } = await call('/api/orders');
  return orders;
}

export async function getOrder(id) {
  const { order } = await call(`/api/orders/${encodeURIComponent(id)}`);
  return order;
}

export async function advanceOrder(id, status, tracking) {
  const { order } = await call(`/api/orders/${encodeURIComponent(id)}/status`, {
    method: 'POST',
    body: { status, tracking },
  });
  return order;
}

export async function mySales() {
  const { sales } = await call('/api/sales');
  return sales;
}
