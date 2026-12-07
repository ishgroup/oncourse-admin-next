# Working on this client

This is the guide for anyone joining the work, with or without an AI assistant. It says how a change gets from
your machine to the demo, and the rules every change follows. `AGENTS.md` holds the same rules in the short
form an assistant reads.

## What you are working on

A new admin client for onCourse. It runs beside the existing client against the same server and the same data.
It does not change the server. Anything not rebuilt here still opens the existing screen.

Read these before your first change:

| Document | What it tells you |
|---|---|
| `docs/workflows.md` | What office staff do, in order of how often, and whether each task works here yet. **This is the queue.** |
| `docs/decisions.md` and `docs/decisions/` | Every design decision and the reason for it. |
| `AGENTS.md` | The working rules, short. |
| `docs/agent-brief.md` | Only if you are working on the assistant inside onCourse. |

## Getting started

```bash
npm ci
npm run check            # type check, tests and build; exactly what the pull request check runs
npm run dev              # the client at http://localhost:5173/next/ (needs an onCourse server on the same address to sign in)
npm run preview:build    # builds dist-preview/preview.html: the whole client on invented data, no server needed
```

You do not need the demo, or a login, to build and check a change. Every server call has a stand-in in
`src/fake-server.ts`; tests and the preview both run on it.

## How a change is made

1. **Pick one thing** from `docs/workflows.md`, or agree a new one with Peter. Say in the pull request which row it is.
2. **Branch from `main`.** Name it for the change, for example `mark-roll` or `fix-timetable-columns`.
3. **Build it with its tests.** Extend `src/fake-server.ts` to behave as the real service does, including how it refuses.
4. **Look at it** in the preview at desktop and phone widths.
5. **Run `npm run check`.**
6. **Open a pull request against `main`.** Use the template. Say plainly what is proven and what is not: "tests
   pass" and "used against the demo" are different claims.
7. **Peter reviews and merges.** Nobody merges their own work unseen.
8. **Deploy is a separate step.** A merge to `main` builds an image. The demo runs it only when the image is
   pinned in `ishgroup/argocd` (`prod/admin-next-tafevic.yaml`) by its own pull request. Allow three minutes
   after that merge.

Keep pull requests small. Two people working at once will cross less, and a small change is reviewed properly.

## Rules for every change

**The server**

- No server changes. This client uses the onCourse API as published. If the API cannot do something, record
  it as an open question; do not work around it.
- Read the server code before you call a service that saves. Several behave in ways their definitions do not
  say. The note service, for one, can answer "done" when it has failed.

**Anything that saves**

- One save feature per pull request.
- Send only what changed, or the whole record exactly as it was read with only the intended fields altered.
  Never rebuild a record from the fields this client happens to display.
- Three outcomes, always told apart: saved; refused ("Nothing was saved", with the server's reason); unknown
  (no answer came, so it may or may not have saved; never offer a blind retry).
- A save that is costly to undo gets a step where the details are read back before anything is sent.
- First real use of a new save is on the Gippsland demo, on a demo record.
- Passwords, payments and compliance output get a developer's review before any college uses them. This
  client does not take card details.

**Data and privacy**

- Invented data only in tests, the preview, screenshots and documents. No real names, emails or record text.
- No credentials, tokens or keys in the repository, ever.
- Real colleges are read-only and counts-only. Nothing from a real college's records is copied anywhere.
- Do not read what a screen does not need. Tests hold this for tax file numbers, equity details and similar.

**The interface**

- A role sees only what it may do: a task or menu entry the server would refuse is left out, not shown and refused.
- A view (Front desk, Programs and so on) changes what is shown. It is never used as access control.
- Design tokens only (`src/design/tokens.css`). Controls at least 44px high. Fonts bundled.
- Say where the person is. Every page sits in one of the nine numbered areas.
- Plain words. Name things as office staff do, not as the code does.

**Code**

- TypeScript strict; no `any`.
- A rule that decides something lives in a plain function with tests, apart from the screen that shows it.
- One registry for navigation (`src/registry/`).

## Recording a decision

When a change settles a question others would otherwise re-open, write it down in the same pull request.

- Add one file: `docs/decisions/NNNN-short-title.md`, using the next free number.
- State what was decided, why, and what was deliberately left out.
- Do not append to `docs/decisions.md`. It holds decisions 1 to 45 and is kept as history. One file per
  decision means two people's changes do not collide.

## Who decides what

- **Direction and merges:** Peter Maniatis.
- **What is next:** `docs/workflows.md`. If you want to work on something not listed, raise it first.
- **Deploys:** merges in `ishgroup/argocd` go live on shared infrastructure. Raise the pull request; Peter merges.

## If you are unsure

Open a draft pull request and ask there, with what you found. A question with evidence is quicker to answer
than a finished change that went the wrong way.
