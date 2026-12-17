# Implementation notes

Each developer adds to their own section (heading with their name). Record deviations, assumptions and decisions here.

## 1 Scaffold, shell, domain, store (Aisha)

Module layout (other developers: add files, avoid editing these beyond your seam):
- `src/main.tsx` HashRouter + CSS imports (`leaflet/dist/leaflet.css`, `styles/theme.css`, `styles/app.css`). `src/App.tsx` holds the routes and `components/TabBar.tsx`.
- Routes/stub pages (replace the stub body only): `/` `pages/HuntPage.tsx`, `/battle` `BattlePage`, `/slice` `SlicePage`, `/basket` `BasketPage`, `/victory` `VictoryPage`, `/premium` `PremiumPage`. Each is a default export with `data-testid="<name>-page"`.
- `src/domain/types.ts`: `Bread`, `Move`, `Bakery`, `Victory`, `ActiveBattle`, `BreadType`, `Rarity`, `MoveKind`. Put new pure logic in `src/domain/` (battle.ts, loafDetect.ts, slicing.ts).
- `src/data/breads.ts`: `BREADS` (14, 6 premium), `BREAD_BY_ID`, `getBread(id)`, `STARTER_BREAD_ID` ('le-baguette'), `TOTAL_BREADS`. `src/data/moves.ts`: `MOVES`. `src/data/spawns.ts`: `SPAWNS` (9, incl. 2 premium), `DEFAULT_CENTRE`.
- `src/store/useGameStore.ts` (re-exported from `src/store`): Zustand + persist (`bagute-store`). State: `basket` (bread ids, starts with Le Baguette), `xp`, `level` (1 + floor(xp/100)), `isPremium`, `activeBattle {spawnId, breadId}`, `lastVictory {code, breadId, xp, expiresAt, redeemed}`, `selectedSpawnId`. Actions: `addToBasket` (idempotent), `addXp`, `setPremium`, `selectSpawn`, `startBattle`, `endBattle`, `recordVictory(breadId, xp, now?)` (adds bread+XP, issues BGT-XXXX code with 15 min expiry, clears activeBattle), `redeemVictory`, `reset`. In tests call `useGameStore.getState().reset()` in `beforeEach`.
- Theme: CSS variables in `src/styles/theme.css` (--navy, --amber, --cream, --hp-green, --hp-red, rarity colours). Shared classes `.btn`, `.btn--dark`, `.btn--ghost`, `.page` in `app.css`. Add feature CSS in your own file imported from your page.
- Tests: Vitest + jsdom, setup in `src/test/setup.ts`, globals enabled. All dependencies (leaflet, qrcode, testing-library) are already installed; do not edit package.json unless essential.

Assumptions: tab icons are emoji (swap for SVG if desired); `TOTAL_BREADS` is the catalogue size (14) rather than the mockup's 120; moves carry display text in `description` matching the battle mockup.
