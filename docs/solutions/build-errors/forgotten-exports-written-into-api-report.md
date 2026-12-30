---
title: Forgotten exports are written into API reports instead of failing api:check
date: 2026-12-29
category: build-errors
module: packages
problem_type: build_error
component: api_reporting
symptoms:
  - "api.md contains (ae-forgotten-export) lines naming symbols the entry point does not export"
  - "API reports change dist line numbers on every rebuild"
  - "An unexported public type passes api:check because API Extractor writes the warning into the report"
root_cause: configuration_error
resolution_type: code_fix
severity: medium
tags:
  - api-extractor
  - api-report
  - typescript
---

# Forgotten exports are written into API reports instead of failing api:check

## Wrong assumption

`ae-forgotten-export` with `logLevel: error` makes a missing export fail the build. API Extractor's message rule also carries `addToApiReportFile`: it defaults to `true`, so the error is written into the report as a `// Warning:` comment and the extractor exits successfully. The report then matches on the next `api:check`, and a public signature that mentions an unexported type passes.

The same default also puts `dist/...:line` references into the report's analysis warning block, so the report changes on every rebuild.

## How to spot it

An `etc/*.api.md` contains an `ae-forgotten-export` line, a `X_base` name, or a `dist/...:line` reference. A report generator run with `logLevel: error` exits zero even though the report gained warnings. A `public` type signature names a symbol that the entry point does not export, or carries a `$1`/`_2` suffix from two copies of one type or a `typeof` of a private value.

A report whose only type declarations are a bundled `declare namespace X { export { ... } }` name list is not checking signatures at all. Treat that shape as unprotected.

## Limit with bundled namespaces

When a package's entry is one bundled `declare namespace X { export { ... } }`, API Extractor 7.60 prints only the name list, analyses no signatures, and reports no `ae-forgotten-export` for types referenced inside that namespace. A type that a public function still mentions can be left out of the exports, and a field type can change, while `api:check` completes successfully. For that entry shape `addToApiReportFile: false` stops the warning being written, but the report cannot detect missing exports or changed types; the report protects nothing.

## What prevents it in the code

For a report that contains signatures, messages that must fail the check are configured with `addToApiReportFile: false`; `logLevel` only controls whether the message is printed. Every public type we own that a signature mentions is exported from the entry point. A duplicate type is re-exported from one definition instead of aliased twice. A private value used in a public position gets a named exported type instead of `typeof` the value. TypeScript's global `NoInfer` replaces local copies when available.

A compiler-generated `X_base` class is the base TypeScript synthesizes for a `Schema.TaggedError` or `Schema.Class` subclass; no package can export it. A package containing one sets `apiReport.includeForgottenExports: true` so the report prints the base declaration and the real signature, and sets `ae-forgotten-export` to `{ "logLevel": "none", "addToApiReportFile": false }`. `includeForgottenExports` alone still writes the warning comment when `addToApiReportFile` stays at its default `true`.

## What would have caught it

A check that asserts no `etc/*.api.md` contains `ae-forgotten-export` or a `dist/...:line` reference. Reviewing a report change for those strings catches both the written warning and the line-number churn before merging. For a bundled namespace entry, a report with only a name list needs a move to a signature-bearing entry or a separate check that inspects the declarations.
