import { it } from '@systemfsoftware/vitest'
import { Schema } from 'effect'
import { absurd } from 'effect/Function'
import * as Result from 'effect/Result'
import {
  DisagreedOnOrder,
  DisagreedOnSeeded,
  NoDisagreement,
  SelectDisagreementAttempt,
} from '../select-disagreement-attempt.schema.js'
import { selectDisagreementAttempt } from '../select-disagreement-attempt.workflow.js'

const decisionOf = <A>(result: Result.Result<A, never>): A =>
  Result.match(result, {
    onFailure: (unreachable: never): A => absurd(unreachable),
    onSuccess: (decision: A): A => decision,
  })

it.prop(
  '∀b_Disagreement_≡OnOrder',
  {
    of: [SelectDisagreementAttempt],
    subject: selectDisagreementAttempt.decide,
    cover: { onOrder: [(command) => command.orderDisagrees, 0.05] },
  },
  (subject, [command]) => Schema.is(DisagreedOnOrder)(subject(command).pipe(decisionOf)) === command.orderDisagrees,
)

it.prop(
  '∀b_Disagreement_≡OnSeeded',
  {
    of: [SelectDisagreementAttempt],
    subject: selectDisagreementAttempt.decide,
    cover: { onSeeded: [(command) => !command.orderDisagrees && command.seededDisagrees, 0.05] },
  },
  (subject, [command]) =>
    Schema.is(DisagreedOnSeeded)(subject(command).pipe(decisionOf)) ===
      (!command.orderDisagrees && command.seededDisagrees),
)

it.prop(
  '∀b_Disagreement_≡None',
  {
    of: [SelectDisagreementAttempt],
    subject: selectDisagreementAttempt.decide,
    cover: { none: [(command) => !command.orderDisagrees && !command.seededDisagrees, 0.05] },
  },
  (subject, [command]) =>
    Schema.is(NoDisagreement)(subject(command).pipe(decisionOf)) ===
      (!command.orderDisagrees && !command.seededDisagrees),
)
