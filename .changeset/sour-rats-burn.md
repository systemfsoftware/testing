---
"@systemfsoftware/effect-gherkin-spec": minor
---

Then, And and But step bodies can return an Effect that runs its own check (Effect<void, E, Asserted>), and a body whose effect never requires Asserted is refused at compile time with ThenCheckRefused.
