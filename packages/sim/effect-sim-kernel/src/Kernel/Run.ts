import { Effect } from 'effect'

import { currentKernel } from '../internal/kernel.js'

export type {
  AnyFiber,
  BoundaryKind,
  BoundaryRecord,
  Choice,
  ChoiceOption,
  Decision,
  Escape,
  FiberTarget,
  StepRecord,
  SuspendedFiber,
  TimerName,
  TraceDivergence,
  TraceSnapshot,
  WaitKind,
} from './RunTypes.js'
export { run, runOutcomeTags as outcomeTags } from './StepLoop.js'
export type {
  BlockedFailure,
  DeadlockFailure,
  EscapeFailure,
  Interruption,
  ReplayTraceDivergedFailure,
  RunawayFailure,
  RunCompleted,
  RunFailed,
  RunFailure,
  RunHistory,
  RunOptions,
  RunResult,
} from './StepLoop.js'

/**
 * Whether the live run is inside a synchronous step. A library that samples a
 * run from outside can tell work the run caused from work an outside fiber did
 * between steps. `false` when no run is live.
 */
export const isStepping = (): boolean => currentKernel()?.phase === 'step'

/**
 * From here on, the schedule may deviate from Effect's order (R15). Under
 * `explore: 'body'`, every decision before it stays on Effect's order.
 */
export const beginExploration: Effect.Effect<void> = Effect.sync(() => {
  const kernel = currentKernel()
  if (kernel !== undefined) kernel.beginExploration()
})
