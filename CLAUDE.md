# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

《大爱仙尊》(Daai Xianzun) is a pure frontend Roguelike deck-building game inspired by the novel 《蛊真人》. It's a web-based card crawler with a data-driven architecture that separates game logic from UI rendering.

**Tech Stack:** React 18 + TypeScript + Zustand + Vite

## Commands

### Windows PowerShell Requirement
All npm commands must be wrapped with `cmd /c "..."` due to PowerShell script execution restrictions.

```bash
# Install dependencies
cmd /c "npm install"

# Development server (http://localhost:5173)
cmd /c "npm run dev"

# Type check + production build
cmd /c "npm run build"

# Preview build output
cmd /c "npm run preview"
```

### Testing

Tests are custom assertion scripts (not vitest) that exit with code 1 on failure.

```bash
# Run single test file
npx tsx src/game/combat.test.ts
npx tsx src/data/config.test.ts

# Run all logic tests
npx tsx src/game/combat.test.ts && npx tsx src/game/map.test.ts && npx tsx src/game/flow.test.ts && npx tsx src/game/relics.test.ts && npx tsx src/data/config.test.ts
```

**Critical:** Run `npx tsx src/data/config.test.ts` after any changes to card/relic data structures or `csv.ts`. This test validates:
- `playCondition` encoding/decoding between engine objects and CSV text
- CSV round-trip integrity for `effects`/`upgrade`/`playCondition`
- All card/relic fields are covered by `CARD_FIELDS`/`RELIC_FIELDS` (ensures config tool can edit them)

## Architecture

The codebase follows a **data-driven, logic-UI separation** pattern:

```
Config Data → Pure Logic Engine → Zustand State → Scene Components
```

### 1. Data Configuration Layer (`src/data/`)

**No React dependencies.** Consumed by logic layer.

- **`cards.ts`:** `CARD_DEFS` registry (card definitions by `defId`). Includes `school`, `cost`, `effects`, `upgrade`, `isImmortal`. Derives `REWARD_POOL` (common cards) and `IMMORTAL_POOL` (unique legendary cards).
- **`enemies.ts`:** `ENEMY_DEFS` with `maxHp` ranges and cyclic `intents`. `isBoss`/`isElite` affect difficulty/rewards.
- **`relics.ts`:** `RELIC_DEFS` (passive bonuses). Triggers: `combatStart`/`turnStart`/`passive`. School-specific relics have fields like `schoolEnergyDiscount`/`schoolDamageOnPlay`/`schoolAttackBonus`/`schoolDefendBonus`/`schoolBlockOnCombo`.
- **`events.ts`:** `EVENT_DEFS` for random encounters with branching outcomes.
- **`settings.ts`:** Global config singleton `SETTINGS` (starting deck/relics, cards drawn per turn). Overridden at runtime by config tool or `settings.csv`.

**Adding Content:** Add configs here first. Logic layer automatically consumes them without needing combat/map code changes.

### 2. Pure Logic Engine (`src/game/`)

**No React dependencies. Fully testable.**

- **`types.ts`:** All domain types (`Card`, `Enemy`, `Relic`, `GameEvent`, `MapNode`, `GameMap`, `Player`, `School`, `EffectType`, etc.).
- **`combat.ts`:** Turn-based combat engine (core module). Exports `CombatState` and functions: `startCombat`, `playCard`, `endTurn`, `drawCards`, `instantiateCard`, `applyUpgrade`, `makeEnemy`, `chapterScale`.
  
  **Key Mechanics:**
  - **Combo System:** Cards of the same school played consecutively in a turn trigger `comboType`/`comboValue` bonuses. `comboSchool` resets at `endTurn`.
  - **Difficulty Scaling:** `chapterScale`/`chapterHpScale` increase enemy damage (~18%/chapter) and HP (~12%/chapter).
  - **Damage Variance:** `rollDamage` applies ±15% randomness. Poison decrements each turn.
  - **Draw Count:** Starting hand and per-turn draw read from `SETTINGS.drawPerTurn` (configurable).
  - **Mutation Pattern:** Functions mutate `CombatState` **in-place** (not immutable). Caller must trigger re-render with `set({...})`.

