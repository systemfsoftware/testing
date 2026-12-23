---
title: A custom Effect scheduler cannot assume shouldYield is asked before a fiber's first instruction
date: 2026-12-23
last_updated: 2026-12-23
category: test-failures
module: effect-sim-kernel
problem_type: test_failure
component: testing_framework
symptoms:
  - "KernelFailure: ran past 50001 steps with 1 fibers pending"
  - "A conformance run exits without recording a history after an effect upgrade"
root_cause: wrong_api
resolution_type: code_fix
severity: high
tags:
  - effect-v4
  - scheduler
  - should-yield
  - auto-yield
---

# A custom Effect scheduler cannot assume `shouldYield` is asked before a fiber's first instruction

## The wrong assumption

"Whichever fiber calls `shouldYield` first in a task is the fiber that task is running."

That held while every instruction was preceded by the call. Since effect 4.1.3, a fiber resumed from an automatic yield runs its saved instruction first and asks afterwards. If that instruction starts a child, the child asks first. The scheduler then takes the child for the step's fiber and treats the resumed fiber as nested, so it stops slicing it.

The mistake sat in `makeKernel` of `@systemfsoftware/effect-sim-kernel`. The owner of a resumption the scheduler forced is already known when the task is queued. It does not need to be inferred from a later callback. A fork's start task is different: the parent queues it and the child runs in it.

## How to spot it

Simulated runs that were stable start hitting the step budget, or end without a history, on a newer effect patch release, while the same programs finish under effect's own scheduler. The kernel's own suite can stay green, because it needs a child started by exactly the resumed instruction.

## What would have caught it

A kernel scenario in which a sliced fiber forks a child as the first instruction after a yield, run against each effect release the peer range admits. No such scenario exists yet.

Upgrade effect and the test harness separately when both move: a failure after a joint bump does not say which one changed behaviour.
