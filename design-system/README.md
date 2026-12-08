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

## In this client

`design-system/components/` is copied unchanged from the hand-off. `npm run tokens` writes it, with his tokens, to
`src/design/system.css`, leaving out only his type classes and the line that loads Inter from Google (fonts are
bundled). `src/ui/` draws each component as React with his markup and classes. Every component, in each state, is
on one page at `/design` in the client, to check against the design system.
