import recommended from '@systemfsoftware/oxlint-config-recommended'
import { defineConfig } from 'oxlint'

export default defineConfig({
  extends: [recommended],
  /** Testing library: draws generators and drives compared targets by design. */
  settings: { '@systemfsoftware/oxlint-plugin-test-discipline': { role: 'test-library' } },
  overrides: [
    {
      files: ['src/dsl/**'],
      rules: {
        'vitest/expect-expect': [
          'error',
          { assertFunctionNames: ['expect', 'runDifferentialWithShrink', 'runMetamorphicWithShrink'] },
        ],
      },
    },
  ],
})
