import { Function } from 'effect'

export type DualExitJudgement = 'agreed' | 'disagreedByOutput' | 'disagreedByFailureFingerprint'

const whenBothSucceeded = (oracleHeld: boolean): DualExitJudgement =>
  oracleHeld ? 'agreed' : 'disagreedByOutput'

const whenNotBothSucceeded = (failuresMatch: boolean): DualExitJudgement =>
  failuresMatch ? 'agreed' : 'disagreedByFailureFingerprint'

const judgeDualExitsImpl = (
  bothSucceeded: boolean,
  oracleHeld: boolean,
  failuresMatch: boolean,
): DualExitJudgement =>
  bothSucceeded ? whenBothSucceeded(oracleHeld) : whenNotBothSucceeded(failuresMatch)

export const judgeDualExits: {
  (bothSucceeded: boolean, oracleHeld: boolean, failuresMatch: boolean): DualExitJudgement
  (oracleHeld: boolean, failuresMatch: boolean): (bothSucceeded: boolean) => DualExitJudgement
} = Function.dual(3, judgeDualExitsImpl)

export type DisagreementAttempt = 'disagreedOnOrder' | 'disagreedOnSeeded' | 'noDisagreement'

const whenOrderAgrees = (seededDisagrees: boolean): DisagreementAttempt =>
  seededDisagrees ? 'disagreedOnSeeded' : 'noDisagreement'

const selectDisagreementAttemptImpl = (orderDisagrees: boolean, seededDisagrees: boolean): DisagreementAttempt =>
  orderDisagrees ? 'disagreedOnOrder' : whenOrderAgrees(seededDisagrees)

export const selectDisagreementAttempt: {
  (orderDisagrees: boolean, seededDisagrees: boolean): DisagreementAttempt
  (seededDisagrees: boolean): (orderDisagrees: boolean) => DisagreementAttempt
} = Function.dual(2, selectDisagreementAttemptImpl)
