import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// Run from the validated upstream checkout. The backend retains its last
// built payload and records the upstream base used to produce it.
const [backend, brand] = process.argv.slice(2)
if (!backend || !['outrender', 'sitify'].includes(brand)) {
  throw new Error('Usage: node scripts/sync-mcp-starter.mjs <backend> <outrender|sitify>')
}
const root = fileURLToPath(new URL('../', import.meta.url))
const data = resolve(backend, 'app/data')
const temporary = mkdtempSync(join(tmpdir(), 'mcp-starter-'))
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' })
const read = (directory, file) => JSON.parse(readFileSync(join(directory, file), 'utf8'))
const write = (file, value) => writeFileSync(join(data, file), JSON.stringify(value, null, 2) + '\n')
const packageStarter = (...args) => execFileSync(
  process.execPath, [join(root, 'scripts/package-mcp.mjs'), temporary, ...args], { cwd: root },
)
const starter = 'starter.json'
const metadata = 'starter-source.json'

function isShared(path) {
  return path !== 'AGENTS.md' && path !== 'scripts/default-brand-assets.json' &&
    !path.startsWith('src/starter-chrome/') && !path.startsWith('src/starter-sections/')
}

function merge(path, local, base, upstream) {
  if (base === upstream || local === upstream) return local
  if (local === base) return upstream
  if ([local, base, upstream].includes(undefined)) {
    throw new Error(`Overlapping additions or removals in ${path}`)
  }
  for (const [file, value] of Object.entries({ local, base, upstream })) {
    writeFileSync(join(temporary, file), value)
  }
  const result = spawnSync('git', ['merge-file', '-p', 'local', 'base', 'upstream'], {
    cwd: temporary, encoding: 'utf8',
  })
  if (result.status !== 0) throw new Error(`Merge the shared and ${brand} changes in ${path} before publishing.`)
  return result.stdout
}

try {
  packageStarter()
  const source = read(temporary, metadata)
  const currentSource = read(data, metadata)
  const base = brand === 'sitify' ? currentSource.upstream?.commit : currentSource.commit
  if (!/^[0-9a-f]{40}$/.test(base ?? '')) throw new Error('Missing pinned upstream base.')
  git('merge-base', '--is-ancestor', base, source.commit)

  const upstream = read(temporary, starter)
  const local = read(data, starter)
  if (brand === 'outrender') {
    if (base !== source.commit) {
      // Package the pinned base so generated files are compared in the same form.
      packageStarter(base)
      const previous = read(temporary, starter)
      const merged = {}
      for (const path of new Set([...Object.keys(upstream), ...Object.keys(local)])) {
        const value = merge(path, local[path], previous[path], upstream[path])
        if (value !== undefined) merged[path] = value
      }
      write(starter, merged)
      write(metadata, source)
    }
  } else {
    const basePaths = new Set(git('ls-tree', '-r', '--name-only', base).trim().split('\n'))
    const paths = new Set([...Object.keys(local), ...Object.keys(upstream).filter(isShared)])
    const merged = {}
    for (const path of [...paths].sort()) {
      if (!isShared(path)) {
        merged[path] = local[path]
        continue
      }
      const before = basePaths.has(path) ? git('show', `${base}:${path}`) : undefined
      const value = merge(path, local[path], before, upstream[path])
      if (value !== undefined) merged[path] = value
    }
    write(starter, merged)
    write(metadata, { ...currentSource, upstream: source })
  }
} finally {
  rmSync(temporary, { recursive: true, force: true })
}
