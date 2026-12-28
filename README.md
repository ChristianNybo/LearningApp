# Block-Builder Learning Game (Ages 5–6)

> *Working title — rename freely once finalized.*

An interactive, kid-friendly 3D web application for 5-to-6-year-old children (Pre-K / Kindergarten / Danish `0. klasse`) that combines early math and spelling practice with a tactile Minecraft/Lego-style sandbox builder.

**Core loop:** Answer 1–3 visual, spoken math or spelling questions to earn building blocks into a shared pool, then spend those blocks to build houses, towers, and creations in a bright 3D flat-world playground.

**Platform priority:** Designed **phone-first** (portrait and landscape mobile web, thumb-friendly touch ergonomics), scaling cleanly to **PC/desktop** (mouse + wide viewports) afterward.

## Getting Started

**Play:** https://christiannybo.github.io/LearningApp/ (choose *Add to Home Screen* to install it and play offline)

**Status:** Milestones 1 (core sandbox) and 2 (audio and learning loop) are built. From Milestone 3, auto-save, the parent menu and the language switcher (Danish, English and German) are built. Every push to `main` is tested and deployed to GitHub Pages; an installed app picks up the new version the next time it is closed and reopened. Requires Node.js 22 or newer.

```bash
npm install
npm run dev        # play on this computer
npm run dev:phone  # also reachable from a phone on the same Wi-Fi: open the "Network" address it prints
npm test           # unit tests
npm run build      # type-check and production build
npm run build:single  # the whole game as one file: dist-single/index.html
```

### Manual test checklist

**Phone (portrait, then landscape)**
- [ ] The whole grid is visible at start, and no buttons are cut off by the notch, address bar or home bar.
- [ ] One tap places one block. Tapping the top or side of a block builds onto it.
- [ ] Dragging rotates and pinching zooms, without ever adding or removing blocks.
- [ ] *Fjern* removes the tapped block and gives it back to the counter. *Byg* builds again.
- [ ] The counter stops at `0` and wiggles gently on further taps.
- [ ] The house button brings the whole grid back into view.
- [ ] Turning the phone keeps the build and reframes the view.

**Walking mode**
- [ ] *Gå* goes down to eye level, and *Overblik* or the house button goes back to the view from above.
- [ ] The arrows walk, and the thumb can slide between them. Dragging elsewhere turns the head on the spot.
- [ ] Walls stop the child, single blocks are stepped onto, and doors can be walked through.
- [ ] Blocks can be placed and removed while walking, also with one thumb on the arrows.
- [ ] The parent menu can move the arrows to the other side.

**Earning blocks**
- [ ] *Flere* opens two spoken questions, one in math and one in spelling. Solving both adds `8` blocks.
- [ ] The voice is Danish and clear, and the speaker button repeats the question.
- [ ] Tapping a letter always says its name, also in the finished word.
- [ ] The kinds of question change from round to round, and the parent menu chooses which ones are asked.
- [ ] After two wrong tries the right answer glows.
- [ ] A wrong answer only fades out. The child can always try again or go back to building.
- [ ] At `0` blocks the yellow button pulses and the voice says how to get more.

**Languages**
- [ ] The parent menu switches between Danish, English and German. Labels, voice and spelling words all change at once, and the choice is kept after closing the game.
- [ ] English and German use the phone's own voice. Danish uses the recordings.

**Parent menu**
- [ ] A short press on the gear only shows a hint. Holding it for 3 seconds opens the menu.
- [ ] *Færdig*, the X and a tap outside each close the menu, also after scrolling.
- [ ] Difficulty changes apply from the next question round.
- [ ] *Ubegrænsede* shows `∞`, and building no longer uses blocks.
- [ ] *Ryd banen* asks first, then returns the placed blocks to the counter.

**Stairs and sloped roofs**
- [ ] A new piece rises away from the child, and lines up with the last one when it is placed beside it.
- [ ] The purple *Drej* button turns the last piece. It only shows while stairs or a roof are chosen.
- [ ] Corner pieces turn to fit the pieces beside them. A sloped roof can be laid all the way round a house without pressing *Drej*.
- [ ] In walking mode, stairs and roofs are walked up and down smoothly.

