# Lucid Design System & Architecture Constitution

> **Status:** Canonical · v1.0  
> **Scope:** `lucidwebsite` (marketing site), `verity/frontend` (web application), `verity/backend` (AI-generated visual scenes & live sketches), and `compile_pdf.mjs` (exported academic PDFs).  
> **Source of Truth for Tokens:** [`tokens/lucid.tokens.json`](./tokens/lucid.tokens.json)

Every screen , component, AI-generated diagram, voice session, and exported document in Lucid must obey this specification. No visual decision is arbitrary, and no surface may invent its own colors, typography, or token namespace.

---

## 1. Brand Ethos & Core Design Principles

Lucid is a **calm, patient visual tutor and academic studio** — like sitting beside a brilliant mentor at a sunlit wooden desk who sketches complex ideas until they click. Our aesthetic is **Warm Daylight Paper + Obsidian Studio**.

1. **Warmth Over Sterility**  
   Daylight surfaces use warm ivory paper (`#FAF8F4`) and recessed linen (`#F3EFE7`), never cold blue-white (`#F8FAFC`). Dark mode uses deep observatory slate (`#0B101A`), never flat black (`#000000`).
2. **Picture First, Words Second**  
   A learner should grasp the hierarchy, active task, and primary action in under 3 seconds. Eliminate walls of text, redundant headers, and competing mode toggles.
3. **Obsidian Framing for Living Visuals**  
   The Visual Tutor Stage and Live Classroom intentionally inhabit an Obsidian Studio viewport (`#0D1320`) framed inside the warm paper workspace — creating crisp visual contrast for curves, spatial maps, and kinetic captions, matching the website's `VisualTutorShowcase`.
4. **Semantic Color Restraint**  
   Two signature accents carry universal meaning across the entire product:
   - **Scholarly Teal** (`#0F766E` light / `#2DD4BF` dark & stage) → Primary action, active focus, live voice, verified understanding.
   - **Warm Amber** (`#B45309` light / `#F59E0B` dark & stage) → **Reverse Review / Active Recall**, spaced repetition due indicators, thresholds, and gentle attention cues.
5. **Tactile Paper Depth — Never Neon Cliché**  
   Elevation comes from hairline warm borders, a subtle top-edge light bevel (`inset 0 1px 0 rgba(255,255,255,0.9)`), and calibrated ambient shadows. Never use neon glows, violet gradients, grid-line wallpaper, or starfields.
6. **Typographic Precision**  
   Four distinct typographic voices work in harmony (`Plus Jakarta Sans`, `Inter`, `Source Serif 4`, `JetBrains Mono`). Every font family has an explicit semantic role.
7. **Calm Efficiency & Accessibility**  
   Every interactive control has a clear `:focus-visible` teal outline, keyboard shortcuts defer cleanly while typing, touch targets stay generous on mobile, and `prefers-reduced-motion: reduce` is honored globally.

---

## 2. The Four Coordinated Surfaces

| Surface | Context Attribute | Background | Secondary / Chrome | Elevated Card | Ink Primary |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Atelier Daylight** | `:root` (default light) | `#FAF8F4` Warm Ivory | `#F3EFE7` Warm Linen | `#FFFFFF` (with paper bevel) | `#151A22` Obsidian Ink |
| **2. Slate Observatory** | `:root[data-theme="dark"]` | `#0B101A` Deep Slate | `#101725` Midnight Rail | `#141D2E` Elevated Slate | `#F1F5F9` Crisp Snow |
| **3. Obsidian Visual Stage** | `[data-surface="stage"]` | `#0D1320` Studio Slate | `#121A2B` Stage Chrome | `#131C2E` / `#162136` Stage Card | `#F1F5F9` Stage Ink |
| **4. Scholarly Print Paper** | Document sheet & PDF export | `#FFFFFF` Print White | `#FAF8F4` Callout Tint | `#F6F2EA` Code / Note Block | `#151A22` Print Ink |

