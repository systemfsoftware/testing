---
title: Release tags decide the shipped declaration surface, so an internal tag can break another package
date: 2026-12-30
category: logic-errors
module: effect-sim-kernel
problem_type: logic_error
component: published-declarations
symptoms:
  - "A strict consumer of the packed tarballs reports TS2694: Namespace 'Kernel' has no exported member 'Decision'"
  - "Workspace typechecking passes because consumers read source, while the shipped declaration file trims the member"
  - "The API report shows the type as @internal even though another package's public report names it"
root_cause: logic_error
resolution_type: code_fix
severity: high
tags:
  - public-api
  - release-tags
  - declaration-rollup
  - strict-consumer
---

# Release tags decide the shipped declaration surface, so an internal tag can break another package

## Wrong assumption

A release tag like `@internal` is documentation, and trimming is cosmetic because the source
still exports the symbol. In fact the trimmed declaration file consumers install drops
`@internal` members from an entry's export list. A type re-exported through a namespace can
sit in the source namespace and still be missing from the shipped namespace, and workspace
typechecking cannot see it: workspace resolution reads source, not the shipped declarations.

## How to spot it

Another package's public declarations name a type through a namespace member that is tagged
`@internal` in its defining package. Its API report records the release tag, so an `@internal`
member referenced from another package's public report is the signal. The failure then appears
only when the shipped declaration files are compiled together: TS2694 for the namespace member
on consumers of the packed tarballs.

## The invariant

The release tags of a package's declarations define its public surface. Any type named by
another package's public API must be public at its definition; a namespace member another
package names cannot remain `@internal`. Trimming must not remove a type from the export list
of a package that another package's declaration file imports from.

## What would have caught it

Compile a strict consumer with `skipLibCheck: false` against the packed tarballs, importing
every entry of every packed package, before and after a declaration-generator change. Also diff
the exported names per entry between the two packed sets; a trimmed namespace member is a
removal. Neither workspace typechecking nor a generator that only compiles source shows it.
