#!/usr/bin/env node
/**
 * Turn a folder of source photographs into the webp files the site serves.
 *
 *   npm run images                       # public/media, in place
 *   npm run images -- ~/Desktop/shoot    # a folder of originals
 *   npm run images -- hero.png --width 2400 --quality 88
 *   npm run images -- ~/Desktop/shoot --out public/media --replace
 *
 * Why a script and not `next/image` alone: the optimizer resizes what it is
 * given, so a 6 MB camera JPEG costs 6 MB of repository, a slow `git clone` and
 * a cold-start encode on the first visitor. Everything under `public/` should
 * already be the smallest correct file before it is committed.
 *
 * Needs `cwebp` (`brew install webp`). Falls back to macOS `sips`, which cannot
 * resize and encode in one pass as cleanly, so it is a fallback and not the
 * default. Neither is part of the build.
 *
 * Idempotent: an existing `.webp` newer than its source is left alone, so
 * running it over `public/media` after adding one photograph converts one file.
 */

import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, statSync, unlinkSync } from 'node:fs'
import { basename, extname, join, resolve } from 'node:path'

/* ────────────────────────────────────────────────────────────────────────── */
/* Defaults                                                                     */
/* ────────────────────────────────────────────────────────────────────────── */

/** Longest edge, in pixels. `next.config.mjs` renders nothing wider than ~1400
 *  CSS px, so 1600 covers a 2x card and 2400 covers a full-bleed hero. */
const DEFAULT_WIDTH = 1600
/** cwebp quality. 82 is the knee: below it gradients band, above it the file
 *  grows without a visible gain on photographs. */
const DEFAULT_QUALITY = 82
const DEFAULT_DIR = 'public/media'

const SOURCE_EXT = new Set(['.jpg', '.jpeg', '.png', '.tif', '.tiff', '.heic', '.bmp', '.webp'])

/* ────────────────────────────────────────────────────────────────────────── */
/* Arguments                                                                    */
/* ────────────────────────────────────────────────────────────────────────── */

function parseArgs(argv) {
  const opts = {
    inputs: [],
    width: DEFAULT_WIDTH,
    quality: DEFAULT_QUALITY,
    out: null,
    replace: false,
    recompress: false,
    dryRun: false,
  }

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    const next = () => {
      const value = argv[++i]
      if (value === undefined) fail(`${arg} needs a value`)
      return value
    }
    switch (arg) {
      case '--width':
      case '-w':
        opts.width = Number(next())
        break
      case '--quality':
      case '-q':
        opts.quality = Number(next())
        break
      case '--out':
      case '-o':
        opts.out = next()
        break
      case '--replace':
        opts.replace = true
        break
      case '--recompress':
        opts.recompress = true
        break
      case '--dry-run':
      case '-n':
        opts.dryRun = true
        break
      case '--help':
      case '-h':
        usage()
        process.exit(0)
      default:
        if (arg.startsWith('-')) fail(`unknown flag ${arg}`)
        opts.inputs.push(arg)
    }
  }

  if (!Number.isFinite(opts.width) || opts.width < 16) fail('--width must be a number ≥ 16')
  if (!Number.isFinite(opts.quality) || opts.quality < 1 || opts.quality > 100) {
    fail('--quality must be 1-100')
  }
  if (opts.inputs.length === 0) opts.inputs.push(DEFAULT_DIR)
  return opts
}

function usage() {
  console.log(`
  Compress images to webp.

    node scripts/optimize-images.mjs [files or folders] [options]

    --width, -w    <px>    longest edge, default ${DEFAULT_WIDTH}
    --quality, -q  <1-100> cwebp quality, default ${DEFAULT_QUALITY}
    --out, -o      <dir>   write here instead of beside each source
    --replace              delete the original once the webp is written
    --recompress           re-encode files that are already webp
    --dry-run, -n          list the work, write nothing
`)
}

function fail(message) {
  console.error(`optimize-images: ${message}`)
  process.exit(1)
}

/* ────────────────────────────────────────────────────────────────────────── */
/* Encoder                                                                      */
/* ────────────────────────────────────────────────────────────────────────── */

function has(binary) {
  return spawnSync('command', ['-v', binary], { shell: true, stdio: 'ignore' }).status === 0
}

/**
 * cwebp resizes and encodes in one pass. `-resize W 0` keeps the aspect ratio
 * and, unlike `-resize 0 H`, is the form that reads a landscape frame correctly;
 * portraits are handled by measuring first and swapping the axis.
 */
function encodeWithCwebp(src, dest, { width, quality }) {
  const [w, h] = dimensions(src)
  const longest = Math.max(w || 0, h || 0)
  const args = ['-quiet', '-metadata', 'none', '-q', String(quality)]
  if (longest > width) {
    // Scale the long edge down to `width`; cwebp derives the other axis.
    args.push('-resize', ...(w >= h ? [String(width), '0'] : ['0', String(width)]))
  }
  args.push(src, '-o', dest)
  execFileSync('cwebp', args, { stdio: ['ignore', 'ignore', 'pipe'] })
}

