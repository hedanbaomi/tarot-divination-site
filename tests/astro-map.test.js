"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { longitudes, horizonPath } = require("../js/astro-map");
const land = require("../js/astro-land");

test("east-positive meridians and equatorial rising and setting", () => {
  const body = { ra: 350, dec: 0 };
  assert.deepEqual(longitudes(body, 160, 0), { MC: -170, IC: 10, ASC: 100, DSC: -80 });
  assert.equal(horizonPath(body, 160, "ASC"), "M280.000,0V180");
  assert.equal(horizonPath(body, 160, "DSC"), "M100.000,0V180");
});

test("rise and set satisfy zero altitude and the proper hour-angle sign", () => {
  const rad = Math.PI / 180;
  for (const dec of [-27, -1, 0, 12, 23.44]) {
    for (const lat of [-60, -18, 0, 35, 61]) {
      const { ASC, DSC } = longitudes({ ra: 112, dec }, 310, lat);
      for (const lon of [ASC, DSC]) {
        assert.ok(lon >= -180 && lon < 180);
        const hour = (310 + lon - 112) * rad;
        const altitudeSin = Math.sin(lat * rad) * Math.sin(dec * rad)
          + Math.cos(lat * rad) * Math.cos(dec * rad) * Math.cos(hour);
        assert.ok(Math.abs(altitudeSin) < 1e-12);
        assert.equal(Math.sin(hour) < 0, lon === ASC);
      }
    }
  }
});

test("tangent endpoints meet exactly and no line extends into circumpolar latitudes", () => {
  const body = { ra: 40, dec: 20 };
  assert.deepEqual(longitudes(body, 20, 70), { MC: 20, IC: -160, ASC: -160, DSC: -160 });
  assert.deepEqual(longitudes(body, 20, -70), { MC: 20, IC: -160, ASC: 20, DSC: 20 });
  for (const lat of [70.001, -70.001, 90, -90]) {
    assert.deepEqual(longitudes(body, 20, lat), { MC: 20, IC: -160, ASC: null, DSC: null });
  }
});

test("antimeridian crossings split into matching edge points, without horizontal chords", () => {
  for (const [key, ra] of [["ASC", 270], ["DSC", 90]]) {
    const path = horizonPath({ ra, dec: -20 }, 0, key);
    assert.doesNotMatch(path, /NaN|Infinity/);
    const sections = path.slice(1).split("M").map(s => s.split("L").map(p => p.split(",").map(Number)));
    assert.equal(sections.length, 2);
    const [x, y] = sections[0].at(-1);
    assert.deepEqual(sections[1][0], [360 - x, y]);
    assert.equal(y, 90);
    for (const section of sections) {
      section.forEach(([a, b], i) => {
        assert.ok(a >= 0 && a <= 360 && b >= 20 && b <= 160);
        if (i) assert.ok(Math.abs(a - section[i - 1][0]) < 2);
      });
    }
  }
});

test("offline coast path is closed and bounded by the world viewBox", () => {
  assert.equal(land.match(/Z/g).length, 128);
  for (const ring of land.split("Z").slice(0, -1)) {
    assert.ok(ring.startsWith("M"));
    for (const vertex of ring.slice(1).split(" ")) {
      const [x, y] = vertex.split(",").map(Number);
      assert.ok(x >= 0 && x <= 360 && y >= 0 && y <= 180);
    }
  }
});
