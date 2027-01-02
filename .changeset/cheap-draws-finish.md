---
"@systemfsoftware/vitest": patch
---

A property that runs out of time on a busy machine is now told to make its draws cheaper. The failure still reports what the machine gave it, but no longer says the test is not at fault or asks for a bigger runner. Where the platform cannot measure how busy the machine was, the failure still leaves the cause open.
