# Baguté — design spec (prototype)

Mobile-first web app (PWA-style, runs in a phone-width browser) for investor demos. Mockups: `mockup/hunt.jpeg`, `battle.jpeg`, `victory.jpeg`, `slice.jpeg`, `basket.jpeg`. **Match them visually** (dark navy #1a1a2e-ish panels, amber #f5b342 accent, cream basket page, bottom tab bar Hunt / Battle / Slice / Basket). Everything is client-side with mocked data; no backend.

## Stack (fixed)
Vite + React 18 + TypeScript, React Router (hash router), Vitest + Testing Library, ESLint, Leaflet (OSM tiles) for the map, `qrcode` npm pkg for QR. State: a small Zustand store persisted to localStorage. Commands: `npm run lint`, `npm test`, `npm run build`, `npm run dev`.

## Shared domain (src/domain)
- `Bread`: id, name, type (`Crusty|Long|Soft`), rarity (`Common|Rare|Legendary`), level, maxHp, moves[4], weightG, premium: boolean. Catalogue in `src/data/breads.ts` (≥12 breads incl. Rustic Sourdough, Le Baguette, Bloomer, Ficelle, Cottage Loaf, Bap, Cornish Split; ≥5 `premium: true` e.g. Sourdough Starter Reserve, Brioche Doré, Pain de Campagne Noir, Ciabatta Gran Riserva, Seeded Rye).
- `Move`: name, kind (`attack|boost|guard|aoe`), power, description (see battle mockup: Crust Slam 40 pwr, Yeast Rise +2 atk, Crumb Shower hits all, Butter Shield guard 2 turns).
- `Bakery`/spawn: id, breadId, lat, lng, partnerBakery name. ~8 mock spawns around a default centre (London, 51.5074,-0.1278) used when geolocation is denied.
- Store (`src/store`): basket (owned bread ids, XP, level), `isPremium`, `activeBattle`, `lastVictory` (code, expiry), selected spawn. Actions: `addToBasket`, `setPremium`, etc.

## Features
1. **Hunt (map)** — Leaflet map, user dot, bread markers (rare ones ringed gold with a label), bottom card for the selected bread ("WILD BREAD SPOTTED", name, Lv, partner bakery, distance, walking minutes) with *Start route* (draws dotted route line to the marker; mock straight/dog-leg line is fine) and an info button; "N breads" counter pill. Premium breads show a lock until Premium is on. Tapping *Start route* then, when near / via a demo "I'm here — Battle!" button, starts the battle.
2. **Battle** — turn-based, vs the spotted bread, player uses "Le Baguette" (or best owned). Pure engine in `src/domain/battle.ts` (deterministic with injectable RNG): types, HP, 4 moves, enemy AI picks a move, boost/guard/aoe effects, battle log text ("Le Baguette used Crust Slam. It's super crumbly!"), win/lose. UI per mockup. You **must beat the bread before you can claim it**.
3. **Victory** — "You beat the …!" screen with +XP, a QR code (BGT-XXXX code, 15 minute countdown, one loaf per code), bread added to Basket, buttons "Got it home? Slice it" and "Back to the hunt". Losing returns to the hunt with a retry option; no code is issued without a win.
4. **Slice** — user takes/uploads a photo of a baguette (`<input type=file accept=image/* capture=environment>`), app detects the loaf (pure image-analysis function over ImageData in `src/domain/loafDetect.ts`: segment the loaf from background, find its bounding box / long axis), asks for real length (default 30 cm), N slices with −/+ stepper (2–30), and overlays N−1 evenly spaced dashed cut guides over the photo, highlighting the current cut ("Cut 3 here"), showing thickness (length/N), progress ("2 of 9 cuts"), and a lunch idea by N. Pure maths in `src/domain/slicing.ts` (cut positions in px and cm, thickness, with an optional end-crust allowance). Provide a bundled sample baguette photo/SVG-rendered image so the feature is testable without a camera.
5. **Basket** — grid of owned breads with type filter chips (All/Crusty/Long/Soft), "N of M breads found", rarity colours, Trade button + friend-offer banner (mocked, non-functional OK).
6. **Premium tier** — "Baguté Premium" page/sheet reachable from Basket and locked premium breads: price (£3.99/mo, mocked checkout — no real payment, a clear "demo" button toggles `isPremium`), benefits list. Premium unlocks premium doughs on map, in battles and in the basket; free users see them locked with an upsell.

## Non-goals
Real payments, auth, backend, real bakery partners, real trading.
