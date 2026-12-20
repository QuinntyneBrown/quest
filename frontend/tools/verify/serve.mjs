// Local-only model of the fallback and headers used by this build.
import { createServer } from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { extname, join } from 'node:path';
const root = 'dist/quest/browser';
const files = new Map(
  readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => {
      const path = join(f.parentPath, f.name).replaceAll('\\', '/');
      return [path.slice(root.length), path];
    }),
);
const config = JSON.parse(readFileSync(files.get('/staticwebapp.config.json'), 'utf8'));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  ...config.mimeTypes,
};
function matches(path, rule) {
  if (rule.startsWith('/*.{')) return rule.slice(4, -1).split(',').includes(extname(path).slice(1));
  return rule.endsWith('*') ? path.startsWith(rule.slice(0, -1)) : path === rule;
}
createServer((req, res) => {
  let path = new URL(req.url, 'http://localhost').pathname;
  if (!files.has(path) && !config.navigationFallback.exclude.some((rule) => matches(path, rule)))
    path = config.navigationFallback.rewrite;
  const file = files.get(path);
  if (!file) {
    res.writeHead(404);
    res.end();
    return;
  }
  const route = config.routes.find((r) => matches(path, r.route));
  res.writeHead(200, {
    ...config.globalHeaders,
    ...route?.headers,
    'Content-Type': types[extname(path)] ?? 'application/octet-stream',
  });
  res.end(readFileSync(file));
}).listen(4173, 'localhost');
