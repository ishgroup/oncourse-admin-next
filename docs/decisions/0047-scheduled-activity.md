# 47. Scheduled activity: did the scripts run

7 December 2026

Colleges rely on the existing Automation screen to see that their scheduled scripts have run: reminders,
exports, overdue notices. The new client listed scripts but said nothing about whether they ran.

**Decided**

- `/scheduled`, linked from Setup and Reports, lists every script that is switched on, in three groups: runs on
  a schedule, runs when something happens, run by hand. Each shows when it runs in words, its last run, how it
  stands, and its recent runs.
- A scheduled script is marked for a look when its last run failed, or when it has not run within a generous
  allowance for its schedule (hourly 3 hours, daily 30 hours, weekly 8 days). What needs a look comes first.
- It never says a script ran when no run is recorded. A custom schedule is shown as written and is not judged
  late; an event script that is quiet is not a fault.
- It reads the script list, then each switched-on script's own record, which carries its trigger and its
  recent runs from the audit log. It reads only.
- Each script links to the existing screen, where scripts are switched on, changed and run.

**Left out**

- Changing, switching on or running a script. Scripts are code that runs on the server with wide reach;
  editing them stays on the existing screen.
- Reading a custom schedule into words. Getting that wrong would mislead more than showing it as written.
- The other automation catalogues (message templates, export and import templates, reports) already have
  read-only pages here. The registry entry for Automation still opens the existing screen, since editing is not rebuilt.

**Not yet proven**

Built against the service's definition. The status text of a run ("Script failed") and the value of a
switched-on script's status ("Enabled") are read loosely, by matching "fail" and "enabled", because their
exact wording has not been seen on a live server.
