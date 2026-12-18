import { globSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
// Angular rejects empty suites. Include each library as soon as it gains its first test.
for (const project of globSync('projects/*')) {
  if (!globSync('**/*.{spec,test}.ts', { cwd: project }).length) continue;
  const result = spawnSync(
    process.execPath,
    ['node_modules/@angular/cli/bin/ng.js', 'test', project.split(/[\\/]/).pop(), '--watch=false'],
    { stdio: 'inherit' },
  );
  if (result.status !== 0) process.exit(result.status ?? 1);
}
