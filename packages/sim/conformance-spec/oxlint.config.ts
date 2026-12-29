import recommended from '@systemfsoftware/oxlint-config-recommended'
import { defineConfig } from 'oxlint'

export default defineConfig({
  extends: [recommended],
  /** Testing library: runs system under test operations to check linearizability. */
  settings: { '@systemfsoftware/oxlint-plugin-test-discipline': { role: 'test-library' } },
})
