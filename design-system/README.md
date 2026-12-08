# The onCourse design system

**Owned by Sambid Bajracharya (product).** These files are copied unchanged from his onCourse Design System
(handoff of 8 December 2026). They are the single source of colours, type, spacing, shapes, statuses and
writing rules for this client.

| File | What it is | Who changes it |
|---|---|---|
| `tokens.json` | Colours (light and dark), type, spacing, radius, shadow and size tokens | Sambid: replace it with his newer export |
| `DESIGN-SYSTEM.md`, `Patterns.md`, `Writing.md` | His principles, patterns and writing rules | Sambid |
| `extensions.json` | What this client needs that his system does not yet have, each with its reason | Proposed to Sambid; he adopts, replaces or rejects each |

`src/design/tokens.css` is **generated** from these two JSON files by `npm run tokens`. Never edit it by hand:
`npm run check` fails if it differs from what the files produce.

To take a new version of the design system: replace `tokens.json` with Sambid's export, run `npm run tokens`,
look at the preview, and open a pull request.
