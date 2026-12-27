"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { groups, places } = require("../js/astro-atlas.js");
const { search, local, resolve } = require("../js/astro-places.js");

test("offline atlas has valid positions, unique labels per country and supported IANA zones", () => {
  const seen = new Set();
  for (const [zh, en, group, lat, lon] of places) {
    const [country, , region] = groups[group];
    assert.ok(en && country && Math.abs(lat) <= 90 && Math.abs(lon) <= 180);
    const label = [country, region, zh || en].join("/");
    assert.ok(!seen.has(label), label);
    seen.add(label);
  }
  for (const zone of new Set(groups.map(row => row[1]))) {
    assert.ok(zone);
    assert.doesNotThrow(() => local(0, zone), zone);
  }
  assert.ok(places.filter(r => groups[r[2]][0] === "中国").length > 3000);
  assert.ok(new Set(groups.map(r => r[0])).size > 200);
});

test("Chinese and Latin aliases, addresses and ambiguous names work without network access", () => {
  assert.deepEqual(search("Ｂｅｉｊｉｎｇ", 1), search("北京", 1));
  assert.deepEqual(search("xi'an", 1), search("西安", 1));
  assert.deepEqual(search("SÃO PAULO", 1), search("圣保罗", 1));
  assert.equal(search("北京市朝阳区")[0].name, "朝阳区（北京）");
  assert.ok(search("朝阳区").some(p => p.name.includes("长春")));
  assert.equal(search("上海市浦东新区")[0].nameEn, "Pudong");
  assert.equal(search("深圳南山")[0].name, "南山区（广东·深圳）");
  assert.equal(search("乌鲁木齐")[0].zone, "Asia/Shanghai");
  assert.equal(search("臺北")[0].zone, "Asia/Taipei");
  assert.deepEqual(search("NYC", 1), search("纽约", 1));
  assert.equal(search("纽约")[0].zone, "America/New_York");
  assert.equal(search("伦敦")[0].zone, "Europe/London");
  assert.equal(search("London", 2)[1].country, "加拿大");
  assert.ok(Math.abs(search("厦门")[0].lat - 24.48) < 0.03);
  assert.equal(search("a").length, 12);
  assert.deepEqual(search("  "), []);
  assert.deepEqual(search("a", 0), []);
  assert.deepEqual(search("不存在的城市"), []);
});

test("browser scripts expose the same API with no CommonJS globals", () => {
  const context = vm.createContext({});
  for (const file of ["atlas", "places"]) {
    vm.runInContext(fs.readFileSync(require.resolve("../js/astro-" + file + ".js"), "utf8"), context);
  }
  assert.equal(context.AstroPlaces.search("香港")[0].zone, "Asia/Hong_Kong");
  assert.equal(context.AstroPlaces.resolve({ date: "1970-01-01", time: "08:00", zone: "+08:00" }).ms, 0);
});

test("DST gaps and folds include China, New York, Lord Howe and a skipped civil day", () => {
  for (const [zone, date, time] of [
    ["Asia/Shanghai", "1988-04-17", "02:30"],
    ["America/New_York", "2024-03-10", "02:30"],
    ["Pacific/Apia", "2011-12-30", "12:00"]
  ]) assert.throws(() => resolve({ zone, date, time }), { code: "gap" });

  for (const [zone, date, time, first, second] of [
    ["Asia/Shanghai", "1988-09-11", "01:30", 540, 480],
    ["America/New_York", "2024-11-03", "01:30", -240, -300],
    ["Australia/Lord_Howe", "2024-04-07", "01:45", 660, 630]
  ]) {
    const early = resolve({ zone, date, time });
    const late = resolve({ zone, date, time, fold: 1 });
    assert.ok(early.ambiguous && late.ambiguous);
    assert.equal(early.offset, first);
    assert.equal(late.offset, second);
    assert.equal(late.ms - early.ms, (first - second) * 60000);
    for (const { ms, offset } of [early, late]) {
      assert.deepEqual(local(ms, zone), { date, time: time + ":00", offset });
    }
  }
});

test("fixed offsets, historical seconds, date boundaries and fractional milliseconds round trip", () => {
  for (const [date, time, zone] of [
    ["1000-01-01", "00:00:00", "+05:30"], ["2500-12-31", "23:59:59", "-05:00"],
    ["1890-01-01", "00:00:01", "Asia/Shanghai"], ["2024-02-29", "00:01:10", "Asia/Kathmandu"]
  ]) {
    const { ms, offset, ambiguous } = resolve({ date, time, zone });
    assert.equal(ambiguous, false);
    assert.deepEqual(local(ms + 0.5, zone), { date, time, offset });
  }
  assert.equal(resolve({ date: "1970-01-01", time: "05:30", zone: "+05:30" }).ms, 0);
  assert.equal(resolve({ date: "1969-12-31", time: "19:00", zone: "-05:00" }).ms, 0);
  assert.equal(local(-1, "UTC").time, "23:59:59");
});

test("invalid civil times and unsupported zones fail explicitly", () => {
  const input = { date: "2024-02-29", time: "12:00", zone: "UTC" };
  for (const bad of [{ date: "2023-02-29" }, { date: "2024-04-31" }, { date: "2501-01-01" },
    { time: "24:00" }, { time: "00:60" }, { time: "13:00:60" }, { fold: 2 }]) {
    assert.throws(() => resolve({ ...input, ...bad }), { code: "invalid" });
  }
  for (const zone of ["", undefined, "+24:00", "-03:60", "+4", "Mars/Base"]) {
    assert.throws(() => resolve({ ...input, zone }), { code: "zone" });
  }
  assert.throws(() => local(NaN, "UTC"), { code: "invalid" });
});
