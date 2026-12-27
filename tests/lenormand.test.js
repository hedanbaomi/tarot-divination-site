"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const deck = require("../js/lenormand.js");
const example = require("../js/lenormand-pairs.js");
const adapter = require("../js/lenormand-ai.js");
const context = require("../js/ai-context.js");

function entry(layout, ids = deck.shuffle().slice(0, layout.count)) {
  return { time: 123456789, spread: layout.id, question: "Test reading", cards: ids };
}

test("Petit Lenormand has 36 distinct scans, complete bilingual readings and 630 reversible pair examples", () => {
  const faces = new Set();
  const examples = new Set();
  assert.equal(deck.cards.length, 36);
  const values = ["9♥", "6♦", "10♠", "K♥", "7♥", "K♣", "Q♣", "9♦", "Q♠", "J♦", "J♣", "7♦",
    "J♠", "9♣", "10♣", "6♥", "Q♥", "10♥", "6♠", "8♠", "8♣", "Q♦", "7♣", "J♥",
    "A♣", "10♦", "7♠", "A♥", "A♠", "K♠", "A♦", "8♥", "8♦", "K♦", "9♠", "6♣"];
  for (const [i, c] of deck.cards.entries()) {
    assert.equal(c.id, i + 1);
    assert.equal(c.pip, values[i]);
    const bytes = fs.readFileSync(path.join(__dirname, "..", c.image));
    assert.equal(bytes.readUInt16BE(0), 0xffd8);
    assert.equal(bytes.readUInt16BE(bytes.length - 2), 0xffd9);
    faces.add(bytes.toString("base64"));
    for (const field of ["name", "keywords", "meaning", "love", "work", "subject", "modifier", "house", "prompt"]) {
      assert.match(c[field], /[一-龥]/);
      assert.match(c[field + "En"], /[a-z]/i);
      assert.doesNotMatch(c[field + "En"], /[一-龥]/);
    }
    for (let j = c.id + 1; j <= 36; j++) {
      const zh = example(c.id, j, false);
      const en = example(c.id, j, true);
      assert.match(zh, /[一-龥]/);
      assert.match(en, /[a-z]/i);
      assert.equal(zh, example(j, c.id, false));
      assert.equal(en, example(j, c.id, true));
      examples.add(zh);
    }
  }
  assert.equal(faces.size, 36);
  assert.equal(examples.size, 630);
});

test("seven spreads have unique card positions and symmetric, non-wrapping adjacency", () => {
  assert.deepEqual(deck.spreads.map(s => s.count), [1, 2, 3, 5, 9, 36, 36]);
  for (const layout of deck.spreads) {
    const points = new Set();
    for (let i = 0; i < layout.count; i++) {
      const { row, col } = deck.position(layout, i);
      assert.ok(col >= 0 && col < layout.columns && row >= 0 && row < Math.ceil(layout.count / layout.columns));
      points.add(row + "," + col);
      for (const j of deck.neighbours(layout, i)) {
        assert.notEqual(i, j);
        assert.ok(deck.neighbours(layout, j).includes(i));
      }
    }
    assert.equal(points.size, layout.count);
  }
  assert.deepEqual(deck.neighbours(deck.spreads[4], 4), [0, 1, 2, 3, 5, 6, 7, 8]);
  assert.deepEqual(deck.neighbours(deck.spreads[5], 32), [25, 26, 27, 33]);
  assert.deepEqual(deck.neighbours(deck.spreads[6], 8), [7, 16, 17]);
  const ids = deck.cards.map(c => c.id);
  assert.deepEqual(deck.shuffle(() => 0), [...ids.slice(1), 1]);
  assert.deepEqual(deck.shuffle().sort((a, b) => a - b), ids);
});

test("corrupt, partial, repeated or mixed-deck entries never become Lenormand AI context", () => {
  const valid = entry(deck.spreads[2], [1, 2, 3]);
  for (const bad of [null, {}, { ...valid, spread: "three-card-horizontal" }, { ...valid, time: -1 },
    { ...valid, question: {} }, ...[[1], [1, 1, 2], [0, 1, 2], [1, 2, 37], ["1", 2, 3]].map(cards => ({ ...valid, cards }))]) {
    assert.equal(adapter.toRecord(bad), null);
  }
  const record = adapter.toRecord(valid);
  record.cards[0].cardId = "major-00";
  assert.equal(context.resolveReadingDetails(record), null);
  assert.equal(context.buildReadingSnapshot(record), null);
  assert.equal(context.formatReadingsForPrompt([record]), "");
});

test("AI picker, snapshots and localized provider context preserve order, actual houses and a distinct method", () => {
  for (const layout of deck.spreads) {
    const ids = deck.cards.map(c => c.id).reverse().slice(0, layout.count);
    const record = adapter.toRecord(entry(layout, ids));
    const snapshot = context.buildReadingSnapshot(record, { locale: "zh-CN" });
    assert.equal(snapshot.deckType, "lenormand");
    for (const locale of ["en", "zh-CN"]) {
      const opts = { locale, records: [snapshot] };
      const reading = context.resolveReadingDetails(snapshot, opts);
      assert.deepEqual(reading.cards.map(c => c.number), ids);
      assert.ok(reading.cards.every(c => c.orientation === "upright"));
      assert.equal(reading.cards[0].cardName, locale === "en" ? "Cross" : "十字架");
      const summary = context.buildReadingCardSummary(snapshot, opts);
      assert.equal(summary.deckLabel, locale === "en" ? "Lenormand" : "雷诺曼");
      const md = context.formatReadingsForPrompt([snapshot], opts);
      assert.ok(md.includes(layout[locale === "en" ? "guideEn" : "guide"]));
      assert.ok(md.includes("Test reading"));
      assert.equal(md.match(/^- R\d+C\d+/gm).length, layout.count);
      if (layout.id === "grand8") assert.ok(md.includes("R5C3") && md.includes("R5C6") && !md.includes("R5C1"));
      if (layout.count === 36) assert.ok(md.includes(locale === "en" ? "House 1 · Rider" : "第 1 宫 · 骑士宫"));
      const prompt = context.buildSystemPrompt(locale, md, "Prior turns", opts);
      assert.ok(prompt.includes("Prior turns") && prompt.includes(md));
      assert.doesNotMatch(prompt, /Quareia|Celtic Cross|Mystagogus|LXXXI|凯尔特十字/);
      assert.deepEqual(context.previewActiveSkills(opts).activeSkills.map(s => s.id), ["skill-lenormand"]);
    }
  }
});

test("a Lenormand question cannot change skill selection for the other decks in a mixed AI chat", () => {
  const record = adapter.toRecord(entry(deck.spreads[0], [1]));
  record.question = "冥想";
  const tarot = { id: "t", deckType: "tarot", spreadId: "three-card-horizontal", cards: [{ cardId: "major-00" }] };
  const checks = [];
  const skillsEngine = {
    detectRegister(input) { checks.push(input); return "mundane"; },
    routeSkills(input) { checks.push(input); return { activeSkills: [], promptBlock: "fixture" }; }
  };
  const opts = { locale: "en", records: [record, tarot], skillsEngine };
  const md = context.formatReadingsForPrompt(opts.records, opts);
  context.previewActiveSkills(opts);
  const prompt = context.buildSystemPrompt(opts.locale, md, "", opts);
  assert.ok(prompt.includes("Petit Lenormand"));
  assert.equal(checks.length, 3);
  for (const check of checks) {
    assert.deepEqual(check.records.map(r => r.deckType), ["tarot"]);
    assert.deepEqual(check.resolvedReadings.map(r => r.deckType), ["tarot"]);
  }
});
