import { it } from '@systemfsoftware/vitest'
import { replayOfText } from '@systemfsoftware/vitest/failure'

it('Should_ThrowNamingTheText_When_TheTextNamesNoReplay', function*({ expect }) {
  yield* expect(() => replayOfText('foo')).toThrow(/: foo$/)
})