### Surface Pairing Rules
- **Sidebar / Secondary Rails** always sit one step recessed (`--lu-bg-rail`: `#F3EFE7` light / `#101725` dark) beneath the main canvas (`--lu-bg-canvas`).
- **Academic Document Sheet** (`CoPilotDocumentCanvas`) rests as crisp `--lu-paper` (`#FFFFFF` light / `#141D2E` dark) framed on a `--lu-bg-rail` desk so page boundaries feel physical and serene.
- **Visual Tutor Stage** (`[data-surface="stage"]`) sits inside a `var(--lu-radius-lg)` (`22px`) frame with `1px solid var(--lu-stage-frame-border)` and `var(--lu-shadow-lg)`, carrying identical visual grammar in both light and dark themes.

---

## 3. Color System & Semantic Tokens

All feature code consumes `--lu-*` semantic tokens generated from `tokens/lucid.tokens.json`.

### Brand & Accent Tokens
| Token | Light Mode | Dark Mode | Stage Surface | Usage |
| :--- | :--- | :--- | :--- | :--- |
| `--lu-accent` | `#0F766E` | `#2DD4BF` | `#2DD4BF` | Primary CTAs, active tabs, focus rings, live indicators |
| `--lu-accent-hover` | `#0D9488` | `#5EEAD4` | `#5EEAD4` | Hover state for primary actions |
| `--lu-accent-ink` | `#FFFFFF` | `#06211F` | `#06211F` | Text/icons placed on solid `--lu-accent` fills |
| `--lu-accent-text` | `#0F766E` | `#5EEAD4` | `#5EEAD4` | Accent text on canvas/surface backgrounds |
| `--lu-accent-soft` | `rgba(15, 118, 110, 0.085)` | `rgba(45, 212, 191, 0.11)` | `rgba(45, 212, 191, 0.14)` | Soft accent pill/chip fills |
| `--lu-recall` | `#B45309` | `#F59E0B` | `#F59E0B` | Reverse Review, due-for-review dots, recall masks, warnings |
| `--lu-recall-soft` | `rgba(217, 119, 6, 0.11)` | `rgba(245, 158, 11, 0.13)` | `rgba(245, 158, 11, 0.14)` | Reverse Review banners, masked recall chip fills |

### Cohesive 5-Hue Scholarly Visual Palette
Used identically across **Declarative Scenes**, **Custom Interactive Simulations**, **Live Classroom Sketches**, **Memory Vault Image Anchors**, and **Exported PDF Charts**:

| Index | Name | Dark Stage / Dark Mode | Light Paper / PDF Export | Semantic Meaning |
| :---: | :--- | :--- | :--- | :--- |
| `0` | **Teal** | `#2DD4BF` | `#0F766E` | Primary concept, active focus, main system |
| `1` | **Sky** | `#38BDF8` | `#0284C7` | Curves, data flows, secondary pathways |
| `2` | **Amber** | `#F59E0B` | `#B45309` | Thresholds, inflection points, recall cues |
| `3` | **Emerald** | `#34D399` | `#15803D` | Completed states, verified outputs, resolution |
| `4` | **Coral** | `#FB7185` | `#BE123C` | Contrast poles, misconceptions, critical warnings |

### Status Tokens
- **Info**: `--lu-info-fg` (`#0369A1` / `#7DD3FC`), `--lu-info-bg`, `--lu-info-border`
- **Success**: `--lu-success-fg` (`#15803D` / `#6EE7B7`), `--lu-success-bg`, `--lu-success-border`
- **Warning / Recall**: `--lu-warning-fg` (`#B45309` / `#FBBF24`), `--lu-warning-bg`, `--lu-warning-border`
- **Danger**: `--lu-danger-fg` (`#BE123C` / `#FDA4AF`), `--lu-danger-bg`, `--lu-danger-border`

### Contrast Floors
- Primary text (`--lu-text-primary`) on canvas/surface must maintain **≥ 10:1** contrast.
- Secondary text (`--lu-text-secondary`) must maintain **≥ 4.5:1** contrast (WCAG AA).
- Muted/metadata text (`--lu-text-tertiary`) is restricted to non-critical metadata (timestamps, shortcuts) and must remain **≥ 3.5:1**.

---

## 4. Typography Quartet & Scale

