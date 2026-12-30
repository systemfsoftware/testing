import recommended from '@systemfsoftware/oxlint-config-recommended'
import { defineConfig } from 'oxlint'

export default defineConfig({
  extends: [recommended],
  /** This package is the Vitest runner: the test framework itself, not a test of something else. */
  settings: { '@systemfsoftware/oxlint-plugin-test-discipline': { role: 'vitest-runner' } },
  overrides: [
    {
      // Machine gauges sample /proc synchronously when Vitest aborts a test, where Effect's FileSystem cannot run.
      files: ['src/internal/property/machine-gauges.ts'],
      rules: {
        '@systemfsoftware/effect-platform/no-direct-node': [
          'error',
          { platformFiles: ['packages/runner/vitest/src/internal/property/machine-gauges.ts'] },
        ],
      },
    },
  ],
})
