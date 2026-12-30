---
"@systemfsoftware/alchemy-stack-layer": patch
---

Stack deployment failures keep their cause, and a stack teardown that fails at scope close raises a declared defect carrying StackDestroyFailed and still closes the child scope.
