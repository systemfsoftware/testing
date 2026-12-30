import { it } from '@systemfsoftware/vitest'
import {
  type DisagreementAttempt,
  type DualExitJudgement,
  judgeDualExits,
  selectDisagreementAttempt,
} from '../decisions.js'

const DUAL_EXIT_TABLE: ReadonlyArray<readonly [boolean, boolean, boolean, DualExitJudgement]> = [
  [false, false, false, 'disagreedByFailureFingerprint'],
  [false, false, true, 'agreed'],
  [false, true, false, 'disagreedByFailureFingerprint'],
  [false, true, true, 'agreed'],
  [true, false, false, 'disagreedByOutput'],
  [true, false, true, 'disagreedByOutput'],
  [true, true, false, 'agreed'],
  [true, true, true, 'agreed'],
]

const DISAGREEMENT_TABLE: ReadonlyArray<readonly [boolean, boolean, DisagreementAttempt]> = [
  [false, false, 'noDisagreement'],
  [false, true, 'disagreedOnSeeded'],
  [true, false, 'disagreedOnOrder'],
  [true, true, 'disagreedOnOrder'],
]

it('Should_JudgeEveryExitCombination_When_DualExitsAreJudged', function*({ expect }) {
  yield* expect(
    DUAL_EXIT_TABLE.map(([bothSucceeded, oracleHeld, failuresMatch]) =>
      judgeDualExits(bothSucceeded, oracleHeld, failuresMatch)
    ),
  ).toEqual(DUAL_EXIT_TABLE.map(([, , , expected]) => expected))
})

it('Should_SelectEveryDisagreementCombination_When_AttemptsAreSelected', function*({ expect }) {
  yield* expect(
    DISAGREEMENT_TABLE.map(([orderDisagrees, seededDisagrees]) =>
      selectDisagreementAttempt(orderDisagrees, seededDisagrees)
    ),
  ).toEqual(DISAGREEMENT_TABLE.map(([, , expected]) => expected))
})
