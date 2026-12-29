---
"@systemfsoftware/testing-brand": major
"@systemfsoftware/vitest": minor
---

A library can close a function so that only a property may test it. `propertyOnly(run)` from `@systemfsoftware/testing-brand` returns a value no test can call. Name it as the `subject` of `it.prop` or `it.law`, and the runner hands the open function to the callback.
