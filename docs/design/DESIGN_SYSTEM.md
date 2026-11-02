# ASCEND — Design System & Visual Guidelines

## 1. Brand Identity & Visual Direction

ASCEND is an editorial, high-performance athletic platform. The visual identity embodies calm focus, discipline, and clinical precision. It completely moves away from dark neon "gamer" HUDs to an open, light-themed aesthetic inspired by modern architectural publications and premium sports science tools.

---

## 2. Color System (Proposed Tokens)

> [!IMPORTANT]
> The exact hex values below represent the directional color intent and are strictly **Proposed** pending formal design token review during the frontend styling phase. They are not final or approved tokens. No gradients, neon glows, or holographic borders are permitted.

### 2.1 Surface & Neutral Palette (Proposed)
- **Canvas / Background:** `#F8F9FA` (Warm light gray / off-white)
- **Surface Elevation 1 (Cards, Sheets):** `#FFFFFF` (Pure white)
- **Surface Elevation 2 (Subtle wells, pills):** `#F1F3F5` (Soft warm gray)
- **Border Default:** `#E9ECEF` (Subtle structural separation)
- **Border Strong:** `#CED4DA` (Dividers, active boundaries)
- **Text Primary:** `#1A1D20` (Deep charcoal, high legibility)
- **Text Secondary:** `#6C757D` (Muted metadata and labels)
- **Text Tertiary:** `#ADB5BD` (Disabled states, subtle units)

### 2.2 Brand & Interaction Accents (Proposed)
- **Primary Brand Accent:** `#1B4D3E` (Deep Forest Green — signals focus, endurance, vitality)
- **Primary Accent Hover/Active:** `#13382D`
- **Primary Accent Soft / Tint:** `#E8F2EE` (Pill backgrounds, badge fills)
- **Success:** `#2B8A3E` (Goal achieved, workout finished)
- **Warning:** `#F08C00` (Streak at risk, target close)
- **Critical / Destructive:** `#C92A2A` (Delete confirmation, missing critical input)

### 2.3 Semantic Nutrition Palette (Baseline UI Exception)
In accordance with the nutrition logging specification, the three macronutrients have dedicated semantic colors across all charts, rings, and distribution bars:
- **Protein:** `#7950F2` (Vibrant Purple — muscle synthesis)
- **Carbohydrates:** `#FAB005` (Warm Golden Amber / Yellow — energy substrate)
- **Fats:** `#FA5252` (Warm Coral Red — essential lipids)
- **Hydration (Water):** `#228BE6` (Clean Azure Blue)

---

## 3. Typography & Numerical Precision

- **Font Family (Body & Headlines):** Modern sans-serif (e.g., `Plus Jakarta Sans`, `Inter`, or system UI `system-ui, -apple-system, sans-serif`).
- **Numerical Metrics & Data:** Prefer the selected body typography for numerical values while enabling tabular numerals (`tabular-nums` or `font-feature-settings: "tnum"`) wherever digit alignment matters. Do not mandate monospace typography for every metric; reserve dedicated monospace for code, strict timestamps, or technical raw readouts.
- **Typographic Scale:**
  - `Hero Metric / Level:` 32px / 2rem, Semi-bold (600), line-height 1.1
  - `Section Header:` 20px / 1.25rem, Semi-bold (600), line-height 1.2
  - `Card Title:` 16px / 1rem, Medium (500), line-height 1.3
  - `Body Standard:` 14px / 0.875rem, Regular (400), line-height 1.5
  - `Micro Label / Unit:` 12px / 0.75rem, Medium (500), uppercase, tracking-wider

---

## 4. Responsive Layout Principles

Layouts must adapt cleanly to differing content requirements rather than forcing every view into an arbitrary constraint:

- **Mobile-First Foundation:** Mobile design is mandatory. Handheld screens must prioritize readability, touch target ergonomics (minimum 44x44px), and thumb-zone accessibility.
- **Content-Driven Maximum Widths:** Rather than enforcing a universal mobile-column constraint across all desktop viewports, layouts should use sensible maximum widths determined by information density:
  - Focused workflows (active workout logger, quick meal add) benefit from constrained, centered reading columns.
  - Information-dense views (analytics dashboards, exercise codex tables, nutrition macro matrices) may expand into wider, multi-column desktop containers.
  - Breakpoints must be selected based on where content begins to degrade or feel cramped, not by rigid device names alone.
