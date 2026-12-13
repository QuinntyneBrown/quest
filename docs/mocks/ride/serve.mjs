import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { build } from './build.mjs';
build();
const port = Number(process.env.PORT || 4260);
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.glb': 'model/gltf-binary',
  '.webp': 'image/webp',
};
createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file =
      path === '/' || path === '/index.html'
        ? '.cache/index.html'
        : path === '/ride.js'
          ? '.cache/ride.js'
          : resolve('public', '.' + path);
    if (!file.startsWith('.cache/') && !file.startsWith(resolve('public') + sep)) throw Error();
    const data = await readFile(file);
    res.writeHead(200, {
      'Content-Type': types[extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end();
  }
}).listen(port, '127.0.0.1', () => console.log('Quest running at http://127.0.0.1:' + port));
