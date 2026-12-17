import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { isIP } from 'node:net';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { webApiBase } from '../shared/webApiBase.mjs';

const webRoot = fileURLToPath(new URL('../', import.meta.url));
const appRoot = resolve(webRoot, process.env.EV_APP_DIR || '../Do_ap_App');
const vite = join(webRoot, 'node_modules', 'vite', 'bin', 'vite.js');
const expo = join(appRoot, 'node_modules', 'expo', 'bin', 'cli');
const appRequire = createRequire(join(appRoot, 'package.json'));
try {
  if (!existsSync(expo)) throw new Error('Thiếu Expo CLI.');
  const reactNativeRoot = appRequire.resolve('react-native/package.json');
  appRequire.resolve(join(resolve(reactNativeRoot, '..'), 'Libraries', 'Core', 'InitializeCore'));
} catch (error) {
  console.error(`Không thể build App tại ${appRoot}.`);
  console.error(`Bộ phụ thuộc Expo/React Native chưa đầy đủ. ${error.message.split('\n')[0]}`);
  console.error('Mở terminal trong thư mục App và chạy npm ci --legacy-peer-deps, rồi chạy lại build:platform.');
  process.exit(1);
}

function run(bin, args, cwd, env = process.env) {
  const result = spawnSync(process.execPath, [bin, ...args], { cwd, env, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const appApi = webApiBase(process.env.EXPO_PUBLIC_API_URL, process.env.EXPO_PUBLIC_API_BASE_URL);
if (process.env.EV_PUBLIC_DEPLOY === '1') {
  const values = [
    ['VITE_API_URL', webApiBase(process.env.VITE_API_URL)],
    ['EXPO_PUBLIC_API_URL', appApi],
  ];
  for (const [name, value] of values) {
    const url = URL.canParse(value) ? new URL(value) : null;
    if (url?.protocol !== 'https:' || !url.hostname.includes('.') || isIP(url.hostname) ||
        url.hostname.endsWith('.local') || url.pathname !== '/api') {
      console.error(`${name} cần URL API công khai dạng https://tên-miền/api.`);
      process.exit(1);
    }
  }
}

run(vite, ['build'], webRoot);
run(expo, ['export', '--platform', 'web', '--max-workers', '2', '--output-dir', join(webRoot, 'dist', 'app')], appRoot, {
  ...process.env,
  EXPO_PUBLIC_API_URL: appApi,
});
console.log('Bản web chung: /app/ (Expo) và /admin/ (React/Vite).');
