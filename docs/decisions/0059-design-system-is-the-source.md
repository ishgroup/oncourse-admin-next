# 59. The onCourse design system is the single source of the look

Date: 8 December 2026. Status: accepted by Peter Maniatis.

## Decision

Sambid's onCourse Design System (product) is the single source of colours, type, spacing, shapes, statuses and
writing rules. Its files live unchanged in `design-system/`. `src/design/tokens.css` is generated from them by
`npm run tokens`, and `npm run check` fails if the generated file is out of date, so a change Sambid makes flows
through the next pull request and cannot drift.

What this client needs that the design system does not yet have is in `design-system/extensions.json`, each with
its reason, as a proposal to Sambid: area colours, the class fill colours, the now line, the motion curve, the
reading measure and the control border.

The build rules stay ours: nothing lost, no server changes, checked saves with three outcomes, a role sees only
what it may do.

## Where the client differs from the design system, and why

1. **Controls are 44px high**, not 36px. Our accessibility rule (target size); it overrides `size-control`.
2. **Fonts are bundled** (`@fontsource/inter`), never loaded from Google. Same typeface, no outside request.
3. **The timeline stays** on Today and the timetable (decision 55); his week list is the narrow-screen fallback.
4. **Money is confirmed before it is sent**, not undone after. An Undo cannot recall a card payment.
5. **Motion** follows decision 58 (small, quick, none for reduced motion).

## The kiosk is the front desk

The design system's kiosk is the same idea as our Front desk: a signed-in admin with a cut-down, very simple
screen, not a public self-service terminal. Its kiosk sizes (`size-kiosk-control`, `radius-kiosk`) apply to Front
desk. It still stops before payment (card payments stay on existing screens until a developer works alongside).
