"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const astro = require("../js/astro-store.js");
const backup = require("../js/full-backup.js");

const home = { name: "上海", nameEn: "Shanghai", zone: "Asia/Shanghai", lat: 31.2, lon: 121.5 };
const cityKey = "quareia-astro-home-v1";
const archiveKey = "quareia-astrology-v1";
const options = { sections: ["astrology"] };

function environment() {
  const data = new Map();
  const storage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key)
  };
  return { storage, astroStore: astro.createStore(storage) };
}

test("home is explicit, independent of charts and limited to validated city fields", () => {
  const { storage, astroStore: store } = environment();
  assert.equal(store.loadHome(), null);
  store.saveHome(home);
  assert.deepEqual(JSON.parse(storage.getItem(cityKey)), home);
  assert.equal(storage.getItem(archiveKey), null);
  for (const bad of [{ ip: "example" }, { lat: 90 }, { lon: NaN }, { zone: "Invalid/Zone" },
    { name: "<img>" }, { nameEn: "A".repeat(101) }, { name: "" }]) {
    assert.throws(() => store.saveHome({ ...home, ...bad }));
  }
  assert.deepEqual(store.loadHome(), home);
  store.clearHome();
  assert.equal(store.loadHome(), null);
  storage.setItem = () => {};
  assert.throws(() => store.saveHome(home), /persisted/);
});

test("home-only backups respect section choices, validate imports and keep the local city on merge", async () => {
  const from = environment();
  const to = environment();
  from.astroStore.saveHome(home);
  assert.equal((await backup.inspectLocalCounts(from)).astrology, 1);
  const excluded = await backup.collectBackup(from, { sections: ["preferences"] });
  assert.equal(excluded.json.includes("Shanghai"), false);
  const { json, envelope } = await backup.collectBackup(from, options);
  const parsed = backup.parseBackup(json);
  assert.deepEqual(parsed.sections.astrology, { records: [], home });
  assert.equal(parsed.counts.astrology, 1);
  await backup.restoreBackup(json, [], to);
  assert.equal(to.astroStore.loadHome(), null);
  const result = await backup.restoreBackup(json, options.sections, to);
  assert.equal(result.restored.astrology.imported, 1);
  assert.deepEqual(to.astroStore.loadHome(), home);
  const local = { name: "伦敦", nameEn: "London", zone: "Europe/London", lat: 51.5, lon: 0 };
  to.astroStore.saveHome(local);
  const repeat = await backup.restoreBackup(json, options.sections, to);
  assert.equal(repeat.restored.astrology.skipped, 1);
  assert.deepEqual(to.astroStore.loadHome(), local);
  envelope.sections.astrology.home.ip = "unexpected";
  assert.throws(() => backup.parseBackup(JSON.stringify(envelope)), /astrology/);
});

test("a reference city from a newer time zone database round-trips on an older device", async () => {
  const from = environment(), to = environment();
  const kyiv = { name: "基辅", nameEn: "Kyiv", zone: "Europe/Kyiv", lat: 50.45, lon: 30.52 };
  from.astroStore.saveHome(kyiv);
  const { json } = await backup.collectBackup(from, options);
  const original = Intl.DateTimeFormat;
  try {
    Intl.DateTimeFormat = function (locale, init) {
      if (init?.timeZone === kyiv.zone) throw new RangeError("Unsupported on this WebView");
      return new original(locale, init);
    };
    assert.deepEqual(backup.parseBackup(json).sections.astrology.home, kyiv);
    await backup.restoreBackup(json, options.sections, to);
    assert.deepEqual(to.astroStore.loadHome(), kyiv);
    assert.deepEqual((await backup.collectBackup(to, options)).envelope.sections.astrology.home, kyiv);
  } finally {
    Intl.DateTimeFormat = original;
  }
});

test("legacy exports stay unchanged, failed chart writes roll back only the new home", async () => {
  const from = environment();
  const to = environment();
  const source = { name: "", date: "2000-01-01", time: "12:00", zone: "Asia/Shanghai",
    fold: 0, place: "", lat: 0, lon: 0, unknown: false };
  from.astroStore.save({
    title: "Test", type: "natal", source, second: source,
    settings: { house: "P", zodiac: "tropical", orb: 1, minor: false, trueNode: false, traditional: false }
  });
  const legacy = await backup.collectBackup(from, options);
  assert.deepEqual(legacy.envelope.sections.astrology, { records: from.astroStore.list() });
  from.astroStore.saveHome(home);
  const bundle = await backup.collectBackup(from, options);
  const write = to.storage.setItem;
  to.storage.setItem = (key, value) => {
    if (key === archiveKey) throw new Error("quota");
    write(key, value);
  };
  assert.equal((await backup.restoreBackup(bundle.json, options.sections, to)).status, "failed");
  assert.equal(to.astroStore.loadHome(), null);
  assert.deepEqual(to.astroStore.list(), []);
  to.astroStore.saveHome(home);
  assert.equal((await backup.restoreBackup(bundle.json, options.sections, to)).status, "failed");
  assert.deepEqual(to.astroStore.loadHome(), home);
  to.storage.setItem = write;
  assert.equal((await backup.restoreBackup(legacy.json, options.sections, to)).status, "ok");
  assert.deepEqual(to.astroStore.loadHome(), home);
});
