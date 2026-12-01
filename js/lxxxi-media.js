(function (global) {
  "use strict";
  var base = "https://assets.luotianyi.fun/tarot-divination-site/lxxxi/v1";
  var media = {
    base: base,
    getImagePath: function (num) {
      return base + "/cards/lxxxi-" + (num < 10 ? "0" + num : String(num)) + ".webp";
    },
    getBackImage: function () { return base + "/backs/lxxxi-back.webp"; },
    attachImage: function (card) { card.image = media.getImagePath(card.number); }
  };
  global.QuareiaLxxxiMedia = media;
  if (typeof module !== "undefined" && module.exports) module.exports = media;
})(typeof globalThis !== "undefined" ? globalThis : this);
