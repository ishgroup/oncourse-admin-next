# AGENTS.md

Guidance for anyone, person or assistant, working in this repository.

## What this is

A new admin client for onCourse that runs beside the existing client (`client-html` in `ishgroup/oncourse`) against the same server. Baseline server release: 124.2.2.

## Rules

1. **No server changes.** This client uses the onCourse API as published. If something cannot be done with the existing API, record it in `docs/decisions.md` as an open question. Do not work around it.
2. **Nothing is lost.** Every function on the existing onCourse menu must be reachable from this client. `src/registry/registry.test.ts` enforces this. A function is removed from link-through only when its replacement here is complete.
3. **One registry.** Navigation, All areas and search read from `src/registry/`. Do not hard-code menu entries elsewhere.
4. **Design tokens only.** Colours, fonts and sizes come from `src/design/tokens.css`. No one-off colours. Controls are at least 44px high. Fonts are bundled, never loaded from an external site.
5. **Strict types.** TypeScript strict mode stays on. Do not use `any`.
6. **Rules apart from screens.** Logic that decides something (a blocker, a price, an eligibility) lives in a plain function with tests, not inside a component.
7. **Pull requests only.** Work on a branch, open a pull request with a plain-language summary and screenshots, and let the checks run. Only the repository owner merges.
8. **No secrets.** No credentials, tokens or customer data in the repository, in tests or in screenshots.

## Commands

```bash
npm run check                         # what CI runs
npx vitest run path/to/file.test.ts   # one test file
```
