const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const checker = path.resolve(__dirname, '../scripts/sync-android-www.mjs');
const run = (root, ...args) => spawnSync(process.execPath, [checker, '--root', root, ...args], { encoding: 'utf8' });

async function fixture(t) {
  const manifest = await import('../scripts/android-www-manifest.mjs');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'quareia-sync-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const www = path.join(root, 'android-demo/app/src/main/assets/www');
  function write(dir, file, data) {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), data);
  }
  for (const file of [...manifest.shared, ...manifest.webOnly, ...manifest.platformOwned]) write(root, file, 'web\n');
  for (const file of manifest.shared) write(www, file, 'web\n');
  for (const file of [...manifest.androidOnly, ...manifest.platformOwned]) write(www, file, 'Android\n');
  return { root, www, write, manifest };
}

test('shared text uses LF equivalence, binary assets are exact, and only declared copies are repaired', async t => {
  const { root, www, write, manifest } = await fixture(t);
  const androidApp = path.join(www, 'js/app.js');
  fs.writeFileSync(androidApp, 'web\r\n');
  assert.equal(run(root).status, 0);
  write(root, 'css/styles.css', 'changed\n');
  fs.unlinkSync(androidApp);
  write(root, 'assets/cards/major-00.jpeg', Buffer.from([128, 13, 10, 255]));
  write(www, 'assets/cards/major-00.jpeg', Buffer.from([128, 10, 255]));
  const before = run(root);
  assert.equal(before.status, 1);
  for (const file of ['css/styles.css', 'js/app.js', 'assets/cards/major-00.jpeg']) assert.ok(before.stderr.includes(file));
  assert.ok(!fs.existsSync(androidApp), 'default mode must be read-only');
  assert.equal(run(root, '--fix').status, 0);
  assert.equal(run(root).status, 0);
  assert.deepEqual(fs.readFileSync(path.join(www, 'assets/cards/major-00.jpeg')), Buffer.from([128, 13, 10, 255]));
  for (const file of [...manifest.androidOnly, ...manifest.platformOwned]) assert.equal(fs.readFileSync(path.join(www, file), 'utf8'), 'Android\n');
  for (const file of manifest.webOnly) assert.ok(!fs.existsSync(path.join(www, file)));
});

test('reject undeclared and missing sources, leaked Web files, shell references and media hosts before copying', async t => {
  const { root, www, write } = await fixture(t);
  write(root, 'js/surprise.js', '');
  write(www, 'css/surprise.css', '');
  fs.unlinkSync(path.join(root, 'js/theme.js'));
  fs.unlinkSync(path.join(www, 'js/menu.js'));
  write(www, 'archive/sw.js', '');
  write(www, 'js/web-telemetry.js', '');
  write(www, 'classic.html', '<script src="js/pwa-register.js"></script>');
  write(www, 'assets/cards/LXXXI_SOURCE.md', 'https://assets.luotianyi.fun/example');
  write(root, 'js/app.js', 'https://assets.luotianyi.fun/example');
  for (const args of [[], ['--fix']]) {
    const result = run(root, ...args);
    assert.equal(result.status, 1);
    for (const file of ['js/surprise.js', 'css/surprise.css', 'js/theme.js', 'js/menu.js', 'archive/sw.js', 'js/web-telemetry.js', 'classic.html', 'assets/cards/LXXXI_SOURCE.md', 'js/app.js']) {
      assert.ok(result.stderr.includes(file), file);
    }
    assert.equal(fs.readFileSync(path.join(www, 'js/app.js'), 'utf8'), 'web\n');
  }
});

test('production manifests are disjoint and keep platform implementations outside the copy set', async () => {
  const { androidOnly, platformOwned, shared, webOnly } = await import('../scripts/android-www-manifest.mjs');
  const all = [...androidOnly, ...platformOwned, ...shared, ...webOnly];
  assert.equal(new Set(all).size, all.length);
  for (const file of ['js/lxxxi-data.js', 'js/history-ui.js', 'js/classic/app.js', 'js/i18n.js']) assert.ok(shared.includes(file));
  for (const file of ['index.html', 'classic.html', 'ai.html', 'lenormand.html', 'astrology.html', 'LICENSE.md', 'js/lxxxi-media.js']) assert.ok(platformOwned.includes(file));
  for (const file of ['css/android-shell.css', 'js/android-i18n-overrides.js', 'js/back-handler.js']) assert.ok(androidOnly.includes(file));
  for (const file of ['sw.js', 'manifest.webmanifest', 'js/web-analytics.js', 'js/web-telemetry.js', 'js/web-announcements.js', 'js/pwa-register.js']) assert.ok(webOnly.includes(file));
});
