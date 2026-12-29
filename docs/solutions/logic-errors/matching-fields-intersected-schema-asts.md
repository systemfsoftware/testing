---
title: Matching property fields by walking schema ASTs duplicates Effect's schema interpreter
date: 2026-12-28
category: logic-errors
module: vitest
problem_type: logic_error
component: testing_framework
symptoms:
  - "A property's matching-field pair needs a hand-written pool of constants because independent draws never make two fields equal"
  - "Field matching has a large switch over schema AST nodes, most branches unreached by tests, and breaks when Effect adds a node"
root_cause: logic_error
resolution_type: code_fix
severity: medium
tags:
  - property-testing
  - matching-fields
  - schema
---

# Matching property fields by walking schema ASTs duplicates Effect's schema interpreter

## Wrong assumption

`matchingFields` needs to make two field paths hold one value on part of the draws. The first implementation assumed that meant computing a shared value domain by intersecting the two field schemas, which led to a local interpreter over Effect's schema AST: classify nodes, enumerate their allowed values, and build a new arbitrary from the intersection.

That duplicates Effect's own schema semantics. Effect owns the node set and its meaning; a local walk must grow whenever Effect adds a node, and most of its branches are never exercised by ordinary schemas. The interpreter was also unnecessary. A drawn value already contains a value from each field's schema, so a matching draw can copy one path's existing value to the other and let Effect validate the changed input against its own schema. A direction that the schema refuses is tried the other way; if both are refused, the draw stays as it is. A pair that can never be valid is found by sampling the input a fixed number of times and seeing no accepted copy, not by reconstructing its domains. Later pairs must preserve earlier matches when paths overlap.

## How to spot it

Look for a local switch or dispatch table over another library's AST node tags, especially one whose tests reach only primitives, objects and unions. The smell is strongest when the library already exposes a validator such as `Schema.is`: the local code is trying to predict what that validator will accept instead of calling it.

## What would have caught it

A review rule against a second interpreter for Effect schemas would have refused the design before tests. A behavioural check alone would have needed a schema using an AST node outside the interpreted subset, because primitive, object and union schemas all pass through the duplicated walker.
