# Unslop Audit — Trading Journal Pro Dashboard (Home Tab)

**Product:** A trading journal for prop firm traders — track trades, measure consistency, manage challenge rules, and review psychology.
**Screen:** The `home` tab in `src/App.jsx` (lines 837–1115), the main dashboard.
**Theme:** Dark only.

---

## Signs of Slop Found

### Surfaces & Color
1. **Radial gradient blobs behind everything** (`App.jsx:601-602`) — three overlapping `radial-gradient` ellipses in green/blue/purple at low opacity. *Fix: one neutral page background from a tinted ramp.*
2. **SVG noise overlay** (`App.jsx:602`) — `feTurbulence` fractal noise at 3% opacity. *Fix: remove; depth from surface steps.*
3. **Gradient headline text** (`App.jsx:919`) — `linear-gradient(135deg, #ffffff 0%, #00FF88 60%, #3b82f6 100%)` with `WebkitBackgroundClip: text`. *Fix: solid primary text color.*
4. **Glowing metric cards** (`App.jsx:944`, `974`) — `whileHover` adds `boxShadow: 0 12px 40px ${card.glow}` where glow is a colored rgba (green, red, blue, orange, purple). *Fix: quiet surface step on hover, no colored glow.*
4. **Colored borders per card** — green, red, blue, purple, orange borders on metric cards (`App.jsx:574-588`, `582-588`). *Fix: one hairline border from the neutral ramp at 8% opacity.*
5. **Multiple near-identical text tints** — over a dozen `rgba(255,255,255,0.xx)` values for text roles. *Fix: three roles (primary, secondary, muted) from one ramp.*
6. **Accent used everywhere** — `#00FF88` on borders, glows, dots, text, buttons, sidebar active state, calendar nav. *Fix: accent only on primary action, selection, one key figure.*
7. **Sidebar logo gradient wordmark** (`App.jsx:732`) — `linear-gradient(135deg, #ffffff 0%, #00FF88 100%)` as text fill. *Fix: solid wordmark in primary text, simple flat mark if needed.*
8. **Quick-add button gradient** (`App.jsx:1193`) — `linear-gradient(135deg, #00FF88 0%, #00CC6A 100%)`. *Fix: primary button from ramp (off-white with dark text) or accent with contrast.*

### Type
9. **Headline at weight 800** (`App.jsx:919` `fontWeight: 800`). *Fix: 400–500, hierarchy from size.*
10. **Uppercase tracked labels** (`App.jsx:853, 866, 885, 887, 963, 1067, 1079, 1085`) — `textTransform: 'uppercase', letterSpacing: '0.08em–0.1em'`. *Fix: sentence case, normal tracking.*
11. **Too many sizes/weights** — 0.6rem to 3rem, weights 400–800. *Fix: scale from tokens, weights 400/500.*
12. **Mixed number formats** — some `$48,210`, some `$124,860.40`, some bare numbers, some `%` suffixes. *Fix: one format per metric, `tabular-nums`.*
13. **Negative letter-spacing on display** (`App.jsx:919` `letterSpacing: '-0.03em'`). *Fix: 0 or slightly negative only ≥56px.*
14. **Small text with uppercase + tracking** (`App.jsx:929` `fontSize: '0.8rem'` with uppercase). *Fix: sentence case, no tracking on small text.*

### Icons
15. **Emoji as nav icons** (`App.jsx:351-387`) — ⚡ 🏆 🏢 📉 📈 💰 ⚙️ 📗 🎯 ☁️ 📘 🖼️ 📊 📝 📓 📅 🤖 ⚙️. *Fix: one line icon set (lucide), 16–18px, stroke 1.5.*
16. **Emoji in card title** (`App.jsx:887`) — 🧠. *Fix: remove or line icon.*
17. **Icons in many sizes/colors** — sidebar 1.1rem, calendar 0.6rem, colored per state. *Fix: one size, text-role color.*

### Spacing
18. **Arbitrary one-off values** — `padding: '20px'`, `'16px'`, `'24px'`, `'28px 24px'`, `'18px'`, `'12px 14px'`, `'6px 12px'`, `'10px 12px'` — not all on 4px grid. *Fix: snap to 4, 8, 12, 16, 20, 24, 32…*
19. **Uneven card paddings** — left column cards 20px, center hero 28px/24px, metric cards 20px/16px, right column 24px/18px. *Fix: one padding per card tier.*
20. **Inconsistent gaps** — `gap: '1.5rem'` (24px), `gap: '16px'`, `gap: '12px'`, `gap: '8px'`, `gap: '4px'`. *Fix: consistent scale per layout level.*
21. **Sidebar nav rows** — `padding: '10px 12px'`, `gap: '4px'`, height ~36px but not enforced. *Fix: 32–36px rows, 2–4px gap, section label 24 above / 8 below.*
22. **Calendar day cells** — `gap: '4px'`, aspect-ratio 1, but header gap differs. *Fix: align to grid.*

