# Project brief

**De Seventeen Brew Haven (D17)** is a café and restaurant on USM Avenue, Poblacion, Kabacan, North Cotabato, PH. Many customers are university students, often on phones and mobile data.
Goals: (1) a genuinely useful customer site (menu, prices, location, hours, contact) and (2) a flagship creative-development portfolio piece (3D, scroll-driven, cinematic motion).

## Facts and status
| Fact | Value | Status |
|---|---|---|
| Name | De Seventeen Brew Haven / D17 | promo material |
| Mark | "17" + "DONA'S" lid tag + "de seventeen" + "BREW HAVEN" | seal + cup print |
| Facebook | https://www.facebook.com/donasfoodstuffs | given by user. **Ask:** how does "Dona's / Dona's Foodstuffs" relate to D17? Which name do we show? |
| Address | USM Avenue, Poblacion, Kabacan, North Cotabato | FB page (per starter brief) |
| Services | Dine-in, delivery, pickup | FB page |
| Hours | Mon–Sat 10 AM–9 PM (Sunday closed is inferred) | printed menu cover (2026-12-18) + flyer |
| Established | 2023 | printed menu cover + promo material |
| Menu | 28 categories, 186 items (`data/menu.draft.json`) | hi-res printed menu, 11 pages (`references/menu/`, 2026-12-18), checked line by line. Egg Brûlée prices are not on it (still placeholders). Red "pin" meaning unexplained; two items marked "NEW!" |
| Phone | 0950 507 5602 | printed menu cover |
| Instagram | @de._seventeen | printed menu cover |
| Payment | GCash (InstaPay QR) | printed menu cover |
| Interior photos | 31 night shots (`references/interior/`, 2026-12-18) | user. Some show customers' faces: do not publish those without consent |
| Order channel / map pin | — | **missing** |

Do not invent: prices, history, testimonials, bestseller or "most loved" claims, promos.

## Scope (initial)
In scope: static site, featured products, interactive product discovery, full searchable menu, story (only with owner-supplied facts), gallery, visit/directions, contact links.
Out of scope: accounts, checkout, payments, payment QR codes, admin dashboard, CMS (revisit when the owner needs to edit prices).

## Two audiences, both first-class
1. **Explorers** get the cinematic brand experience.
2. **Customers** want the menu, prices, location and hours in two taps or fewer, with no animation gate. A persistent "Menu" link and a standalone `/menu` page give them that.

## Placeholders (user decision 2026-12-17)
The owner's answers aren't in yet, so the user approved **fabricated placeholders** for development: `data/business.json` (`placeholderFields`) and Egg Brûlée prices (₱140 / 150 / 145, items flagged `placeholder` in `data/menu.draft.json`). Rules: the site shows a visible "preview data" marker while placeholders exist. Deploy is blocked until every placeholder is replaced with owner-confirmed values.
