---
"@systemfsoftware/alchemy-stack-layer": minor
---

A dev stack can end by stopping its local Workers instead of deleting each resource: pass `teardown: 'stop'`. The next run at the same stage destroys what was left. Cloud stacks are always destroyed.
