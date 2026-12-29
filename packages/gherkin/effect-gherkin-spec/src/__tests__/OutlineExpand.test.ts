import {
  expandOutline,
  renderTitle,
  stringifyForTitle,
  tokenizeTemplate,
} from '@systemfsoftware/effect-gherkin-spec'
import { it } from '@systemfsoftware/vitest'
import { Result } from 'effect'

function sampleFunction(): void {}

const stringifyCases = [
  { label: 'bigint', value: 123n, rendered: '123' },
  { label: 'symbol', value: Symbol.for('test_sym'), rendered: 'Symbol(test_sym)' },
  { label: 'null', value: null, rendered: 'null' },
  { label: 'undefined', value: undefined, rendered: 'undefined' },
  { label: 'record', value: { id: 'abc', count: 2 }, rendered: '{"id":"abc","count":2}' },
  { label: 'list', value: [1, 2, 3], rendered: '[1,2,3]' },
  { label: 'function', value: sampleFunction, rendered: 'function sampleFunction() {}' },
]

const tokenizeCases = [
  { label: 'a template without tags', template: 'hello world', tokens: [] },
  {
    label: 'a template with several tags',
    template: '<user> buys <item> for <price>',
    tokens: [
      { tag: 'user', rest: ' buys <item> for <price>' },
      { tag: 'item', rest: ' for <price>' },
      { tag: 'price', rest: '' },
    ],
  },
  {
    label: 'a closed tag followed by unclosed markers',
    template: '<first> between <second> trailing <unclosed',
    tokens: [
      { tag: 'first', rest: ' between <second> trailing <unclosed' },
      { tag: 'second', rest: ' trailing <unclosed' },
    ],
  },
  { label: 'text before the first tag', template: 'prefix<name>', tokens: [{ tag: 'name', rest: '' }] },
  { label: 'adjacent angle brackets', template: '<>rest', tokens: [{ tag: '', rest: 'rest' }] },
]

const renderCases = [
  { label: 'every key present', template: '<a> and <b>', row: { a: '1', b: '2' }, title: '1 and 2' },
  { label: 'a missing key', template: '<a> missing <b>', row: { a: 'found' }, title: 'found missing <b>' },
  { label: 'a number', template: '<n> items', row: { n: 42 }, title: '42 items' },
  { label: 'a boolean', template: '<flag> active', row: { flag: true }, title: 'true active' },
]

interface OutlineCase {
  readonly label: string
  readonly run: () => unknown
  readonly expected: unknown
}

const outlineCases: ReadonlyArray<OutlineCase> = [
  {
    label: 'rows whose keys match the template',
    run: () => expandOutline('Valid login for <user>', [{ user: 'alice' }, { user: 'bob' }]),
    expected: Result.succeed([
      { row: { user: 'alice' }, title: 'Valid login for alice' },
      { row: { user: 'bob' }, title: 'Valid login for bob' },
    ]),
  },
  {
    label: 'a template with several tokens',
    run: () =>
      expandOutline('<user> buys <item> for <price>', [{ user: 'alice', item: 'book', price: '$10' }]),
    expected: Result.succeed([
      { row: { user: 'alice', item: 'book', price: '$10' }, title: 'alice buys book for $10' },
    ]),
  },
  {
    label: 'an empty row set',
    run: () => expandOutline('some name', []),
    expected: Result.succeed([]),
  },
  {
    label: 'a template without tokens',
    run: () => expandOutline('Static scenario name', [{ user: 'alice' }]),
    expected: Result.succeed([{ row: { user: 'alice' }, title: 'Static scenario name' }]),
  },
  {
    label: 'a missing tag on the first row',
    run: () => expandOutline('<a> and <b>', [{ a: 'only-a' }]),
    expected: Result.fail('scenarioOutline: template tag <b> has no matching row key on row 0 (available: a)'),
  },
  {
    label: 'a missing tag on a later row',
    run: () => expandOutline('<user> does <thing>', [{ user: 'a', thing: 'x' }, { user: 'b' }]),
    expected: Result.fail(
      'scenarioOutline: template tag <thing> has no matching row key on row 1 (available: user)',
    ),
  },
]

it.each(stringifyCases)('stringifyForTitle renders $label', function*(row, { expect }) {
  yield* expect(stringifyForTitle(row.value)).toBe(row.rendered)
})

it.each(tokenizeCases)('tokenizeTemplate handles $label', function*(row, { expect }) {
  yield* expect(tokenizeTemplate(row.template)).toEqual(row.tokens)
})

it.each(renderCases)('renderTitle renders $label', function*(row, { expect }) {
  yield* expect(renderTitle(row.template, row.row)).toBe(row.title)
})

it.each(outlineCases)('expandOutline handles $label', function*(row, { expect }) {
  yield* expect(row.run()).toEqual(row.expected)
})

it('renderTitle uses a custom stringifier', function*({ expect }) {
  yield* expect(renderTitle('Processing item <id>', { id: 99 }, (value) => `custom:${String(value)}`)).toBe(
    'Processing item custom:99',
  )
})
