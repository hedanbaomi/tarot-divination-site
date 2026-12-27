"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { calculate, houseOf, SYSTEMS } = require("../js/astro-houses");

// Independent fixtures from pyswisseph 2.10.3.2 houses_armc, southern hemisphere.
const input = { armc: 315.27, lat: -34.81, eps: 23.438 };
const reference = {
  P: [37.60789561, 66.57773011, 98.73353838, 132.80521334, 165.44926036, 193.83350262],
  W: [30, 60, 90, 120, 150, 180],
  E: [37.60789561, 67.60789561, 97.60789561, 127.60789561, 157.60789561, 187.60789561],
  O: [37.60789561, 69.34033485, 101.0727741, 132.80521334, 161.0727741, 189.34033485],
  R: [37.60789561, 63.94822754, 96.11562467, 132.80521334, 166.07627015, 193.1804662],
  C: [37.60789561, 68.94908912, 101.6552371, 132.80521334, 161.37577218, 188.87393896],
  K: [37.60789561, 65.58723638, 95.49960558, 132.80521334, 160.8728569, 189.36378486],
  B: [37.60789561, 70.21485563, 100.97098533, 132.80521334, 160.42446682, 189.35035207],
  V: [22.60789561, 52.60789561, 82.60789561, 112.60789561, 142.60789561, 172.60789561],
  X: [47.7327908, 76.43858128, 104.06217142, 132.80521334, 164.01047475, 196.57076839],
  M: [42.80521334, 74.01047475, 106.57076839, 137.7327908, 166.43858128, 194.06217142],
  T: [37.60789561, 66.64312744, 98.80645928, 132.80521334, 165.44831106, 193.83444124],
};

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 0.000002, actual + " vs " + expected);
}

test("all house systems match Swiss Ephemeris angles, cusps and oppositions", () => {
  assert.deepEqual(SYSTEMS, Object.keys(reference));
  for (const system of SYSTEMS) {
    const chart = calculate({ ...input, system });
    assert.equal(chart.fallback, null);
    near(chart.asc, 37.60789561);
    near(chart.mc, 312.80521334);
    near(chart.vertex, 264.08401687);
    near(chart.east, 47.7327908);
    assert.equal(chart.cusps.length, 12);
    chart.cusps.forEach((lon, i) => {
      near(lon, (reference[system][i % 6] + (i >= 6 ? 180 : 0)) % 360);
      assert.equal(houseOf(lon, chart.cusps), i + 1);
      assert.equal(houseOf(lon - 1e-6, chart.cusps), i === 0 ? 12 : i);
    });
  }
});

test("clockwise polar houses include their starting cusp and wrap past zero", () => {
  for (const system of ["R", "C", "T"]) {
    const { cusps, mc, asc } = calculate({ armc: 255, lat: 81, eps: 23.44, system });
    assert.equal(cusps[0], asc);
    assert.equal(cusps[9], mc);
    assert.ok(Math.abs(mc - 76.188) < 0.001);
    assert.equal(houseOf(-1, cusps), 1);
    assert.equal(houseOf(359, cusps), 1);
    cusps.forEach((lon, i) => {
      assert.equal(houseOf(lon, cusps), i + 1);
      assert.equal(houseOf(lon + 1e-6, cusps), i === 0 ? 12 : i);
    });
  }
});

test("polar and overlapping houses explicitly fall back to Porphyry", () => {
  for (const system of ["P", "K", "T"]) {
    const polar = { armc: 50, lat: -77, eps: 23.44 };
    const chart = calculate({ ...polar, system });
    assert.equal(chart.system, "O");
    assert.equal(chart.fallback, system);
    assert.deepEqual(chart.cusps, calculate({ ...polar, system: "O" }).cusps);
  }
  assert.equal(calculate({ armc: 50, lat: -66.3, eps: 23.44, system: "T" }).fallback, "T");
});

test("cardinal angles, valid zeroes and undefined inputs", () => {
  const chart = calculate({ armc: -90, lat: 65, eps: 23.44, system: "W" });
  assert.equal(chart.armc, 270);
  assert.equal(chart.cusps[0], 0);
  assert.equal(houseOf(360, chart.cusps), 1);
  assert.equal(calculate({ armc: 0, lat: 0, eps: 23.44 }).vertex, 180);
  for (const bad of [{ lat: -90 }, { armc: NaN }, { eps: undefined }, { system: "?" }]) {
    assert.throws(() => calculate({ ...input, ...bad }), RangeError);
  }
  assert.throws(() => calculate({ armc: 270, lat: 66.56, eps: 23.44 }), RangeError);
  assert.throws(() => houseOf(NaN, chart.cusps), TypeError);
});
