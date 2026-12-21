// Writes every mock and manifest.json from the screens in screens.mjs.
// Run from docs/mocks:  node generate/build.mjs
// Then:                 python ../../.claude/skills/writing-html-mocks/scripts/check_mocks.py . --write
import { mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { withFullscreen } from './fullscreen.mjs'
import { SCREENS } from './screens.mjs'
import { esc, setFrom } from './ui.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const FOLDER = { page: 'pages', dialog: 'dialogs', notification: 'notifications' }

for (const f of Object.values(FOLDER)) if (existsSync(join(ROOT, f))) rmSync(join(ROOT, f), { recursive: true })

function mockBar(screen, current) {
  const states = Object.keys(screen.states)
    .map((s) => `<li><a href="${s}.html"${s === current ? ' aria-current="page"' : ''}>${s}</a></li>`)
    .join('')
  return `<nav class="mock-bar" aria-label="Mock navigation">
  <a class="mock-bar__home" href="../../index.html" aria-label="All mocks">⌂</a>
  <span class="mock-bar__screen">${esc(screen.title)}</span>
  <ul class="mock-bar__states">${states}</ul>
  <button type="button" data-theme-toggle aria-pressed="false">☾ Dark</button>
  <button type="button" data-chrome-toggle aria-label="Hide mock chrome">×</button>
</nav>`
}

let files = 0
const manifest = {
  project: 'Quest',
  required_states: {
    page: ['default', 'loading', 'empty', 'error'],
    dialog: ['default', 'busy', 'invalid'],
    notification: ['info', 'success', 'warning', 'danger'],
  },
  screens: [],
}

for (const screen of SCREENS) {
  const folder = FOLDER[screen.kind]
  setFrom(folder)
  const entry = { id: screen.id, kind: screen.kind, title: screen.title }
  if (screen.route) entry.route = screen.route
  if (screen.opens_from) entry.opens_from = screen.opens_from
  entry.requirements = screen.requirements
  entry.states = Object.keys(screen.states)
  if (screen.not_applicable) entry.not_applicable = screen.not_applicable
  manifest.screens.push(entry)
  for (const [state, def] of Object.entries(screen.states)) {
    const out = def()
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(screen.title)} · ${state} — Quest mocks</title>
<meta name="mock:kind" content="${screen.kind}">
<meta name="mock:screen" content="${screen.id}">
<meta name="mock:state" content="${state}">
<meta name="mock:requirements" content="${screen.requirements.join(' ')}">
<meta name="description" content="${esc(out.desc)}">
<link rel="stylesheet" href="../../assets/tokens.css">
<link rel="stylesheet" href="../../assets/ui.css">
<link rel="stylesheet" href="../../assets/mock.css">
</head>
<body${out.bodyClass ? ` class="${out.bodyClass}"` : ''}>
<a class="skip-link" href="#main">Skip to content</a>
${withFullscreen(out.body, state)}
${(out.notes ?? []).map((n) => `<p class="mock-note" style="${n.at}">${n.text}</p>`).join('\n')}
${mockBar(screen, state)}
<script src="../../assets/mock.js"></script>
</body>
</html>
`
    const file = join(ROOT, folder, screen.id, `${state}.html`)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, html)
    files++
  }
}

writeFileSync(join(ROOT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n')
console.log(`${SCREENS.length} screens, ${files} files`)
