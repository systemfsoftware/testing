---
"@systemfsoftware/vitest": minor
---

Coverage top-up draws now keep the property's configured generation size and discard cap, so a label that needs larger inputs is judged at the property's size. A positive coverage minimum too low for the judge to ever fail is refused with `InvalidCoverageMinimum` when the property is registered.
