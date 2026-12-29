import { defineConfig, sharedConfig } from '@systemfsoftware/vitest-config'

const serverConditionsWithoutBundlerModule = ['node', 'development|production', '@systemfsoftware/source']

export default defineConfig({
  ...sharedConfig,
  ssr: { resolve: { conditions: serverConditionsWithoutBundlerModule } },
  test: {
    ...sharedConfig.test,
    include: ['tests/**/*.test.ts'],
    passWithNoTests: false,
  },
})