- **Viewport Units:** Use dynamic viewport height (`h-dvh`) instead of `h-screen` to prevent layout jumps on mobile browsers when browser chrome expands or collapses.
- **Safe Areas:** Fixed top and bottom elements must respect environment safe-areas: `pb-[calc(1.5rem+env(safe-area-inset-bottom))]`.
- **Restrained Elevation:** Favor subtle borders (`border border-neutral-200`) and soft, natural shadows (`shadow-sm` or `shadow-[0_2px_8px_rgba(0,0,0,0.04)]`). Avoid high-contrast drop-shadows, neon outer glows, or blurred colored halos.

---

## 5. Component Principles (`baseline-ui` Compliance)

### 5.1 Cards & Containers
- Cards use clean white surfaces (`bg-white`), subtle corner radii (`rounded-2xl`), and 1px borders.
- Header, content body, and action footer follow consistent 16px padding (`p-4`).

### 5.2 Buttons & Interactive Elements
- **Primary Action:** Solid forest green fill (`bg-forest text-white hover:bg-forest-dark active:scale-[0.98]`).
- **Secondary Action:** Outlined with subtle border (`border border-neutral-300 bg-white text-neutral-800`).
- **Icon-Only Buttons:** **MUST** include an explicit `aria-label` attribute and minimum touch target size of 44x44px.

### 5.3 Forms & Inputs
- Inputs feature neutral borders, clean padding, and explicit placeholder contrast.
- Input focus uses a subtle forest green focus ring (`focus:ring-2 focus:ring-forest/20 focus:border-forest`).
- Validation errors appear inline, immediately below the input with red descriptive text.
- Never block paste in `input` or `textarea`.

### 5.4 Navigation Shell (Design Principles)
Navigation architecture is an intentional design decision governed by the approved information architecture, not a fixed code requirement:
- **Information Architecture:** Navigation destinations, tab counts, and hierarchy must be determined by user priority and workflow frequency rather than an arbitrary fixed icon count.
- **Core Navigation Guidelines:**
  - Prioritize frequently accessed primary destinations.
  - Keep navigation labels concise, clear, and unambiguous.
  - Avoid overcrowding navigation bars; allow comfortable thumb spacing.
  - Maintain consistent navigation behavior across view transitions.
  - Respect mobile safe-area insets.
  - Provide distinct, accessible active and focus states.
- **Surface Effects:** Do not mandate backdrop blur or translucent surfaces across navigation elements. Translucent surfaces and restrained blur are permitted only where design justifies them, performance is validated, and contrast/readability remains fully accessible.

### 5.5 Data Visualization & Metric Rings
- Progress rings use neutral track backgrounds (`stroke-neutral-100`) and rounded line caps (`stroke-linecap="round"`).
- Numeric comparisons (e.g., `165.2 / 180 g`) must use `tabular-nums` alignment to prevent layout jitter as numbers update.

---

## 6. Feedback States, Animation & Accessibility

In strict alignment with `.agents/skills/baseline-ui/SKILL.md`:

1. **Structural Skeletons:**
   - Prefer static structural loading placeholders where animation is unnecessary.
   - Do not mandate pulse animation for every skeleton. When animation is used, keep it restrained, low-contrast, and accessible.
   - Match the skeleton dimensions to the final loaded card structure to avoid layout shifts.
2. **Empty States:** Provide clear, instructional empty states explaining what to do next without clutter.
3. **Destructive Actions:** Deleting a logged food entry, resetting progress, or discarding a workout requires explicit user confirmation via an `AlertDialog`.
4. **Motion & Reduced Motion:**
   - Never add animation unless it directly improves a meaningful interaction or has been explicitly requested.
   - Never introduce decorative infinite animations.
   - Animate only compositor properties (`opacity`, `transform`). Never animate layout properties (`width`, `height`, `margin`, `padding`).
   - Always honor `prefers-reduced-motion`.
