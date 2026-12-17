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

- `src/pages/BasketPage.tsx` + `src/features/basket/` (BreadCard, basket.css): cream page, "N of 14 breads found", type chips (aria-pressed), grid of owned breads, mocked Trade button (shows "coming soon" note) and friend-offer banner (static, shown when Bloomer is owned), "Load demo basket" button (`seedDemoBasket`). Owned premium breads render locked when `isBreadLocked`; free users also see a "Premium doughs" upsell section of unowned premium breads. Locked cards link to `/premium`.
- `src/pages/PremiumPage.tsx` + `src/features/premium/premium.css`: £3.99/mo, benefits list, "Start Premium" (calls `setPremium(true)`), cancel when on, plus an explicit "Toggle premium (demo)" row, and list of locked premium breads while free. No payment code.
- Tests: `src/pages/BasketPage.test.tsx`. Assumptions: the Basket header counts owned breads out of `TOTAL_BREADS` (14), not 120; filters apply to the upsell section too.
