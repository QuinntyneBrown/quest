import { readFileSync, readdirSync } from 'node:fs';
import { extname, join } from 'node:path';
export function staticSite(directory, previous) {
  const root = directory.replaceAll('\\', '/');
  const files = new Map(
    readdirSync(root, { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile())
      .map((f) => {
        const path = join(f.parentPath, f.name).replaceAll('\\', '/');
        return [path.slice(root.length), readFileSync(path)];
      }),
  );
  const config = JSON.parse(files.get('/staticwebapp.config.json').toString());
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
    if (rule.startsWith('/*.{'))
      return rule.slice(4, -1).split(',').includes(extname(path).slice(1));
    return rule.endsWith('*') ? path.startsWith(rule.slice(0, -1)) : path === rule;
  }
  return {
    files,
    serve(req, res) {
      if (!req.url.startsWith('/') || req.url.startsWith('//')) return res.writeHead(400).end();
      let path = new URL(req.url, 'http://localhost').pathname;
      if (
        !files.has(path) &&
        !config.navigationFallback.exclude.some((rule) => matches(path, rule))
      )
        path = config.navigationFallback.rewrite;
      const file =
        files.get(path) ?? (/-[A-Za-z0-9_-]{8}\.(js|css)$/.test(path) && previous?.get(path));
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
      res.end(file);
    },
  };
}
