"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const android = "android-demo/app/src/main/assets/www/";
function read(file) { return fs.readFileSync(path.join(root, file), "utf8"); }
function load(context, file) { vm.runInContext(read(file), context, { filename: file }); }
test("Android overrides preserve the shared catalogue and stay out of Web copy", () => {
  const web = vm.createContext({});
  const device = vm.createContext({});
  load(web, "js/i18n.js");
  load(device, android + "js/android-i18n-overrides.js");
  load(device, android + "js/i18n.js");
  for (const locale of ["en", "zh-CN"]) {
    const label = key => web.DivinationI18n.tForLocale(locale, key);
    assert.equal(device.DivinationI18n.tForLocale(locale, "history.question"), label("history.question"));
    assert.notEqual(device.DivinationI18n.tForLocale(locale, "history.privacy"), label("history.privacy"));
  }
});

test("Android media resolves lazily when the native host injects or changes its base", () => {
  const context = vm.createContext({});
  context.window = context;
  load(context, android + "js/lxxxi-media.js");
  load(context, android + "js/lxxxi-data.js");
  assert.equal(vm.runInContext("LXXXI_ASSET_BASE_URL", context), "offline://lxxxi");
  assert.equal(vm.runInContext("lxxxiDeck[0].image", context), "lxxxi-01");
  assert.equal(vm.runInContext("getLxxxiBackImage()", context), "lxxxi-back");
  context.__qMediaBase = "https://native.example/opaque/";
  assert.equal(vm.runInContext("lxxxiDeck[0].image", context), "https://native.example/opaque/lxxxi-01");
  assert.equal(vm.runInContext("getLxxxiBackImage()", context), "https://native.example/opaque/lxxxi-back");
  context.__qMediaBase = "https://native.example/next";
  assert.equal(vm.runInContext("lxxxiDeck[0].image", context), "https://native.example/next/lxxxi-01");
});

test("all six pages load their media and Android localization adapters before consumers", () => {
  for (const prefix of ["", android]) for (const page of ["index.html", "classic.html", "ai.html"]) {
    const html = read(prefix + page);
    assert.ok(html.indexOf("js/lxxxi-media.js") >= 0 && html.indexOf("js/lxxxi-media.js") < html.indexOf("js/lxxxi-data.js"), prefix + page);
    if (prefix) assert.ok(html.indexOf("js/android-i18n-overrides.js") >= 0 && html.indexOf("js/android-i18n-overrides.js") < html.indexOf("js/i18n.js"), prefix + page);
    else assert.equal(html.includes("js/android-i18n-overrides.js"), false);
  }
});

test("Android locale follows system until saved, then synchronizes the native bridge", () => {
  const calls = [];
  const values = {};
  const context = vm.createContext({
    navigator: { language: "en-US" },
    localStorage: {
      getItem: key => values[key] || null,
      setItem: (key, value) => { values[key] = value; }
    },
    androidAbout: { setLocale: value => calls.push(value) },
    document: {
      documentElement: {},
      body: { classList: { contains: () => false } },
      querySelector: () => null,
      querySelectorAll: () => [],
      getElementById: () => null
    }
  });
  load(context, android + "js/android-i18n-overrides.js");
  load(context, android + "js/i18n.js");
  assert.equal(context.DivinationI18n.getLocale(), "en");
  assert.deepEqual(calls, []);
  assert.equal(context.DivinationI18n.tForLocale("zh-TW", "history.kicker"), "APP HISTORY");
  assert.equal(context.DivinationI18n.getLocale(), "en");
  context.DivinationI18n.setLocale("zh-CN");
  assert.deepEqual(calls, ["zh-CN"]);
  assert.equal(values["quareia-divination-locale"], "zh-CN");
});

test("classic translations take precedence over Android overrides", () => {
  const context = vm.createContext({
    QuareiaClassicMessages: {
      "zh-CN": { "history.kicker": "classic zh" },
      en: { "history.kicker": "classic en" }
    }
  });
  load(context, android + "js/android-i18n-overrides.js");
  load(context, android + "js/i18n.js");
  assert.equal(context.DivinationI18n.t("history.kicker"), "classic zh");
  assert.equal(context.DivinationI18n.tForLocale("en", "history.kicker"), "classic en");
});
