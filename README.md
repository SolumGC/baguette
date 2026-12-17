# Baguté

A mobile-first web app prototype for investor demos: find baguettes on a map, beat them in battle to claim them, slice a photographed baguette into guided cuts, and unlock premium doughs. Everything is client-side with mocked data; there is no backend, auth or real payment.

Mockups are in `mockup/`, the spec in `docs/design.md`, developer notes in `docs/implementation-notes.md`.

## Quickstart

```sh
npm ci
npm run dev        # http://localhost:5173, open at phone width (about 390x844)
```

Other commands:

- `npm test` runs the Vitest suite, including the cross-feature smoke test `src/smoke.test.tsx`.
- `npm run lint`, `npm run build`
- `npm run demo` builds and serves the production bundle on port 4173 (`--host`, so a phone on the same Wi-Fi can open it). Note: the camera input generally needs HTTPS on a phone; "Choose photo" and the sample baguette work over plain HTTP.

State (basket, XP, premium, last claim code) is kept in `localStorage`. Clear site data to start over.

## Demo script (5 flows, about 5 minutes)

1. **Hunt**: the map shows breads around central London. Rare breads have a gold ring. Tap the Rustic Sourdough pin, then "Start route" to see the dotted route. "Demo: place me near it" or "I'm here, Battle!" skips the walk.
2. **Battle**: you fight as Le Baguette. Pick moves (Crust Slam, Yeast Rise, Crumb Shower, Butter Shield). You must win to claim the bread; a loss gives "Try again".
3. **Victory**: you get XP, a BGT-XXXX QR code with a 15 minute countdown, and the bread joins your Basket. "Demo: mark as claimed at counter" redeems it (one loaf per code).
4. **Slice**: from Victory ("Got it home? Slice it") or the Slice tab, tap "Use sample baguette" (or take or choose a photo). Set the number of slices with +/-; dashed guides show each cut, "Cut 3 here" is highlighted, and you tap through "Cut N done, next".
5. **Basket and Premium**: Basket shows owned breads with Crusty/Long/Soft filters. Locked premium doughs show an upsell. "Go Premium" opens the Premium page; "Start Premium (demo)" toggles premium on and the locked breads open up on the map, in battle and in the Basket. "Load demo basket" at the bottom of Basket fills it with the six mockup breads.

## Known limits

- Premium is a toggle: no payment, no accounts.
- The QR claim is mocked: the code is generated and expires locally; no bakery system verifies it.
- Spawns are fixed mock locations around central London. A GPS fix more than 50 km away, or denied location, falls back to London.
- Loaf detection was tested on synthetic images and the bundled sample only, not on real phone photos. If detection fails, drag the end handles manually.
- Trading is a non-functional stub; the friend offer is mock data.
- The basket counter reads "N of 14" (catalogue size), not the mockup's 120.
- Tab icons are emoji, not the line icons in the mockups.
- Not checked on a real phone, Safari or Android; the visual pass was headless Chrome at 390x844 only.
