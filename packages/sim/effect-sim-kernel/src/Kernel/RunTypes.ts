import type { Fiber } from 'effect'

/** The process resources that can call back into the program from outside. */
export type WaitKind = 'RealTimer' | 'File' | 'Socket' | 'Other'

export interface SuspendedFiber {
  readonly id: number
  readonly frames: ReadonlyArray<string>
}

// Effect numbers fibers; this alias keeps those reads nameable.
export type AnyFiber<A = unknown, E = unknown> = Fiber.Fiber<A, E>

export type TimerName = 'setTimeout' | 'setInterval' | 'setImmediate'

export interface Escape {
  readonly timer: TimerName
  readonly site: string
}

/** An index into the kernel's pending task list: the schedule's unit of choice. */
export type Decision = number

/** What the schedule can pick at one step, handed to a `choose` callback. */
export interface ChoiceOption {
  readonly fiberId: number | undefined
  /** The zero-preemption choice (Effect's dispatcher order). */
  readonly isDefault: boolean
  /** A Promise or microtask resume, queued between steps (R36). */
  readonly external: boolean
  /** The continuation of a fiber the kernel sliced. */
  readonly forced: boolean
}

export interface Choice {
  /** Zero-based index of this step among the explored decisions. */
  readonly index: number
  readonly options: ReadonlyArray<ChoiceOption>
}

export interface StepRecord {
  /** One-based step index. */
  readonly step: number
  readonly choice: Decision
  readonly options: number
  /** What the zero-preemption schedule would have picked at this step. */
  readonly fallback: Decision
  readonly deviation: boolean
  readonly forced: boolean
  readonly external: boolean
  /** The fiber that ran, as Effect numbered it. */
  readonly fiberId: number | undefined
  /**
   * The step touched state another fiber can observe — a `Ref` or `Deferred`
   * field, another fiber's task, or more than one scheduled task — so reordering
   * it can change the outcome. Seam for preemption-bounded search (pruning).
   */
  readonly visible: boolean
  readonly boundary: BoundaryKind | undefined
  readonly activeBlocked: boolean
  readonly runnableFibers: ReadonlyArray<number | undefined>
}

export type BoundaryKind = 'auto-yield' | 'explicit-yield'

export interface BoundaryRecord {
  readonly step: number
  readonly kind: BoundaryKind
  readonly activeFiber: number | undefined
  readonly runnableFibers: ReadonlyArray<number | undefined>
  readonly chosenFiber: number | undefined
  readonly preempted: boolean
}

export interface TraceSnapshot {
  readonly boundary: BoundaryKind | undefined
  readonly runnable: ReadonlyArray<number | undefined>
}

export interface TraceDivergence {
  readonly atStep: number
  readonly expected: TraceSnapshot | undefined
  readonly actual: TraceSnapshot | undefined
}

/** Which fiber an interruption names (R5). */
export type FiberTarget = 'root' | 'lastRan' | number
