import { it } from '@systemfsoftware/vitest'
import { Schema } from 'effect'
import { absurd } from 'effect/Function'
import * as Result from 'effect/Result'
import { Agreed, DisagreedByFailureFingerprint, DisagreedByOutput, JudgeDualExits } from '../judge-dual-exits.schema.js'
import { judgeDualExits } from '../judge-dual-exits.workflow.js'

const decisionOf = <A>(result: Result.Result<A, never>): A =>
  Result.match(result, {
    onFailure: (unreachable: never): A => absurd(unreachable),
    onSuccess: (decision: A): A => decision,
  })

it.prop(
  '∀b_DualExits_≡Agreed',
  {
    of: [JudgeDualExits],
    subject: judgeDualExits.decide,
    cover: {
      oracleHeld: [(command) => command.bothSucceeded && command.oracleHeld, 0.05],
      failuresMatch: [(command) => !command.bothSucceeded && command.failuresMatch, 0.05],
    },
  },
  (subject, [command]) =>
    Schema.is(Agreed)(subject(command).pipe(decisionOf)) ===
      (command.bothSucceeded ? command.oracleHeld : command.failuresMatch),
)

it.prop(
  '∀b_DualExits_≡DisagreedByOutput',
  {
    of: [JudgeDualExits],
    subject: judgeDualExits.decide,
    cover: {
      oracleFailed: [(command) => command.bothSucceeded && !command.oracleHeld, 0.05],
    },
  },
  (subject, [command]) =>
    Schema.is(DisagreedByOutput)(subject(command).pipe(decisionOf)) ===
      (command.bothSucceeded && !command.oracleHeld),
)

it.prop(
  '∀b_DualExits_≡DisagreedByFingerprint',
  {
    of: [JudgeDualExits],
    subject: judgeDualExits.decide,
    cover: {
      fingerprintMismatch: [(command) => !command.bothSucceeded && !command.failuresMatch, 0.05],
    },
  },
  (subject, [command]) =>
    Schema.is(DisagreedByFailureFingerprint)(subject(command).pipe(decisionOf)) ===
      (!command.bothSucceeded && !command.failuresMatch),
)
