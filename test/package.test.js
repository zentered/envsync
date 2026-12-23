import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'fs/promises'
import os from 'os'
import path from 'path'
import { fileURLToPath } from 'url'
import { spawnSync } from 'child_process'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const script = path.join(root, 'scripts', 'check-package.js')

// Copy the package to a temp directory and add local files that must never be
// published.
async function withPackageCopy(fn) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'envsync-package-'))
  try {
    for (const name of [
      'LICENSE',
      'README.md',
      'index.js',
      'lib',
      'package.json'
    ]) {
      await fs.cp(path.join(root, name), path.join(dir, name), {
        recursive: true
      })
    }
    for (const name of ['.env', 'keyfile.json', 'lib/keyfile.json']) {
      await fs.writeFile(path.join(dir, name), 'dummy')
    }
    await fn(dir)
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
}

const check = (cwd) =>
  spawnSync(process.execPath, [script], { cwd, encoding: 'utf8' })

async function editPackageJson(dir, edit) {
  const file = path.join(dir, 'package.json')
  const pkg = JSON.parse(await fs.readFile(file, 'utf8'))
  edit(pkg)
  await fs.writeFile(file, JSON.stringify(pkg))
}

test('package contents leave out local files', async () => {
  await withPackageCopy(async (dir) => {
    const { status, stderr } = check(dir)
    assert.equal(status, 0, stderr)
  })
})

test('check-package fails on a file outside the expected list', async () => {
  await withPackageCopy(async (dir) => {
    await editPackageJson(dir, (pkg) => delete pkg.files)
    const { status, stderr } = check(dir)
    assert.equal(status, 1)
    assert.match(stderr, /Unexpected file in the package: \.env$/m)
    assert.match(stderr, /Unexpected file in the package: keyfile\.json$/m)
    assert.match(stderr, /Unexpected file in the package: lib\/keyfile\.json$/m)
  })
})

test('check-package fails when a runtime file is missing', async () => {
  await withPackageCopy(async (dir) => {
    await editPackageJson(dir, (pkg) => (pkg.files = ['index.js']))
    const { status, stderr } = check(dir)
    assert.equal(status, 1)
    assert.match(stderr, /Missing file in the package: lib\/readEnv\.js$/m)
  })
})

test('check-package fails when an imported module is not published', async () => {
  await withPackageCopy(async (dir) => {
    await fs.writeFile(path.join(dir, 'helper.js'), '')
    await fs.appendFile(
      path.join(dir, 'lib', 'readEnv.js'),
      "import '../helper.js'\n"
    )
    const { status, stderr } = check(dir)
    assert.equal(status, 1)
    assert.match(stderr, /Missing file in the package: helper\.js$/m)
  })
})