**Roads and floors**
- [ ] A tile lies flat on the ground and costs one block. Another kind of tile replaces it for free, and *Fjern* gives the block back.
- [ ] Roads join up by themselves, and blocks can stand on tiles.

**Shop**
- [ ] The shop has three parts: blocks, animals and metal. Large animals and metals are sold one by one, and each kind shares one tab in the block bar.
- [ ] The dinosaurs (T-rex, triceratops, stegosaurus and longneck) are one pack with its own tab. They wander, get hungry and say their names like the other animals.
- [ ] A dinosaur without an egg lays one after one to two minutes, beside it and inside its fence. There is never more than one egg of each kind, on all plates together, and at least 15 seconds between two eggs. Eggs turn up silently, to be discovered.
- [ ] Tapping an egg asks five spelling questions. Closing them half way keeps the answers until the game is closed. Then a little dinosaur comes out, which wanders and gets hungry, but lays no eggs.
- [ ] The first pack of animals is no longer sold or owned, but animals that were placed are still there.

**Hungry animals**
- [ ] Now and then an animal gets hungry and shows a bubble with its food and a number. No more than three are hungry at once.
- [ ] Tapping the bubble, or the animal in walking mode, opens the feeding. Each tap gives one piece, and the number is shown and said every time, also when tapping quickly.
- [ ] A fed animal hops, and gives 2 blocks. Animals that are not fed just wait.
- [ ] The parent menu's number range also limits how much food they ask for.

**Fences, zoo and animals**
- [ ] Fences join each other and walls, and gates turn to fit. The child can walk through all of them, but not through walls.
- [ ] Animals look at the child when placed, *Drej* turns them, and large ones need the room they fill.
- [ ] Animals can stand on blocks, but not on other animals.
- [ ] Animals never hang in the air. They drop to the nearest surface when placed, and when the block under them is removed.
- [ ] Animals breathe, look around and wag their tails. Tapping one in walking mode makes it hop and say its name.
- [ ] Animals wander by themselves, but stay on their level, and never go through fences or gates. In *Min by* they walk from plate to plate. They are where they were when the game opens again.
- [ ] Legs move when animals walk, without sliding much. The penguin waddles, and the monkey gets up to walk and sits down again.
- [ ] An animal behind a fence can be tapped between the bars, and *Fjern* removes a large one from any side.

**Models**
- [ ] *Model* in the picture menu offers models with the number of blocks each one takes, in four tabs: buildings, dinosaurs, dragons and zoo. The model shows as see-through blocks on a new plate.
- [ ] Only the right block fits, from the bottom layer up, and each costs one block. A wrong one costs nothing: the voice names the right one, and it pulses in the row.
- [ ] The blocks of a model can be used even if their pack has not been bought. The numbers show how many are missing.
- [ ] A finished model is celebrated, and is then a build like any other. An unfinished one is still there after closing the game.
- [ ] In *Min by*, animals stay off unfinished models, and a tap on one opens its plate.

**Min by**
- [ ] *Min by* in the picture menu shows them all side by side, from above and in walking mode.
- [ ] The whole town can be built on, from above and in walking mode, also across the edges between plates. Building on an empty plot starts a new plate there. In *Flyt huse*, tapping a plus adds an empty plate on that plot, as many as wanted, and an empty plate that is chosen can be removed.
- [ ] From far above, a tap first flies closer to that spot. Two fingers move the view, and the house button shows the whole town again.
- [ ] *+* in the picture menu adds a plate to the town. A tap on a picture still opens one plate alone.
- [ ] Closing the game in the town opens it there again.
- [ ] *Flyt huse* in the picture menu swaps two plots with two taps, and the town is the same after closing the game.
- [ ] While building, a flat strip outside the plate shows the edge of each neighbour, and roads join up with it.

**Voice**
- [ ] The recorded Danish voice is used everywhere, also offline and with the iPhone's silent switch on.
- [ ] Letters, and questions that name one, are said by the phone's own voice, and everything else by the recorded one.

