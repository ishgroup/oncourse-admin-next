# 81. Classes are suggested before anything is typed

Date: 2026-12-09

## Decision

At the front desk and on pricing, clicking into the class search box shows a short list, "Starting soon, with
places left": up to six classes that are open for enrolment, not cancelled, start today or later, and are not
full, soonest first. Each has its own Add button. Typing replaces the list with the search, as before.

## Why

Starting from an empty box is daunting, and most enrolments at a desk are for a class that starts soon. A short
list answers the common case in one click and shows what a good search result looks like.

## People are not suggested

A front-desk screen can be seen by the person standing at the counter. Listing names nobody asked for would show
other people's names to them. The person box stays empty until something is typed.

## How it behaves

- The list is asked for once, when the box is first clicked, not on every screen load.
- If it cannot be read, nothing extra is shown and no error: the box still searches.
- Nothing typed goes into the question, so there is nothing to quote.

## Not done

Suggesting classes by what this college enrols in most, or the courses a chosen person has taken before.
