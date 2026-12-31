---
title: Release tags on internal declarations trim public namespace exports
date: 2026-12-30
category: logic-errors
module: published-declarations
problem_type: logic_error
component: published-declarations
symptoms:
  - "A name a public namespace exports disappears from the packed declaration file"
  - "The API report marks a namespace export @internal while the previous npm release exported it"
  - "A strict consumer reports TS2694 for a namespace member"
root_cause: logic_error
resolution_type: code_fix
severity: high
tags:
  - public-api
  - release-tags
  - declaration-rollup
  - namespace-exports
  - strict-consumer
---

# Release tags on internal declarations trim public namespace exports

## Wrong assumption

An `@internal` tag on a declaration in an internal module is documentation for that
module only, and re-exporting the declaration from a public namespace still makes it
part of the shipped public API. In fact the declaration generator honors release tags
at the definition: every name a public namespace exports is public API, and `@internal`
at its definition removes that name from the namespace's exports in the published
declaration file and report, while the source namespace keeps exporting it.

## How to spot it

Trace each name a public namespace exports to its definition. Any `@internal` on such
a definition is a candidate trim. The API report or packed declaration file then omits
it, or marks it internal, even though the previous npm release exported it. Workspace
typechecking cannot see this because workspace resolution reads source, not the shipped
declaration files. Also read the repository lint rule for internal-directory exports
(`internal-export-jsdoc`), which requires that tag exactly where the declaration lives.

## The invariant

Every name a public namespace exports is public API. A declaration exported through a
public namespace must be public at its definition. Where a lint rule requires `@internal`
on every export in an internal directory, move the public declaration to a public module
rather than tagging it; keep `@internal` only on declarations no public namespace exports.

## What would have caught it

Compare exported names per entry and recursively per namespace between the packed
tarballs of the new build and the latest npm release tarballs, then compile a strict
`skipLibCheck: false` consumer that imports every entry and uses names inside each public
namespace. A top-level export-name diff or a consumer that only names top-level entries
misses a trimmed namespace member.
