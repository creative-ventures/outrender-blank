import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readPlacements } from './verify-components.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const output = resolve(process.argv[2] || root + '../outrender-back-fastapi/app/data')
const snapshot = commit => execFileSync('git', ['ls-tree', '-r', '--name-only', commit], { cwd: root, encoding: 'utf8' }).trim().split('\n')
const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim()

// Exclude local bindings and the packager. Ship only core files and empty placeholders.
const excluded = new Set(['.outrender-project.json', 'scripts/og-titles.json', 'scripts/package-mcp.mjs'])
const files = Object.fromEntries(snapshot(commit).filter(path => !excluded.has(path)).map(path => [
  path, execFileSync('git', ['show', commit + ':' + path], { cwd: root, encoding: 'utf8' }),
]))
if (Object.keys(files).some(path => path.startsWith('src/blocks/') || path.startsWith('public/') && path !== 'public/.gitkeep' ||
    path.startsWith('content/') && path !== 'content/blog/.gitkeep')) throw new Error('The core contains catalogue or demo assets.')
if (readPlacements(files['src/app/installed.js']).length) throw new Error('The starter placement registry must be empty.')

writeFileSync(resolve(output, 'starter.json'), JSON.stringify(files, null, 2) + '\n')
writeFileSync(resolve(output, 'starter-source.json'), JSON.stringify({
  repository: 'https://github.com/creative-ventures/outrender-blank', commit,
}, null, 2) + '\n')
