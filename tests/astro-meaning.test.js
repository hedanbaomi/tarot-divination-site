'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const meaning = require('../js/astro-meaning.js');

const planets = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
const ids = [...planets, 'chiron', 'lilith', 'node', 'southNode', 'ceres', 'pallas', 'juno', 'vesta', 'asc', 'mc'];
const angles = [0, 30, 45, 60, 72, 90, 120, 135, 144, 150, 180];

function check(text, en) {
  assert.equal(typeof text, 'string');
  assert.ok(text.length >= 12, text);
  assert.doesNotMatch(text, /undefined|null|NaN|\[object|注定|必然|destined/i);
  assert.equal(/\p{Script=Han}/u.test(text), !en, text);
}

test('browser global and CommonJS expose the same API', () => {
  assert.equal(globalThis.AstroMeaning, meaning);
});

for (const en of [false, true]) {
  test(`localized bodies, signs, houses and placements, en=${en}`, () => {
    for (let i = 0; i < 12; i++) {
      check(meaning.sign(i, en), en);
      check(meaning.house(i + 1, en), en);
      for (const id of ids) {
        check(meaning.planet(id, en), en);
        const body = { id, lon: i * 30, house: null };
        const untimed = meaning.placement(body, en);
        check(untimed, en);
        assert.doesNotMatch(untimed, /第\d+宫|House \d+/);
        const timed = meaning.placement({ ...body, house: i + 1 }, en);
        assert.ok(timed.includes(meaning.house(i + 1, en)));
      }
    }
  });

  test(`aspects preserve direction, geometry and pair-specific prompts, en=${en}`, () => {
    const prompts = new Set();
    for (const [i, a] of planets.entries()) {
      for (const b of planets.slice(i + 1)) {
        const forward = meaning.aspect(a, b, 0, en);
        const prompt = forward.split(/[.。] ?/).at(-1);
        assert.match(prompt, /[?？]$/);
        assert.ok(meaning.aspect(b, a, 90, en).endsWith(prompt));
        prompts.add(prompt);
      }
    }
    assert.equal(prompts.size, 45);
    const modes = ['natal', 'transit', 'synastry', 'solar', 'lunar', 'arc', 'progression'];
    for (const id of ids) {
      const texts = new Set();
      for (const angle of angles) {
        for (const mode of modes) {
          const text = meaning.aspect(id, 'sun', angle, en, mode);
          check(text, en);
          texts.add(text);
          if (mode !== 'natal' && id !== 'sun') {
            assert.notEqual(text, meaning.aspect('sun', id, angle, en, mode));
          }
        }
      }
      assert.equal(texts.size, angles.length * modes.length);
    }
  });

  test(`summary excludes auxiliary points and handles ties, en=${en}`, () => {
    const bodies = planets.map((id, i) => ({ id, lon: i * 30 }));
    const text = meaning.summary({ bodies }, en);
    check(text, en);
    assert.match(text, en ? /Fire \/ Earth tie at 3/ : /火象、土象.*各有3颗/);
    assert.match(text, en ? /Cardinal signs lead with 4/ : /基本星座最多，共4颗/);
    assert.equal(text, meaning.summary({ bodies: [...bodies, { id: 'node', lon: 0 }] }, en));
    const same = meaning.summary({ bodies: [{ id: 'sun', lon: 0 }, { id: 'moon', lon: 29.99 }] }, en);
    assert.match(same, en ? /share Aries/ : /同在白羊座/);
  });
}

test('longitudes wrap at the zodiac boundary and malformed inputs give no reading', () => {
  const read = lon => meaning.placement({ id: 'sun', lon }, true);
  assert.equal(read(0), read(360));
  assert.equal(read(-0.01), read(359.99));
  assert.match(read(30), /Taurus/);
  for (const bad of [read(null), read(NaN), meaning.planet('constructor'), meaning.sign(12),
    meaning.house(0), meaning.aspect('sun', 'moon', 70), meaning.aspect('sun', 'x', 60), meaning.summary({})]) {
    assert.equal(bad, '');
  }
});
