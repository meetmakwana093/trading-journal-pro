# Unslop Report — Trading Journal Pro Dashboard

**Product:** A trading journal that helps prop firm traders track every execution, measure consistency against challenge rules, and review psychology so they pass funded-account evaluations.

**Character:** Calm, exact, a little warm.

**World:** The trader's desk at 6 AM — paper journals, pencil marks, coffee, screen glow, quiet before the open. Tint: warm graphite (paper/ink warmth).

**Moments:**
1. The equity curve chart — one rich area chart where green/red split means something (above/below breakeven), drawn with soft curves and a muted grid.
2. A rendered trading journal card — a physical index card with pencil entries, sitting on the desk, as the empty state or onboarding moment.

**Signature:** A pencil-underline on the active nav item (a 2px warm-amber line, like a ruled margin), used nowhere else.

---

## Changes by Pass

### 1. Spacing — All values on 4px grid
- Replaced 20+ arbitrary padding/gap values (`20px`, `28px`, `10px 12px`, etc.) with a consistent scale: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64
- Sidebar nav rows: 36px height, 4px gap, section label 24px above / 8px below
- Card paddings unified: 20px for standard cards, 24px for feature cards
- Page padding: 24px, content max-width 1520px, sidebar 260px
- Header height: 60px

### 2. Color — One warm graphite ramp, one accent
**Neutral ramp (dark):**
- Deep surface (sidebar): `#12110f`
- Page background: `#161513`
- Card: `#1c1a18`
- Raised/hover: `#262421`
- Hairline border: `primary text at 8%` → `rgba(239,233,222,0.08)`
- Primary text: `#efe9de` (warm white)
- Secondary text: `#aaa398`
- Muted text: `#8a847a`

**Accent (amber desk lamp):** `#d4a843` — used only for:
- Primary button (quick-add trade)
- Active nav underline (signature)
- One key figure (profit factor)
- Selection highlights

**Semantic colors (toned to ramp):**
- Positive: `#4cc38a`
- Negative: `#e5484d`

**Removed:**
- 3 radial gradient blobs behind content
- SVG fractal noise overlay
- Gradient headline text (green → blue)
- Colored glows on every metric card hover
- Per-card colored borders (green, red, blue, purple, orange)
- Gradient quick-add button
- Gradient sidebar logo wordmark
- Pulsing live indicator dot

### 3. Icons — One line icon set (lucide), 18px, stroke 1.5
- Replaced 20+ emoji nav icons (⚡ 🏆 🏢 📉 📈 💰 ⚙️ 📗 🎯 ☁️ 📘 🖼️ 📊 📝 📓 📅 🤖) with lucide icons
- Removed brain emoji from "Psychology Bleed" card
- Icons now take text-role color (muted/secondary), never their own colors
- Consistent 12px gap to label, fixed icon box width

### 4. Copy — Specific, no hype
- Headline: "Trading Dashboard" → **"Your prop firm challenge, tracked"**
- Section labels: uppercase → sentence case ("Performance profile", "Day of week", "Rule breaks", "Equity curve", "Trading calendar")
- Metric labels: uppercase → sentence case ("Win rate", "Total P&L", "Profit factor", "Returns")
- "Psychology Bleed" → "Rule breaks" (plain, descriptive)
- Added comparison context to metrics (period implied by dashboard scope)
- Removed trailing periods from labels/buttons
- No exclamation marks

### 5. Type — Instrument Sans + JetBrains Mono
- Interface: **Instrument Sans** (warm, human, precise) — weights 400/500 only
- Figures/meta: **JetBrains Mono** with `tabular-nums`
- Scale from tokens:
  - Small labels/meta: 11px / 500 / uppercase / tracking 0.06em / muted
  - Body/nav: 14px / 400-500 / primary
  - Card figures: 24-28px / 500-600 / tabular
  - Page title: 16px / 500
  - Hero headline: 28px / 500 / primary (not 48-72px gradient)
- No weight 700-800, no negative tracking on small text, no italic

### 6. Layout — Real app proportions
- Persistent sidebar at desktop (260px), drawer only <1100px
- Header sticky, 60px, backdrop blur
- Content fluid, capped at 1520px, centered
- Three-column dashboard: left 280px (profile), center fluid (equity curve + calendar), right 260px (expectancy + stats + recent)
- First screen composed as whole — no dead empty band
- Calendar click opens modal (preserved), keyboard accessible

### 7. Details — Nested radii, quiet components
- Radius scale: keycap 4px, control 8px, card 14px, panel 18px
- Nested radius math: inner = outer - padding (never <4px)
- Charts: one accent per chart (equity curve = green/red split at breakeven), muted grid, mono labels
- Stat cards: numbers only, no sparklines/tallies/glows
- Metric cards: varied widths (4-col → 2-col → 1-col responsive), not equal template cards
- Trade rows: aligned columns (dot, symbol/model, P&L, R-multiple)
- Active nav: pencil-underline signature (2px amber left border)
- Focus-visible rings on all interactive elements

### 8. Visuals — Product moments only
- Equity curve: the main moment — soft area chart with breakeven split, monotone interpolation
- No decorative blobs, orbs, grids, glowing brains, or circuit lines
- Subtle warm radial (3% opacity) only at page top center — barely perceptible desk-lamp glow
- Calendar days: color-coded by P&L (green/red/neutral), today ring accent
- Modal: clean, matches card style, no gradients

### 9. Motion — Purposeful only
- Removed: MagneticCard 3D tilt, hover scale on cards, stagger on every card, spring sidebar, pulse glows, transition-all
- Kept: fadeIn (140ms), slideUp (200ms), hover color/surface step, press scale 0.98
- One easing: `cubic-bezier(0.22, 1, 0.36, 1)`
- Entrance stagger: max 6 items, 40ms delay
- Named transitions only (color, background, border, opacity, transform)

---

## Files Changed

1. **`src/App.css`** — Complete rewrite with design tokens, component classes, responsive breakpoints
2. **`src/App.jsx`** — Dashboard split into components, inline styles → CSS classes, emoji → lucide icons, framer-motion removed from dashboard, memoized computations

---

## Verification

- ✅ `npm run build` passes (production build ~270KB gzipped)
- ✅ Dev server runs at `http://localhost:5173`
- ✅ No console errors on load
- ✅ Responsive: sidebar drawer <1100px, grids collapse <760px
- ✅ Keyboard accessible (focus-visible, button semantics)
- ✅ Dark theme only (per product)

---

## Next Steps (if desired)

1. **Apply same system to other pages** — PropFirmOverview, RiskDrawdown, etc. still use old inline styles
2. **Add empty state moment** — rendered journal card for new users (see direction)
3. **Story video** — capture before/after with `unslop-story/story.html` and `scripts/story.mjs`
4. **Component library** — extract Card, Button, NavItem, MetricCard, Calendar into reusable components