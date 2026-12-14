import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { webApiBase } from '../shared/webApiBase.mjs';

const webRoot = fileURLToPath(new URL('../', import.meta.url));
const appRoot = resolve(webRoot, process.env.EV_APP_DIR || '../Do_ap_App');
const vite = join(webRoot, 'node_modules', 'vite', 'bin', 'vite.js');
const expo = join(appRoot, 'node_modules', 'expo', 'bin', 'cli');
if (!existsSync(expo)) {
  console.error('Cài dependencies của Do_ap_App trước. Nếu tên thư mục khác, đặt EV_APP_DIR.');
  process.exit(1);
}

function run(bin, args, cwd, env = process.env) {
  const result = spawnSync(process.execPath, [bin, ...args], { cwd, env, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run(vite, ['build'], webRoot);
run(expo, ['export', '--platform', 'web', '--max-workers', '2', '--output-dir', join(webRoot, 'dist', 'app')], appRoot, {
  ...process.env,
  EXPO_PUBLIC_API_URL: webApiBase(process.env.EXPO_PUBLIC_API_URL, process.env.EXPO_PUBLIC_API_BASE_URL),
});
console.log('Bản web chung: /app/ (Expo) và /admin/ (React/Vite).');