/** macOS fallback. `sips` encodes webp from Ventura on, and resizes separately. */
function encodeWithSips(src, dest, { width, quality }) {
  execFileSync(
    'sips',
    ['-s', 'format', 'webp', '-s', 'formatOptions', String(quality), '-Z', String(width), src, '--out', dest],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  )
}

/** Pixel size, via whichever tool is present. `[0, 0]` when neither answers. */
function dimensions(src) {
  if (has('identify')) {
    try {
      const out = execFileSync('identify', ['-format', '%w %h', src], { encoding: 'utf8' })
      const [w, h] = out.trim().split(/\s+/).map(Number)
      if (w && h) return [w, h]
    } catch {
      /* fall through */
    }
  }
  if (process.platform === 'darwin') {
    try {
      const out = execFileSync('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', src], { encoding: 'utf8' })
      const w = Number(out.match(/pixelWidth:\s*(\d+)/)?.[1])
      const h = Number(out.match(/pixelHeight:\s*(\d+)/)?.[1])
      if (w && h) return [w, h]
    } catch {
      /* fall through */
    }
  }
  return [0, 0]
}

/* ────────────────────────────────────────────────────────────────────────── */
/* Walk                                                                         */
/* ────────────────────────────────────────────────────────────────────────── */

function collect(input) {
  const path = resolve(input)
  if (!existsSync(path)) fail(`no such file or folder: ${input}`)
  if (statSync(path).isFile()) return [path]

  const found = []
  for (const entry of readdirSync(path, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue
    const child = join(path, entry.name)
    if (entry.isDirectory()) found.push(...collect(child))
    else if (SOURCE_EXT.has(extname(entry.name).toLowerCase())) found.push(child)
  }
  return found
}

const kb = (bytes) => `${(bytes / 1024).toFixed(0)} KB`

/* ────────────────────────────────────────────────────────────────────────── */
/* Run                                                                          */
/* ────────────────────────────────────────────────────────────────────────── */

const opts = parseArgs(process.argv.slice(2))

const encode = has('cwebp')
  ? encodeWithCwebp
  : process.platform === 'darwin' && has('sips')
    ? encodeWithSips
    : fail('needs cwebp on PATH — `brew install webp`')

if (encode === encodeWithSips) {
  console.log('cwebp not found, using sips. `brew install webp` for smaller files.\n')
}

const sources = opts.inputs.flatMap(collect)
if (sources.length === 0) fail(`nothing to convert in ${opts.inputs.join(', ')}`)

if (opts.out) mkdirSync(resolve(opts.out), { recursive: true })

let converted = 0
let skipped = 0
let bytesBefore = 0
let bytesAfter = 0

for (const src of sources) {
  const isWebp = extname(src).toLowerCase() === '.webp'
  if (isWebp && !opts.recompress) {
    skipped++
    continue
  }

  const name = `${basename(src, extname(src))}.webp`
  const dest = opts.out ? join(resolve(opts.out), name) : join(src, '..', name)
  const sameFile = dest === src

  // Already converted, and the source has not moved since. Nothing to do.
  if (!sameFile && existsSync(dest) && statSync(dest).mtimeMs >= statSync(src).mtimeMs) {
    skipped++
    continue
  }

  const before = statSync(src).size
  const label = basename(src)

  if (opts.dryRun) {
    console.log(`  would write  ${name}  (from ${label}, ${kb(before)})`)
    converted++
    continue
  }

  // Encoding onto the source path would truncate the input mid-read.
  const target = sameFile ? `${dest}.tmp` : dest
  try {
    encode(src, target, opts)
  } catch (error) {
    const detail = error.stderr?.toString().trim() || error.message
    console.error(`  FAILED       ${label}: ${detail}`)
    continue
  }

  if (sameFile) {
    unlinkSync(src)
    execFileSync('mv', [target, dest])
  } else if (opts.replace) {
    unlinkSync(src)
  }

  const after = statSync(dest).size
  bytesBefore += before
  bytesAfter += after
  converted++

  const saved = before === 0 ? 0 : Math.round((1 - after / before) * 100)
  console.log(`  ${name.padEnd(48)} ${kb(before).padStart(9)} → ${kb(after).padStart(9)}  ${String(saved).padStart(3)}%`)
}

console.log('')
console.log(`  ${converted} written, ${skipped} already current`)
if (bytesBefore > 0) {
  const saved = Math.round((1 - bytesAfter / bytesBefore) * 100)
  console.log(`  ${kb(bytesBefore)} → ${kb(bytesAfter)}, ${saved}% smaller`)
}
if (opts.replace) console.log('  originals deleted')
console.log('')
