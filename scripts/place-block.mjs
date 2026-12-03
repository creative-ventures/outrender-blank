import { existsSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import lockfile from 'proper-lockfile'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const binding = JSON.parse(readFileSync(resolve(root, '.outrender-project.json')))
const request = JSON.parse(process.argv[2] ?? '{}')
const { project_id, revision, product, id, version, entrypoint, instance = id, page = '/', position, background, tone = 'original' } = request
if (!project_id || project_id !== binding.project_id || revision !== binding.revision || product !== binding.product)
  throw new Error('Select the project again and sync its binding before placement.')
if (typeof id !== 'string' || !id.startsWith(product + '-') || !/^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(id) ||
    typeof version !== 'string' || !version || typeof instance !== 'string' || !instance ||
    typeof entrypoint !== 'string' || !entrypoint.startsWith('src/blocks/' + id + '/') ||
    !/^[\w./-]+\.[jt]sx?$/.test(entrypoint) || entrypoint.split('/').includes('..') ||
    !existsSync(resolve(root, entrypoint)))
  throw new Error('Fetch the selected component files before placing it.')
if (typeof page !== 'string' || !/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/.test(page))
  throw new Error('Use a locale-independent page path such as / or /work.')
if (background !== undefined && !['white', 'black', 'primary', 'accent', 'surface', 'image'].includes(background))
  throw new Error('Unknown section background.')
if (!['original', 'light', 'dark'].includes(tone)) throw new Error('Unknown section tone.')
if (position !== undefined && (!Number.isSafeInteger(position) || position < 1))
  throw new Error('Position starts at 1.')

const target = resolve(root, 'src/app/installed.js')
const release = await lockfile.lock(target, { retries: 5 })
const temp = target + '.' + randomUUID() + '.tmp'
try {
  const prefix = '// Outrender placements '
  const firstLine = readFileSync(target, 'utf8').split('\n', 1)[0]
  if (!firstLine.startsWith(prefix)) throw new Error('The placement registry has an unknown format.')
  const all = JSON.parse(firstLine.slice(prefix.length))
  const currentPage = all.filter(row => row.page === page)
  const previous = currentPage.findIndex(row => row.instance === instance)
  if (previous >= 0) currentPage.splice(previous, 1)
  const index = position === undefined ? (previous < 0 ? currentPage.length : previous) : position - 1
  if (index > currentPage.length) throw new Error('Choose a position on the current page.')
  currentPage.splice(index, 0, { id, version, entrypoint, instance, page, tone, ...(background ? { background } : {}) })
  const rows = [...all.filter(row => row.page !== page), ...currentPage]
  const paths = [...new Set(rows.map(row => row.entrypoint))]
  const imports = paths.map((path, i) => 'import Block' + i + ' from ' + JSON.stringify('@/' + path.slice(4)))
  const entries = rows.map(row => '  { page: ' + JSON.stringify(row.page) + ', instance: ' +
    JSON.stringify(row.instance) + ', tone: ' + JSON.stringify(row.tone || 'original') + (row.background ? ', background: ' + JSON.stringify(row.background) : '') +
    ', Block: Block' + paths.indexOf(row.entrypoint) + ' }')
  const output = [prefix + JSON.stringify(rows), ...imports, 'export const installed = [', entries.join(',\n'), ']', ''].join('\n')
  writeFileSync(temp, output, { flag: 'wx' })
  renameSync(temp, target)
  console.log(id + ' at ' + page + ' position ' + (index + 1))
} finally {
  if (existsSync(temp)) unlinkSync(temp)
  await release()
}