**Shop**
- [ ] The pink button by the blocks opens the shop. Tapping a pack says its price, and buying takes a second tap.
- [ ] A pack that is too expensive shows how close the child is, and leads to a question round.
- [ ] Bought blocks appear in the block bar, which scrolls sideways. *Ubegrænsede* gives every pack.

**Builds and backup**
- [ ] The picture button shows every build. Tapping one opens it, *Nyt* starts an empty one, and nothing is lost by switching.
- [ ] In the parent menu, a build can be deleted after a confirmation, and its blocks return to the counter.
- [ ] *Gem kopi* saves a file, and *Hent kopi* brings everything back from it, with an undo.

**Saving**
- [ ] Closing and reopening the game brings back the build, the block count, the chosen block type and the parent settings.

**PC (mouse)**
- [ ] A see-through ghost block shows where the next block lands, or which one will be removed.
- [ ] Click places, drag rotates and the scroll wheel zooms. In walking mode, the arrow keys or WASD walk.

## Ideas for Later

Wishes from playtesting, not planned in detail yet:

- **Recorded single letters.** They are said by the phone's own voice for now, because the recorded voice was unclear on letters alone. Recording them ourselves would be the best fix.
- **Animal sounds.** Recorded roars and moos, perhaps our own.

## Vision & Design Principles

