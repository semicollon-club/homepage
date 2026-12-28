import { appendFileSync, mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'

function bundle(root, ext) {
  const assets = join(root, 'assets')
  return readdirSync(assets, { recursive: true }).filter(file => file.endsWith(ext))
    .reduce((total, file) => total + gzipSync(readFileSync(join(assets, file))).length, 0)
}

function report(line) {
  console.log(line)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, line + '\n')
}

const base = process.env.BASE_DIST
report('### Bundle · gzip bytes')
report('| Assets | Base | Current | Change |')
report('| --- | ---: | ---: | ---: |')
for (const ext of ['.js', '.css']) {
  const current = bundle('dist', ext)
  const prev = base && bundle(base, ext)
  report(`| ${ext} | ${prev ?? '—'} | ${current} | ${base ? current - prev : '—'} |`)
}

if (base) {
  report('\n### Visual comparison')
  mkdirSync('ci-results/diff', { recursive: true })
  const files = readdirSync('ci-results/current').filter(file => file.endsWith('.png'))
  if (!files.length) throw new Error('Screenshots missing')
  let changed = 0
  for (const file of files) {
    const before = join('ci-results/base', file)
    const after = join('ci-results/current', file)
    if (readFileSync(before).equals(readFileSync(after))) continue
    // ImageMagick returns 1 for a difference and 2 for a tool failure.
    const result = spawnSync('compare', ['-metric', 'AE', before, after, join('ci-results/diff', file)], { encoding: 'utf8' })
    if (result.status === 0) continue
    if (result.status !== 1) throw result.error ?? new Error(result.stderr)
    report(`- ${file}: ${result.stderr.trim()} changed pixels`)
    changed++
  }
  report(`\n${changed} of ${files.length} changed. Review base, current and diff in the browser-report artifact.`)
  if (changed) console.warn(`::warning::Review ${changed} visual changes in browser-report`)
}
