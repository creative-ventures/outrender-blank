#!/usr/bin/env node
/**
 * Turn a video into what a web page should actually serve.
 *
 *   npm run video                              # public/video, in place
 *   npm run video -- ~/Desktop/shoot           # a folder of originals
 *   npm run video -- reel.mov --out public/video
 *   npm run video -- reel.mov --poster-at 3.5  # take the poster frame at 3.5s
 *   npm run video -- reel.webm --start 4       # drop the first 4s of the source
 *
 * For each source it writes, beside it:
 *
 *   <name>.webm        VP9, the small one modern browsers take
 *   <name>.mp4         h264, faststart — the fallback, and not optional
 *   <name>.webp        poster frame, at the target width
 *   <name>@2x.webp     the same frame at twice that, for a retina screen
 *
 * Both video files, because `<video>` with only webm is a black rectangle on an
 * older iPhone, and the phone is where a background video is most likely to be
 * watched. Both posters, because a poster is the first paint and a soft one on
 * a retina display is the first thing a visitor sees.
 *
 * Needs `ffmpeg` (`brew install ffmpeg`). Not part of the build. Nothing else:
 * the poster is encoded by ffmpeg too, so this does not also need cwebp.
 *
 * Idempotent: an output newer than its source is left alone, so running it
 * again after adding one clip converts one clip.
 */

import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, statSync, unlinkSync } from 'node:fs'
import { basename, extname, join, resolve } from 'node:path'

/* ────────────────────────────────────────────────────────────────────────── */
/* Defaults                                                                     */
/* ────────────────────────────────────────────────────────────────────────── */

/** Longest edge. A full-bleed background clip never needs more than this, and
 *  every doubling roughly quadruples both the file and the encode. */
const DEFAULT_WIDTH = 1600
/** VP9 constant quality. 32 is the knee for footage that loops behind text. */
const DEFAULT_CRF = 32
const DEFAULT_DIR = 'public/video'
const SOURCE_EXT = new Set(['.mp4', '.mov', '.m4v', '.avi', '.mkv', '.webm'])

/* ────────────────────────────────────────────────────────────────────────── */

function parseArgs(argv) {
  const opts = {
    inputs: [], width: DEFAULT_WIDTH, crf: DEFAULT_CRF, out: null,
    posterAt: 0, start: 0, mute: false, dryRun: false,
  }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    const next = () => {
      const v = argv[++i]
      if (v === undefined) fail(`${arg} needs a value`)
      return v
    }
    switch (arg) {
      case '--width': case '-w': opts.width = Number(next()); break
      case '--crf': opts.crf = Number(next()); break
      case '--out': case '-o': opts.out = next(); break
      case '--poster-at': opts.posterAt = Number(next()); break
      case '--start': opts.start = Number(next()); break
      case '--mute': opts.mute = true; break
      case '--dry-run': case '-n': opts.dryRun = true; break
      case '--help': case '-h': usage(); process.exit(0)
      default:
        if (arg.startsWith('-')) fail(`unknown flag ${arg}`)
        opts.inputs.push(arg)
    }
  }
  if (!Number.isFinite(opts.width) || opts.width < 64) fail('--width must be a number ≥ 64')
  if (!Number.isFinite(opts.crf) || opts.crf < 0 || opts.crf > 63) fail('--crf must be 0-63')
  if (opts.inputs.length === 0) opts.inputs.push(DEFAULT_DIR)
  return opts
}

function usage() {
  console.log(`
  Convert video for the web: webm, an mp4 fallback, and a poster at 1x and 2x.

    node scripts/optimize-video.mjs [files or folders] [options]

    --width, -w     <px>    longest edge, default ${DEFAULT_WIDTH}
    --crf           <0-63>  VP9 quality, lower is bigger, default ${DEFAULT_CRF}
    --out, -o       <dir>   write here instead of beside each source
    --poster-at     <s>     seconds into the clip for the poster, default 0
    --start         <s>     drop this many seconds off the front, default 0
    --mute                  drop the audio track
    --dry-run, -n           list the work, write nothing
`)
}

function fail(message) {
  console.error(`optimize-video: ${message}`)
  process.exit(1)
}

