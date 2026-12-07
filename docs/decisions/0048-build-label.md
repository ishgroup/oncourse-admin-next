# 48. A build label in the menu

7 December 2026

With more than one person changing the client, anyone looking at the demo needs to know which build they are
looking at, and whose change it was.

**Decided**

- The menu shows, above "Signed in as": the build number and short commit, who last updated it, and when, in
  Melbourne time whatever the reader's own clock.
- The build number is the image workflow's run number, which only goes up.
- "Last updated by" is the author of the pull request whose merge produced the build, by the name they have
  set on GitHub, or their login when they have set none. For a commit that is not a merge it is whoever pushed.
- The pull request's number and title are the label's tooltip.
- The values are worked out in the image workflow, passed to the build as arguments, and compiled in. Nothing
  is asked of any server at run time. A local build or the preview says "Local build" and nothing else.
- Each value is read into the environment in the workflow, never written into a command, and kept to one
  line, because a pull request title is text someone typed.

**Left out**

- A history of builds. GitHub holds that.
- Showing which build the server itself is on. That is the server's to say.
