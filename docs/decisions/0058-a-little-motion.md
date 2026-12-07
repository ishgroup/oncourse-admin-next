# 58. A little motion, where it tells people something

7 December 2026

From the motion check (decision 57 has its fixes). Asked for by Peter Maniatis. Tested against the aim: an
admin client is used all day, so motion is kept to what confirms an action or shows where something came from.
Plain CSS; no new dependency.

**Decided**

- One easing curve for everything that moves (`--ease-out`).
- Details unfolding under a row fade in and settle 4 px, 160 ms.
- Saved messages ("Note added", "Result saved", roll saved, certificate revoked) fade in and settle 2 px, 200 ms.
- Changing the view re-tints Today over 200 ms rather than swapping it.
- Buttons, view buttons and Today's task links give slightly (to 98%) while pressed, 120 ms.
- With reduced motion set, what appears fades without moving; nothing else animates.

**Not animated, by decision**

- Find anything (Ctrl K), the side menu, area tabs, sorting and paging: used constantly.
- Class squares and the timeline: information being read.
- Today's sections appearing in turn: seen many times a day, decoration only.
- The Timeline / List switch: a deliberate choice; instant reads more clearly.
