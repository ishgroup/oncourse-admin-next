# 63. Screens are built from the design system's components, cleanly

Date: 9 December 2026. Status: agreed with Peter Maniatis (pathway A).

## Decision

The look is rebuilt from the onCourse design system's own components rather than adjusted in layers on top of the
old stylesheet. The working layer (server calls, checked saves, access, rules, registry and tests) stays as it is.

1. **The kit (this change).** His twelve components and his stylesheet come in unchanged
   (`design-system/components/`). `npm run tokens` writes them to `src/design/system.css`, leaving out only his
   type classes and the line loading Inter from Google. `src/ui/` draws each as React with his markup and classes.
   `/design` shows every component in each state, for product to check. The kiosk components are in his stylesheet
   but have no React yet: the kiosk is a separate build (decision 59).
2. **His pages, one pull request each,** rebuilt from `src/ui/` only and checked beside his clickthrough:
   Dashboard, Classes, Courses, Contacts, Enrolments, Invoices, Front desk, Timetable, Marketing, Automation.
3. **The old stylesheet goes.** When no screen uses it, `src/design/base.css` is deleted, not overridden.
4. **What we built that he has not designed comes back one at a time,** each tested against the aim and drawn from
   his components, or proposed to him where none fits.

## Kept from our build rules

Touch screens get 44px controls (his Button note asks for it). Money is confirmed before it is sent, so the
Undo toast is not used for money. A role sees only what it may open.

## Known differences to settle with product

His table shows capacity as a bar ("9/12"); Peter chose coloured squares for class fill (decision 51). The
components page shows his bar; which one the Classes page uses is Peter's call when that page is rebuilt.
