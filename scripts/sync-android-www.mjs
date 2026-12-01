#!/usr/bin/env node
import { copyFileSync, lstatSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { androidOnly, platformOwned, shared, webOnly } from './android-www-manifest.mjs';

let root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let fix = false;
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--fix') fix = true;
  else if (args[i] === '--root' && args[i + 1]) root = resolve(args[++i]);
  else {
    console.error('Usage: node scripts/sync-android-www.mjs [--fix] [--root directory]');
    process.exit(2);
  }
}

const www = join(root, 'android-demo/app/src/main/assets/www');
const errors = [];
const pending = [];
const webPaths = new Set();
const androidPaths = new Set();
const webManifest = new Set([...shared, ...webOnly, ...platformOwned]);
const androidManifest = new Set([...shared, ...androidOnly, ...platformOwned]);
const sharedPaths = new Set(shared);
const forbiddenNames = new Set(webOnly.map(path => basename(path)));
const forbiddenHost = Buffer.from('assets.luotianyi.fun');

// Only walk the Web publishing directories. On Android every file shipped in www is accounted for.
function scan(base, relative, seen) {
  const absolute = join(base, relative);
  const stat = lstatSync(absolute, { throwIfNoEntry: false });
  if (!stat) return;
  if (stat.isDirectory()) {
    for (const name of readdirSync(absolute)) scan(base, relative ? relative + '/' + name : name, seen);
  } else if (stat.isFile()) {
    seen.add(relative);
  } else {
    errors.push(`Unsupported file type: ${absolute}`);
  }
}

for (const dir of ['js', 'css', 'assets']) scan(root, dir, webPaths);
for (const file of webManifest) {
  if (!file.includes('/')) scan(root, file, webPaths);
}
scan(www, '', androidPaths);

for (const file of webPaths) {
  if (!webManifest.has(file)) errors.push(`Undeclared Web file: ${file}`);
}
for (const file of webManifest) {
  if (!webPaths.has(file)) errors.push(`Missing Web source: ${file}`);
}
for (const file of [...androidOnly, ...platformOwned]) {
  if (!androidPaths.has(file)) errors.push(`Missing Android platform file: ${file}`);
}

for (const file of androidPaths) {
  if (forbiddenNames.has(basename(file))) errors.push(`Web-only file in Android: ${file}`);
  else if (!androidManifest.has(file)) errors.push(`Undeclared Android file: ${file}`);
  const bytes = readFileSync(join(www, file));
  if (bytes.includes(forbiddenHost) && !(fix && sharedPaths.has(file))) {
    errors.push(`Web media host in Android: ${file}`);
  }
  if (file.endsWith('.html')) {
    for (const path of webOnly) {
      if (bytes.includes(Buffer.from(path))) errors.push(`Web-only reference in Android ${file}: ${path}`);
    }
  }
}

function comparable(file, bytes) {
  return /\.(?:js|css|md)$/.test(file) ? Buffer.from(bytes.toString('utf8').replace(/\r\n/g, '\n')) : bytes;
}
for (const file of shared) {
  if (!webPaths.has(file)) continue;
  const source = readFileSync(join(root, file));
  if (source.includes(forbiddenHost)) errors.push(`Web media host in shared source: ${file}`);
  if (!androidPaths.has(file)) {
    pending.push({ file, reason: 'Missing Android copy' });
  } else if (!comparable(file, source).equals(comparable(file, readFileSync(join(www, file))))) {
    pending.push({ file, reason: 'Shared content differs' });
  }
}

if (errors.length || (!fix && pending.length)) {
  for (const message of errors) console.error(message);
  for (const { file, reason } of pending) console.error(`${reason}: ${file}`);
  process.exitCode = 1;
} else {
  for (const { file } of pending) {
    const target = join(www, file);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(join(root, file), target);
    console.log(`Synced ${file}`);
  }
  console.log(`Verified ${shared.length} shared assets and Android platform boundaries.`);
}
