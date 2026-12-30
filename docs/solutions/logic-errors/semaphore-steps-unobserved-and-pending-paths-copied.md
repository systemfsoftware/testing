---
title: A shared primitive with private fields still needs observed state, and pending paths must share prefixes
date: 2026-12-29
last_updated: 2026-12-29
category: logic-errors
module: effect-sim-kernel
problem_type: logic_error
component: testing_framework
symptoms:
  - "Searching a two-caller program that uses a Semaphore explores every step as preemptable and reports pruning disabled"
  - "A bounded search with many pending schedules exhausts memory while the pending queue holds one full path copy per branch"
root_cause: logic_error
resolution_type: code_fix
severity: high
tags:
  - effect-v4
  - semaphore
  - pruning
  - search
  - memory
---

# A shared primitive with private fields still needs observed state, and pending paths must share prefixes

## Wrong assumption

`Unobserved` treated `Semaphore` as a primitive the kernel could not watch and named it in `Bound.pruning.disabledBy`, so `Search` turned pruning off for every program that used one. A semaphore's permits and waiters are plain own fields on the instance, not prototype fields, so the Ref/Deferred field hook could not see them and no method hook can replace it: `take` and `release` build Effects at call time and read state only when those Effects execute.

Pruning also stored each pending schedule as a fresh decision array. `altBranch` copied the whole prefix for every alternative, and the queue never released finished entries, so memory grew as pending schedules times path length. `state.collected` grew by every run's primitive names as well.

## What works instead

A Semaphore is observed like a Ref or Deferred. The first method or getter touch adopts the instance: its own permit, taken, waiter and lower-bound fields move into symbol slots behind prototype accessors, and every get or set marks the current step's shared touch set. Intercepting the methods alone would miss execution, because they only build Effects; intercepting the fields through the accessors catches initial acquisition, waiting, release, wake-up, resize, release-all, and scoped release alike. The adoption runs on every kernel run, not only inside `Search`, so `StepRecord.visible` is accurate for plain runs too.

A pending schedule stores a link to its parent path node plus its decision, and its length. A run materializes the array once when it starts; siblings share the prefix chain instead of copying it. Finished queue slots are cleared and the finished prefix is compacted, and collected primitive names live in a set. The bound stays honest: `Semaphore` is no longer an `UnobservedPrimitive`, while `Queue`, `PubSub`, `Latch` and a shared scope finalizer still disable pruning and are named.

A scope finalizer stays unobserved. A `Scope` is a plain object with its own `state` field, and `scopeMakeUnsafe`, `scopeAddFinalizerUnsafe` and `scopeCloseUnsafe` read and write it directly. There is no prototype or method to wrap, and a standalone `Scope.makeUnsafe` never passes through fiber context, so a context-installed observer would miss real races.

## How to spot it

A shared primitive with own data fields that are read inside closures returned by its public methods cannot be observed by wrapping those methods; the write must be caught at field access or be declared unobserved. A pending queue that runs out of memory while `bound.runs` is still small is copying prefixes per branch rather than sharing them, or retaining finished entries.

## What would have caught it

A search of a program that uses a Semaphore must keep `Bound.pruning.enabled` true and agree with an unpruned search on whether a failure exists; a scenario asserting the old unobserved bound would have failed. Searching a Semaphore program both pruned and unpruned and comparing whether a bad order exists catches a missed visible touch, and a race that needs a waiter's wake-up catches a wake-up step left unobserved. A path-sharing invariant says pending schedules share parent nodes and every finished schedule is dropped from the queue before the next run starts. The queue's prefix-trimming invariant covers only dropping the finished prefix from a buffer so the pending tail stays in order; it says nothing about search order or shared path nodes.