const has = (bin) => spawnSync('command', ['-v', bin], { shell: true, stdio: 'ignore' }).status === 0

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

const mb = (bytes) => `${(bytes / 1048576).toFixed(1)} MB`
const kb = (bytes) => `${(bytes / 1024).toFixed(0)} KB`

/** `-2` keeps the other axis even, which every codec here requires. */
const scaleTo = (w) => `scale='min(${w},iw)':-2`

/**
 * Limited range, tagged BT.709, 4:2:0. Screen recordings and JPEG-frame takes
 * are full range; VP9 carried that through, and at 1280 pixels and up Chrome on
 * a Mac refused those files with a decode error while it played the same stream
 * at 640. The same encode in limited range played in every trial. h264 gets the
 * same treatment so the two files of one clip do not disagree about colour.
 */
const TO_VIDEO_RANGE = 'scale=out_range=tv:out_color_matrix=bt709,format=yuv420p'
const COLOUR_TAGS = ['-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709']

function ffmpeg(args) {
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: ['ignore', 'ignore', 'pipe'] })
}

/* ────────────────────────────────────────────────────────────────────────── */

const opts = parseArgs(process.argv.slice(2))

if (!has('ffmpeg')) {
  fail(`needs ffmpeg on PATH.

  brew install ffmpeg          macOS
  apt install ffmpeg           Debian, Ubuntu

  It is not part of the build — only this script and nothing else needs it.`)
}

const sources = opts.inputs.flatMap(collect).filter((f) => !/@2x\./.test(f))
if (sources.length === 0) fail(`nothing to convert in ${opts.inputs.join(', ')}`)

if (opts.out) mkdirSync(resolve(opts.out), { recursive: true })

let converted = 0
let skipped = 0
let bytesBefore = 0
let bytesAfter = 0