- **`map.ts`:** `generateMap(chapter)` generates branching tower map (`GameMap` with `rows: MapNode[][]`). First row has 1 combat node, last row has 1 boss, middle rows weighted random by `TYPE_WEIGHTS`.

### 3. Global State (`src/store/gameStore.ts`)

**Zustand store.** The **only bridge** between UI and logic.

Holds: `scene`, `map`, `player`, `combat`, `currentNode`, `rewardCards`, `rewardRelic`, `immortalTaken`, `relicsTaken`, etc.

**Key Actions:** `startGame`, `selectNode`, `playHandCard`, `endCombatTurn`, `chooseReward`, `resolveEvent`, `buyCard`, `buyRelic`, `restHeal`, `restUpgrade`, `leaveNode`, `nextChapter`, `restart`.

- Combat actions are thin wrappers: call `combat.ts` pure functions, sync `player.hp/block`, dispatch rewards/results when `combat.over`.
- **Uniqueness Constraints:** `immortalTaken`/`relicsTaken` arrays enforce one-per-game for legendary cards/relics.
- Internal helpers: `finishCombat`, `pickRewardCards`, `cardRankPrice`, `advanceAfterNode`.

### 4. UI Layer

- **`src/App.tsx`:** Routes to scene components based on `scene` value (`'title'|'map'|'battle'|'reward'|'event'|'shop'|'rest'|'result'`). Always renders `InkBackground` and `BgmToggle`.
- **`src/scenes/`:** Self-contained page components. Each reads from `useGame` hook and calls store actions. Examples:
  - `BattleScene`: Renders hand, enemy intents, energy, block, "End Turn" button.
  - `MapScene`: Renders branching tower with clickable nodes (determined by `currentNode.next`).
  - `RewardScene`: Pick 1 of 3 card rewards.
- **`src/components/`:** Stateless presentational components (`Card`, `PlayerPortrait`, `EnemyPortrait`, `CollectionPanel`, `RelicCard`, `InkBackground`, `BgmToggle`).

### 5. Visual Config Tool (Critical for Data Editing)

**Location:** `src/scenes/ConfigScene.tsx` + `ConfigEditors.tsx`

Visual editor for cards/relics/settings with "Apply" (runtime only) and "Export CSV" (writes to `public/data/`).

**Three Tabs:**
- **Cards (蛊虫):** Left sidebar with school-based directory + search. Right panel shows vertical card editor.
- **Relics (至宝):** Table-based editing (one row per relic).
- **Settings (设置):** Edit starting deck (dropdown + add/remove), starting relics (dropdown + add/remove), cards drawn per turn (number input).

**Tab Rendering:** Uses **triple nested ternary**: `tab === 'card' ? (card layout) : tab === 'relic' ? (relic table) : null`. Settings panel separately rendered with `{tab === 'settings' && (...)}`. When modifying `Tab` union type or adding tabs, update both rendering branches to prevent content bleed.

**Data Encoding:** `src/data/csv.ts`
- `CARD_FIELDS`/`RELIC_FIELDS`: Field metadata (determines which input controls the tool renders).
- `encodeEffects`/`encodeUpgrade`/`encodePlayCondition`: Serialize nested structures to text strings. Corresponding `decode*` functions parse them back.

**Adaptation Rule:** When adding/removing/renaming fields in `cards.ts`/`relics.ts`/`types.ts`:
1. Update `CARD_FIELDS`/`RELIC_FIELDS` in `csv.ts`.
2. Handle display in `ConfigScene`'s `basicKeys`/`renderControl` (e.g., object fields like `playCondition` need special rendering, not bare `String()`).
3. **Run** `npx tsx src/data/config.test.ts` to regression test.

**Config Tool UI Testing:** After modifying `ConfigScene.tsx` or `config.css`:
1. Start dev server and manually switch through all three tabs.
2. Verify: ①Each tab's content is independent (no bleed). ②Directory search/jump/scroll-spy highlighting works. ③Card editor fields render correctly (`playCondition` shouldn't show `[object Object]`). ④Settings tab dropdowns are complete (cardOptions/relicOptions pulled from `CARD_DEFS`/`RELIC_DEFS`).

