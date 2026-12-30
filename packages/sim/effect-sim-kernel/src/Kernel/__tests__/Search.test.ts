import { it } from '@systemfsoftware/vitest'
import { Effect, Exit, Fiber, Semaphore } from 'effect'
import { Kernel } from '../../mod.js'

interface OrderResult {
  readonly value: number
  readonly waiterDone: boolean
  readonly stoleBeforeWaiter: boolean
}

const valueOf = <A, E>(result: Kernel.RunResult<A, E>): A | undefined => {
  const exit = 'exit' in result ? result.exit : undefined
  return exit !== undefined && Exit.isSuccess(exit) ? exit.value : undefined
}

const readOutsideLock: Effect.Effect<OrderResult> = Effect.gen(function*() {
  const gate = yield* Semaphore.make(1)
  const state = { value: 0 }
  const worker = () =>
    Effect.gen(function*() {
      const before = yield* Effect.sync(() => state.value)
      yield* gate.withPermits(1)(
        Effect.sync(() => {
          state.value = before + 1
        }),
      )
    })
  const first = yield* Effect.forkChild(worker())
  const second = yield* Effect.forkChild(worker())
  yield* Fiber.join(first)
  yield* Fiber.join(second)
  return { value: state.value, waiterDone: false, stoleBeforeWaiter: false }
})

const properlyLocked: Effect.Effect<OrderResult> = Effect.gen(function*() {
  const gate = yield* Semaphore.make(1)
  const state = { value: 0 }
  const worker = () =>
    gate.withPermits(1)(
      Effect.gen(function*() {
        const before = yield* Effect.sync(() => state.value)
        yield* Effect.sync(() => {
          state.value = before + 1
        })
      }),
    )
  const first = yield* Effect.forkChild(worker())
  const second = yield* Effect.forkChild(worker())
  yield* Fiber.join(first)
  yield* Fiber.join(second)
  return { value: state.value, waiterDone: false, stoleBeforeWaiter: false }
})

const waiterWakeRace: Effect.Effect<OrderResult> = Effect.gen(function*() {
  const gate = yield* Semaphore.make(1)
  const state = { waiterDone: false, stoleBeforeWaiter: false }
  yield* Semaphore.take(gate, 1)
  const waiter = yield* Effect.forkChild(
    gate.withPermits(1)(
      Effect.sync(() => {
        state.waiterDone = true
      }),
    ),
    { startImmediately: true },
  )
  yield* Semaphore.release(gate, 1)
  const intruder = yield* Effect.forkChild(
    Effect.gen(function*() {
      const stole = yield* Semaphore.takeIfAvailable(gate, 1)
      if (!stole) return
      state.stoleBeforeWaiter = !state.waiterDone
      yield* Semaphore.release(gate, 1)
    }),
  )
  yield* Fiber.join(waiter)
  yield* Fiber.join(intruder)
  return { value: 0, waiterDone: state.waiterDone, stoleBeforeWaiter: state.stoleBeforeWaiter }
})

const lostUpdate = (result: Kernel.RunResult<OrderResult, never>): boolean => valueOf(result)?.value !== 2

const stoleBeforeWaiter = (result: Kernel.RunResult<OrderResult, never>): boolean =>
  valueOf(result)?.stoleBeforeWaiter === true

const pausesOf = <A, E>(outcome: Kernel.SearchReport<A, E>): number | null => outcome.failures[0]?.preemptions ?? null

const reportOf = <A, E>(outcome: Kernel.SearchReport<A, E>) => ({
  tag: outcome._tag,
  enabled: outcome.bound.pruning.enabled,
  disabledBy: outcome.bound.pruning.disabledBy,
  found: outcome.failures.length > 0,
  pauses: pausesOf(outcome),
})

const verdictOf = <A, E>(
  program: Effect.Effect<A, E>,
  isFailure: (result: Kernel.RunResult<A, E>) => boolean,
): Promise<{
  readonly pruned: ReturnType<typeof reportOf<A, E>>
  readonly unpruned: ReturnType<typeof reportOf<A, E>>
}> =>
  Kernel.search(program, { preemptions: 1, isFailure }).then((pruned) =>
    Kernel.search(program, { preemptions: 1, prune: false, isFailure }).then((unpruned) => ({
      pruned: reportOf(pruned),
      unpruned: reportOf(unpruned),
    }))
  )

it('Should_FindTheBadOrder_When_WorkerReadsBeforeItsPermit', function*({ expect }) {
  const verdict = yield* Effect.promise(() => verdictOf(readOutsideLock, lostUpdate))
  yield* expect(verdict).toEqual({
    pruned: { tag: 'Completed', enabled: true, disabledBy: [], found: true, pauses: 1 },
    unpruned: { tag: 'Completed', enabled: false, disabledBy: [], found: true, pauses: 1 },
  })
})

it('Should_FindNoBadOrder_When_WorkersReadAndWriteInsideOnePermit', function*({ expect }) {
  const verdict = yield* Effect.promise(() => verdictOf(properlyLocked, lostUpdate))
  yield* expect(verdict).toEqual({
    pruned: { tag: 'Completed', enabled: true, disabledBy: [], found: false, pauses: null },
    unpruned: { tag: 'Completed', enabled: false, disabledBy: [], found: false, pauses: null },
  })
})

it('Should_FindTheBadOrder_When_IntruderTakesThePermitBeforeWaiterWakes', function*({ expect }) {
  const verdict = yield* Effect.promise(() => verdictOf(waiterWakeRace, stoleBeforeWaiter))
  yield* expect(verdict).toEqual({
    pruned: { tag: 'Completed', enabled: true, disabledBy: [], found: true, pauses: 1 },
    unpruned: { tag: 'Completed', enabled: false, disabledBy: [], found: true, pauses: 1 },
  })
})
