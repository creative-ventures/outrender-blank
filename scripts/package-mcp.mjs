import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readPlacements } from './verify-components.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const output = resolve(process.argv[2] || root + '../outrender-back-fastapi/app/data')
const snapshot = commit => execFileSync('git', ['ls-tree', '-r', '--name-only', commit], { cwd: root, encoding: 'utf8' }).trim().split('\n')
const commit = execFileSync('git', ['rev-parse', '--verify', '--end-of-options', `${process.argv[3] || 'HEAD'}^{commit}`], {
  cwd: root, encoding: 'utf8',
}).trim()

// The MCP file payload is text. Keep the approved default brand files in a
// separate encoded bundle that predev/prebuild can unpack into public/.
const brandAssets = [
  'public/favicon.svg', 'public/favicon.ico', 'public/favicon-16x16.png', 'public/favicon-32x32.png',
  'public/apple-touch-icon.png', 'public/android-chrome-192x192.png', 'public/android-chrome-512x512.png',
  'public/site.webmanifest', 'public/posters/brand.svg', 'public/posters/brand.png',
  'public/og/en/home.png', 'public/og/ru/home.png',
]
const excluded = new Set([
  '.outrender-project.json', 'scripts/og-titles.json', 'scripts/package-mcp.mjs',
  'scripts/sync-mcp-starter.mjs', 'scripts/check-mcp-starter.py',
])
for (const path of brandAssets) excluded.add(path)
const files = Object.fromEntries(snapshot(commit).filter(path => !excluded.has(path) && !path.startsWith('.github/')).map(path => [
  path, execFileSync('git', ['show', commit + ':' + path], { cwd: root, encoding: 'utf8' }),
]))
if (Object.keys(files).some(path => path.startsWith('src/blocks/') || path.startsWith('public/') && path !== 'public/.gitkeep' ||
    path.startsWith('content/') && path !== 'content/blog/.gitkeep')) throw new Error('The core contains catalogue or demo assets.')
if (readPlacements(files['src/app/installed.js']).length) throw new Error('The starter placement registry must be empty.')

files['scripts/default-brand-assets.json'] = JSON.stringify(Object.fromEntries(brandAssets.map(path => [
  path, execFileSync('git', ['show', commit + ':' + path], { cwd: root }).toString('base64'),
])), null, 2) + '\n'

writeFileSync(resolve(output, 'starter.json'), JSON.stringify(files, null, 2) + '\n')
writeFileSync(resolve(output, 'starter-source.json'), JSON.stringify({
  repository: 'https://github.com/creative-ventures/outrender-blank', commit,
}, null, 2) + '\n')
