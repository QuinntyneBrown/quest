// The browser display state is shared by the shell, cockpit and open dialog.
export function withFullscreen(body, state) {
  if (state === 'no-fullscreen') return body
  const exit = state === 'fullscreen'
  const label = exit ? 'Exit fullscreen' : 'Fullscreen'
  const path = exit ? 'M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6' : 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6'
  const action = '<button class="btn-round btn-round--compact" type="button" aria-label="' + label + '" title="' + label + '"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg></button>'
  if (!body.includes('aria-label="' + label + '"')) {
    body = body.replace(/(<header class="app-header">[\s\S]*?)<\/div><\/header>/, '$1' + action + '</div></header>')
      .replace(/(<button class="btn-round" type="button" aria-label="Pause ride")/, action.replace(' btn-round--compact', '') + '$1')
      .replace('class="preparing">', 'class="preparing"><div class="preparing__display">' + action + '</div>')
  }
  if (body.includes('class="cockpit" inert')) {
    return body.replace(/(<h2>.*?<\/h2>)/, '<div class="ride-sheet__title">$1' + action + '</div>')
  }
  if (body.includes('class="ride-sheet cockpit-panel" role="dialog"')) return body.replace(/(<h2 id="dlg-title">.*?<\/h2>)/, '<div class="ride-sheet__title">$1' + action + '</div>')
  return body.replace(/(class="dialog__header".*?id="dlg-desc".*?<\/p><\/div>)/, '$1' + action)
    .replace('<button class="full-map__close"', action + '<button class="full-map__close"')
}
