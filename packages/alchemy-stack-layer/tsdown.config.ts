import { injectTypes } from '@systemfsoftware/tsdown-config/inject-types'
import { quietBuild } from '@systemfsoftware/tsdown-config/quiet-build'
import { defineConfig } from 'tsdown'

export default defineConfig([
  {
    ...quietBuild,
    entry: { index: './src/mod.ts' },
    format: 'esm',
    dts: false,
    exports: { devExports: '@systemfsoftware/source', customExports: injectTypes },
    tsconfig: './tsconfig.build.json',
    outExtensions: () => ({ js: '.mjs' }),
    deps: { onlyBundle: false },
    define: { 'import.meta.vitest': 'undefined' },
  },
  {
    ...quietBuild,
    entry: { index: './src/mod.ts' },
    format: 'esm',
    dts: { dtsOnly: true },
    outDir: 'raw',
    exports: false,
    tsconfig: './tsconfig.build.json',
    outExtensions: () => ({ dts: '.d.ts' }),
    deps: { onlyBundle: false },
    define: { 'import.meta.vitest': 'undefined' },
  },
])
