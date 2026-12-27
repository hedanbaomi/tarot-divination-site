(function (global) {
  "use strict";
  // Platform-specific text and behavior, applied before classic-page messages.
  var overrides = {
  "zh-CN": {
    "menu.openLabel": "打开菜单",
    "menu.closeLabel": "关闭菜单",
    "menu.kicker": "应用菜单",
    "menu.title": "菜单",
    "menu.actionsLabel": "应用菜单",
    "menu.language": "语言",
    "menu.about": "关于 / 版权",
    "home.quoteKicker": "作者附言",
    "home.quote": "while digital tools for readings can be useful in an emergency, the interaction between the physical hands of the reader touching and shuffling the deck is safer, a lot more accurate and far more powerful",
    "home.quoteCite": "— Josephine McCarthy",
    "home.quoteTranslation": "中文参考译文：「虽然数字占卜工具在紧急情况下可能会有用，但占卜师用双手亲自接触和洗牌的互动更安全，准确度也更高，且力量强大得多。」原文以英文为准。",
    "telemetry.kicker": "隐私说明",
    "telemetry.title": "匿名使用统计",
    "telemetry.firstLaunchNotice": "本应用默认启用匿名使用统计，用于了解活跃设备数量和功能使用情况。统计内容包括应用版本、语言、牌组、抽牌数量、星盘类型，以及 AI 模型 ID、Token 用量和对话轮数。不收集问题、抽牌结果、出生资料、星位、笔记或本地历史。服务端会临时读取连接IP，用于限流和防止滥用。对于网络地址和地理位置数据，统计数据库仅保存由 Cloudflare 根据连接IP推断的国家代码、一级行政区代码和名称，不保存原始IP、IP摘要、城市或更精确的位置。这些位置字段可能缺失或存在偏差，不代表用户的真实居住地。可在“关于 / 版权”页面随时关闭。",
    "telemetry.manage": "打开隐私设置",
    "telemetry.acknowledge": "知道了",
    "customSpread.useThisSession": "本次使用",
    "customSpread.webPrivacy": "网页不会保存自定义牌阵；刷新或关闭页面后会消失。请复制分享码或保存文本文件，以便下次重新导入。",
    "customSpread.savedWeb": "牌阵已加入本次网页会话并可开始抽牌；网页不会永久保存它。",
    "customSpread.importedWeb": "分享码已导入本次网页会话；刷新后会消失。",
    "history.kicker": "APP HISTORY",
    "history.privacy": "占卜记录仅保存在本应用的本地存储中。卸载应用、清除应用数据或更换设备可能导致记录丢失；可导出 JSON 自行备份。本应用不会上传、追踪或收集你的占卜历史；匿名使用统计也不包含历史内容。",
    "privacy.analytics": "本站使用 Cloudflare Web Analytics 统计匿名访问量与页面性能，不收集邮箱、占卜内容、抽牌结果或本地历史记录。",
    "history.unavailableSave": "本机无法保存历史；占卜仍可正常使用。",
    "history.unavailable": "本机无法访问本地存储，历史不可用；占卜功能不受影响。",
    "history.saveUnavailable": "自动保存失败；本机无法使用本地历史。",
    "history.saved": "开牌完成，已自动保存到本机占卜历史。",
    "history.clearConfirm": "确定清空本机中的全部占卜历史吗？此操作无法撤销。",
    "history.exported": "已导出 JSON 备份：{fileName}。",
    "freeBoard.saveUnavailable": "本机无法保存历史；自由画板仍可正常使用。",
    "history.savedFreeBoard": "自由画板已保存到本机占卜历史。"
  },
  "en": {
    "menu.openLabel": "Open menu",
    "menu.closeLabel": "Close menu",
    "menu.kicker": "APP MENU",
    "menu.title": "Menu",
    "menu.actionsLabel": "App menu",
    "menu.language": "Language",
    "menu.about": "About / Copyright",
    "home.quoteKicker": "A note from the author",
    "home.quote": "while digital tools for readings can be useful in an emergency, the interaction between the physical hands of the reader touching and shuffling the deck is safer, a lot more accurate and far more powerful",
    "home.quoteCite": "— Josephine McCarthy",
    "home.quoteTranslation": "A Chinese reference translation appears below the English original; the English text is authoritative.",
    "telemetry.kicker": "PRIVACY NOTE",
    "telemetry.title": "Anonymous usage statistics",
    "telemetry.firstLaunchNotice": "This app enables anonymous usage statistics by default to understand active device counts and feature usage. We collect app version, language, deck, the number of cards drawn, astrology chart type, AI model IDs, token usage, and conversation rounds. We do not collect questions, draw results, birth details, chart positions, notes, or local history. The server temporarily reads the connection IP for rate limiting and abuse prevention. Of network-address and location data, the statistics database stores only the country code and first-level subdivision code and name inferred by Cloudflare from the connection IP; it does not store the raw IP address, an IP digest, a city, or more precise location data. These location fields may be missing or inaccurate and do not represent the user's actual residence. You can turn it off at any time in About / Copyright.",
    "telemetry.manage": "Open privacy settings",
    "telemetry.acknowledge": "Got it",
    "customSpread.useThisSession": "Use this session",
    "customSpread.webPrivacy": "This website does not save custom spreads. They disappear after a refresh or when the page closes. Copy the share code or save its text file for later import.",
    "customSpread.savedWeb": "The spread is ready for this browser session. The website will not keep it permanently.",
    "customSpread.importedWeb": "The share code was imported for this browser session and will disappear after refresh.",
    "history.kicker": "APP HISTORY",
    "history.privacy": "Readings are stored locally by this app on this device. Uninstalling the app, clearing its data, or changing devices may remove them. Export a JSON backup if needed. This app does not upload, track, or collect your reading history. Anonymous usage statistics do not include reading history content.",
    "privacy.analytics": "This site uses Cloudflare Web Analytics for anonymous traffic and performance statistics. It does not collect email addresses, reading questions, card results, or locally stored history.",
    "history.unavailableSave": "This device cannot save history. Divination remains available.",
    "history.unavailable": "Local storage is unavailable on this device, so history is unavailable. Divination is unaffected.",
    "history.saveUnavailable": "Automatic save failed because local history is unavailable on this device.",
    "history.saved": "Reading revealed and saved automatically on this device.",
    "history.clearConfirm": "Clear all reading history on this device? This cannot be undone.",
    "history.exported": "JSON backup exported: {fileName}.",
    "freeBoard.saveUnavailable": "This device cannot save history; the Free Board remains available.",
    "history.savedFreeBoard": "Free Board saved to this device's divination history."
  }
};
  var removed = {
  "zh-CN": [
    "announcement.open",
    "announcement.kicker",
    "announcement.title",
    "announcement.closeLabel",
    "announcement.listAria",
    "announcement.empty",
    "announcement.cached",
    "announcement.severity.info",
    "announcement.severity.important",
    "announcement.severity.update",
    "announcement.openAction",
    "announcement.updateAction",
    "privacy.telemetryDisable",
    "privacy.telemetryEnable"
  ],
  "en": [
    "announcement.open",
    "announcement.kicker",
    "announcement.title",
    "announcement.closeLabel",
    "announcement.listAria",
    "announcement.empty",
    "announcement.cached",
    "announcement.severity.info",
    "announcement.severity.important",
    "announcement.severity.update",
    "announcement.openAction",
    "announcement.updateAction",
    "privacy.telemetryDisable",
    "privacy.telemetryEnable"
  ]
};
  global.QuareiaI18nPlatform = {
    applyCatalogues: function (messages) {
      Object.keys(overrides).forEach(function (lang) {
        removed[lang].forEach(function (key) { delete messages[lang][key]; });
        Object.assign(messages[lang], overrides[lang]);
      });
    },
    defaultLocale: function () {
      var language = (global.navigator && (global.navigator.language || global.navigator.userLanguage)) || "zh-CN";
      return String(language).toLowerCase().indexOf("zh") === 0 ? "zh-CN" : "en";
    },
    renderToggle: function (document, toggle, translate) {
      var value = document.getElementById("languageToggleValue");
      if (value) value.textContent = translate("language.switch");
    },
    afterDocument: function (locale, storageKey, supported) {
      try {
        var stored = global.localStorage && global.localStorage.getItem(storageKey);
        if (supported.indexOf(stored) === -1) return;
      } catch (_error) { return; }
      if (global.androidAbout && typeof global.androidAbout.setLocale === "function") {
        global.androidAbout.setLocale(locale);
      }
    }
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
