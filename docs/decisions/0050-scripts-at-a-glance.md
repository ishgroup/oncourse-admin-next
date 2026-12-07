# 50. Scripts at a glance on Today

7 December 2026

Asked for by Anne Flores on seeing the scheduled activity page: an at-a-glance version on the dashboard, the
last five to ten scripts that were triggered, with the full page one step away.

**Decided**

- Today, in the Everything view, has a "Scheduled scripts, latest" section, last on the page after Coming up: the scripts that ran most recently,
  newest first, each marked Ran or Failed with when, a line saying how many failed, and a "More" link to scheduled
  activity. Up to eight are shown.
- It uses the server's own list of recently run scripts, which is one request and holds the last ten.
- Each script name opens that script in existing onCourse (`/automation/script/<id>`, the same address the
  full page uses), where an admin reads the log, fixes the script or runs it again. Nothing about scripts
  is changed from this client.
- A role that may not read automation is shown nothing, not an error.
- The views for a single job (Front desk, Programs, Training, Finance) do not show it. A view keeps to its
  job; this can be switched on for any of them if the people doing that job want it.

**Left out**

- Which scripts are late. That needs each script's schedule, which is what the full page reads. The glance
  says what ran; the page says what should have.
