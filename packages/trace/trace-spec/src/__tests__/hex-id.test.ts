import { it } from '@systemfsoftware/vitest'
import { Effect, Schema } from 'effect'
import { HexId } from '../tempo-trace.schema.js'

const decodeId = Schema.decodeEffect(HexId)
const encodeId = Schema.encodeEffect(HexId)

it('Should_RoundTripSpanAndTraceHexIdsThroughBase64_When_HexIdCodecUsed', function*({ expect }) {
  const spanId = '0123456789abcdef'
  const traceId = '0123456789abcdef0123456789abcdef'
  const encoded = yield* Effect.all({ span: encodeId(spanId), trace: encodeId(traceId) })
  const decoded = yield* Effect.all({ span: decodeId(encoded.span), trace: decodeId(encoded.trace) })
  yield* expect({ encoded, decoded }).toEqual({
    encoded: { span: 'ASNFZ4mrze8=', trace: 'ASNFZ4mrze8BI0VniavN7w==' },
    decoded: { span: spanId, trace: traceId },
  })
})
