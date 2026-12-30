import recommended from '@systemfsoftware/oxlint-config-recommended'
import { defineConfig } from 'oxlint'

export default defineConfig({
  extends: [recommended],
  /** Testing library: its own module runs the scenarios it provides. */
  settings: { '@systemfsoftware/oxlint-plugin-test-discipline': { role: 'test-library' } },
})
