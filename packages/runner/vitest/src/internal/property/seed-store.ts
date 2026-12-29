/**
 * @internal The seed store's shell (KTD6, R16): the asynchronous file access the engine uses — read a test file's
 * store lines beside it, and append one failing entry's line. The line grammar is `seed-store.schema.ts` and the
 * decisions are `seed-record.ts`; nothing reads or writes a file synchronously here.
 *
 * @since 4.0.0
 */
import * as Effect from 'effect/Effect'
import * as FileSystem from 'effect/FileSystem'
import * as Function from 'effect/Function'
import * as Path from 'effect/Path'
import * as PlatformError from 'effect/PlatformError'
import * as Schema from 'effect/Schema'
import { SeedStoreFailure } from './error.schema.js'
import { type SeedStoreEntry, SeedStoreLine } from './seed-store.schema.js'

const STORE_DIRECTORY = '__property_seeds__'

/** @internal */
export const storeFileOf = (filepath: string): Effect.Effect<string, never, Path.Path> =>
  Effect.map(
    Effect.service(Path.Path),
    (path) => path.join(path.dirname(filepath), STORE_DIRECTORY, `${path.basename(filepath)}.jsonl`),
  )

const linesOf = (text: string): ReadonlyArray<string> => text.length === 0 ? [] : text.replace(/\n$/u, '').split('\n')

const readFailure = (file: string) => (cause: PlatformError.PlatformError): SeedStoreFailure =>
  SeedStoreFailure.make({ operation: 'read', file, cause })

const writeFailure =
  (file: string) => (cause: PlatformError.PlatformError | Schema.SchemaError): SeedStoreFailure =>
    SeedStoreFailure.make({ operation: 'write', file, cause })

const readText = (file: string): Effect.Effect<string, SeedStoreFailure, FileSystem.FileSystem> =>
  Effect.flatMap(
    Effect.service(FileSystem.FileSystem),
    (fs) =>
      fs.readFileString(file).pipe(
        Effect.catchReason('PlatformError', 'NotFound', () => Effect.succeed('')),
        Effect.mapError(readFailure(file)),
      ),
  )

/** @internal */
export const readStoreLines = (
  file: string,
): Effect.Effect<ReadonlyArray<string>, SeedStoreFailure, FileSystem.FileSystem> =>
  Effect.map(readText(file), linesOf)

const appendLine = (
  file: string,
  line: string,
): Effect.Effect<void, SeedStoreFailure, FileSystem.FileSystem | Path.Path> =>
  Effect.flatMap(
    Effect.service(FileSystem.FileSystem),
    (fs) =>
      Effect.flatMap(Effect.service(Path.Path), (path) =>
        Effect.flatMap(
          fs.makeDirectory(path.dirname(file), { recursive: true }).pipe(Effect.mapError(writeFailure(file))),
          () =>
            fs.writeFileString(file, `${line}\n`, { flag: 'a' }).pipe(
              Effect.mapError(writeFailure(file)),
            ),
        )),
  )

const appendEntry = (
  filepath: string,
  entry: SeedStoreEntry,
): Effect.Effect<void, SeedStoreFailure, FileSystem.FileSystem | Path.Path> =>
  Effect.flatMap(
    storeFileOf(filepath),
    (file) =>
      Effect.flatMap(
        Schema.encodeEffect(SeedStoreLine)(entry).pipe(Effect.mapError(writeFailure(file))),
        (line) => appendLine(file, line),
      ),
  )

/** @internal */
export const appendStoreEntry: {
  (
    filepath: string,
    entry: SeedStoreEntry,
  ): Effect.Effect<void, SeedStoreFailure, FileSystem.FileSystem | Path.Path>
  (
    entry: SeedStoreEntry,
  ): (filepath: string) => Effect.Effect<void, SeedStoreFailure, FileSystem.FileSystem | Path.Path>
} = Function.dual(2, appendEntry)
