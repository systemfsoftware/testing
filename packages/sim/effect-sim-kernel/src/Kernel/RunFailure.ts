import type {
  BlockedFailure,
  DeadlockFailure,
  EscapeFailure,
  ReplayTraceDivergedFailure,
  RunawayFailure,
} from '../internal/stepLoop.js'

/** Why a run failed, regardless of which failure the run reported. */
export type RunFailure =
  | EscapeFailure
  | BlockedFailure
  | DeadlockFailure
  | RunawayFailure
  | ReplayTraceDivergedFailure
