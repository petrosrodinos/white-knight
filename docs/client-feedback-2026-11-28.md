# Client feedback — 2026-11-28

What the client asked for, checked against the code as it is now (`main` @ `189da38`).
Each item has: what they said, how it works today, what to change and where. Open questions were decided in §0.

> **Stage = Mission.** The client says "Stage N"; the code calls it `mN` (`app/src/content/ids.ts`).
> Current order: m01 Open Field · m02 Commander Duel · m03 Quest to Cordova · m04 Wizard Tower · m05 Shadows ·
> m06 Voyage Home · m07 Training Grounds · m08 Sacred Herb · m09 Hippogryph Flight · m10 Breaking the Curse ·
> m11 Return Home (flight) · m12 Mercenary Battle (open field) · m13 Emperor's Champion · m14 The White Knight (escort) · m15 Final Battle.

**Priority the client set:** gameplay first. They said appearance changes can wait until gameplay is settled ("τα Appearances κλάιν for now").

---

## Implementation status (2026-11-28)

Everything below has been implemented (uncommitted). Changes from the decisions table:

- **D5:** `emperor-knight` stays the **Emperor Knight** with its original 60,000-point unlock. **Charlemagne is a separate new fighter** (`charlemagne`, unlocked after m15). That gives 18: 14 existing + Charlemagne, Leo, Bulgar Prince, Byzantine General.
- **D9:** a stage always starts with its full story pool (`5 + story stages before it`), so "retry with the same lives" happens automatically. Lives are not carried over; each stage's pool is replenished.
- **D10:** in duels, only losing the **deciding (final) round** costs a life and restarts that round at full health. Earlier rounds that end on HP thresholds work as before.
- **D15:** Stage 6 is now **entirely at sea on the ship's deck** (pirate boarders, enemy ships, waves, storms, cannon fire), then the shore duel. A steerable boat that scrolls like the flight stages was **not** built; it would need a new ship mount and controls.
- Portrait **prompts** were updated (female White Knight and Bronze Knight, green Deer Paladin, 4 new fighters), but the images were **not generated**, because that uses the paid OpenAI API. Missing portraits show the painted fallback. Run `cd tools/generate-images && npm run generate -- --only "portraits/white-knight,portraits/bronze-knight,portraits/deer-paladin,portraits/charlemagne,portraits/emperor-leo,portraits/bulgar-prince,portraits/byzantine-general" --force`.
- Before deploying, apply the DB migration `api/prisma/migrations/20261128120000_game_modes` (`npm run migrate:prod` / `migrate:staging`).

## 0. Decisions on the open questions

The client's requests had some contradictions and gaps. You told me to decide them myself; these are my calls. The sections below follow them.

