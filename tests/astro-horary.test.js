"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const A = require("../js/vendor/astronomy-engine.js");
const H = require("../js/astro-horary.js");
const day = 86400000;
const norm = x => ((x % 360) + 360) % 360;
const positions = {
  moon: [10, 13], sun: [46, 1], mercury: [148, 1.5], venus: [12, 1.2],
  mars: [8, 0.5], jupiter: [220, 0.12], saturn: [15, 0.04]
};

function synthetic(changes = {}, asc = 1) {
  const data = { ...positions, ...changes };
  const bodies = Object.entries(data).map(([id, [lon, speed]]) => ({ id, lon, speed, house: 7 }));
  const cusps = Array.from({ length: 12 }, (_, i) => norm(asc + i * 30));
  const chart = { ms: 0, bodies, houses: { asc, cusps } };
  const longitude = (id, ms) => norm(data[id][0] + data[id][1] * ms / day);
  return { chart, longitude };
}

test("turned houses count inclusively and keep the radical ascendant ruler", () => {
  const { chart, longitude } = synthetic();
  const r = H.analyze(chart, longitude, { from: 10, house: 5, en: true });
  assert.deepEqual([r.house, r.querent, r.quesited], [2, "mars", "venus"]);
  assert.match(r.considerations.join(" "), /first 3°.*house 7/);
  assert.ok(r.flags.every(f => !/[\u4e00-\u9fff]/.test(f.text)));
  assert.throws(() => H.analyze(chart, longitude, { from: 0 }), RangeError);
  assert.throws(() => H.election(chart, () => NaN), RangeError);
  const same = H.analyze(chart, longitude, { house: 8 });
  assert.equal(same.direct, null);
  assert.equal(same.collections.length + same.translations.length, 0);
});

test("light candidates preserve order and use actual contacts", () => {
  const { chart, longitude } = synthetic();
  const r = H.analyze(chart, longitude);
  const translation = r.translations.find(c => c.via === "moon");
  assert.equal(translation.previous.b, "mars");
  assert.equal(translation.next.b, "venus");
  const collection = r.collections.find(c => c.via === "saturn");
  assert.equal(collection.first.a, "venus");
  assert.equal(collection.second.a, "mars");
  assert.equal(r.direct, null);
  assert.equal(r.aspects.find(h => h.a === "venus" && h.b === "mars").phase, "separating");
});

test("an applying aspect can fail before ingress or when the motion reverses", () => {
  const { chart, longitude } = synthetic({ venus: [28, 1.2], mars: [29.5, 0.5] });
  const r = H.analyze(chart, longitude);
  assert.equal(r.aspects.find(h => h.a === "venus" && h.b === "mars").phase, "applying");
  assert.equal(r.direct, null);
  const f = synthetic({ venus: [11, -1] });
  const hit = H.analyze(f.chart, f.longitude).direct;
  assert.equal(hit.ms, 2 * day);
  const curve = (id, t) => id === "venus" ? norm(11 - t / day + 0.4 * (t / day) ** 2) : f.longitude(id, t);
  assert.equal(H.analyze(f.chart, curve).direct, null);
});

test("a conjunction across 0° is outside the current sign, and the exact instant is not repeated", () => {
  const f = synthetic({ moon: [359.8, 13], sun: [0.1, 1] });
  const m = H.election(f.chart, f.longitude).moon;
  assert.equal(m.void, true);
  assert.equal(m.next.b, "sun");
  assert.equal(m.next.angle, 0);
  assert.equal(m.next.sameSign, false);
  assert.ok(Math.abs(m.next.ms - 0.025 * day) <= 1);
  const g = synthetic({ moon: [0, 13], sun: [0, 1] });
  const exact = H.analyze(g.chart, g.longitude);
  assert.equal(exact.aspects.find(h => h.a === "moon" && h.b === "sun").phase, "exact");
  assert.ok(exact.moon.next.ms > 0 && exact.moon.previous.ms < 0);
});

test("Lilly thresholds distinguish under the beams from same-sign combustion", () => {
  assert.equal(H.solarState(17 / 60, 0), "cazimi");
  assert.equal(H.solarState(8.5, 0), "combust");
  assert.equal(H.solarState(359, 1), "beams");
  assert.equal(H.solarState(17, 0), "beams");
  assert.equal(H.solarState(17.001, 0), "clear");
});

test("April 2024 eclipse and following void interval using bundled geocentric ephemeris", () => {
  function at(date, mode) {
    const { chart } = synthetic();
    chart.ms = Date.parse(date);
    function lon(id, t) {
      const name = id[0].toUpperCase() + id.slice(1);
      return A.Ecliptic(A.GeoVector(name, new Date(t), true)).elon;
    }
    for (const b of chart.bodies) {
      b.lon = lon(b.id, chart.ms);
      b.speed = (norm(lon(b.id, chart.ms + day / 200) - lon(b.id, chart.ms - day / 200) + 180) - 180) * 100;
    }
    let calls = 0;
    const r = H[mode](chart, (id, t) => {
      calls++;
      return lon(id, t);
    });
    assert.ok(calls < (mode === "analyze" ? 800 : 300));
    for (const event of [r.moon.previous, r.moon.next, ...r.moon.hits]) {
      const separation = Math.abs(norm(lon(event.a, event.ms) - lon(event.b, event.ms) + 180) - 180);
      assert.ok(Math.abs(separation - event.angle) < 1e-5);
    }
    return r.moon;
  }
  const moon = at("2024-04-08T15:00:00Z", "analyze");
  const newMoon = A.SearchMoonPhase(0, new Date("2024-04-08T15:00:00Z"), 1);
  assert.ok(Math.abs(moon.next.ms - newMoon.date.getTime()) < 60000);
  assert.deepEqual(moon.hits.map(h => h.b), ["sun", "mercury"]);
  const later = at("2024-04-09T08:00:00Z", "election");
  assert.equal(later.void, true);
  assert.equal(later.previous.b, "mercury");
  assert.equal(later.next.b, "mars");
  assert.ok(later.exitMs < later.next.ms);
});