for (const src of sources) {
  const stem = basename(src, extname(src))
  const dir = opts.out ? resolve(opts.out) : join(src, '..')
  const webm = join(dir, `${stem}.webm`)
  const mp4 = join(dir, `${stem}.mp4`)
  const poster = join(dir, `${stem}.webp`)
  const poster2x = join(dir, `${stem}@2x.webp`)

  const current = (f) => existsSync(f) && statSync(f).mtimeMs >= statSync(src).mtimeMs
  // Not poster2x: a source too small to fill it will never have one, and
  // requiring it here re-encodes everything on every run. Not the mp4 either
  // when it is the source, for the same reason.
  const wanted = resolve(src) === resolve(mp4) ? [webm, poster] : [webm, mp4, poster]
  if (wanted.every(current)) {
    skipped++
    continue
  }

  const sourceWidth = Number(
    spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries',
                          'stream=width', '-of', 'csv=p=0', src],
              { encoding: 'utf8' }).stdout?.trim().split(/\D+/)[0] || 0,
  )

  const before = statSync(src).size
  if (opts.dryRun) {
    console.log(`  would write  ${stem}.{webm,mp4,webp,@2x.webp}  (from ${basename(src)}, ${mb(before)})`)
    converted++
    continue
  }

  const audio = opts.mute ? ['-an'] : ['-c:a', 'libopus', '-b:a', '96k']
  // The source is never written over. When it already sits where the fallback
  // would go — a clip dropped into public/video, which is the ordinary case —
  // it IS the fallback: it is an mp4 and it plays. Re-encoding it in place is
  // generational loss with nothing to go back to, and every generation comes
  // out smaller, so a "only if it shrank" guard does not stop it. Two runs and
  // the original is gone, silently, still an mp4 and still playing.
  const sourceIsFallback = resolve(src) === resolve(mp4)

  try {
    // VP9 in two passes would be smaller and much slower; for looping footage
    // behind text, constant quality in one pass is the right trade.
    // `-ss` before `-i` on a re-encode is exact, not keyframe-bound: ffmpeg
    // decodes to the mark and starts writing there. A stream copy would land on
    // the nearest keyframe, which on a screen recording is frame zero — so the
    // trim has to happen here, in the pass that re-encodes, rather than in
    // whatever produced the source.
    const from = opts.start ? ['-ss', String(opts.start)] : []
    ffmpeg([...from, '-i', src, '-vf', `${scaleTo(opts.width)},${TO_VIDEO_RANGE}`, '-c:v', 'libvpx-vp9',
            '-crf', String(opts.crf), '-b:v', '0', '-row-mt', '1', ...COLOUR_TAGS, ...audio, webm])

    if (!sourceIsFallback) {
      ffmpeg([...from, '-i', src, '-vf', `${scaleTo(opts.width)},${TO_VIDEO_RANGE}`, '-c:v', 'libx264', '-crf', '23',
              '-preset', 'slow', '-pix_fmt', 'yuv420p', ...COLOUR_TAGS, '-movflags', '+faststart',
              ...(opts.mute ? ['-an'] : ['-c:a', 'aac', '-b:a', '128k']), mp4])
    }

    // One frame, at the target width and at twice it. The poster is the first
    // paint: a soft one is what a visitor sees before anything moves.
    //
    // The 2x is only written when the source can actually fill it. ffmpeg's
    // `min(w,iw)` never upscales, so asking for it anyway produces a byte-for-
    // byte duplicate — and a srcset entry pointing at one makes a retina reader
    // download the same picture at twice the notional size for nothing.
    ffmpeg(['-ss', String((opts.start ?? 0) + opts.posterAt), '-i', src, '-frames:v', '1',
            '-vf', scaleTo(opts.width), '-c:v', 'libwebp', '-quality', '82', poster])
    if (sourceWidth >= opts.width * 2) {
      ffmpeg(['-ss', String((opts.start ?? 0) + opts.posterAt), '-i', src, '-frames:v', '1',
              '-vf', scaleTo(opts.width * 2), '-c:v', 'libwebp', '-quality', '82', poster2x])
    } else if (existsSync(poster2x)) {
      unlinkSync(poster2x)
    }
  } catch (error) {
    console.error(`  FAILED       ${basename(src)}: ${error.stderr?.toString().trim().split('\n')[0] || error.message}`)
    continue
  }

  // A visitor downloads one of the two videos, never both, so the honest
  // comparison is each against the source rather than their sum.
  const pct = (n) => `${Math.round((1 - n / before) * 100)}%`
  bytesBefore += before
  bytesAfter += statSync(webm).size
  converted++

  console.log(`  ${stem}   (source ${mb(before)}, ${sourceWidth || '?'}px wide)`)
  console.log(`    ${'webm'.padEnd(12)} ${mb(statSync(webm).size).padStart(9)}   ${pct(statSync(webm).size)}`)
  if (sourceIsFallback) {
    console.log(`    ${'mp4'.padEnd(12)} ${mb(before).padStart(9)}   the source itself, untouched`)
    if (before > 4 * 1048576) {
      console.log(`    ${''.padEnd(12)} ${''.padStart(9)}   over 4 MB. Keep originals outside public/ and use --out`)
    }
  } else {
    console.log(`    ${'mp4'.padEnd(12)} ${mb(statSync(mp4).size).padStart(9)}   ${pct(statSync(mp4).size)}  fallback`)
  }
  console.log(`    ${'webp'.padEnd(12)} ${kb(statSync(poster).size).padStart(9)}   poster`)
  if (existsSync(poster2x)) {
    console.log(`    ${'@2x.webp'.padEnd(12)} ${kb(statSync(poster2x).size).padStart(9)}   retina`)
  } else {
    console.log(`    ${'@2x.webp'.padEnd(12)} ${'—'.padStart(9)}   source is only ${sourceWidth}px, no 2x to take`)
  }
}

console.log('')
console.log(`  ${converted} converted, ${skipped} already current`)
if (bytesBefore > 0) {
  const saved = Math.round((1 - bytesAfter / bytesBefore) * 100)
  console.log(`  ${mb(bytesBefore)} → ${mb(bytesAfter)} as webm, ${saved}% smaller`)
  if (saved <= 0) {
    console.log('  Nothing gained: the source was already encoded for the web, or it is')
    console.log('  noisy footage that no codec compresses. Keep the smaller file.')
  }
}
console.log('')
console.log('  Place it with <VideoInline>: muted on the viewport, sound in the lightbox.')
console.log('')