* **Target audience:** Ages 5–6 (emerging readers, initially playing on a parent's phone, with PC support later).
* **Tone & feel:** Bright, tactile, encouraging, and frustration-free—no harsh failure states, timers, or losing streaks.
* **Audio-first navigation:** Text-to-Speech (TTS) reads questions, instructions, and praise aloud so non-readers can play independently.
* **Language:** Danish (`da-DK`) as the primary language, built on a localization layer so other languages (starting with English, `en-US`) can be switched in cleanly.
* **Privacy by design:** Local-only persistence (`localStorage`), zero accounts, zero tracking, and no backend required (EU/Danish child-privacy friendly).

## Core Features

### 1. 3D Flat-World Builder (The Playground)
* **Environment:** Bright, sunny flat grass plane divided into an invisible 3D snap-to-grid system.
* **Bounded world:** Cozy capped footprint (default: `16×16` ground grid, height cap `12` blocks) so kids stay oriented and performance stays smooth on phones.
* **Portrait-aware camera framing:** Automatically adapts the initial and **Home** camera distance (and/or FOV) to the viewport aspect ratio so the entire buildable grid stays visible on narrow portrait phones as well as wide PC screens.
* **Ghost preview & tap placement:**
  * On **PC / mouse** (hover-capable pointers), show a live translucent ghost preview showing *exactly* where the next block will land.
  * On **phones / touch** (no hover pointer), never rely on hover states: support clean single-tap placement/removal with a brief visual placement pulse/ghost highlight at the target voxel (and avoid multi-step confirm taps unless playtesting calls for them).
* **Build vs. Break mode:** Explicit, large mode toggle (e.g., block vs. shovel/pickaxe icon) so young kids never accidentally delete blocks.
* **Camera controls:** Simple orbit camera (1-finger drag to rotate, 2-finger pinch to zoom on phone; drag + scroll on PC), constrained so the camera cannot go underground, paired with a prominent **Home / Center Camera** button so kids never lose their build off-screen.
* **Shared block pool:** All block types draw from one shared inventory count: placing any block spends `1`, breaking a placed block refunds `+1` (zero penalty for rebuilding or fixing mistakes), and learning rounds add a bundle to the pool.
* **Block variety (v1):** Simple solid `1×1` colored/textured cubes selectable from a bottom Minecraft-style hotbar:
  * Grass
  * Wood
  * Brick
  * Glass
  * Roof tiles
  * Doors
  *(Stairs and sloped roofs came later, as a pack in the shop. Doors that open are still left out.)*

### 2. Learning Engine (The Reward Loop)
* **Entry points:** Prominent **"Earn More Blocks!"** button on the HUD, plus a gentle automatic prompt when the shared block inventory reaches `0`.
* **Audio & visual prompts:** Every question displays visually and plays automatically via TTS, with a large glowing **Speaker** button to replay audio at any time. Individual letter tiles and counting items should also be tappable to hear/reinforce them.
* **Non-repeating flow:** Avoid repeating the exact same question back-to-back.
* **Subject 1 — Math (Addition & Subtraction):**
  * Concrete, tappable visual aids (e.g., apples, stars, or blocks) grouped clearly on each side of the operator (rows of 5, capped cleanly up to ~10–15 icons so they stay readable on narrow phone screens).
  * For subtraction, cross out or fade the items being taken away so the child can count what remains.
  * Keep early answers strictly non-negative.
  * **Multiple-choice input:** 3–4 large number buttons (no keyboard typing).
* **Subject 2 — Light Spelling:**
  * Clear picture/emoji of a simple object paired with spoken audio of the word.
  * Two modes: **missing starting letter** (3–4 uncluttered letter choices: 1 correct + clear distractors) and **full-word spelling** (tapping letter tiles in order for 2–4 / 4–5 letter words).
  * **Danish phonics scaffolding:** Start the easiest tier with phonetic (*lydrette*) 2–3 letter words where letters sound as kids expect (e.g., `Sol`, `Bil`, `Kat`, `Is`, `Ko`, `Hus`, `Mus`). Defer silent-letter words (e.g., `Hund`, silent `d`) and words containing `Æ`, `Ø`, `Å` to higher tiers.
* **Rewards:** Answering 1–3 questions correctly awards a bundle of blocks (default: `+8` blocks) into the shared pool with celebratory sound effects and visual feedback, then smoothly returns the child to building.

### 3. Parent / Teacher Settings Panel
* **Parent Gate:** Hidden behind a deliberate barrier (default: **hold button for 3 seconds**, with optional multiplication-problem variant) so children cannot open settings or reset their world accidentally.
* **Language selector:** Switch between Danish (`da-DK`), English (`en-US`), and future locales (updates both UI text and TTS voice/language).
* **Difficulty controls:**
  * **Math:** Number range (`1–5`, `1–10`, `1–20`); toggle *Addition only* vs. *Addition & Subtraction*.
  * **Spelling:** Word length (`2–3 letters` vs. `4–5 letters`); toggle *Missing-letter* vs. *Full-word* mode.
* **World management:** Reset/clear the 3D world (with confirmation) and toggle **Creative Mode** (unlimited blocks).

## Phone-First UX & Technical Requirements

Because initial use is on a **phone** (moving to PC later), enforce these constraints from Milestone 1:

* **Full-height dynamic viewport:** Use `100dvh` (with `100svh`/`100vh` fallback), `viewport-fit=cover`, and CSS `env(safe-area-inset-*)` padding so browser address bars, notches, and home-bar indicators never clip the hotbar or top HUD.
* **Zero accidental browser gestures:** Set `touch-action: none` on the 3D canvas container, plus `user-select: none`, `-webkit-touch-callout: none`, and `overscroll-behavior: none` so tapping/dragging never triggers pull-to-refresh, rubber-band bounce, pinch page-zoom, text selection, or long-press menus.
* **Tap vs. Orbit protection:** Measure pointer movement distance between `pointerdown` and `pointerup` (e.g., `~8–12 px` threshold) and ignore multi-touch pinch gestures for placement so rotating/zooming on a small screen never places or deletes blocks accidentally.
* **Compact, thumb-friendly HUD:** Keep the top bar minimal (shared block count pill, Camera Home, Settings/Parent Gate button) and bottom controls reachable by thumbs (6-item hotbar sized comfortably for `360–390 px` portrait width with `≥ 44–48 px` targets, or clean horizontal scroll if needed; clear Build/Break toggle; prominent "Earn More Blocks!" trigger).
* **Portrait-safe modals:** Learning and Parent modals must fit inside narrow phone screens (`360 px` wide) without horizontal overflow or cramped buttons; wrap visual counting icons and letter tiles cleanly.
* **Mobile GPU & battery care:** Cap DPR (`1`–`1.5` on touch/small viewports, max `2` on PC), use lightweight stylized/procedural textures, and avoid heavy real-time shadow maps everywhere.
* **Mobile browser speech quirks:** Trigger a silent audio/TTS unlock on the child's first tap (e.g., a friendly Start button), handle asynchronous voice loading (`voiceschanged`), call `speechSynthesis.cancel()` before queuing new speech so prompts never pile up, and slow Danish TTS slightly (`~0.85–0.9×`).

## Technical Stack

* **UI Framework:** React (functional components and hooks)
* **3D Engine:** Three.js via `@react-three/fiber` and `@react-three/drei` (declarative scene management, camera controls, raycasting)
* **Styling & HUD:** HTML/CSS overlaid on the 3D canvas (e.g., Tailwind CSS) for large, touch-friendly buttons, hotbar, and modals
* **Audio / TTS:** Web Speech API (`window.speechSynthesis`) configured for `da-DK`, abstracted behind a reusable service/hook so cloud TTS (e.g., OpenAI or ElevenLabs) or pre-recorded Danish clips can be swapped in later without touching UI components
* **Sound Effects:** Lightweight short cues (soft pop on place, gentle whoosh on break, warm chime on correct answer, cheerful celebration on reward bundle, gentle nudge on retry)
* **Persistence:** `localStorage` with a versioned save schema and debounced auto-saving

*(Tooling note for scaffolding: install current compatible stable versions of React, Vite, Tailwind CSS, Three.js, `@react-three/fiber`, and `@react-three/drei`—and pick TypeScript or JavaScript consistently from the start.)*

## Architecture Overview

Keep the application divided into six loosely coupled layers so the 3D sandbox stays responsive and future upgrades (cloud TTS, extra languages, new block packs, desktop layout tweaks) remain isolated:

1. **3D Playground Layer** — Grass grid, lighting, aspect-aware camera bounds, hover ghost preview (desktop) / tap pulse feedback (touch), raycasting, and Build/Break placement logic. Must stay unaware of math, spelling, or reward rules.
2. **UI Overlay Layer** — Non-blocking full-screen HUD sitting above the 3D canvas: phone-first thumb-friendly controls, bottom hotbar, Build/Break toggle, Camera Home button, "Earn More Blocks!" trigger, and learning/parent modals.
3. **Learning Engine** — Generates age-appropriate math and spelling challenges from active difficulty settings, validates answers gently, prevents immediate repeats, and calculates reward payouts.
4. **Audio & Speech Service** — Single unified interface for spoken prompts (browser speech synthesis now; swappable for cloud TTS or audio files later) and short SFX cues.
5. **Localization & Content Layer** — Per-language dictionaries (`da-DK`, `en-US`) storing UI labels, spoken prompts, encouraging praise/retry phrases, and curated word lists so interface components never hardcode text.
6. **State & Persistence Layer** — Holds placed blocks (keyed by grid coordinates), shared block inventory, unlocked block types, parent settings, and save schema version. Auto-saves quietly with debouncing after changes and handles corrupted storage gracefully.

### Suggested Directory Structure

*(Recommended layout mapped to the six layers—adjust as needed during scaffolding.)*

```text
src/
├── scene/            # 3D Playground Layer (grid, ground, blocks, ghost/pulse preview, camera rig)
├── components/       # UI Overlay Layer (HUD, hotbar, mode toggle, modals, Parent Gate)
├── engine/           # Learning Engine (math/spelling generators, answer validation, rewards)
├── services/         # Audio & Speech Service (TTS interface, Web Speech adapter, SFX helper)
├── i18n/             # Localization & Content Layer (da-DK.ts, en-US.ts, word lists)
├── state/            # State & Persistence Layer (store/context, localStorage save/load, migrations)
├── types/            # Shared data models (Block, Coordinates, Challenge, Settings, SaveState)
├── App.tsx
└── main.tsx
```

## Starter Data Model (Recommended)

Keep grid coordinates integer-indexed (`"x,y,z"` keys prevent duplicate/overlapping blocks cleanly) and version saves from day one:

```ts
export type LocaleCode = 'da-DK' | 'en-US';
export type BlockType = 'grass' | 'wood' | 'brick' | 'glass' | 'roof' | 'door';
export type InteractionMode = 'build' | 'break';

export interface GameSettings {
  locale: LocaleCode;
  creativeMode: boolean;
  math: {
    maxNumber: 5 | 10 | 20;
    allowSubtraction: boolean;
  };
  spelling: {
    maxWordLength: 3 | 5;
    mode: 'missing-letter' | 'full-word';
  };
}

export interface SaveStateV1 {
  schemaVersion: 1;
  blocks: Record<string, BlockType>; // e.g., { "4,0,7": "brick" }
  inventory: number;                 // single shared block pool across all block types
  unlockedBlocks: BlockType[];
  settings: GameSettings;
}
```

## Pedagogical Rules (Ages 5–6)

* **Frustration-free feedback:** Never show harsh red X's, buzzers, or losing streaks. On a wrong answer, play a gentle soft tone, speak an encouraging prompt (e.g., *"Prøv igen!"* / *"Næsten!"*), subtly dim or shake the wrong option, and leave remaining choices active.
* **Danish letter-sound caution:** Automated TTS often pronounces isolated consonant *names* differently from phonetic *sounds*. Emphasize clear whole-word playback and praising the completed word rather than relying on TTS to voice isolated consonants.
* **Non-punitive building:** Breaking any block always refunds `+1` to the shared pool so children feel safe experimenting, fixing mistakes, and rebuilding.
* **Uncluttered visual hierarchy:** Limit choices to 3–4 big buttons per question; favor high contrast, rounded shapes, and clear icons over text labels wherever possible.

## Phased Development Roadmap

Build and playtest one milestone at a time. Each milestone should yield something playable that a 5-year-old can test in five minutes on a real phone.

| Milestone | Scope & Deliverables | Explicitly Out of Scope | Done When... |
| --- | --- | --- | --- |
| **1. Core Sandbox (Phone-First)** | Bounded flat grass grid, aspect-aware camera framing (portrait phone first, desktop-compatible), constrained orbit + pinch zoom + Home button, tap-vs-drag protection, single-tap placement/removal (+ hover ghost on PC), big Build/Break toggle, compact hotbar with 6 basic `1×1` cube blocks, shared block pool (place `-1`, break `+1`), `100dvh` / safe-area layout. | Speech/TTS, math/spelling modals, saving, sound effects, parent menu, rotating roofs/doors. | On a real phone (portrait & landscape) and a PC browser, a user can smoothly build and remove a small house with zero clipped HUD controls, zero accidental blocks during camera drags/pinches, and an accurate shared block counter. |
| **2. Audio & Learning Loop** | Abstracted speech service (`da-DK` first, `en-US`-ready) + basic SFX; "Earn More Blocks!" button + gentle zero-block prompt; Math modal (portrait-safe visual aids, 3–4 choices, add/sub); Spelling modal (emoji/picture, missing-letter & full-word); celebratory shared-pool block payout. | Parent settings panel, long-term save persistence, cloud speech integration. | Prompts speak reliably after the first tap on mobile Safari/Chrome, answering 1–3 questions smoothly returns the child to building with new shared blocks, and wrong answers never punish or dead-end the child. |
| **3. Persistence, Parent Controls & PC Polish** | Versioned auto-save/load via `localStorage` (world, shared pool, settings); Parent Gate (3s hold); language switcher; math/spelling difficulty controls; Creative Mode toggle; World Reset with confirmation; desktop/PC polish (hover ghost refinements, responsive wide-screen HUD spacing, optional mouse-wheel zoom tuning). | User accounts, cloud sync, multiplayer, custom texture uploads. | Refreshing the browser restores the exact build and settings; a 6-year-old cannot accidentally open settings or wipe the world; switching Danish/English cleanly updates both UI and speech; PC play feels just as polished as phone play. |
| **4. Post-MVP Polish (Optional)** | Playtest-driven tweaks, pre-recorded Danish word clips or cloud TTS adapter, unlockable decorative pieces (sloped roofs, doors, flowers/trees), Parent Panel world Export/Import backup file, multiple save slots. | Anything requiring a backend server or child data collection. | Optional enhancements validated against real kid playtest friction points. |

## Key Risks & Mitigations

| Risk | Mitigation |
| --- | --- |
| **Narrow phone viewport clipping or cramped touch controls** | Design at `360–390 px` portrait width first using `100dvh`, safe-area insets, dynamic camera distance based on aspect ratio, and minimal top/bottom HUD chrome. |
| **Accidental block placement during orbit/pinch** | Track pointer travel distance (`~8–12 px` threshold) and ignore multi-touch gestures for block placement/removal. |
| **Inconsistent Danish TTS voices across mobile browsers** | Load voices asynchronously, call `cancel()` before speaking, pick the best available `da-DK` voice at `0.85–0.9×` rate, always provide a replay button, and keep the speech service swappable for pre-recorded clips or cloud TTS. |
| **Phone heat, battery drain & frame drops** | Bounded grid (`16×16`), lightweight stylized cube textures, capped DPR (`1–1.5` on mobile), and soft non-expensive lighting instead of pervasive shadow maps. |
| **Accidental world loss (cleared browser storage)** | Versioned `localStorage` schema with safe fallback/corruption guards; leave room in Parent Settings for a future Export/Import World JSON file. |
| **3D geometry scope creep** | Keep all v1 blocks (including glass, roof-tile, and door-patterned cubes) as solid `1×1` cubes with zero rotation UI; save angled/tall/interactive pieces for Post-MVP. |

## Locked Design Decisions & Initial Defaults

* **Device priority (Locked):** **Phone-first** (mobile web in portrait and landscape), scaling to **PC/desktop** later.
* **Inventory model (Locked):** **Single shared block pool** (placing any unlocked block consumes `1`, breaking refunds `+1`, learning rounds add a bundle).
* **Initial tunable defaults (adjustable later):** `16×16` grid (max height `12`), `20` starting blocks, `+8` blocks per completed learning round (`1–3` questions), and a **3-second hold** Parent Gate.

## Guide for AI Coding Agents (Starting Instructions)

If you are an AI coding assistant (e.g., Claude) picking up this repository from scratch:

1. **Start with Milestone 1 only.** Do not scaffold TTS, learning modals, `localStorage` persistence, or the Parent Settings panel during Milestone 1—keep those layers clean to plug in during Milestones 2 and 3.
2. **Design for a phone screen first.** Test layout logic against narrow portrait (`~360–390×844`) and landscape mobile viewports before desktop; use `100dvh`, `viewport-fit=cover`, safe-area padding, `touch-action: none`, and portrait-aware camera framing.
3. **Do not rely on hover for core gameplay.** Show hover ghost previews only for fine/hover pointers (PC/mouse); keep touch placement snappy on a single tap with tap-vs-drag and pinch protection.
4. **Use a single shared block pool.** Every block material spends from the same integer count (`-1` on place, `+1` on break; block placement stops gracefully at `0`).
5. **Respect layer boundaries.** Keep `scene/` free of math, spelling, reward, or localized prompt logic.
6. **Avoid hardcoding copy in UI.** Even in Milestone 1, keep minimal labels/names easy to move into `i18n/` later (no sprawling inline prose).
7. **Stay strictly local.** Do not add servers, authentication, telemetry, or external paid APIs.
8. **Keep blocks simple.** Represent all v1 block types (including `roof` and `door`) as solid `1×1` cubes with distinct colors/procedural canvas textures. Since then, stairs and slopes have been added in `blocks/shapes.ts`, with their direction saved as part of the placed block.
9. **Verify against Milestone 1 exit criteria.** Ensure the project builds cleanly and provide a short manual test checklist covering both phone touch (portrait + landscape) and PC mouse behavior.
