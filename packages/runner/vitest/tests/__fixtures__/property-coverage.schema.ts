import * as Schema from 'effect/Schema'

export const LargeArray = Schema.Array(Schema.Natural)

export type LargeArray = typeof LargeArray.Type
