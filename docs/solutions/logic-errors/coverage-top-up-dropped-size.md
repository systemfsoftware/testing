---
title: Coverage top-up draws dropped the property generation size
date: 2026-12-29
category: logic-errors
module: vitest
problem_type: logic_error
component: testing_framework
symptoms:
  - "A cover label that needs a larger input fails as uncovered even though the property sets a larger arbitrary size"
  - "A cover minimum far below the judge's reachable range never fails and never reports itself invalid"
root_cause: logic_error
resolution_type: code_fix
severity: medium
tags:
  - property-testing
  - coverage
  - sampling
---

# Coverage top-up draws dropped the property generation size

## Wrong assumption

The coverage judge tops up undecided classes after the property's own runs. Its top-up draw called `Arbitrary.sampleEffect` with only `count` and a derived `seed`, assuming sampling inherited the effective check options. `SampleOptions` has its own defaults and does not read `CheckOptions`, so `size` fell back to the default even when the property requested a larger one. A label that needs the larger size could never occur in the top-up, was reported as uncovered, or was judged against the wrong distribution. `maxDiscards` has the same split: it is accepted by both option types and must travel with the top-up sample when configured.

The same coverage judge has a second unreachable branch: a positive minimum at or below the Wilson upper bound for zero hits at the draw cap can never satisfy `uncovered`. The judge counts draws to the cap and returns no failure, so the declaration looks valid while the class is unchecked. The bound comes from `DRAW_CAP`, `TAIL_Z` and the Wilson formula; it is not a number to restate in the validation site.

## How to spot it

Look for a second sampling call built from partial options next to the primary check call. List the fields shared by `CheckOptions` and `SampleOptions` and verify every shared field is forwarded, rather than relying on defaults matching. Look at any refusal test whose failure condition has a numeric threshold that cannot be reached across its loop bound: derive whether the loop can ever enter the state and validate the declaration against that derived bound before running. A test that only checks a clearly failing value can miss a threshold that is unreachable only in a narrow lower interval.

## What prevents it in the code

Every `sampleEffect` call in the property package builds its options through `sampleOptionsOf`, which copies the effective check options' shared fields (`size`, `maxDiscards`, `seed`) into `SampleOptions`. Coverage top-up and matching-field validation spread that result and override only their own batch count and derived seed, so one mapping owns the conversion and a new shared option cannot reach one draw while missing another. The coverage minimum bound is computed from the judge's own constants and checked at property registration, so the refusal threshold stays tied to the judge it protects.
