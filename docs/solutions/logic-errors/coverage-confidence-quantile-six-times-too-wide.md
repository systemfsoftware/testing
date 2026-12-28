---
title: A coverage check with a confidence quantile six times too wide passes classes that never occur
date: 2026-12-27
category: logic-errors
module: vitest
problem_type: logic_error
component: testing_framework
symptoms:
  - "A property passes although one of its declared coverage classes is never reached"
  - "A property with a class just above its minimum takes tens of seconds, all of it spent drawing coverage samples"
root_cause: logic_error
resolution_type: code_fix
severity: high
tags:
  - property-testing
  - coverage
  - wilson-interval
  - normal-quantile
---

# A coverage check with a confidence quantile six times too wide passes classes that never occur

## Problem

`judgeCoverage` in `@systemfsoftware/vitest` keeps drawing until a Wilson interval says whether each class is above or below its minimum. A class still undecided at the draw cap passes. The interval's normal quantile came out as 36.65. For the documented certainty of 10^9 it is 6.109.

A quantile that is too large makes the interval too wide, so the check decides too rarely:

- **It failed open.** After `n` draws with no hit, the upper bound is `z² / (n + z²)`. At the cap of 100,000 draws that was 0.0133, so a class required in 1% of draws and never reached stayed undecided and passed.
- **It was slow.** A class at 11.7% against a 10% minimum always drew to the cap. With the right quantile it settles in about 3,700 extra draws.

## Root cause

The quantile came from a hand-written rational approximation with three mistakes:

1. The polynomial helper folded with `reduceRight`, over coefficients listed highest power first. That evaluates the polynomial backwards.
2. The denominator lacked its trailing 1.
3. The approximation gives the lower tail, which is negative, while the interval expects a positive quantile. The first two mistakes happened to produce a positive number, so this one was invisible.

The scenario that covered the check used a class with a minimum of 0.9. A class that far below its minimum fails under almost any quantile, so the scenario passed on the wrong one.

## Solution

The certainty is a constant, so its quantile is too. The approximation is gone and the value is a literal:

```ts
const TAIL_Z = 6.109410204869
```

Python's standard library gives the same number independently: `-NormalDist().inv_cdf(1 / (2 * 10**9))`.

Correcting only the first two mistakes gives -6.109, which fails healthy classes as well. A test with only the never-reached class would have accepted that.

## Prevention

Test a statistical gate on both sides, close to where it decides: one case it must refuse at a small minimum, and one it must pass. A case far from the boundary passes under a badly wrong constant.

Check a computed statistical constant against an independent source before trusting it. When its inputs are all constants, write the value down instead of computing it.
