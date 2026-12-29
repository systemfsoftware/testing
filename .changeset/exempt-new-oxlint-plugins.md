---
"@systemfsoftware/vitest-config": patch
---

The agent-scope guard now exempts `@systemfsoftware/oxlint-plugin-alchemy` and `@systemfsoftware/oxlint-plugin-package-layout`, matching the other oxlint plugin packages whose tests register cases through oxlint's RuleTester.
