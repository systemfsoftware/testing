---
"@systemfsoftware/effect-sim-kernel": patch
---

Keep slicing a resumed fiber that starts a child in its first instruction. Since effect 4.1.3 a fiber resumed from an automatic yield runs one instruction before it asks the scheduler `shouldYield`; a child started there was taken for the step's fiber, so the resumed fiber was never sliced and runs ended at the step budget.
