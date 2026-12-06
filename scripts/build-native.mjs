import { execFileSync } from 'node:child_process';
import { loadEnv } from 'vite';

const env = loadEnv('production', process.cwd(), 'VITE_');
const api = URL.parse(env.VITE_API_URL ?? '');

if (!api || api.protocol !== 'https:' || api.pathname.replace(/\/$/, '') !== '/api') {
  console.error('Set VITE_API_URL to your HTTPS API endpoint ending in /api before building the native app.');
  process.exit(1);
}

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
execFileSync(npm, ['run', 'build'], { stdio: 'inherit' });
execFileSync(npm, ['exec', '--', 'cap', 'sync'], { stdio: 'inherit' });
