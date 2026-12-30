# DuelMarket — public preview

A marketplace for **physical Yu-Gi-Oh! cards**, built for the German market (EUR, German addresses,
DHL options): real card data, real market prices per printing, seller offers with condition and
language, cart, checkout and parcel tracking.

**▶ Open the preview: https://nk12kumar.github.io/duelmarket-preview/**
**▶ Open the app: https://nk12kumar.github.io/duelmarket-preview/demo/**

---

## Screens

| | |
| --- | --- |
| ![Home](shots/01-home.png) | ![Explore](shots/02-explore.png) |
| **Home** — featured carousel, card types, price rails | **Explore** — filterable two-column grid |
| ![Filters](shots/10-filters.png) | ![Search](shots/09-search.png) |
| **Filters** — type, attribute, condition, rarity, set, price | **Search** — the whole card database |
| ![Card page](shots/03-card.png) | ![Wishlist](shots/11-wishlist.png) |
| **Card page** — effect text, printings, seller offers | **Wishlist** — saved cards with cheapest copy |
| ![Cart](shots/04-cart.png) | ![Checkout](shots/05-checkout.png) |
| **Cart** — grouped per seller, free from €50 | **Checkout** — address, shipping, payment, review |
| ![Tracking](shots/06-order.png) | ![Orders](shots/13-orders.png) |
| **Tracking** — real events, tracking number, ETA | **Orders** — history with progress |
| ![Profile](shots/12-profile.png) | ![Seller](shots/07-seller.png) |
| **Profile** — account, addresses, settings | **Seller** — listings, stock, sales |
| ![Notifications](shots/14-notifications.png) | **Notifications** — "a seller shipped your order", "someone bought your card". Stored on the account, with an email copy written to the server's outbox. |
| ![Pay the seller](shots/18-pay-seller.png) | **Paying** — after checkout the buyer sees the seller's IBAN (or PayPal address), the exact amount and the order number as the reference. "I have paid" starts the confirmation; the seller confirms when the money lands, then sends the cards. |

| ![Review sheet](shots/16-review-sheet.png) | **Reviews** — after delivery the buyer rates the seller; the average shows on every offer as stars and a count. |

| ![List a card](shots/08-list-a-card.png) | **Selling in about a minute** — pick a card from the database, photograph your own copy, set condition, language, edition, price and stock. Against a server the listing goes live for every buyer; in this public demo it appears on the card page for you. |

---

## What it does

**Buying**
- Search the whole card database, not just what is in stock.
- Filter by card type, attribute, rarity, set, condition and price; four sort orders.
- Card page with the official effect text, card facts, every printing with its set code and Cardmarket
  reference price, and every seller offer (condition, edition, language, rarity, stock, rating).
- Wishlist, cart grouped per seller, quantity steppers capped at real stock, free shipping from €50.
- Checkout in four steps with validation and an order review; totals computed by the server.
- Payment by bank transfer or PayPal straight to the seller: IBAN/address, reference number, "I have
  paid", seller confirmation, then dispatch. Sellers set their own bank details and postage rates.
- Order tracking through six statuses with the seller's real timestamps and a tracking number.

**Selling**
- Pick a card from the database, upload a photo of your own copy, set price, condition, language,
  edition and stock.
- Edit, pause or delete listings; stock that cannot be oversold.
- Sales list with one-tap status updates; the buyer is notified with the tracking number.

**Accounts**
- Email + password (scrypt hashed, httpOnly session cookie), single-use password reset.
- Saved addresses with German postcode validation — the address you check out with is stored on the account.
- Wishlist, cart and saved addresses that follow the account: fill a cart on your phone, finish it on the laptop.
- Seller ratings from real delivered orders, displayed on every offer with review count and sales.
- Notifications for every order and status change, with an email copy written to the server's outbox.

---

## Conditions, explained

| Condition | Meaning | Price vs market |
| --- | --- | --- |
| **Near Mint** (NM) | Looks pack-fresh | 100 % |
| **Excellent** (EX) | Very light edge wear | ≈ 86 % |
| **Good** (GD) | Visible surface wear | ≈ 72 % |
| **Played** (PL) | Marked edges, playable in sleeve | ≈ 55 % |
| **Poor** (PO) | Creases, heavy wear | ≈ 40 % |

---

## What is real and what is simulated

**Real:** card names, effect text, types, attributes, ATK/DEF, archetypes, images, sets, set codes,
rarities and Cardmarket reference prices per printing — live from
[YGOPRODeck](https://ygoprodeck.com/api-guide/). All cart maths, shipping rules and stock limits.

**Simulated in this public demo:** the seller offers, the account (it lives in your browser) and the
tracking timer. No money moves: the app shows where to send it, but nothing is collected by DuelMarket —
buyers pay sellers directly, exactly like Cardmarket.

**Not built yet:** card payments (Stripe), carrier labels, German legal pages, German interface
language.

---

## Status

| Phase | Content | Status |
| --- | --- | --- |
| 1 | Buyer app: browse, search, card pages, wishlist, cart, checkout, tracking | done |
| 2 | Accounts, real seller listings with photos, server-priced orders, stock control | done |
| 3 | Stripe payments, DHL labels, push notifications | next |
| 4 | Camera card scanning, collection manager, price alerts, native iOS build | planned |

## How it runs

- **Public demo** — static, no server: the flow works end to end with simulated offers and payment.
- **With the server** — one command starts a zero-dependency Node server (SQLite database, no npm
  packages) that owns accounts, listings, orders and notifications. The app detects it and switches mode.

## What this repository is

The public preview only: the landing page, screenshots, and the built client so the demo runs.
The server code, tests, documentation and development history are **not** here — the source is
private for now.

## Legal

Yu-Gi-Oh! is a trademark of Konami. Card data and images belong to their respective owners and are
used for reference. Independent concept project, not affiliated with or endorsed by Konami. A
commercial launch needs a licence agreement and the usual German marketplace obligations (Impressum,
Datenschutzerklärung, Widerrufsbelehrung).
