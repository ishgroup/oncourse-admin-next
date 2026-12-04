# Decisions

Recorded so the reasoning is not lost. Add to the end; do not rewrite history.

## 4 December 2026

**1. Client only.** The server, database and API definitions are not changed by this work. Decided by Peter Maniatis.

**2. Separate private repository, served beside the existing client.** The new client lives here and is to be served on the college's onCourse address under `/next/`. The existing client and the API stay where they are. Chosen over a module inside `ishgroup/oncourse` (public, and it would change the server package) and over building inside `client-html` (inherits its older form, routing and styling libraries).

**3. Link-through until rebuilt.** Every function on the existing menu (79 at release 124.2.2) is listed here and opens the existing screen until it is rebuilt. The client is therefore usable from the first slice.

**4. Nine areas.** Programs, Enrolments, People, Delivery, Finance, Marketing, Compliance, Reports, Setup, plus Today and All areas. The assignment of each function to an area is in `src/registry/functions.data.ts` and is open to revision.

**5. 'My view' storage.** Start in the browser. During the foundation slice, test whether the server's existing saved-filter store can hold it. Only if that fails, raise a one-line preference addition with the developers as an ordinary request.

**6. Owner and reviewer.** Peter Maniatis, for now. Before the client is used by any college with live data, a developer reviews the foundation, in particular sign-in and permissions.

**7. Sign-in and permissions.** The client shows nothing until a protected server path confirms there is a session (`POST /a/v1/access`); the person's name comes from `GET /a/v1/login`. A signed-out person is sent to the existing onCourse sign-in page; this client does not handle passwords. A function is hidden when the server says the user may not list the record type behind it (`POST /a/v1/access`). Functions with no record type behind them, such as Preferences, are always listed. The server remains the judge on every request.

**8. Image and registry (demo).** Each merge to `main` builds a small web server image and publishes it to GitHub's container registry under `ishgroup`. The package is public so the cluster can pull it without a stored credential; it holds only the built client, which any browser opening `/next/` receives anyway. This is for the Gippsland demo. Before the client serves a college with live data, the image moves to the ISH registry in AWS, set up by the engineers. Decided by Peter Maniatis, 4 December 2026.

## Open questions

- Can the deployment route `/next/` to a second service for one instance only?
- Can the outcome of a cancel, transfer or refund be previewed without committing it?
- Answered on Gippsland, 4 December. `GET /a/v1/login` answers 200 for anyone and carries only first and last name; it is exempt from the server's sign-in check (any path containing `login` is). Sign-in is therefore decided by the protected permission path, which answers 401 with no session. The session is shared between the existing client and `/next/` on the same address. Routing `/next` beside the existing client works as designed.
- After signing in on the existing page, the person lands in the existing client and must return to `/next/` themselves. A return address needs the existing sign-in page to support one.
- Permissions for functions with no record type behind them (preferences, automation, security) are not yet checked.
- Licence for this repository. The existing repository is AGPL-3.0; its client files carry an all-rights-reserved header.
