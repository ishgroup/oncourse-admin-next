# 52. Test every request against the aim before building it

7 December 2026

Decided by Peter Maniatis, after reviewing a list of feedback items: requests are to be stress-tested against
what the client is for before anything is built, "otherwise i could feed you crap". This holds for his own
requests too.

**Decided**

- The aim of the client is written down in `AGENTS.md` ("The aim"), in five points.
- Every request is tested against it with five questions, also in `AGENTS.md`, and given one verdict: build as
  asked, build a simpler version, defer, or do not build.
- The verdict is told to the person who asked before building, and recorded in the pull request under a new
  heading in the template, "Tested against the aim".
- A request that fails is not built quietly in a reduced form; the person who asked decides with the verdict
  in front of them.

**Why**

The client was built around tasks. Feedback from expert users tends to pull it back towards parity with the
existing client. Both have a place, but without a test the order is decided by whoever asks last.
