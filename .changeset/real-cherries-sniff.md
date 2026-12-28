---
"@systemfsoftware/vitest": minor
---

Fail a property whose declared coverage class is confidently below its minimum. The confidence quantile was 36.6 where 6.1 was meant, so a class that never occurred could pass a one-percent minimum, and a class near its minimum took up to 100,000 draws to settle. A property that was under-covered may now fail.
