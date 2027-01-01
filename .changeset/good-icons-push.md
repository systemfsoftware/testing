---
"@systemfsoftware/vitest": patch
---

A test that fails only on its second run now reports that failure whole, with every cause beneath it. The report used to cut it at 400 characters, and to name leaked state as the only possible reason.
