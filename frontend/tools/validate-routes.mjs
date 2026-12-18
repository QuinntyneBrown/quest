// Runs before every build: each route shipped with Quest must pass `validateRoute`, or the build
// fails (L2-004 AC3). It reads the validator's TypeScript source directly, so the build and the
// app apply one rule.
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { validateRoute } from '../projects/domain/src/engine/validate-route.ts';

const folder = fileURLToPath(new URL('../projects/quest/public/routes/', import.meta.url));
const read = async (file) => JSON.parse(await readFile(folder + file, 'utf8'));
const fail = (message) => {
  console.error('validate-routes: ' + message);
  process.exit(1);
};

const files = (await readdir(folder)).filter((file) => file.endsWith('.json')).sort();
const index = await read('index.json').catch(() =>
  fail('routes/index.json is missing or not JSON'),
);
const listed = Array.isArray(index?.routes)
  ? index.routes
  : fail('routes/index.json has no "routes" list');

for (const file of files.filter((name) => name !== 'index.json')) {
  const route = await read(file).catch(() => fail(`${file} is not JSON`));
  const refusal = validateRoute(route);
  if (refusal)
    fail(`${file}: route "${refusal.routeId}" was refused (${refusal.code}) at ${refusal.field}`);
  if (route.id + '.json' !== file)
    fail(`${file}: its id is "${route.id}"; the file must be named after it`);
  if (!listed.includes(route.id))
    fail(`${file}: route "${route.id}" is not listed in routes/index.json`);
}
for (const id of listed)
  if (!files.includes(id + '.json')) fail(`routes/index.json lists "${id}", which has no file`);

console.log(`validate-routes: ${listed.length} routes pass`);