| # | Question | Decision | Why |
|---|---|---|---|
| D1 | Stage 1 enemies: Arab-looking, or Black Knight with red and green? | **Black Knight's host, red and green** (the later, more specific note). **No Arab look in any battle.** The Saracen skins stay in the code but no battle uses them. | The later note is the more detailed one. The client also asked for the Stage 12 enemies to be "not Arab-like", so dropping that look everywhere is the least risky choice. |
| D2 | "Stage 11 with an army" | Means **Stage 12**. In Stage 12 you play as **Green Chestnut** (replaces the grey Rogue Paladin), with an orange army vs a purple army. | Stage 11 has no army. Making Green Chestnut the player keeps the story going after he stars in Stage 11. |
| D3 | Orange/Yellow Paladin: from the start, or after Stage 7? | **From the start** (with White Knight and Green Chestnut, 4 starters). | That was the explicit "starting four" list. The Stage 7 line was a group label. |
| D4 | Stage 7 is optional; when do the other Paladins unlock? | Red, Blue and Deer unlock when **Stage 6 is completed**, the same moment Stage 7 opens. | Players who skip Training Grounds still get them. |
| D5 | Roster total 16 vs 18 | **18 = 12 current fighters without the Saracens + 4 new + 2 Saracens kept as late unlocks.** The Saracens unlock after Stage 15 together with Charlemagne. `emperor-knight` becomes **Emperor Charlemagne**: same slot, renamed, new unlock. Emperor Leo is a separate new fighter. | This reaches the client's number 18 without throwing away existing art. |
| D6 | Byzantine General "(+2)" | **+2 damage**: the strongest bonus on the roster. It balances out because he unlocks late. | Same notation as the "+1" on the Emperors. |
| D7 | "4 fighters unlocked at start" (the code only starts with White Knight) | Implement the 4 starters from D3. Add a migration that gives them to existing accounts. | The client is probably on an admin account, but the target is clear either way. |
| D8 | Stage 10 "3rd wave boss fight" | Add **swapping with a partner (E) in the Bewitched Ally fight**. The partner is **Green Chestnut**. The Witch fight keeps Bronze Knight. | The Bewitched Ally *is* Bronze Knight, so he can't also be your partner in that fight. |
| D9 | Story Mode, 0 lives | **Restart the stage with the lives you entered it with.** No reset to Stage 1. | The point of the change is accessibility, so losing a whole campaign would go against it. |
| D10 | Lives in duels and open field | **Duel:** losing a round costs 1 life and that round restarts at full HP. **Open field:** your commander falling costs 1 life and respawns at your line. You lose when lives reach 0. | It's the same rule as quests, so players learn one system. |
| D11 | Difficulty | **Remove the selector.** Lock combat to the `knight` values, make the difficulty score multiplier 1.0, and keep the field in DTOs as optional/ignored for older clients. | The client explicitly said it isn't needed. |
| D12 | Unlimited Mode: when does it open? | **From the start**, all 15 stages, 3 lives each, separate leaderboard. | The client said "all stages open". |
| D13 | Size of "+1" / "+2" damage | **+1 = ×1.15 damage, +2 = ×1.30.** Emperor Leo's +1 applies only when mounted. | Noticeable without breaking duels. Tune in playtest. |
| D14 | Female White Knight and Bronze Knight: story pronouns | **Rewrite the story text to she/her.** | Otherwise the text contradicts what's on screen. |
| D15 | Stage 6 format | **Mixed:** sail out (scrolling, like the flight stages) → boarding fight on deck in the storm → sail to the coast → duel on the shore. | The client wants a sea voyage but liked the on-deck fighting, so keep both. |
| D16 | Swap key | **E** everywhere (it already tags in Stage 10). Remappable action `tag`. | Q is the squad order key in open field. |

---

## 1. Connection / device problems (players can't get in) — 🔴 investigate first

**Client said:** People who have tried, or are trying, to play report "device connection" problems, and not only on mobile or small screens. Is it a server issue? Does it only work on our PCs?

**How it works today**
- Device check: `app/src/hooks/use-device-support.ts`. Gameplay is blocked (`unsupported`) when:
  - **WebGL2 is unavailable** (`hasWebGL2()`). Older iPhones/Macs, some corporate PCs, and browsers with hardware acceleration off all fail this.
  - The viewport is smaller than **568×320**.
  - Small portrait screens (width < 900) get the "rotate device" screen.
- API: `app/src/api/client.ts`. Calls go to `VITE_API_URL` or `/api` (Vercel rewrite) with `credentials: 'include'` and httpOnly cookies, `sameSite: 'lax'` (`api/src/shared/config/cookies/index.ts`). CORS: `api/src/shared/config/cors/index.ts`.

**Confirmed symptom (from the client):** on phones and small screens, opening the game shows a **message screen** instead of the game. It isn't a server problem. The game's own device check blocks these devices.

