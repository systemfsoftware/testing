import recommended from '@systemfsoftware/oxlint-config-recommended'
import { defineConfig } from 'oxlint'

export default defineConfig({
  extends: [recommended],
  /** Testing library: runs trace contracts and reads remote observation stores. */
  settings: { '@systemfsoftware/oxlint-plugin-test-discipline': { role: 'test-library' } },
})
