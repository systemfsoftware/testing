---
title: Public API types must be exported from the entry point
date: 2026-12-30
category: build-errors
module: packages
problem_type: build_error
component: api_reporting
symptoms:
  - "A public interface or exported value references a type the package does not export"
  - "Bundled declarations contain private helper names such as a tag type, a callback interface, or a unique symbol"
  - "A package passes api:check while consumers cannot name a type the public API reaches"
root_cause: missing_exports
resolution_type: code_fix
severity: medium
tags:
  - api-extractor
  - public-api
  - typescript
  - exports
---

# Public API types must be exported from the entry point

## Wrong assumption

That a package can reference an unexported helper type in its public declarations, and that the generated API report or `api:check` will catch it. For a bundled namespace entry the Microsoft report prints only the namespace's name list, so a field or signature that reaches a private type produces no warning and consumers cannot import that type.

## How to spot it

- Build the package and run a declaration checker that walks every exported declaration's referenced types.
- A public type extends a private tag alias (`interface Pass extends PassTag`) or an exported value's type names a private interface (`CreateHook` mentions `HookCallbacks` and `Hook`).
- A public unique symbol used as a brand key is declared without `export`.
- A helper type repeated in a signature only exists as an unexported local alias.

## The fix

- Export a plain public type or a refusing type from the package's entry point, adding it to the existing barrel re-export list when the definition lives in an internal module.
- When a tag alias only supplies a `_tag` discriminant, remove the alias and declare `readonly _tag: '<tag>'` directly on the public interface. The type is structurally identical and no private name is referenced.
- Export a public brand key the same way its sibling brand keys are exported.
- Export a value only when a user may call it; otherwise substitute an exported named type for the signature.

## What would have caught it

An extractor that fails the run with `MissingExport` whenever an exported declaration reaches a type from the package that the entry point does not export. Run it against the built `dist` of each package, not only the source tree, so bundler-renamed copies and `typeof` references are checked too.
