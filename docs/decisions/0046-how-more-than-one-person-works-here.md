# 46. How more than one person works here

7 December 2026

Until now two parties worked on this client: Peter Maniatis reviewing and merging, and one assistant building.
More people are joining, including work on an assistant inside onCourse.

**Decided**

- `CONTRIBUTING.md` is the guide for anyone joining. `AGENTS.md` carries the same rules in short form.
- `main` is protected: changes arrive by pull request and the check must pass. A required approval is not
  switched on yet, because pull requests are currently opened and merged from the same GitHub account and it
  would block every merge. It should be switched on as soon as contributors use their own accounts.
- `docs/workflows.md` is the queue of what is next.
- New decisions are filed one per file in `docs/decisions/`, so parallel work does not collide in one document.
- A pull request template asks each change to say what it saves and what is proven.
- The assistant inside onCourse is built in this repository, in its own folder, behind a switch that is off by
  default. Its rules are in `docs/agent-brief.md`.

**Left out**

- Who may merge in `ishgroup/argocd`. That repository is shared with others and is Peter's to decide.
- Code owners. Worth adding once there are named people for named areas.
