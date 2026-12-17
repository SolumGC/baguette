# Implementation notes

Each developer adds to their own section (heading with their name). Record deviations, assumptions and decisions here.

## 1 Scaffold, shell, domain, store (Aisha)

Module layout (other developers: add files, avoid editing these beyond your seam):
- `src/main.tsx` HashRouter + CSS imports (`leaflet/dist/leaflet.css`, `styles/theme.css`, `styles/app.css`). `src/App.tsx` holds the routes and `components/TabBar.tsx`.
- Routes/stub pages (replace the stub body only): `/` `pages/HuntPage.tsx`, `/battle` `BattlePage`, `/slice` `SlicePage`, `/basket` `BasketPage`, `/victory` `VictoryPage`, `/premium` `PremiumPage`. Each is a default export with `data-testid="<name>-page"`.
- `src/domain/types.ts`: `Bread`, `Move`, `Bakery`, `Victory`, `ActiveBattle`, `BreadType`, `Rarity`, `MoveKind`. Put new pure logic in `src/domain/` (battle.ts, loafDetect.ts, slicing.ts).
- `src/data/breads.ts`: `BREADS` (14, 6 premium), `BREAD_BY_ID`, `getBread(id)`, `STARTER_BREAD_ID` ('le-baguette'), `TOTAL_BREADS`. `src/data/moves.ts`: `MOVES`. `src/data/spawns.ts`: `SPAWNS` (9, incl. 3 premium), `DEFAULT_CENTRE`.
- `src/store/useGameStore.ts` (re-exported from `src/store`): Zustand + persist (`bagute-store`). State: `basket` (bread ids, starts with Le Baguette), `xp`, `level` (1 + floor(xp/100)), `isPremium`, `activeBattle {spawnId, breadId}`, `lastVictory {code, breadId, xp, expiresAt, redeemed}`, `selectedSpawnId`. Persisted: basket, xp, isPremium, lastVictory only (`level` is derived from xp on rehydrate; `activeBattle`/`selectedSpawnId` are session-only). Actions: `addToBasket` (idempotent), `addXp`, `setPremium`, `selectSpawn`, `startBattle`, `endBattle`, `recordVictory(breadId, xp, now?)` (adds bread+XP, issues BGT-XXXX code with 15 min expiry, clears activeBattle), `redeemVictory`, `seedDemoBasket()` (adds the six mockup breads; for the Basket item's "Load demo basket"), `reset`. In tests call `useGameStore.getState().reset()` in `beforeEach`.
- Theme: CSS variables in `src/styles/theme.css` (--navy, --amber, --cream, --hp-green, --hp-red, rarity colours). Shared classes `.btn`, `.btn--dark`, `.btn--ghost`, `.page` in `app.css`. Add feature CSS in your own file imported from your page.
- Tests: Vitest + jsdom, setup in `src/test/setup.ts`, globals enabled. All dependencies (leaflet, qrcode, testing-library) are already installed; do not edit package.json unless essential.

Assumptions: tab icons are emoji (swap for SVG if desired); `TOTAL_BREADS` is the catalogue size (14) rather than the mockup's 120; moves carry display text in `description` matching the battle mockup.

Premium: use `isBreadLocked(bread, isPremium)` from `src/domain/premium.ts` everywhere. The store does not enforce it: `recordVictory`/`addToBasket` accept premium breads, so callers must gate. `recordVictory` is one atomic set and takes optional `rand` for tests; "one loaf per code" is enforced by `redeemed`, not code uniqueness.
Catalogue: breads of the same type share movesets, except Le Baguette (Crust Slam, Yeast Rise, Crumb Shower, Butter Shield, as in battle.jpeg). No spawn holds Le Baguette (it is the player's fighter); Battle may use it as a fallback opponent. Move.power: attack damage, boost stages, or guard turns.
Styling: the app shell is navy; Basket (cream) and Hunt pages must override the background in their own page CSS.

## 5 Basket + Premium tier (Giulia)

- Basket and Premium live in `src/pages/{Basket,Premium}Page.tsx` and `src/features/{basket,premium}/`. Basket always links to `/premium` ("Manage" when premium); the friend offer is data in `features/basket/friendOffer.ts`. Owned premium breads render locked while free; locked cards link to `/premium`.
- Premium has one demo-labelled control: "Start Premium (demo)" / "Cancel Premium (demo)" toggling `isPremium`.
- Assumptions: header counts owned breads out of `TOTAL_BREADS` (14), not 120; type filters also filter the upsell section.
## 4 Hunt map (Femi)

- `src/pages/HuntPage.tsx` composes the page; `src/features/hunt/`: `geo.ts` (pure: haversine, miles, walking minutes at 80 m/min, dog-leg `routePoints`, `pointNear`, `isNear` at 50 m), `spawnView.ts` (spawn + bread + locked/rare/distance), `useUserLocation.ts`, `HuntMap.tsx` (the only Leaflet code), `hunt.css`.
- Selection uses the store's `selectedSpawnId`; with none set the nearest unlocked spawn is shown. "I'm here, Battle!" (after Start route, or when within 50 m) calls `selectSpawn(id)` then `navigate('/battle')`; it does not call `startBattle`, Battle should do that from `selectedSpawnId`.
- Locked premium spawns show a lock pin, "PREMIUM BREAD" and a link to `/premium`; no route can be started.
- Test hook: mock `../features/hunt/HuntMap` (see `src/pages/HuntPage.test.tsx`); the demo "Demo: place me near it" button moves the user 20 m from the selected bread.

Deliberate demo shortcut: once Start route is tapped, the button becomes "I'm here, Battle!" straight away (no walking needed); the "Demo: place me near it" button gives the same result without a route. Contract with Battle: Hunt only calls `selectSpawn` and navigates; Battle starts the battle from `selectedSpawnId` and must cope with it being null.

Assumptions: the "N breads" pill shows the player's owned-bread count (`basket.length`), as in the mockups. A manual demo position is never overwritten by a late GPS fix. A real GPS fix more than 50 km from London is ignored (spawns are London-only), as is a denied one: the default centre is used. Distances are shown in miles as in the mockup. "Rare" label shows for Rare and Legendary.

## 3 Battle engine + UI + Victory/QR (Esperanza)

- Engine `src/domain/battle.ts` (pure, `rng` injectable, default `Math.random`): `createBattle(player, enemy)`, `playTurn(state, moveIndex, rng)` (player moves first, then enemy AI reply; returns new state, finished states are frozen), `chooseEnemyMove`, `computeDamage`, `typeEffectiveness`, `xpForVictory` (10 x enemy level, so Lv12 = +120 XP), `pickFighter`. State: `{player, enemy, turn, status: 'ongoing'|'won'|'lost', log: string[]}`; fighters carry `hp`, `atkStage`, `guardTurns`.
- Rules (assumptions): types are cyclic, Crusty > Soft > Long > Crusty (x1.5 / x0.5), using the move's `type` or else the attacker's type. Damage = power x (1 + 0.5 x atkStage) x effectiveness x guard (0.5) x random spread 0.9-1.1. Boost adds `power` stages (cap 6). Guard sets `guardTurns`; see the guard rule below. Log text: "Le Baguette used Crust Slam. It's super crumbly! (-N HP)".
- UI in `src/features/battle/` (BattleArena, FighterCard, BreadSprite, helpers, battle.css, victory.css). `BattlePage` resolves the spawn from `activeBattle.spawnId ?? selectedSpawnId` (Hunt just needs to call `selectSpawn(id)` and navigate to `/battle`; the page calls `startBattle` itself). Player fighter is the highest-level owned, unlocked bread. Locked premium enemy shows an upsell to `/premium`. No selection: empty state with link to Hunt and a "Quick battle (demo)" button (spawn `s1`).
- Wins are recorded the instant the final blow lands (`recordVictory` + `markSpawnClaimed`), so leaving never loses the loaf, XP or code; "Show my claim code" just navigates to `/victory`. Beating a spawn marks it claimed (persisted `claimedSpawnIds`, shared store edit) and it cannot be fought again ("Already claimed" screen). Quick battle (demo) bypasses that gate, but a bread already in the Basket issues no second code or XP. A new win overwrites an unredeemed earlier code. Losing records nothing ("Try again" / "Back to the hunt"). `activeBattle` is only a pointer to the spawn (arena state is local, not resumable); `selectedSpawnId` wins over it. Guard rule: each attack or aoe aimed at a guarded fighter uses up one guard turn (aoe still ignores the halving), for both sides.
- Victory reads `lastVictory`: QR (SVG data URL of the BGT code via `qrcode`), live mm:ss countdown, "Code expired" dims the QR, "Demo: mark as claimed at counter" calls `redeemVictory` (one loaf per code). Without a victory it shows an empty state.

## 2 Slice (Dmitri)

- Pure: `src/domain/slicing.ts` (clamp 2-30, cut positions cm/px, `cutLines` perpendicular to the long axis, thickness, `slicesForThickness`, `lunchIdea`) and `src/domain/loafDetect.ts` (`detectLoaf(PixelData)`; no canvas needed, tests use `src/test/synthLoaf.ts`).
- Detection: two segmentations compete, border-colour difference (planar background fit absorbs lighting gradients, Otsu threshold) and baked-bread hue; each is opened, largest blob taken, PCA long axis; most loaf-shaped (fill x elongation x area) wins. Returns `clipped` if an end touches the frame edge, null if nothing loaf-shaped.
- UI: `src/pages/SlicePage.tsx`, `src/features/slice/` (`SliceOverlay` SVG guides + draggable end handles, `imageData` downscales to 360px for analysis, `settings` persisted under localStorage `bagute-slice-settings`). Sample: `public/sample-baguette.svg` ("Use sample baguette" button).
- Failure or off-frame: handles shown with an explanatory tip; the user drags the ends and cuts follow. Dragging a detected loaf switches the pill to the manual wording.
- Assumptions: end crust is per end, in cm; "Target thickness" mode rounds to the nearest whole slice count (thickness shown as approx); loaf length cm applies to the handle span; the Slice page does not touch the store (no shared changes).
- Review round 1: tab bar hidden on `/slice` (App.tsx `useLocation`; slice.jpeg has none, the X leaves). Layout: stage, slices stepper + stats, collapsed "Adjust" (mode, length, crust, thickness, photo sources), sticky Back/Next bar; tapping the photo advances; finish card offers Slice another / Back to Basket. Handles have 44px+ hit targets and arrow-key nudging; only handles capture touch. Number fields keep draft text and clamp on blur. Progress resets only when the slice count changes. `clipped` also fires on blob pixels touching the frame edge.
- Limits: no manual width handle (width from detection, 40% of height when manual); not tested on real camera photos.

## 6 Integration polish, smoke test, README (Aisha)

- Drove the real app (`npm run dev`, then the `npm run build` + `vite preview` bundle) in headless Chrome at 390x844 through Hunt, Battle, Victory, Slice, Basket and Premium. No console or page errors on the production bundle.
- Fixed: Battle's status chips ("+2 atk", "guard") used the global class `.chip`, which collided with Basket's filter-chip style (the later-loaded CSS broke the fighter card layout). Renamed to `.fighter-card__chip` in `FighterCard.tsx` and `battle.css` (Esperanza's files, real bug). Added `public/favicon.svg` and the link in `index.html` to stop the favicon 404.
- Added `src/smoke.test.tsx` (full `App`, mocks only the Leaflet map and image loading): Hunt to Battle win to Victory code to Basket; premium locked then unlocked; Slice with sample gives 9 then 8 cuts. Math.random is fixed at 0.5 so the battle is deterministic.
- `npm run demo` and `README.md` added. Class names are global CSS: prefix feature classes with the feature name.
