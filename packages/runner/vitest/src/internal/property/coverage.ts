/**
 * @internal The R14 coverage classes: labelled input predicates, each with a minimum share of runs.
 *
 * A class fails only when QuickCheck's sequential test (`stdConfidence`) is confident its share is below
 * the minimum, and is satisfied once the test is confident the share is at least 0.9 of the minimum
 * (`TOLERANCE` at a certainty of 10^9). The tolerance is what makes the test terminate: a class sitting
 * exactly at its minimum would otherwise draw forever.
 */
import type * as Arbitrary from 'effect/Arbitrary'
import * as Effect from 'effect/Effect'
import * as Function from 'effect/Function'

const TOLERANCE = 0.9
const FIRST_BATCH = 64
const BATCH_CAP = 4096
const DRAW_CAP = 100000
/** The two-sided standard-normal quantile for a certainty of 10^9: `-invNormCdf(1 / (2 * 10^9))`. */
const TAIL_Z = 6.109410204869

// https://en.wikipedia.org/wiki/Binomial_proportion_confidence_interval#Wilson_score_interval
const wilson = (hits: number, runs: number, z: number): number => {
  const share = hits / runs
  const zz = z * z
  return (share + zz / (2 * runs) + z * Math.sqrt(share * (1 - share) / runs + zz / (4 * runs * runs))) /
    (1 + zz / runs)
}

/**
 * One coverage class: runs that satisfied its label, and the minimum share they must reach.
 *
 * @internal
 */
export interface CoverageClass {
  readonly hits: number
  readonly minimum: number
}

/**
 * One class confidently below its minimum, as data: its label, its hits, the runs counted and the required share
 * (R7).
 *
 * @internal
 */
export interface CoverageFailure {
  readonly label: string
  readonly hits: number
  readonly runs: number
  readonly minimum: number
}

/**
 * The coverage classes a property declared, by label.
 *
 * @internal
 */
export interface CoverageClasses {
  readonly [label: string]: CoverageClass
}

/**
 * Draws more inputs once the holding run left a class undecided.
 *
 * @internal
 */
export interface CoverageDraw {
  /** Draws `count` inputs; each entry lists the labels the drawn input satisfied. */
  readonly more: (count: number) => Effect.Effect<ReadonlyArray<ReadonlyArray<string>>, Arbitrary.SampleError>
}

interface CoverageJudge {
  readonly classes: Map<string, CoverageClass>
  readonly runs: number
}

const wilsonLower = (entry: CoverageClass, runs: number): number => wilson(entry.hits, runs, -TAIL_Z)

const wilsonUpper = (entry: CoverageClass, runs: number): number => wilson(entry.hits, runs, TAIL_Z)

/**
 * The smallest coverage minimum the judge can fail: its Wilson upper bound for zero hits at the draw cap.
 *
 * @internal
 */
export const smallestCoverageMinimum = wilsonUpper({ hits: 0, minimum: 0 }, DRAW_CAP)

const covered = (entry: CoverageClass, runs: number): boolean => wilsonLower(entry, runs) >= TOLERANCE * entry.minimum

const uncovered = (entry: CoverageClass, runs: number): boolean => wilsonUpper(entry, runs) < entry.minimum

const decided = (entry: CoverageClass, runs: number): boolean => covered(entry, runs) || uncovered(entry, runs)

const settled = (entry: CoverageClass, runs: number): boolean => runs === 0 ? false : decided(entry, runs)

const entriesOf = (classes: CoverageClasses): ReadonlyArray<readonly [string, CoverageClass]> =>
  Object.keys(classes).map((label) => entryAt(classes, label))

const entryAt = (
  classes: CoverageClasses,
  label: string,
): readonly [string, CoverageClass] => [label, classOf(classes, label)]

const classOf = (classes: CoverageClasses, label: string): CoverageClass => classes[label] ?? { hits: 0, minimum: 0 }

const judgeOf = (classes: CoverageClasses, runs: number): CoverageJudge => ({
  classes: new Map(entriesOf(classes)),
  runs,
})

const openLabels = (judge: CoverageJudge): ReadonlyArray<string> =>
  [...judge.classes].filter(([, entry]) => !settled(entry, judge.runs)).map(([label]) => label)

const failedEntries = (judge: CoverageJudge): ReadonlyArray<readonly [string, CoverageClass]> =>
  [...judge.classes].filter(([, entry]) => uncovered(entry, judge.runs))

const failedFailures = (judge: CoverageJudge): ReadonlyArray<CoverageFailure> =>
  failedEntries(judge).map(([label, entry]) => ({
    label,
    hits: entry.hits,
    runs: judge.runs,
    minimum: entry.minimum,
  }))

/** @internal */
export const countHit: {
  (classes: Map<string, CoverageClass>, label: string): void
  (label: string): (classes: Map<string, CoverageClass>) => void
} = Function.dual(2, (classes: Map<string, CoverageClass>, label: string): void => {
  const prior = classes.get(label)
  if (prior !== undefined) classes.set(label, { hits: prior.hits + 1, minimum: prior.minimum })
})

const countLabels = (
  classes: Map<string, CoverageClass>,
  labels: ReadonlyArray<string>,
): Map<string, CoverageClass> => {
  for (const label of labels) countHit(classes, label)
  return classes
}

const countDraws = (
  classes: Map<string, CoverageClass>,
  drawn: ReadonlyArray<ReadonlyArray<string>>,
): Map<string, CoverageClass> => drawn.reduce(countLabels, new Map(classes))

const withDraws = (judge: CoverageJudge, drawn: ReadonlyArray<ReadonlyArray<string>>): CoverageJudge => ({
  classes: countDraws(judge.classes, drawn),
  runs: judge.runs + drawn.length,
})

const drawBatch = (
  judge: CoverageJudge,
  draw: CoverageDraw,
  batch: number,
): Effect.Effect<CoverageJudge, Arbitrary.SampleError> =>
  Effect.map(draw.more(sizeOf(judge, batch)), (drawn) => withDraws(judge, drawn))

const sizeOf = (judge: CoverageJudge, batch: number): number => Math.min(batch, DRAW_CAP - judge.runs)

const grown = (batch: number): number => Math.min(batch * 2, BATCH_CAP)

const keepDrawing = (judge: CoverageJudge): boolean => openLabels(judge).length > 0 && judge.runs < DRAW_CAP

const toppedUp = (
  judge: CoverageJudge,
  draw: CoverageDraw,
  batch: number,
): Effect.Effect<CoverageJudge, Arbitrary.SampleError> =>
  keepDrawing(judge)
    ? Effect.flatMap(drawBatch(judge, draw, batch), (grownJudge) => toppedUp(grownJudge, draw, grown(batch)))
    : Effect.succeed(judge)

/**
 * Runs R14's sequential draw: tops up the undecided classes until every class is decided or the draw cap
 * is reached, then hands back the confidently under-covered classes as data, each with its label, hits, the runs
 * counted and the required share.
 *
 * @internal
 */
export const judgeCoverage = (
  options: {
    readonly classes: CoverageClasses
    readonly runs: number
    readonly draw: CoverageDraw
  },
): Effect.Effect<ReadonlyArray<CoverageFailure>, Arbitrary.SampleError> =>
  Effect.map(toppedUp(judgeOf(options.classes, options.runs), options.draw, FIRST_BATCH), failedFailures)
