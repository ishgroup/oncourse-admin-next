# onCourse Design System

The style and UI rules for the redesigned onCourse admin, Front desk and Kiosk. Every value here comes from the clickthrough demo (Version 7) and the UX review; build new screens from these tokens and components rather than from the classic screens.

- **Tokens:** `tokens.json` (compiled to CSS custom properties, such as `var(--brand)` and `var(--space-5)`).
- **Component CSS:** `components/bundle.css`, with every class prefixed `oc-`. Each component page shows its markup, states and rules.
- **Reference build:** the onCourse clickthrough demo. When this guide and the demo disagree, this guide wins.

## Principles

1. **Show what needs doing.** Every list and dashboard surfaces problems first: status badges, "Needs you", counts in the sidebar. A class with no tutor must look different from one that's fine.
2. **One place, one tab.** Lists and records open in the same window. The record panel sits beside the list; nothing opens a new browser tab.
3. **Plain and specific.** Short labels in sentence case, real numbers, real names. No "N/A", no "not set" without saying what to do.
4. **Forgiving.** Destructive or money actions confirm with a toast that offers Undo. Unsaved edits show a sticky bar. Errors appear next to the field.
5. **Readable all day.** 14px body text, near-black ink, 4.5:1 contrast for every word a person must read, labelled icon buttons.

## App shell and layout

| Area | Size | Behaviour |
| --- | --- | --- |
| Sidebar | `size-sidebar` 232px | Logo, Dashboard, then groups: Teach, Front desk, Money, Grow, with Settings at the bottom. Group labels 12px muted. Active item: `brand-soft` fill, `brand` text. |
| Top bar | `size-topbar` 60px | Breadcrumb (group / page), global search with ⌘K / Ctrl+K, avatar. |
| Main area | fluid, `bg` | 20px padding. List pages: list card + record panel side by side, 20px gap. |
| Record panel | `size-record-panel` 400px | Header (code, title, badges), tabs, sections, actions, optional unsaved bar. |

Breakpoints:

- **1181px and up:** full sidebar with labels; KPI tiles in four columns.
- **981–1180px:** icon-only rail (`size-rail` 68px) with tooltips; KPI tiles in two columns.
- **641–980px:** the record panel slides over the list from the right with a Back button; dashboard columns stack.
- **640px and below:** sidebar becomes a drawer opened from a menu button; tables hide columns after the second; page padding 12px. Nothing scrolls sideways.

The Kiosk hides the sidebar and top bar entirely and uses its own header.

## Colour

The palette is indigo-led with orange for data. Use each colour for its job only.

| Job | Token | Never use it for |
| --- | --- | --- |
| Main actions, selection, links | `brand` on `surface`, `brand-soft` tints | Status or decoration |
| Secondary brand moments | `periwinkle` | Body text on white |
| Data marks (bars, sparklines, charts) | `accent` | Text or buttons |
| Success | `ok` on `ok-soft` | Brand emphasis |
| Warning / needs a look | `warn` text, `amber` dot, `warn-soft` | Errors |
| Problem / error | `bad` text, `flame` dot, `bad-soft` | Warnings |
| Neutral or finished | `muted` on `off-soft` | Anything that needs action |

Rules:

- Status always has a word, not only a colour: "Overdue", never a red dot alone.
- One primary (`brand`) button per view or panel. Everything else is secondary.
- Cards are flat: `surface` with a 1px `line` border and `radius-xl`. Shadows only on popovers and modals.
- `faint` is for placeholders and decorative icons only.
- The admin app ships in light mode. Dark values exist for every token, so a dark theme can be switched on later without new colours.

## Typography

Inter throughout, loaded from Google Fonts (400, 500, 600, 700), with the system UI font as fallback. Codes and numbers that line up use `code` (monospace) or tabular figures (`font-variant-numeric: tabular-nums`).

- Admin text is 14px; nothing a person reads is smaller than 12px.
- Titles use tight tracking (-0.02em) and line height 1.1–1.25.
- Kiosk text starts at 18px, inputs 22px, titles 48px.
- Sentence case everywhere: "Add filter", not "Add Filter". Uppercase is not used for labels or menu groups.

## Spacing and shape

Spacing runs 4, 8, 12, 16, 20, 24, 32 (`space-1` to `space-8`). Cards and panels pad 20px; rows inside lists pad 11px × 14px (20px on the first column).

Radii: buttons and inputs `radius-md` 9px, cards `radius-xl` 14px, badges and chips `radius-pill`, kiosk cards `radius-kiosk` 20px.

## Icons

Line icons on a 24px grid, 1.8px stroke, round caps and joins, drawn at 18px in the admin app and 40px on kiosk start cards. Icons always sit next to a text label, or carry an `aria-label` and a tooltip when space forces icon-only (the collapsed rail). No emoji.

## Accessibility checklist

- Text contrast 4.5:1 (3:1 at 24px and larger); checked pairs are listed in each token's note.
- Every icon-only button has an `aria-label`; every input has a visible `<label>`.
- Focus ring: 2px `periwinkle` outline, 2px offset, on every interactive element (`:focus-visible`).
- Keyboard: Tab reaches rows, chips and buttons; Enter opens a row; Esc closes a panel, popover or modal; ⌘K / Ctrl+K focuses search.
- Touch targets: 44px minimum on touch devices, 60px in the Kiosk.
- Motion: one purposeful animation at most (the kiosk card reader); everything respects `prefers-reduced-motion`.

## Handing over to development

1. Load the tokens as CSS custom properties, then `components/bundle.css`.
2. Build components from the class names on each component page; keep the states shown there (hover, selected, disabled, error).
3. Copy and patterns: see the Patterns and Writing sections.
4. Questions this guide doesn't answer: check the clickthrough demo, then ask design before inventing a new pattern.