## CSV Data Write Flow (Critical)

Runtime game **only reads** `public/data/*.csv` via `loadConfigFromFiles` (fetches CSVs and **overwrites** built-in defs). Changes to `src/data/cards.ts`/`relics.ts` **do not auto-reflect** in running instances.

**Correct Workflow:**
1. Add/modify definitions in `src/data/cards.ts` (or `relics.ts`/`settings.ts`) as default values.
2. Add/modify corresponding row in `public/data/cards.csv` (or `relics.csv`/`settings.csv`). **Field count must exactly match header column count** (`cards.csv` currently has 19 columns, order per `CARD_FIELDS`). Missing fields cause left-shift — symptom: description shows upgrade encoding, `upgrade` parses as `undefined`.
3. **Encoding Format:**
   - `effects`: `;` separates multiple effects, `|` separates `key=value` within one effect. First field is type (e.g., `bleed|value=4|target=enemy`).
   - `upgrade`: ` ## ` (spaces around `##`) separates subfields like `effects:`/`desc:`/`cost:` (e.g., `effects:bleed|value=6|target=enemy ## desc:流血 6`).
   - Descriptions with English commas need entire field wrapped in double quotes. Full-width commas `，` are not delimiters.
4. **Safest Method:** Use config tool GUI to edit, then click "Export CSV" to auto-generate aligned rows. Or write one-off tsx/Node script that reads file, replaces entire line as string, writes back.
5. **Always run** `npx tsx src/data/config.test.ts` after changes (validates CSV round-trip for `playCondition`/`upgrade`/`effects`, ensures all fields covered by `CARD_FIELDS`/`RELIC_FIELDS`).
6. Start/hard-refresh browser (fetch uses `cache:'no-store'` to ensure fresh pull; dev mode uses `?raw` for HMR).

**Pitfalls:**
- Don't use `replace_in_file` to directly edit CSVs with Chinese/CRLF — invisible chars or line breaks cause exact-match failures. Use Node script to read file, detect encoding (usually UTF-8, beware GBK garbling Chinese), replace entire line string, write back, preserve original line breaks.
- Before committing, use temp `parseCsv`+`rowToCardDef` script to compare parsed result of modified row vs. known-good row (e.g., poison card `du_gu`). Confirm same field count for `desc`/`effects`/`upgrade` to avoid column misalignment.

## Data Flow Mental Model (for Debugging)

1. Player clicks node in `MapScene` → `selectNode` marks visited, routes to scene by `node.type` (`battle/elite/boss` call `startCombat` to create `combat`).
2. Combat: `playHandCard`/`endCombatTurn` call `combat.ts`, mutate `combat` in-place, sync `player.hp`. On end → `finishCombat` → `scene='reward'`.
3. After reward/event/shop/rest → `advanceAfterNode`: player dead → `result(lose)`, boss → `result(win)` (then `nextChapter` generates new chapter map), else return to `map` to climb higher.

## Key Constraints

- **No Image Assets (Design Preference):** Art uses CSS text icons + color schemes to distinguish regions/schools. Keep it lightweight. Static resources centralized in `public/`:
  - `public/audio/` — sound effects
  - `public/backgrounds/` — background images (duiyi/wuzu)
  - `public/cards/` — card face images
  - `public/portraits/` — character portraits
  - `public/data/` — runtime config files (cards.csv, relics.csv, settings.csv)
  - Reference via static paths: `/cards/`, `/portraits/`, `/backgrounds/`, `/audio/`.

- **Environment:** Windows + PowerShell disables npm scripts; all `npm`/`npx` commands wrapped in `cmd /c "..."`. Tests use `npx tsx` to run TS directly (no vitest config overhead).

- **Type Checking:** `tsconfig` enables `strict`, but `noUnusedLocals`/`noUnusedParameters` off. `src/**/*.test.ts` excluded from build.

- **Design Docs:** 
  - `docs/plans/游戏数值及机制.md` — numerical values and mechanics overview (source of truth for card/relic/enemy/event balance).
  - `docs/plans/力道体系_设计方案.md` — power system design.
  - These must stay consistent with actual implementation in `src/data/*.ts`.
