import { it } from '@systemfsoftware/vitest'
import { Result } from 'effect'
import {
  expandOutline,
  type OutlineRow,
  renderTitle,
  stringifyForTitle,
  type TemplateToken,
  tokenizeTemplate,
} from '../mod.js'

function sampleFunction(): void {}

type StringifyValue =
  | bigint
  | symbol
  | null
  | undefined
  | { readonly id: string; readonly count: number }
  | ReadonlyArray<number>
  | (() => void)

const stringifyCases: ReadonlyArray<{
  readonly name: string
  readonly value: StringifyValue
  readonly rendered: string
}> = [
  { name: 'Should_StringifyBigInt_When_ValueIsBigInt', value: 123n, rendered: '123' },
  { name: 'Should_StringifySymbol_When_ValueIsSymbol', value: Symbol.for('test_sym'), rendered: 'Symbol(test_sym)' },
  { name: 'Should_StringifyNull_When_ValueIsNull', value: null, rendered: 'null' },
  { name: 'Should_StringifyUndefined_When_ValueIsUndefined', value: undefined, rendered: 'undefined' },
  {
    name: 'Should_StringifyRecordAsJson_When_ValueIsRecord',
    value: { id: 'abc', count: 2 },
    rendered: '{"id":"abc","count":2}',
  },
  { name: 'Should_StringifyListAsJson_When_ValueIsList', value: [1, 2, 3], rendered: '[1,2,3]' },
  {
    name: 'Should_StringifyFunctionSource_When_ValueIsFunction',
    value: sampleFunction,
    rendered: 'function sampleFunction() {}',
  },
]

const tokenizeCases: ReadonlyArray<{
  readonly name: string
  readonly template: string
  readonly tokens: ReadonlyArray<TemplateToken>
}> = [
  { name: 'Should_TokenizeEmpty_When_TemplateHasNoTags', template: 'hello world', tokens: [] },
  {
    name: 'Should_TokenizeAllTags_When_TemplateHasSeveralTags',
    template: '<user> buys <item> for <price>',
    tokens: [
      { tag: 'user', rest: ' buys <item> for <price>' },
      { tag: 'item', rest: ' for <price>' },
      { tag: 'price', rest: '' },
    ],
  },
  {
    name: 'Should_TokenizeClosedTagsOnly_When_TemplateHasUnclosedMarker',
    template: '<first> between <second> trailing <unclosed',
    tokens: [
      { tag: 'first', rest: ' between <second> trailing <unclosed' },
      { tag: 'second', rest: ' trailing <unclosed' },
    ],
  },
  {
    name: 'Should_TokenizeTag_When_TextPrecedesFirstTag',
    template: 'prefix<name>',
    tokens: [{ tag: 'name', rest: '' }],
  },
  {
    name: 'Should_TokenizeEmptyTag_When_AdjacentAngleBrackets',
    template: '<>rest',
    tokens: [{ tag: '', rest: 'rest' }],
  },
]

type RenderRow = Record<string, string | number | boolean>

const renderCases: ReadonlyArray<{
  readonly name: string
  readonly template: string
  readonly row: RenderRow
  readonly title: string
}> = [
  {
    name: 'Should_RenderTitle_When_EveryKeyIsPresent',
    template: '<a> and <b>',
    row: { a: '1', b: '2' },
    title: '1 and 2',
  },
  {
    name: 'Should_RenderTitle_When_AKeyIsMissing',
    template: '<a> missing <b>',
    row: { a: 'found' },
    title: 'found missing <b>',
  },
  { name: 'Should_RenderNumber_When_RowValueIsNumber', template: '<n> items', row: { n: 42 }, title: '42 items' },
  {
    name: 'Should_RenderBoolean_When_RowValueIsBoolean',
    template: '<flag> active',
    row: { flag: true },
    title: 'true active',
  },
]

type OutlineRecord = Record<string, string>

interface OutlineCase {
  readonly name: string
  readonly template: string
  readonly rows: ReadonlyArray<OutlineRecord>
  readonly expected: Result.Result<ReadonlyArray<OutlineRow<OutlineRecord>>, string>
}

const outlineCases: ReadonlyArray<OutlineCase> = [
  {
    name: 'Should_ExpandOutline_When_RowKeysMatchTemplate',
    template: 'Valid login for <user>',
    rows: [{ user: 'alice' }, { user: 'bob' }],
    expected: Result.succeed([
      { row: { user: 'alice' }, title: 'Valid login for alice' },
      { row: { user: 'bob' }, title: 'Valid login for bob' },
    ]),
  },
  {
    name: 'Should_ExpandOutline_When_TemplateHasSeveralTokens',
    template: '<user> buys <item> for <price>',
    rows: [{ user: 'alice', item: 'book', price: '$10' }],
    expected: Result.succeed([
      { row: { user: 'alice', item: 'book', price: '$10' }, title: 'alice buys book for $10' },
    ]),
  },
  {
    name: 'Should_ExpandOutline_When_RowSetIsEmpty',
    template: 'some name',
    rows: [],
    expected: Result.succeed([]),
  },
  {
    name: 'Should_ExpandOutline_When_TemplateHasNoTokens',
    template: 'Static scenario name',
    rows: [{ user: 'alice' }],
    expected: Result.succeed([{ row: { user: 'alice' }, title: 'Static scenario name' }]),
  },
  {
    name: 'Should_FailExpandOutline_When_FirstRowMissesATag',
    template: '<a> and <b>',
    rows: [{ a: 'only-a' }],
    expected: Result.fail('scenarioOutline: template tag <b> has no matching row key on row 0 (available: a)'),
  },
  {
    name: 'Should_FailExpandOutline_When_LaterRowMissesATag',
    template: '<user> does <thing>',
    rows: [{ user: 'a', thing: 'x' }, { user: 'b' }],
    expected: Result.fail(
      'scenarioOutline: template tag <thing> has no matching row key on row 1 (available: user)',
    ),
  },
]

it.each(stringifyCases)('$name', function*(row, { expect }) {
  yield* expect(stringifyForTitle(row.value)).toBe(row.rendered)
})

it.each(tokenizeCases)('$name', function*(row, { expect }) {
  yield* expect(tokenizeTemplate(row.template)).toEqual(row.tokens)
})

it.each(renderCases)('$name', function*(row, { expect }) {
  yield* expect(renderTitle(row.template, row.row)).toBe(row.title)
})

it.each(outlineCases)('$name', function*(row, { expect }) {
  yield* expect(expandOutline(row.template, row.rows)).toEqual(row.expected)
})

it('Should_RenderTitleWithCustomStringifier_When_CustomStringifierProvided', function*({ expect }) {
  yield* expect(renderTitle('Processing item <id>', { id: 99 }, (value) => `custom:${String(value)}`)).toBe(
    'Processing item custom:99',
  )
})