**Root cause (from reading the code; I haven't reproduced it on a phone)**
- `evaluateDeviceSupport` requires the **short side ≥ 320 px** using `window.innerWidth/innerHeight`.
- On a phone held **landscape** (which the game asks for), the browser's address bar and tab bar take vertical space. Typical `innerHeight`: iPhone SE ≈ 270–290, iPhone 12–15 ≈ 320–340 with the toolbar, Android Chrome ≈ 290–330. Many phones fall **below 320**, get `reasons: ['viewport']`, and `RequireDeviceSupport` (`routes/guards.tsx:39`) shows **"This device cannot take the field"** (`pages/unsupported/index.tsx`).
- Portrait passes (it shows the "rotate" notice), but **after rotating, the phone fails the check**. That's why it "only works on our PCs".
- A second, smaller cause: older iOS (before 15) has no WebGL2 → `reasons: ['webgl2']`.

**Fix**
- [ ] `app/src/hooks/use-device-support.ts`: lower `MIN_GAME_VIEWPORT` to about **480×260**, and check against the larger of `window.innerHeight` and `screen` size in landscape on touch devices, because the toolbar collapses when the page scrolls or goes fullscreen.
- [ ] Never hard-block touch devices on viewport size. If the screen is small, **let them play** and show a dismissible "small screen — best in fullscreen" hint instead of the block screen. Only WebGL2 should hard-block.
- [ ] Add a **Fullscreen button** on the play page for touch devices (`document.documentElement.requestFullscreen()` + `screen.orientation.lock('landscape')` where supported, with try/catch because iOS Safari doesn't support `lock`). This also gives more room to the HUD and touch controls.
- [ ] `app/index.html` viewport meta: add `viewport-fit=cover` and handle the notch with `env(safe-area-inset-*)` in the HUD and touch controls.
- [ ] Check the HUD and touch-controls layout at 568×270 (`pages/play/components/game-hud.tsx`, `touch-controls.tsx`) so the smaller minimum doesn't produce overlapping UI.
- [ ] Update `use-device-support.test.ts` and `app/e2e/responsive.spec.ts` (add iPhone SE / iPhone 14 / Pixel landscape cases with toolbar heights).
- [ ] WebGL2 message: keep it, but word it plainly ("Update iOS to 15+ / enable hardware acceleration").

**Other checks if problems remain after the fix**
- [ ] Read the **telemetry / client-error logs** (`api/src/modules/telemetry`) and the API request logs for failed requests from real users.
- [ ] **WebGL2:** try Safari on an older iOS, and Chrome with hardware acceleration off. If this is the cause, consider a clearer message ("enable hardware acceleration") or a WebGL1 fallback.
- [ ] **Cookies / CORS:** if the API is on another domain than the app, `sameSite: 'lax'` cookies are **not sent** cross-site, and Safari's ITP blocks third-party cookies. Login then works on our machines (same-origin dev proxy) but fails for users. Check the production `VITE_API_URL` and the Vercel rewrite, and make sure prod calls are same-origin through `/api`.
- [ ] Check that the production CORS allow-list contains the real production domain(s), including `www.` and non-`www.`.
- [ ] Check for an expired or invalid SSL certificate, or an API that is down or cold-starting (`/health`). The `coolify` MCP auth also failed in this session, so check the deployment itself.
- [ ] Is the minimum viewport too strict? 568×320 is fine, but check browsers where the UI bars shrink the viewport.
- [ ] Test on BrowserStack or a few real phones: iOS Safari, Android Chrome, Firefox desktop, Edge.

---

## 2. Lives: Story Mode vs Unlimited Mode — 🔴 core gameplay

**Client said:** Drop the difficulty levels (the new score "vibe" is already good). To make the game easier:
- **Story / Campaign Mode:** start with **5 lives** (instead of 3). Each stage you clear gives **+1 life**, and lives **carry over**. Example: clear Open Field → 6, clear the Jousting Duel → 7, then start the big Quest with 7.
- **Unlimited Mode:** all stages are open. You play each one solo for **score / best time**, always with **3 lives**, and you get no +1 per stage.

**How it works today**
- `app/src/core/combat/combat-config.ts:171`: `LIVES = { quest: 3, openField: 1, duel: 1 }`. Lives reset for every mission and are never carried over.
- Engines set lives in `quest-engine.ts:52`, `open-field-engine.ts:55` and `engine-base.ts:26`. A lost duel or battle sets lives to 0.
- Difficulty: `DIFFICULTY` in `combat-config.ts` (squire / knight / champion). Selected in `ui/settings-panel.tsx`, passed in `pages/play/index.tsx:140`, and used as a score multiplier on the API (`api/src/modules/score/config/scoring.config.ts:45`).
- Unlocks are strictly linear (`api/src/modules/progress/utils/unlock.utils.ts`, `app/src/features/progress/utils/progress.utils.ts`). Only ADMIN users get `withAllUnlocked`.
- Score: `lives: { pointsPerLife: 200, maxCounted: 3 }` and validation `maxLives: 9` (`scoring.config.ts`, `score.utils.ts:124`).

**To do**
- [ ] Add a **game mode** concept: `story | unlimited`. Choose it from the menu (`pages/menu`, `pages/campaign`). Pass it to `createEngine` and to the `mission-start` / `mission-result` DTOs.
- [ ] **Story Mode lives pool:**
  - [ ] Store `campaignLives` in the save (API progress + `core/save/local-save.ts` with a save migration in `save-migrations.utils.ts`). Start at 5.
  - [ ] Engines take `startLives` from the config instead of `LIVES.*`. Duels: losing a round costs a life and the round restarts at full HP. Open field: the commander respawns at your line (D10).
  - [ ] On victory: `campaignLives = livesRemaining + 1`. Check this on the **server** so a client can't send any number.
  - [ ] On defeat at 0 lives: restart the stage with the lives you entered it with (store `livesAtStageStart`) (D9).
  - [ ] HUD: `pages/play/components/game-hud.tsx` `Lives` shows shield icons. Check it still fits with 7+ lives (switch to "×7" with `ui/hud.tsx`).
  - [ ] Briefing and results screens: show "You enter with N lives" and "+1 life".
- [ ] **Unlimited Mode:**
  - [ ] All 15 stages playable from the start (D12).
  - [ ] 3 lives per stage, no carry-over. Leaderboard for score and best time per stage (leaderboard module already exists).
  - [ ] Separate leaderboards for Story and Unlimited, because the lives bonus differs (D12).
- [ ] **Score config:** raise `maxLives` validation (5 + 14 stages ≈ 19+) and revisit `lives.maxCounted` so Story Mode carry-over doesn't inflate scores.
- [ ] **Difficulty:** remove or hide the selector. Lock it to one balance (probably `knight`) and remove the score multiplier, or set it to 1. Update the tests (`score.utils.spec.ts`, `duel-rounds.test.ts`, `missions.test.ts`).
- [ ] Update `Product_Specification.md` and `docs/contracts.md` to describe the new modes.

---

## 3. Stage 6 "Voyage Home" as a real sea voyage — 🟠 gameplay

**Client said:** Shouldn't the return journey be a **boat sailing across the sea**, like Stage 9 where you fly through the sky? They like the current template (fighting on deck, pirates and so on), but since there are already storms and enemy ships, the whole stage should take place on the ship.

**How it works today** (`app/src/missions/configs.ts` → `m06`)
- 3 ground slides + a duel: **Tower Coast** (sand, on foot) → **Open Sea** (`ground: 'wood'` deck, `ships` + `storms` + `wave` gusts) → **European Coast** (sand, on foot) → duel against the Blue Paladin on the shore.
- Enemy ships are a hazard (`core/sim/hazards.ts:116`) drawn with `public/assets/models/ship.glb` (`render/scene/world-props.tsx`).
- Enemy types used: `ship-archer`, `infantry`. There is no `pirate` type.

**To do**
- [ ] Format options (both build on what exists):
  - **A. "Sail" slides, like flight:** a new slide kind (or a `mount: 'ship'` variant of `flight`). The player's ship scrolls across the sea, steering up and down to dodge rocks, storms and cannon fire, as in m09.
  - **B. Everything on deck:** keep the ground engine but set all 3 slides to `ground: 'wood'`, on the player's ship with sea scenery moving past. Pirates board from enemy ships in waves.
  - **Chosen (D15): mix them.** Slide 1 is a sailing slide out of the tower coast, slide 2 is a boarding fight on deck in the storm, slide 3 sails to the European coast. Keep the duel on the shore.
- [ ] Add a `pirate` enemy look (loadout in `content/loadouts.ts`, archetype in `content/fighters.ts`, `ENEMY_TYPES` in `content/ids.ts` **and** the API `game.constants.ts`, kill caps in `api/.../missions.catalog.ts` m06).
- [ ] Rename and adjust the environments (`tower-coast`, `european-coast`) if all slides now happen at sea. Update `missions/catalog.ts` m06 text (synopsis, objective, environments, briefing).
- [ ] Re-check `parTimeMs` / `minDurationMs` / `maxKillsPerType` for m06 in the API catalog.

---

## 4. Roster changes (fighters) — 🟠 gameplay + unlocks

**Today:** 14 selectable fighters (`app/src/content/ids.ts` `CHARACTER_IDS`):

| Fighter | Unlocks today (`api/.../missions.catalog.ts` + `character-unlock-description.options.ts`) |
|---|---|
| White Knight | start |
| Black Knight | after m03 |
| Mysterious Knight, Bronze Knight | after m04 |
| Pink / Red / Blue / Deer / Orange / Yellow Paladin | after m06 |
| Green Chestnut | after m11 |
| Saracen Leader 1 & 2 | after m12 |
| Emperor Knight | 60,000 points |

**What the client wants**

| Fighter | New unlock |
|---|---|
| White Knight | start |
| Green Chestnut | start |
| Orange Paladin, Yellow Paladin | start (D3) |
| Saracen Leaders ×2 | removed from the starting set. Unlock after Stage 15 (D5) |
| Red / Blue / Deer Paladin | after Stage 6 is completed (when Stage 7 opens) (D4) |
| **Pink Paladin** | after **Stage 12**. In mounted duels she rides a **Griffon** instead of a horse |
| **Bulgar Prince** (new) | after Stage 11 |
| **Byzantine General** (new) | after Stage 12. **+2 damage** (×1.30) (D6) |
| **Emperor Leo** (new) | after Stage 13. Hits hard when mounted (+1 = ×1.15, mounted only) (D13) |
| **Emperor Charlemagne** (replaces `emperor-knight`) | after completing all 15 stages. +1 damage (×1.15) on attacks (D5, D13) |

(Black Knight, Mysterious Knight and Bronze Knight aren't mentioned. Assume they keep their current unlocks.)

**To do**
- [ ] Starting roster: give new players `['white-knight', 'green-chestnut', 'orange-paladin', 'yellow-paladin']`. API: initial unlocks when the user/progress is created (`api/src/modules/progress/progress.service.ts`, `profile.service.ts`). Client fallback: `core/save/local-save.ts:63`, `pages/training/index.tsx:21`, `pages/play/index.tsx:83`. Add an existing-user migration so current players get them too.
- [ ] Keep `saracen-leader-1/2` in `CHARACTER_IDS` but move their unlock to m15 (D5). Players who already unlocked them keep them.
- [ ] Move `unlocksCharacters` in the API catalog: m06 → red/blue/deer paladins, m11 → Bulgar Prince (Green Chestnut is now a starter), m12 → Byzantine General + Pink Paladin, m13 → Emperor Leo, m15 → Charlemagne + both Saracens. Remove the 60,000-point unlock for `emperor-knight`.
- [ ] Add 3 new `CharacterId`s (`emperor-leo`, `bulgar-prince`, `byzantine-general`) and rename `emperor-knight` → Charlemagne (keep the id or migrate saves), with display data (`content/characters.ts`), loadouts (`content/loadouts.ts`), archetypes (`content/fighters.ts`), portraits (`/assets/images/portraits/*.webp`) and unlock text (`character-unlock-description.options.ts`).
- [ ] Per-fighter **damage modifiers**: `FighterStats` already has `lightDamage` / `heavyDamage` (`content/fighters.ts` `baseStats`). Add a `damageMultiplier` stat: +1 = ×1.15, +2 = ×1.30 (D13). For Emperor Leo, add a mounted-only bonus (new stat such as `mountedDamageBonus`, applied in `core/combat/combat-math.ts`).
- [ ] **Pink Paladin's Griffon:** the duel engine needs a per-fighter mount override (`mount: 'horse'` → `'hippogryph'` for Pink). `hippogryph.glb` already exists (used in m09/m11). Mounted duel animations, reach and hitboxes have to work on a flying mount, which is the hard part ("a bit of a challenge" — the client expects this).
- [ ] Update tests: `local-save.test.ts`, `progress.utils.test.ts`, `unlock.utils.spec.ts`, `api/test/progress.e2e-spec.ts`.

---

## 5. Tag-team / swap partner — 🟠 gameplay

**Client said:** **White Knight: Stage 10 (3rd wave boss fight) and Stage 14.** You should be able to switch between White Knight and Green Knight (Green Chestnut) with **E** or **Q**, so that if one of them dies you don't lose all your progress.

**How it works today**
- The duel engine already supports `tagTeam: { partner }`. It's used only in the m10 Evil Witch fight with Bronze Knight (`missions/configs.ts:312`, `engines/duel/duel-controller.ts:103`). E = manual tag, and it auto-swaps when stunned.
- m14 has Green Chestnut as an **AI escort**. If he dies, the mission fails (`quest-engine.ts:407`).
- Keys: `interact: ['KeyE']`, `orderMove: ['KeyQ']` (Q is the open-field squad order) in `core/settings/settings-store.ts`.

**To do**
- [ ] **m14:** replace the escort-fail rule with a **controllable partner** in the quest engine. Press a key to swap who you control, the other one follows on AI. A fighter who falls goes out (or costs a life) instead of failing the mission. Lose only when both are down or lives run out.
  - This is new for the quest engine (tag-team only exists in duels). Reuse the duel tag logic and the HUD `allies` list (`quest-engine.ts:484`).
- [ ] **m10:** add `tagTeam: { partner: 'green-chestnut' }` to the Bewitched Ally boss slide (D8). The Witch fight keeps Bronze Knight. Add a briefing line explaining it.
- [ ] Key: use **E** (already "tag" in m10, and consistent). Q is taken by open-field orders but is free in quests. Add a remappable `tag` action in settings and update the briefing hint text (m10 briefing already says "Press E to tag").
- [ ] Touch controls: add a tag button (`pages/play/components/touch-controls.tsx`).

---

## 6. Appearances — 🟢 later (client: after gameplay is settled)

### 6a. Army colours in open-field battles
**Client said:**
- **Stage 12:** your soldiers **orange** instead of blue. Enemies **purple**, but **not Arab-looking**. The Arab look should go to Stage 1.
- Later note: **Stage 1:** White Knight with a **blue and green** army vs Black Knight with **red and green** enemies. **"Stage 11"** (probably 12): Green Knight with an orange army vs a purple army.

**Today**
- All allied soldiers in **both** m01 and m12 use one shared `allyTint` (blue `#5a7398` / white) in `content/loadouts.ts:69`, applied as `ally-${look}` in `open-field-engine.ts:107`.
- m01 enemies: `enemy-commander` skin (olive green) + plain brown `infantry` etc. m12 enemies: the Saracen leaders (turbans, scimitars).
- m01 player: White Knight. m12 player: `rogue-paladin` (grey).

**To do**
- [ ] Make army palettes **per mission**. Add `allyPalette` / `enemyPalette` (or `allyTint`, `enemyTint`) to `OpenFieldConfigInput` (`engines/open-field/open-field-config.ts`), and have the engine produce tinted skins per team instead of the fixed `ally-*` set.
- [ ] m01: allies blue + green, enemies red + green (+ Black Knight as the enemy leader? Check the story — m01's outro is about the "Enemy Commander").
- [ ] m12: allies orange, enemies purple with a European look. Replace the Saracen commanders with new purple European commander skins. The player becomes **Green Chestnut** (D2).
- [ ] No battle uses the Saracen look (D1). Update `missions/catalog.ts` story text for m01/m12 (m12 briefing and outro mention "Saracen leaders").

### 6b. Character looks
- [ ] **Deer Paladin** colours → **light green**, the way White Knight is light blue (`Cloth: '#9fb4cc'`). Today: `paladin('#9c7a52', '#4a3520', …)` brown, in `content/loadouts.ts:46`.
- [ ] **White Knight → female, long blond hair.** **Bronze Knight → female, long red hair.**
  - Hair: `'Long'` already exists (used on vikings). Change `hair` + `Hair` colour in `content/loadouts.ts:36-37`.
  - A female body or face probably needs work on the model in `public/assets/models/humanoid.glb` (see `ASSETS.md` / `docs/art-bible.md`). Check which body variants the GLB has.
  - New portraits for both.
  - ⚠ **Story text uses "he/his"** for both, e.g. "the White Knight himself", "Brown Feather has fallen under a curse… save **him**", "the knight… **his**". Rewrite pronouns in `missions/catalog.ts`, `missions/configs.ts` intros and `content/characters.ts` descriptions.

---

## Suggested order

1. §1 mobile fix. It's small and blocks players, so do it now.
2. §2 Lives + modes (+ remove difficulty).
3. §4 Roster and unlocks (data changes first, new fighters next, the Griffon last).
4. §5 Tag-team in m14 / m10.
5. §3 Stage 6 sea voyage.
6. §6 Appearances, once the client signs off on gameplay.

Remember: any change to IDs, unlocks or score has to be made in **both** `app/` and `api/` (`api/src/shared/constants/game.constants.ts`, `api/src/modules/progress/config/missions.catalog.ts`, `api/src/modules/score/config/scoring.config.ts`).
