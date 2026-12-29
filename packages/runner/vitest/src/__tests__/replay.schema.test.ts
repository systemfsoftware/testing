import { it } from '@systemfsoftware/vitest'
import { Replay, ReplayFromText, replayOfText } from '@systemfsoftware/vitest/failure'
import { Option, Schema } from 'effect'

interface ReadReplay {
  readonly seed: number | undefined
  readonly path: ReadonlyArray<number> | undefined
  readonly text: string | undefined
}

const written = (replay: Replay): string | undefined =>
  Option.getOrUndefined(Schema.encodeOption(ReplayFromText)(replay))

const readReplay = (text: string): ReadReplay =>
  Option.match(Schema.decodeOption(ReplayFromText)(text), {
    onNone: (): ReadReplay => ({ seed: undefined, path: undefined, text: undefined }),
    onSome: (replay): ReadReplay => ({ seed: replay.seed, path: replay.path, text: written(replay) }),
  })

const readCases = [
  {
    name: 'Should_ReadTheNamedSeedAndDecisions_When_TheTextNamesThem',
    text: 'seed=7;path=1,2,3',
    expected: { seed: 7, path: [1, 2, 3], text: 'seed=7;path=1,2,3' },
  },
  {
    name: 'Should_ReadAnEmptyPath_When_TheTextNamesNoDecision',
    text: 'seed=1;path=',
    expected: { seed: 1, path: [], text: 'seed=1;path=' },
  },
]

it.each(readCases)('$name', function*({ text, expected }, { expect }) {
  yield* expect(readReplay(text)).toEqual(expected)
})

it('Should_WriteTheSameText_When_TheReplayCameFromIt', function*({ expect }) {
  yield* expect(written(replayOfText('seed=7;path=1,2,3'))).toEqual('seed=7;path=1,2,3')
})

it('Should_RefuseTheText_When_ItNamesNoSeedAndPath', function*({ expect }) {
  yield* expect(
    ['seed=-3;path=', 'seed=;path=1', 'foo'].map((text) => Option.isNone(Schema.decodeOption(ReplayFromText)(text))),
  ).toEqual([true, true, true])
})

it('Should_ThrowNamingTheText_When_TheTextNamesNoReplay', function*({ expect }) {
  yield* expect(() => replayOfText('foo')).toThrow(/: foo$/)
})
