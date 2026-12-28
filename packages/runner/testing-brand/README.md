# @systemfsoftware/testing-brand

A brand a library puts on a function that only a property may test. `@systemfsoftware/vitest` opens it.

`propertyOnly(run)` closes a function. The result is not callable, and the `PropertyProof` that opens it has a field of type `never`, so a test cannot write one. A property names the closed value as its `subject`, and the runner hands the open function to the callback.

```ts
import { propertyOnly } from '@systemfsoftware/testing-brand'
import { it } from '@systemfsoftware/vitest'
import { Schema } from 'effect'

const double = propertyOnly((value: number) => value * 2)

it.prop(
  'doubles',
  { of: [Schema.Int], subject: double },
  (run, [value]) => run(value) === value + value,
)

it('a plain test cannot call it', function*({ expect }) {
  yield* expect(double(1)).toEqual(2) // does not compile: `double` is not callable
})
```

The library that closes a function still has to run it, so it owns a second way in for product code. This package does not stop a test from using that one; the library's own check has to.
