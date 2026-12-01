(function (global) {
  "use strict";
  function resolve(key) {
    var base = (typeof window !== "undefined" && typeof window.__qMediaBase === "string")
      ? (window.__qMediaBase.endsWith("/") ? window.__qMediaBase.slice(0, -1) : window.__qMediaBase) : "";
    return base ? base + "/" + encodeURIComponent(key) : key;
  }
  var media = {
    base: "offline://lxxxi",
    getImagePath: function (num) { return "lxxxi-" + (num < 10 ? "0" + num : String(num)); },
    getBackImage: function () { return resolve("lxxxi-back"); },
    attachImage: function (card) {
      var key = media.getImagePath(card.number);
      card._imageKey = key;
      Object.defineProperty(card, "image", {
        get: function () { return resolve(key); },
        enumerable: true,
        configurable: true
      });
    }
  };
  global.QuareiaLxxxiMedia = media;
  if (typeof module !== "undefined" && module.exports) module.exports = media;
})(typeof globalThis !== "undefined" ? globalThis : this);
