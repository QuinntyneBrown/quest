// L2-037. Exercise the Windows host on loopback without changing device trust.
import { test, expect } from './fixtures/test';
import { execFileSync, spawn } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { get } from 'node:https';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { once } from 'node:events';
import { X509Certificate } from 'node:crypto';
import { rm } from 'node:fs/promises';

test('home Wi-Fi verifies the address and serves only the intended release', async () => {
  test.skip(process.platform !== 'win32', 'Windows deployment');
  const temp = mkdtempSync(join(tmpdir(), 'quest-wifi-'));
  const root = join(temp, 'QuestLocal');
  try {
    cpSync('dist/quest/browser', join(root, 'site'), { recursive: true });
    writeFileSync(
      join(root, 'active.json'),
      JSON.stringify({ directory: 'site', version: '1.0.0' }),
    );
    const env = { ...process.env, LOCALAPPDATA: temp };
    execFileSync('pwsh', ['-NoProfile', '-File', '../tools/local/certificate.ps1', '127.0.0.1'], {
      env,
    });
    const ca = new X509Certificate(readFileSync(join(root, 'Quest-WiFi.crt'))).toString();
    const host = spawn(process.execPath, ['../tools/local/host.mjs', '127.0.0.1', '32'], {
      env,
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    try {
      await Promise.race([
        once(host.stdout, 'data'),
        once(host, 'exit').then(() => {
          throw Error('Host failed');
        }),
      ]);
      function open(authority: string, localAddress = '127.0.0.1') {
        return once(
          get('https://127.0.0.1:8443/routes/pyramid-30', {
            ca,
            localAddress,
            headers: { host: authority },
            agent: false,
            servername: '',
          }),
          'response',
        ).then(([response]) => {
          response.resume();
          return response;
        });
      }
      const response = await open('127.0.0.1:8443');
      expect(response.statusCode).toBe(200);
      expect(response.headers['x-quest-version']).toBe('1.0.0');
      expect(response.headers['content-security-policy']).toContain("frame-ancestors 'none'");
      expect((await open('wrong.test')).statusCode).toBe(421);
      expect((await open('127.0.0.1:8443', '127.0.0.2')).statusCode).toBe(403);
    } finally {
      host.kill();
    }
  } finally {
    await rm(temp, { recursive: true, force: true, maxRetries: 3 });
  }
});
