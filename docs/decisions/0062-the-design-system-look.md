# 62. The design system's look throughout

Date: 8 December 2026. Status: asked for by Peter Maniatis ("make us go there").

## Decision

The client takes the onCourse design system's look, not only its colours and type:

- A quiet white side menu with an icon per place, the open place tinted in brand indigo.
- A top bar that says where you are ("Teach / Classes"), with search across it and the person's initials.
- Page headers are the title and its actions: no number tile or coloured edge. An area's places show as tabs
  only on the area's own page; elsewhere the menu takes you there.
- A list's search, quick filters and table sit in one white card; the filter panel folds behind "More filters".
- Small pill quick filters; status badges with a dot; tables with quiet headers and generous rows.

## Control height changes (rule 4)

Controls are 36px high with a mouse or trackpad, the design system's own size, and 44px on touch screens, as the
design system does for touch. Before, 44px applied everywhere. WCAG 2.2 AA asks for 24px; 44px (2.5.5, AAA) is
kept where fingers are used. AGENTS.md rule 4 is changed to say so.

## Unchanged

How every screen works, every save, and what a role may see. This is a change of look only.
