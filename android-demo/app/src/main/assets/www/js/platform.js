(function (root) {
  "use strict";
  var android = document.documentElement.dataset.platform === "android" ||
    Boolean(root.androidAbout || root.androidHistoryExport || root.androidAiConfig || root.androidTelemetry);
  root.DivinationPlatform = {
    name: android ? "android" : "web",
    readingTelemetry: function () {
      return android ? root.androidTelemetry : root.DivinationWebTelemetry;
    }
  };
  if (android) {
    root.DivinationApp = {
      handleBack: function () {
        return Boolean(root.DivinationUiBack && root.DivinationUiBack.handleBack());
      }
    };
  }
})(globalThis);
