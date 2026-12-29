# DuelMarket — public preview

A marketplace for physical **Yu-Gi-Oh! cards**, built for the German market (prices in EUR):
real card data, real market prices per printing, seller offers with condition and language, cart,
checkout and parcel tracking.

**Open the preview → https://nk12kumar.github.io/duelmarket-preview/**

That page is the product tour; the working app lives at
**[/demo/](https://nk12kumar.github.io/duelmarket-preview/demo/)** and installs to an iPhone home screen
via Safari → Share → Add to Home Screen.

## What this repository is

A public preview only: the landing page, screenshots, and the built client so the demo runs.
There is no server code, no test suite and no development history here — the source stays private
for now.

## What is real and what is simulated

- **Real:** card names, effect text, types, attributes, ATK/DEF, archetypes, images, sets, set codes,
  rarities and Cardmarket reference prices per printing — live from [YGOPRODeck](https://ygoprodeck.com/api-guide/).
- **Simulated in this public demo:** seller offers, payment (nothing is charged), delivery tracking,
  and the account, which is stored in your browser.
- **Not built yet:** card payments, carrier labels, reviews, German legal pages.

## Status

| Phase | Content | Status |
| --- | --- | --- |
| 1 | Buyer app: browse, search, card pages, wishlist, cart, checkout, tracking | done |
| 2 | Accounts, real seller listings with photos, server-priced orders, stock control | done |
| 3 | Stripe payments, DHL labels, reviews, push notifications | next |
| 4 | Camera card scanning, collection manager, price alerts, native iOS build | planned |

## Legal

Yu-Gi-Oh! is a trademark of Konami. Card data and images belong to their respective owners and are
used for reference. This is an independent concept project, not affiliated with or endorsed by Konami.
A commercial launch requires a licence agreement and the usual German marketplace obligations
(Impressum, Datenschutzerklärung, Widerrufsbelehrung).
