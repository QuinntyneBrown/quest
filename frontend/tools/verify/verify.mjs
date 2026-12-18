import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
for (const script of ['format:check', 'lint', 'build', 'test', 'e2e']) {
  const result = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', script], {
    cwd: fileURLToPath(new URL('../../', import.meta.url)),
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: { ...process.env, QUEST_PREBUILT: '1' },
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