| Token | Font Stack | Weights | Tracking | Strict Usage |
| :--- | :--- | :--- | :--- | :--- |
| `--lu-font-display` | `'Plus Jakarta Sans', system-ui, sans-serif` | `600, 700, 800` | `-0.024em` to `-0.036em` | Page titles, workspace headings, brand wordmark, primary CTA labels, modal titles |
| `--lu-font-sans` | `'Inter', system-ui, sans-serif` | `400, 500, 600` | `-0.005em` to `0` | Navigation items, UI controls, form labels, chat prose, helper descriptions |
| `--lu-font-serif` | `'Source Serif 4', Georgia, serif` | `400, 600, 700` (+ italic) | `0` | Lesson prompt quotes, analogies ("Connect to what you know"), academic document canvas, onboarding editorial beats |
| `--lu-font-mono` | `'JetBrains Mono', ui-monospace, monospace` | `400, 500, 600` | `0.02em` (caps: `0.07em`) | `@Document.pdf` chips, live readouts, math/code metrics, timers (`tabular-nums`), uppercase kickers |

### Type Scale
- `--lu-text-2xs`: `0.6875rem` (`11px`) — Mono badges, shortcut keys, micro-kickers
- `--lu-text-xs`: `0.75rem` (`12px`) — Metadata, timestamps, sidebar counts
- `--lu-text-sm`: `0.8125rem` (`13px`) — Dense sidebar items, compact controls
- `--lu-text-base`: `0.875rem` (`14px`) — Standard app UI, buttons, inputs
- `--lu-text-md`: `0.9375rem` (`15px`) — Chat prose, comfortable reading
- `--lu-text-lg`: `1.0625rem` (`17px`) — Section leads, card titles
- `--lu-text-xl`: `1.25rem` (`20px`) — Modal & pane titles
- `--lu-text-2xl`: `1.625rem` (`26px`) — Workspace hero headings
- `--lu-text-3xl`: `2.125rem` (`34px`) — Onboarding / auth display headlines

---

## 5. Spacing, Radii, Elevation & Motion

### Spacing (4px Base Grid)
`--lu-space-1` (`4px`), `--lu-space-2` (`8px`), `--lu-space-3` (`12px`), `--lu-space-4` (`16px`), `--lu-space-5` (`20px`), `--lu-space-6` (`24px`), `--lu-space-8` (`32px`), `--lu-space-10` (`40px`), `--lu-space-12` (`48px`), `--lu-space-16` (`64px`).

### Corner Radii
- `--lu-radius-xs`: `6px` — Inline badges, code tags, compact chips
- `--lu-radius-sm`: `10px` — Inputs, secondary buttons, nav rows, segmented controls
- `--lu-radius-md`: `16px` — Standard cards, popovers, dropdowns, composer shell
- `--lu-radius-lg`: `22px` — Feature cards, modals, Obsidian Visual Stage viewport
- `--lu-radius-xl`: `26px` — Hero photo frames, showcase shells
- `--lu-radius-full`: `999px` — Primary pill CTAs, HUD tool pills, status badges

### Elevation & Paper Bevel
- `--lu-bevel`: Top-edge highlight (`inset 0 1px 0 rgba(255,255,255,0.9)` light / `rgba(255,255,255,0.06)` dark) applied to raised cards so surfaces feel tactile rather than flat.
- `--lu-shadow-xs` / `-sm` / `-md` / `-lg`: Warm-tinted ink shadows (`rgba(21, 26, 34, ...)`) in light mode; deeper diffused shadows in dark mode.

### Motion Physics
- `--lu-ease-standard`: `cubic-bezier(0.2, 0, 0, 1)` — Hover, focus, color transitions (`120ms`–`180ms`)
- `--lu-ease-editorial`: `cubic-bezier(0.16, 1, 0.3, 1)` — Card entrances, popovers, drawers, modals (`220ms`–`300ms`)
- `--lu-ease-story`: `cubic-bezier(0.22, 1, 0.36, 1)` — Onboarding & lesson scene transitions (`320ms`–`420ms`)
- All animations must collapse cleanly under `@media (prefers-reduced-motion: reduce)`.

---

## 6. Signature UI Patterns & Copywriting Voice