### Copy
23. **Generic headline** — "Trading Dashboard" could fit any trading product. *Fix: say what this product does for whom, e.g. "Your prop firm challenge, tracked."*
24. **Section labels as uppercase** — "Performance Profile", "Day of Week", "Psychology Bleed", "Account Growth Pipeline", "Prop Firm Challenge", "Recent Executions". *Fix: sentence case.*
25. **Metric labels uppercase** — "Win Rate", "Total P&L", "Profit Factor", etc. *Fix: sentence case.*
26. **Changes without reference** — cards show raw values (`72%`, `$1,240`, `1.84`) with no "vs last month" or period. *Fix: add comparison period.*
27. **"Psychology Bleed" with brain emoji** — hype framing. *Fix: plain label, e.g. "Rule breaks".*

### Components
28. **Glowing pills/boxes for metrics** — every metric card has colored glow on hover. *Fix: quiet surface step.*
29. **Charts with multiple gradients** — radar (green fill), bar (green/red gradients), area (split green/red gradient). *Fix: one accent per chart, neutral steps for rest.*
30. **Equal metric cards in a row** — 4 cards same width, same layout, each with animated number. *Fix: vary widths; one main chart, compact stats.*
31. **AnimatedNumber on every metric** — counts up on mount. *Fix: static numbers; animate only changed values.*
32. **MagneticCard tilt on hover** — 3D parallax tilt (`App.jsx:60-92`). *Fix: remove; color/surface step only.*
33. **Quick-add floating button** — gradient pill, pulse animation, always visible on home. *Fix: quiet primary button in header or toolbar.*
34. **Live indicator dot** — pulsing green dot in header (`App.jsx:814`). *Fix: static dot if live, or remove.*

### Motion
35. **Breathing/pulsing glows** — background radials, live dot, metric card glows. *Fix: static.*
36. **MagneticCard 3D tilt** — `useSpring` with `stiffness: 300, damping: 30` on mouse move. *Fix: remove.*
37. **Hover scale on cards** — `whileHover={{ y: -4 }}`, `whileHover={{ scale: 1.05 }}`, `whileHover={{ x: 4 }}`. *Fix: color/surface step, press scale 0.97–0.98.*
38. **Staggered entrance on load** — every section, every card, every metric animates in with delays (`App.jsx:840-862`, `909-1055`, `1060-1113`). *Fix: one short fade+rise with 40–60ms stagger, max 6 items.*
39. **Sidebar spring animation** — `type: 'spring', bounce: 0, duration: 0.4`. *Fix: ease-out 220ms.*
40. **Calendar day hover scale** — `whileHover={{ scale: 1.08 }}`. *Fix: surface color change only.*
41. **Transition-all** — many inline `transition: 'all 0.2s'`, `transition: 'all 0.3s'`. *Fix: named transitions (color, background, border, opacity, transform).*

### Layout
42. **Three-column desktop layout** — left 22%, center fluid, right 20% (`App.jsx:1135-1136`). *Fix: dashboard proportions — sidebar 240–280px, content fluid capped ~1440–1600, page padding 24–32.*
43. **Hero area stacked and centered** — headline + stats centered in a gradient box (`App.jsx:914-935`). *Fix: asymmetric split or text over large product view; but this is an app dashboard, not a landing hero — keep real app shell.*
44. **Dead empty band** — viewport-height shell with content that may not fill it. *Fix: compose first screen as whole; let content determine height.*
45. **Sidebar as slide-over drawer** — mobile-first slide-in, not persistent. *Fix: persistent sidebar at desktop; drawer only <1024px.*

---

## Direction

**Product.** A trading journal that helps prop firm traders track every execution, measure consistency against challenge rules, and review psychology so they pass funded-account evaluations.

**Character.** Calm, exact, a little warm.

**World.** The trader's desk at 6 AM — paper journals, pencil marks, coffee, screen glow, quiet before the open. Tint: warm graphite (paper/ink warmth).

**Moments.**
1. The equity curve chart — one rich area chart where green/red split means something (above/below breakeven), drawn with soft curves and a muted grid.
2. A rendered trading journal card — a physical index card with pencil entries, sitting on the desk, as the empty state or onboarding moment.

**Signature.** A pencil-underline on the active nav item (a 2px warm-amber line, like a ruled margin), used nowhere else.