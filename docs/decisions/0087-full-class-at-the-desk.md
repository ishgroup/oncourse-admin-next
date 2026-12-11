# 87. A full class at the front desk

Date: 2026-12-12

## Decision

The front desk never enrols into a full class. A full class still shows in the class search, quieter, and its
button reads "Waiting list" (or "Full" where the course keeps no waiting list) in place of "Add". Choosing it
offers one waiting list entry: in the first chosen person's name, for as many places as people chosen.

A class that is already chosen and has since filled, or arrives full from a link, blocks the payment step and says
so. The server would refuse it at pricing; the desk says it sooner and in plain words.

## How it saves

The same service the course page uses (decision 77): `POST /list/entity/waitingList`, with nothing stated beyond
who, which course and how many places. Saved, refused (with the server's reason, such as an entry that already
exists) and unknown are told apart; an unknown answer is not tried again.

## Why one entry, not one per person

A waiting list entry on the server is a contact and a number of places. One entry for two places is how the
existing screens record a pair waiting together, and it is one save with one outcome to report.

## What changed in shared code

- The class search reads two more columns: the class's course and whether that course keeps a waiting list.
- The finder's button label can vary by result. Every other use still says "Add".

## Proven

Tests for the rules and the screen (11). On the Gippsland demo the two new columns were read successfully and the
role check for adding to waiting lists answered (12 Dec 2026). A waiting list entry has not been made from the
desk on the demo yet.
