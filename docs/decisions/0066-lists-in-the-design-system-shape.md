# 66. Lists in the design system's shape

Date: 9 December 2026. Status: step 3 of decision 63, starting with Classes.

A list the design system has designed is rebuilt as one card (title and count, search, quick filters, the table)
with the record in a panel beside it, from `src/ui` only. A spec per record type (`src/lists/system/`) says which
columns to ask for and how to say each row: code over name, one status badge and a second only for a separate
problem, capacity as the bar.

- The columns are asked of the server's plain list (`/list/plain`), so every person sees the same columns whatever
  their saved layout; the count comes from the list service. Read only.
- Every list keeps its full form, with every filter, saved filter, tag, column and sort, at `/lists/<key>`,
  linked from the rebuilt list as "All filters and columns". Nothing is lost.
- The panel shows his Overview: three numbers, the details, and the way to the full record. His other tabs
  (Students, Activity) and the panel's actions come with each record's rebuild.
- Left out: the checkbox column and bulk bar (each bulk action is a save, so each is its own change), and
  "New class" (classes are not created in this client yet).
