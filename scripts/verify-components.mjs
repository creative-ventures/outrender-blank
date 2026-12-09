import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export function verifyComponentFiles({ id, entrypoint, file_hashes }) {
  // Placements created by older releases have no manifest. Refresh them through doctor.
  if (file_hashes === undefined) return
  const files = Object.entries(file_hashes ?? {})
  if (!Object.hasOwn(file_hashes ?? {}, entrypoint)) throw new Error(id + ' has no hash for its entrypoint.')
  for (const [path, expected] of files) {
    if (!path.startsWith('src/blocks/' + id + '/') ||
        !/^[\w@./-]+$/.test(path) || path.split('/').includes('..') ||
        typeof expected !== 'string' || !/^[\da-f]{64}$/.test(expected)) {
      throw new Error(id + ' has an invalid source manifest.')
    }
    let bytes
    try {
      bytes = readFileSync(resolve(root, path))
    } catch (error) {
      throw new Error('Fetch the versioned Outrender file ' + path + ' before building.', { cause: error })
    }
    if (createHash('sha256').update(bytes).digest('hex') !== expected) {
      throw new Error(
        'Outrender release source was modified: ' + path +
        '. Restore the exact file from get_component_file. Pass project content through the component interface.',
      )
    }
  }
}

const prefix = '// Outrender placements '

export function readPlacements(source) {
  const firstLine = source.split('\n', 1)[0]
  if (!firstLine.startsWith(prefix)) throw new Error('The placement registry has an unknown format.')
  return JSON.parse(firstLine.slice(prefix.length))
}

export function renderPlacements(rows) {
  const paths = [...new Set(rows.map(row => row.entrypoint))]
  const imports = paths.map((path, i) => 'import Block' + i + ' from ' + JSON.stringify('@/' + path.slice(4)))
  const entries = rows.map(row => '  { id: ' + JSON.stringify(row.id) + ', page: ' + JSON.stringify(row.page) + ', instance: ' +
    JSON.stringify(row.instance) + ', tone: ' + JSON.stringify(row.tone || 'original') + (row.background ? ', background: ' + JSON.stringify(row.background) : '') +
    ', Block: Block' + paths.indexOf(row.entrypoint) + ' }')
  return [prefix + JSON.stringify(rows), ...imports, 'export const installed = [', entries.join(',\n'), ']', ''].join('\n')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const source = readFileSync(resolve(root, 'src/app/installed.js'), 'utf8')
  const rows = readPlacements(source)
  if (rows.some(row => row.file_hashes) && source !== renderPlacements(rows)) {
    throw new Error('Use npm run place to change the generated Outrender registry.')
  }
  const checked = new Set()
  for (const record of rows) {
    const key = JSON.stringify([record.id, record.version, record.entrypoint, record.file_hashes])
    if (checked.has(key)) continue
    verifyComponentFiles(record)
    checked.add(key)
  }
}
