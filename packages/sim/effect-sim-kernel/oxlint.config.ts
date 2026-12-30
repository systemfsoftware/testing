import recommended from '@systemfsoftware/oxlint-config-recommended'
import { defineConfig } from 'oxlint'

export default defineConfig({
  extends: [recommended],
  /** Testing library: the simulation kernel executes simulated programs and its test clock. */
  settings: { '@systemfsoftware/oxlint-plugin-test-discipline': { role: 'test-library' } },
})
