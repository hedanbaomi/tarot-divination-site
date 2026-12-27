"use strict";

var assert = require("node:assert/strict");
var test = require("node:test");
var fs = require("node:fs");
var path = require("node:path");
var deck = require("../js/mystagogus-data.js");

test("Mystagogus deck has 78 unique numbered cards", function () {
  assert.equal(deck.mystagogusDeckFull.length, 78);
  var numbers = deck.mystagogusDeckFull.map(function (card) { return card.number; }).sort(function (a, b) { return a - b; });
  assert.deepEqual(numbers, Array.from({ length: 78 }, function (_, i) { return i + 1; }));

  var ids = {};
  deck.mystagogusDeckFull.forEach(function (card) {
    assert.ok(card.name && card.name.length > 0, "name " + card.number);
    assert.ok(card.nameEn && card.nameEn.length > 0, "nameEn " + card.number);
    assert.ok(card.uprightKeywords && card.uprightKeywords.length > 0, "keywords " + card.number);
    assert.ok(card.uprightMeaning && card.uprightMeaning.length > 0, "meaning " + card.number);
    assert.ok(card.reversedMeaning && card.reversedMeaning.length > 0, "reversed " + card.number);
    assert.equal(card.deck, "mystagogus");
    assert.ok(!ids[card.id], "unique id " + card.id);
    ids[card.id] = true;
  });
});

test("every Mystagogus card image file exists", function () {
  var root = path.join(__dirname, "..");
  deck.mystagogusDeckFull.forEach(function (card) {
    var file = path.join(root, card.image);
    assert.ok(fs.existsSync(file), card.image);
  });
  assert.ok(fs.existsSync(path.join(root, "assets/cards/m/m-back.jpeg")), "m-back");
});

test("Mystagogus cards carry the 7 official guidebook chapters on Web and Android", function () {
  var android = require("../android-demo/app/src/main/assets/www/js/mystagogus-data.js");
  var expectedIds = [
    ...Array(4).fill("core-fate"),
    ...Array(13).fill("magical-path-1"),
    ...Array(14).fill("magical-path-2"),
    ...Array(17).fill("structures"),
    ...Array(11).fill("beings"),
    ...Array(9).fill("dynamics-1"),
    ...Array(10).fill("dynamics-2")
  ];
  [deck, android].forEach(function (bundle) {
    var cards = bundle.mystagogusDeckFull.slice().sort(function (a, b) { return a.number - b.number; });
    assert.deepEqual(cards.map(function (card) { return card.chapter.id; }), expectedIds);
    cards.forEach(function (card) {
      assert.match(card.chapter.name, /[一-龥]/);
      assert.match(card.chapter.nameEn, /^[IVX]+ · [A-Za-z]/);
    });
  });
});

test("Grind Uncut Jade titles use stable M ids, with concise upright-only readings", function () {
  const names = [
    "祖气 命运创造 命运织者 收割者",
    "觉醒 学生 道路 守护者 净化 梦境 轮转 感知 魔法 缄默 服务 治疗 防御",
    "观星者（团契） 言语 创造 共负者 死路 四圣兽 战车 领袖 隐秘知识 内在荒漠 考验 智慧 Phanos Akh",
    "基石 东门 南门 西门 北门 亵渎之地 炉灶 飘渺之路 内在书库 避难所 自然 地下世界 圣地 风之灵 烈焰风暴 生命之水 平衡",
    "古老存在 同伴 隐秘共同体 界阈守护者 承光者 神圣之仆 神谕 学社 鬼魂 寄生生物 啮噬者",
    "伙伴关系 分离 限制 忍耐 真实之声 礼物 雷击 辉煌 真实正义",
    "分解者 失败 虚假之声 收束者 危险 堕落 混沌之蛇 毁灭 魔法死亡 空洞容器"
  ].join(" ").split(" ");
  const all = deck.mystagogusDeckFull;
  assert.deepEqual(all.map(c => c.name), names);
  assert.equal(all.filter(c => c.legacyName).length, 40);
  assert.equal(all[0].legacyName, "始源者");
  assert.equal(new Set(all.map(c => c.uprightMeaning)).size, 78);
  for (const [i, card] of all.entries()) {
    const id = "m-" + String(i + 1).padStart(2, "0");
    assert.equal(card.id, id);
    assert.equal(card.image, "assets/cards/m/" + id + ".jpeg");
    assert.ok(card.uprightMeaning.length <= 64, id);
    assert.doesNotMatch(card.uprightMeaning, /脚注|PDF|逆位|\n/);
    assert.equal(card.reversedMeaning, card.uprightMeaning);
    assert.deepEqual(card.reversedKeywords, card.uprightKeywords);
    assert.ok(card.uprightKeywords.length >= 4 && card.uprightKeywords.length <= 6, id);
  }
  assert.deepEqual(require("../android-demo/app/src/main/assets/www/js/mystagogus-data.js").mystagogusDeckFull, all);
});
