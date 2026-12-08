import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

// MCP delivers text files. The Git starter already has these assets in public/.
const bundle = new URL('./default-brand-assets.json', import.meta.url)
if (existsSync(bundle)) {
  const assets = JSON.parse(readFileSync(bundle, 'utf8'))
  for (const [file, encoded] of Object.entries(assets)) {
    const target = fileURLToPath(new URL('../' + file, import.meta.url))
    mkdirSync(dirname(target), { recursive: true })
    try {
      writeFileSync(target, Buffer.from(encoded, 'base64'), { flag: 'wx' })
    } catch (error) {
      if (error.code !== 'EEXIST') throw error
    }
  }
}