- **Primary Action CTAs:** Pill-shaped (`--lu-radius-full`) for hero/onboarding/paywall CTAs (`Plus Jakarta Sans 700`), and crisp `--lu-radius-sm` (`10px`) inside dense toolbars.
- **Document Mention Chips (`@Calc_Week3.pdf`):** `JetBrains Mono 11.5px`, soft border + document icon, consistent across Website Showcase, ChatInput inline badges, and Sidebar Course Docs.
- **Reverse Review Recall Masks:** Dashed warm-amber border (`1px dashed var(--lu-recall)`), `--lu-recall-soft` fill, blurred answer + eye icon `"Recall"`. Transitions smoothly to solid teal (`--lu-accent-soft`) upon reveal.
- **Voice Activity Indicator:** Four vertical rounded teal bars (`3px` wide) pulsing smoothly in `--lu-accent` — identical across Website `Ask Live` and App `LiveClassroomView`.
- **StoryBrand Copywriting Voice:** Plain-spoken, second-person, encouraging, concrete. Write *"Drop in your slides or ask anything"* instead of *"Leverage multimodal AI ingestion"*. Avoid exclamation-mark spam and corporate SaaS jargon.

---

## 7. Forbidden Anti-Patterns (Enforced by `npm run lint:design`)

The following patterns are **strictly prohibited** across all Lucid codebases and AI prompts:

1. **No Neon Cyan `#00F6BB` or Electric Purple `#7C3AED` / `#A78BFA` / `#F472B6`.** Always use the curated Scholarly Teal, Sky, Amber, Emerald, and Coral palette.
2. **No Purple-on-Dark Aesthetics** or glowing neon box-shadows (`box-shadow: 0 0 20px #00F6BB`).
3. **No Grid-Line Backgrounds, Particle Meshes, or Starfields** behind stages, onboarding, or auth screens.
4. **No CSS Gradient Text Fills** on headings (`background-clip: text`).
5. **No Duplicate Navigation Switchers** (e.g., repeating `Agent | Learn` in both the sidebar and page body).
6. **No Raw Hex Literals** in feature CSS/TSX — consume `--lu-*` tokens or `design-system/tokens.ts`.
7. **No Competing Token Namespaces** — new code must exclusively use `--lu-*` (never `--color-*`, `--ob-*`, or `--insight-*`).
8. **No Over-Nested Cards** (never nest 3+ rounded bordered containers inside one another).
9. **No `!important`** in component stylesheets (only permitted inside the global `prefers-reduced-motion` safety block).

---

## 8. Industry-Standard Scalable Code Architecture

### Layered Feature-Sliced Structure (`verity/frontend/src/`)
```text
src/
├── design-system/            # Pure UI foundation — ZERO imports from features/ or app/
│   ├── tokens.css            # Generated from tokens/lucid.tokens.json
│   ├── tokens.ts             # Generated JS/TS palette, fonts & motion constants
│   ├── reset.css             # @layer declaration, typography base, focus-visible, reduced-motion
│   ├── primitives/           # Accessible, composable primitives + unit tests
│   └── index.ts
├── app/                      # App root, declarative routes, providers, workspace shell
├── features/                 # Isolated domain modules (each owns UI, hooks, services, *.module.css)
│   ├── auth/
│   ├── onboarding/
│   ├── learn/
│   ├── visual-stage/
│   ├── live-classroom/
│   ├── coursework/
│   ├── copilot/
│   ├── documents/
│   ├── settings/
│   └── billing/
└── shared/                   # Pure cross-feature utilities, typed API client, markdown engine, types
```

### Engineering Standards
1. **CSS Cascade Layers + CSS Modules:** Global layer order is declared once: `@layer reset, tokens, legacy-aliases, primitives, layout, features;`. Every refactored component uses a colocated `Component.module.css` — dead CSS cannot accumulate across refactors.
2. **Strict Dependency Direction:** `app` → `features` → `design-system` & `shared`. Features communicate through typed props, URL routes, or explicit service buses — never by importing another feature's internal files.
3. **Headless Hooks + Thin Views:** Keep UI components under ~300 lines. Isolate WebSockets, Web Audio API, OAuth popups, autosave debouncers, and state machines inside testable custom hooks (`useLiveAudio`, `useLmsOAuth`, `useDocumentAutosave`).
4. **Single-Command Token Sync & Guardrails:**
   - `npm run tokens:build` — Regenerates CSS, TS, Python, PDF, and website tokens from `tokens/lucid.tokens.json`.
   - `npm run tokens:check` — Verifies zero drift between `lucid.tokens.json` and generated files.
   - `npm run lint:design` — Static guardrail catching raw hex colors, forbidden neon/purple hexes, legacy tokens, and `!important` violations in migrated layers.
