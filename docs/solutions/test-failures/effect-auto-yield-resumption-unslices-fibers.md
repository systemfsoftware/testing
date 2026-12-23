---
title: Effect 4.1.3 runs a resumed instruction before shouldYield, so a scheduler cannot learn the step owner from that call
date: 2026-12-23
category: test-failures
module: effect-sim-kernel
problem_type: test_failure
component: testing_framework
symptoms:
  - "KernelFailure: ran past 50001 steps with 1 fibers pending"
  - "A conformance run exits without recording a history after moving to effect 4.1.3 or newer"
root_cause: logic_error
resolution_type: code_fix
severity: high
tags:
  - effect-v4
  - scheduler
  - should-yield
  - sim-kernel
---

# A scheduler cannot learn a step's owner from the first `shouldYield` call

## Problem

Suites built on `effect-sim-kernel` that passed on effect 4.1.2 stalled on 4.1.3 and newer.

## Root cause

Effect 4.1.3 changed auto-yield resumption: the fiber runs its saved instruction before it asks the scheduler `shouldYield`. The kernel took a step's fiber from the first such call. When the saved instruction started a child, the child asked first, so the resumed fiber looked nested and fell back to `maxOpsBeforeYield` instead of being sliced.

## Fix

A task that resumes a yield the kernel forced is credited to the fiber that scheduled it, before the task runs. Only forced tasks: a fork's start task is scheduled by the parent but runs the child.

## Prevention

After an effect upgrade, bisect effect and the test harness separately before blaming either: here the newer harness and the newer effect each failed different scenarios, and one kernel change fixed both.
