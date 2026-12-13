import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve, extname } from 'node:path';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const executable =
  process.platform === 'win32'
    ? 'node_modules/@esbuild/win32-x64/esbuild.exe'
    : 'node_modules/.bin/esbuild';
const mime = {
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.glb': 'model/gltf-binary',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};
const read = (file) => readFileSync(file, 'utf8');
const encode = (path) =>
  'data:' + mime[extname(path)] + ';base64,' + readFileSync(path).toString('base64');
export function build(portable = false) {
  mkdirSync('.cache', { recursive: true });
  const js = '.cache/ride.js';
  const result = spawnSync(
    resolve(executable),
    [
      'src/main.js',
      '--bundle',
      '--format=iife',
      '--minify',
      '--target=chrome120',
      '--outfile=' + js,
    ],
    { stdio: 'inherit' },
  );
  if (result.status !== 0) throw result.error || Error('Bundling failed. Run npm ci first.');
  const resources = {};
  if (portable)
    for (const name of readdirSync('public', { recursive: true })) {
      if (mime[extname(name)] && !name.endsWith('willow.jpg'))
        resources[name.replaceAll('\\', '/')] = encode('public/' + name);
    }
  const css = ['assets/tokens.css', 'assets/ui.css']
    .map(read)
    .join('\n')
    .replace(/url\(["']?([^"')]+\.woff2)["']?\)/g, (_, path) => 'url(' + encode(path) + ')');
  const legal = [
    'three/LICENSE',
    'lucide/LICENSE',
    '@fontsource-variable/inter/LICENSE',
    '@fontsource/barlow-condensed/LICENSE',
  ]
    .map((n) => read('node_modules/' + n))
    .concat(read('public/trees/LICENSE.txt'),read('LICENSE'))
    .join('\n')
    .replaceAll('-->', '—>');
  const page = read('ride.template.html')
    .replace('./photos/willow.jpg', () =>
      portable ? encode('public/photos/willow.jpg') : './photos/willow.jpg',
    )
    .replace('<!--PORTABLE-->', () =>
      portable
        ? `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data: blob:; connect-src data: blob:">`
        : '',
    )
    .replace('</html>', () => '<!-- Third-party licenses\n' + legal + '\n-->\n</html>')
    .replace('<!--STYLE-->', () => '<style>' + css + '</style>')
    .replace('<!--GAME-->', () =>
      portable
        ? '<script>window.RIDE_ASSETS=' +
          JSON.stringify(resources) +
          ';\n' +
          read(js).replace(/<\/script/gi, '<\\/script') +
          '</script>'
        : '<script src="./ride.js"></script>',
    );
  writeFileSync(portable ? '.cache/Quest.html' : '.cache/index.html', page);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) build(true);
