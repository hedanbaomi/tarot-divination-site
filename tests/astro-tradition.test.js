"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
require("../js/astro-houses.js");
const astro = require("../js/astro-tradition.js");
const day = 86400000;
const chart = {
  ms: 0, sect: "day", houses: { asc: 15, cusps: Array.from({ length: 12 }, (_, i) => 30 * i) },
  bodies: Object.entries({ sun: 350, moon: 50, mercury: 340, venus: 20, mars: 180, jupiter: 300, saturn: 225 })
    .map(([id, lon]) => ({ id, lon }))
};
const night = { ...chart, sect: "night" };

test("Dignities use exact degree boundaries, sect and independent debilities", () => {
  assert.equal(astro.dignity("mars", 5.999, "day").rulers.term, "jupiter");
  assert.equal(astro.dignity("mars", 6, "day").rulers.term, "venus");
  assert.equal(astro.dignity("mars", 10, "day").rulers.face, "sun");
  assert.equal(astro.dignity("mars", 360, "night").rulers.face, "mars");
  assert.equal(astro.dignity("venus", -1, "day").rulers.triplicity, "venus");
  assert.equal(astro.dignity("venus", 359, "night").rulers.triplicity, "mars");
  const saturn = astro.dignity("saturn", 9, "day");
  assert.deepEqual(saturn.debilities, ["fall"]);
  assert.equal(saturn.peregrine, true);
  assert.equal(astro.dignity("saturn", 26, "day").peregrine, false);
  const mercury = astro.dignity("mercury", 150, "day");
  assert.deepEqual(mercury.dignities, ["domicile", "exaltation", "term"]);
  assert.equal(mercury.score, 11);
  assert.deepEqual(astro.dignity("mercury", 330, "day").debilities, ["detriment", "fall"]);
  assert.throws(() => astro.dignity("node", 30, "day"), RangeError);
});

test("Sect treats morning Mercury as diurnal; conjunction is indeterminate", () => {
  assert.equal(astro.sect(chart).mercury, "day");
  assert.ok(astro.sect(night).outOfSect.includes("mercury"));
  const withMercury = lon => ({ ...chart, bodies: [{ id: "mercury", lon }, ...chart.bodies] });
  assert.equal(astro.sect(withMercury(5)).mercury, "night");
  assert.equal(astro.sect(withMercury(350)).mercury, null);
});

test("Seven lots reverse both luminary and derived arcs by night", () => {
  const angles = input => Object.values(astro.lots(input)).map(point => point.lon);
  assert.deepEqual(angles(chart), [75, 315, 80, 110, 270, 0, 225]);
  assert.deepEqual(angles(night), [315, 75, 70, 40, 240, 150, 285]);
  assert.deepEqual(astro.lots(chart).victory, { lon: 0, sign: 0, house: 1, ruler: "mars" });
});

test("Mutual receptions are unique and preserve both sets of dignities", () => {
  const rows = astro.receptions(chart);
  const mutual = rows.filter(row => [row.host, row.guest].sort().join() === "mars,venus");
  assert.equal(mutual.length, 1);
  assert.equal(mutual[0].mutual, true);
  assert.ok(mutual[0].by.includes("domicile") && mutual[0].reverse.includes("domicile"));
  assert.ok(rows.some(row => row.host === "saturn" && row.guest === "jupiter" && row.by.includes("domicile")));
});

test("Annual profections start at birth and wrap every 12 completed years", () => {
  assert.deepEqual(astro.profection(chart, 24), { age: 24, house: 1, sign: 0, lord: "mars" });
  assert.equal(astro.profection(chart, 35).lord, "jupiter");
  assert.throws(() => astro.profection(chart, -1), RangeError);
});

function assertContinuous(periods) {
  for (const [i, period] of periods.entries()) {
    assert.ok(period.end > period.start);
    if (i) assert.equal(period.start, periods[i - 1].end);
    if (period.subperiods?.length) {
      assert.equal(period.subperiods[0].start, period.start);
      assert.equal(period.subperiods.at(-1).end, period.end);
      assertContinuous(period.subperiods);
    }
  }
}

test("Firdaria have seven equal subdivisions per planet and undivided nodes last", () => {
  const periods = astro.firdaria(chart);
  assertContinuous(periods);
  assert.equal(periods[0].lord, "sun");
  assert.equal(periods[0].subperiods[1].lord, "venus");
  assert.equal(periods[0].subperiods[0].end, Math.round(10 * 365.25 * day / 7));
  assert.equal(periods.at(-1).end, 75 * 365.25 * day);
  assert.equal(periods.at(-2).subperiods.length, 0);
  const nocturnal = astro.firdaria(night);
  assertContinuous(nocturnal);
  assert.deepEqual(nocturnal.map(p => p.end / day / 365.25), [9, 20, 32, 39, 49, 57, 70, 73, 75]);
});

test("Gemini releasing jumps to Sagittarius after 211 months and clips the last subperiod", () => {
  const periods = astro.releasing(chart, "fortune");
  assertContinuous(periods);
  assert.equal(periods[0].sign, 2);
  assert.equal(periods[0].end, 20 * 360 * day);
  const jump = periods[0].subperiods[12];
  assert.equal(jump.sign, 8);
  assert.equal(jump.start, 211 * 30 * day);
  assert.equal(jump.loosing, true);
  assert.equal(periods[0].subperiods[13].sign, 9);
  assert.equal(periods[1].subperiods[0].sign, 3);
  const coincident = { ...chart, bodies: [{ id: "moon", lon: 350 }, ...chart.bodies] };
  assert.equal(astro.lots(coincident).spirit.sign, 0);
  assert.equal(astro.releasing(coincident)[0].sign, 1);
  assert.throws(() => astro.releasing(chart, "missing"), RangeError);
});
