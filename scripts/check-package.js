// Fails when the files that npm would publish differ from the list below, or
// when a module that index.js imports is not published.
// Runs in the current directory: `npm run check:package`.

import { execFileSync } from 'child_process'
import fs from 'fs'
import path from 'path'

const expected = [
  'LICENSE',
  'README.md',
  'index.js',
  'lib/fetchVariable.js',
  'lib/joinEnv.js',
  'lib/readEnv.js',
  'lib/readExample.js',
  'package.json'
]

// npm 10 runs `prepare` even with --ignore-scripts. --foreground-scripts=false
// keeps its output out of the JSON.
const stdout = execFileSync(
  'npm',
  [
    'pack',
    '--dry-run',
    '--json',
    '--ignore-scripts',
    '--foreground-scripts=false'
  ],
  { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }
)

// npm prints an array or an object keyed by package name, depending on version
const [{ files }] = Object.values(JSON.parse(stdout))
const packed = files.map(({ path }) => path)

// Every local module reachable from index.js
const imported = new Set()
function collectImports(file) {
  if (imported.has(file)) return
  imported.add(file)
  const specifiers = fs
    .readFileSync(file, 'utf8')
    .matchAll(/\b(?:from|import)\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/g)
  for (const [, specifier] of specifiers) {
    collectImports(path.posix.join(path.posix.dirname(file), specifier))
  }
}
collectImports('index.js')

const required = new Set([...expected, ...imported])
const unexpected = packed.filter((file) => !expected.includes(file))
const missing = [...required].filter((file) => !packed.includes(file))

for (const file of unexpected) {
  console.error(`Unexpected file in the package: ${file}`)
}
for (const file of missing) {
  console.error(`Missing file in the package: ${file}`)
}

if (unexpected.length > 0 || missing.length > 0) {
  console.error(
    'Update "files" in package.json, or the list in scripts/check-package.js if the change is intended.'
  )
  process.exitCode = 1
} else {
  console.log(`Package contents match the expected ${expected.length} files.`)
}
