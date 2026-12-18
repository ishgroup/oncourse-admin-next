# 94. The sign-in page says whose onCourse it is

Date: 2026-12-18

## Decision

The sign-in page of the full client and of the front desk app shows the college's name and, where it has one, its
logo, in a centred card on a tinted page, with onCourse named beneath. Before, it said only "onCourse".

Staff should be able to tell at a glance that they are signing in to their own college's system. It is also the
first screen a new client sees.

## Where the name and logo come from

The server tells nobody anything before they sign in, and this client makes no server changes. So the college's
name comes from a small file placed beside the client when it is deployed for that college:

    brand.json    { "name": "Riverbend Community College", "logo": "logo.svg" }

- The file is fetched without cookies. A deployment without it shows plain onCourse, as now.
- The name is shown as text. The logo may only be a picture file sitting beside the client (`.svg`, `.png` or
  `.webp`, a bare file name). An address elsewhere is ignored, so the page never loads anything from another site.
- Without a logo, the college's initials stand in.

Putting the file in place is a deployment change in `ishgroup/argocd`, one pull request per college.

## What it does not do

- **No per-college colours.** Colours come from the design tokens only (rule 4). A college's identity here is its
  name and logo.
- **No new way to sign in.** Email and password, the authenticator code, taking over another session and the
  licence are unchanged. No "remember me": the server decides how long a session lasts. No sign-in by emailed
  code: the server has no such thing.
- **No password reset.** The server offers none to someone who is not signed in. "Can't sign in?" says who to ask.
- **Portals.** The student and company sites are in another repository and have their own decision to make.

## Proven

Tests for the file's rules and the page. Seen in the preview at 1440 and 390 wide. Not deployed anywhere.
