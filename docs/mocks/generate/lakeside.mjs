// Refresh just the map drawings from the same local coordinates as the ride.
import { readFileSync, writeFileSync } from 'node:fs'

const data = new URL('../../../frontend/projects/quest/public/scenery/lakeside/map.json', import.meta.url)
const { loop, shore } = JSON.parse(readFileSync(data, 'utf8'))
const i = Math.floor(loop.length / 3)
const [x, y] = loop[i]
const [nextX, nextY] = loop[i + 1]
const heading = Math.atan2(nextY - y, nextX - x) * 180 / Math.PI + 90
const grid = Array.from({ length: 26 }, (_, n) => n * 40 - 500)
  .map(v => `M${v} -500v1000M-500 ${v}h1000`).join('')

function drawing(small) {
  const name = small ? 'mini-map' : 'full-map'
  const box = small ? `${(x - 180).toFixed(1)} ${(y - 180).toFixed(1)} 360 360` : '-12 -227 294 454'
  return `<svg class="${name}__drawing" viewBox="${box}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
<g transform="rotate(${small ? -heading : 0} ${x} ${y})">
<rect class="ride-map__land" x="-500" y="-500" width="1000" height="1000"/>
<path class="ride-map__water" d="M-500 -500V500L${shore.join('L')}Z"/>
<path class="ride-map__street" d="${grid}"/>
<path class="ride-map__edge" d="M${loop.join('L')}Z"/>
<path class="ride-map__loop" d="M${loop.join('L')}Z"/>
<path class="ride-map__ridden" d="M${loop.slice(0,i+1).join('L')}"/>
<g transform="translate(${x} ${y}) rotate(${heading}) scale(${small ? 1.65 : 0.78})">
<circle class="ride-map__halo" r="25"/>
<path class="ride-map__marker" d="M0 -19L15 15L0 8L-15 15Z"/>
</g></g></svg>`
}
for (const file of ['pages/ride/map.html', 'pages/ride/map-phone.html', 'dialogs/full-map/default.html']) {
  const url = new URL('../' + file, import.meta.url)
  const html = readFileSync(url, 'utf8')
  writeFileSync(url, html.replace(/<svg class="(?:mini|full)-map__drawing"[\s\S]*?<\/svg>/, drawing(file.startsWith('pages'))))
}
