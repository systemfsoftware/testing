# @systemfsoftware/effect-spec-runtime

## 1.4.8

### Patch Changes

- Accept any `effect` 4.x from 4.1.4 on. The published range named exactly 4.1.4.

## 1.4.7

### Patch Changes

- Adopt the newly enabled recommended Oxlint checks: construct Effect Schema classes with `.make`, name Effect service and error keys by their module path, and avoid async functions. Service keys and error tags produced from module paths now use the module-qualified form, including the exported `PropertyConfig` service key (`@systemfsoftware/vitest/config/PropertyConfig`) and `Observation` service key (`@systemfsoftware/trace-spec/Observation.service/Observation`); update any code that matches the old key strings.

## 1.4.6

### Patch Changes

- Rebuilt against `@systemfsoftware/tsconfig` with `effect/Stdio` allowed in its Effect presets; the exported API is unchanged.
