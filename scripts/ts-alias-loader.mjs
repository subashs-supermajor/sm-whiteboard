// Node module loader for tests: resolves the project's "@/..." alias and
// extensionless TypeScript imports, so modules such as the Zustand store can
// be imported directly under `node --experimental-strip-types`.
//
// Usage: node --experimental-strip-types --import ./scripts/register-ts-alias.mjs <test>
import { pathToFileURL, fileURLToPath } from 'node:url'
import path from 'node:path'

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'src')
const HAS_EXT = /\.(?:[cm]?[jt]sx?|json)(?:\?.*)?$/

export async function resolve(specifier, context, nextResolve) {
  let spec = specifier
  if (spec.startsWith('@/')) {
    spec = pathToFileURL(path.join(SRC, spec.slice(2))).href
  }
  const isLocal = spec.startsWith('.') || spec.startsWith('/') || spec.startsWith('file:')
  if (isLocal && !HAS_EXT.test(spec)) {
    for (const suffix of ['.ts', '.tsx', '/index.ts']) {
      try {
        return await nextResolve(spec + suffix, context)
      } catch {
        // try the next candidate
      }
    }
  }
  return nextResolve(spec, context)
}
