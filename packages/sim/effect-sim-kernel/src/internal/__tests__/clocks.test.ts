import { it } from '@systemfsoftware/vitest'
import { Effect } from 'effect'
import { Kernel } from '../../mod.js'

it('Should_ReadTheClockOnEachRun_When_OneAdjustmentIsRunTwice', function*({ expect }) {
  const run = yield* Effect.promise(() =>
    Kernel.run(
      Effect.gen(function*() {
        const clock = yield* Kernel.TestClock.make
        const move = clock.adjust('1 second')
        yield* move
        const first = yield* clock.currentTimeMillis
        yield* move
        const second = yield* clock.currentTimeMillis
        return [first, second]
      }),
    )
  )
  yield* expect(run).toMatchObject({ _tag: 'Completed', exit: { _tag: 'Success', value: [1000, 2000] } })
})
