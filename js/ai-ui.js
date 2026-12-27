(function (global) {
  "use strict";

  var settingsModule = typeof module !== "undefined" && module.exports
    ? require("./ai-settings-ui.js")
    : global.DivinationAiSettingsUi;
  var messageModule = typeof module !== "undefined" && module.exports
    ? require("./ai-message-ui.js")
    : global.DivinationAiMessageUi;
  var hasPrecedingUserTurn = messageModule.hasPrecedingUserTurn;

  function tr(key, vars, fallbackZh, fallbackEn) {
    var i18n = global.DivinationI18n;
    if (i18n && typeof i18n.t === "function") {
      var translated = i18n.t(key, vars);
      if (translated && translated !== key) {
        return translated;
      }
    }
    var isEn = i18n && typeof i18n.isEnglish === "function" && i18n.isEnglish();
    var text = isEn ? (fallbackEn || fallbackZh || key) : (fallbackZh || fallbackEn || key);
    if (vars && typeof vars === "object") {
      Object.keys(vars).forEach(function (k) {
        text = text.split("{" + k + "}").join(String(vars[k]));
      });
    }
    return text;
  }

  function isEnglishLocale() {
    var i18n = global.DivinationI18n;
    return Boolean(i18n && typeof i18n.isEnglish === "function" && i18n.isEnglish());
  }

  function currentLocale() {
    return isEnglishLocale() ? "en" : "zh-CN";
  }

  function triggerFileDownload(content, fileName, mimeType) {
    var nativeBridge = global.androidHistoryExport;
    if (nativeBridge && typeof nativeBridge.save === "function") {
      return nativeBridge.save(content, fileName) === false ? "busy" : "android";
    }
    var blob = new Blob([content], { type: mimeType });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 0);
    return "web";
  }

  function parseTimeMs(value) {
    if (global.DivinationAiContext && typeof global.DivinationAiContext.parseTimestampMs === "function") {
      return global.DivinationAiContext.parseTimestampMs(value);
    }
    if (typeof value === "number" && isFinite(value)) return value;
    if (typeof value === "string" && value.trim()) {
      var num = Number(value.trim());
      if (isFinite(num) && /^\d+(?:\.\d+)?$/.test(value.trim())) return num;
      var parsed = Date.parse(value.trim());
      return isFinite(parsed) ? parsed : 0;
    }
    return 0;
  }

  function formatShortTime(ms) {
    var parsed = parseTimeMs(ms);
    if (!parsed) return "";
    try {
      return new Date(parsed).toLocaleString(isEnglishLocale() ? "en-US" : "zh-CN", {
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
      });
    } catch (_err) {
      return "";
    }
  }

  function buildFallbackSummaryDigest(previousSummary, messages, isEnglish) {
    var lines = [];
    if (previousSummary && previousSummary.trim()) {
      lines.push(previousSummary.trim());
    }
    for (var i = 0; i < messages.length; i += 1) {
      var m = messages[i];
      if (!m || !m.content) continue;
      var speaker = m.role === "assistant"
        ? (isEnglish ? "Assistant" : "助手")
        : (isEnglish ? "User" : "用户");
      var snippet = String(m.content).replace(/\s+/g, " ").trim().slice(0, 140);
      if (snippet) {
        lines.push("- " + speaker + ": " + snippet);
      }
    }
    var joined = lines.join("\n").trim();
    if (joined.length > 2400) {
      joined = joined.slice(joined.length - 2400);
    }
    return joined;
  }

  function deckShortLabel(deckType) {
    if (deckType === "lenormand") return isEnglishLocale() ? "Lenormand" : "雷诺曼";
    if (deckType === "mystagogus") return "Mystagogus";
    if (deckType === "lxxxi") return "LXXXI";
    return isEnglishLocale() ? "Tarot" : "塔罗";
  }

  function confirmAction(opts) {
    if (global.DivinationDialog && typeof global.DivinationDialog.request === "function") {
      return global.DivinationDialog.request(opts);
    }
    return Promise.resolve(true);
  }

  function normalizeConversationMessagesForApi(messages, startIndex, limitIdx) {
    var list = Array.isArray(messages) ? messages : [];
    var start = typeof startIndex === "number" ? Math.max(0, startIndex) : 0;
    var end = typeof limitIdx === "number" ? Math.min(list.length, Math.max(0, limitIdx)) : list.length;
    var validMessages = [];

    for (var i = start; i < end; i += 1) {
      var m = list[i];
      if (!m || (m.role !== "user" && m.role !== "assistant")) continue;
      var rawContent = typeof m.content === "string" ? m.content : "";
      if (!rawContent.trim()) continue;
      if (validMessages.length === 0 && m.role !== "user") {
        continue;
      }
      if (validMessages.length > 0 && validMessages[validMessages.length - 1].role === m.role) {
        var prev = validMessages[validMessages.length - 1];
        prev.content = prev.content + "\n\n" + rawContent;
        prev.id = m.id || prev.id;
        prev.rawCount = (prev.rawCount || 1) + 1;
      } else {
        validMessages.push({
          id: m.id,
          role: m.role,
          content: rawContent,
          rawCount: 1
        });
      }
    }
    return validMessages;
  }

  function truncateMessagesToBudget(apiMessages, systemPrompt, hardCap, estimateTokensFn) {
    var finalMessages = Array.isArray(apiMessages) ? apiMessages.slice() : [];
    while (finalMessages.length > 1 && finalMessages[0].role !== "user") {
      finalMessages.shift();
    }
    while (
      finalMessages.length > 1
      && estimateTokensFn({ systemPrompt: systemPrompt, messages: finalMessages }) >= hardCap
    ) {
      finalMessages.shift();
      while (finalMessages.length > 1 && finalMessages[0].role !== "user") {
        finalMessages.shift();
      }
    }
    return finalMessages;
  }

  function byId(id) {
    return document.getElementById(id);
  }

  // A short "hello, I'm Olivia" reply is not a reading. Only assistant text that
  // actually names cards or spread positions counts as having interpreted the
  // attached reading; otherwise a greeting would silently flip the next turn into
  // follow-up mode and leave the reading uninterpreted.
  function normalizeCardToken(raw) {
    return String(raw == null ? "" : raw)
      .replace(/[*_`「」『』《》〈〉()（）\[\]【】]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  // The record itself is the source of truth for "which cards are on the table".
  // Names are localized when the snapshot is built, and some decks (Mystagogus,
  // LXXXI) do not use Rider-Waite names, so matching the actual card names of the
  // record is more reliable than a hard-coded Major Arcana list.
  function collectRecordCardTokens(snapshot, resolved) {
    var tokens = new Set();
    function addNames(card) {
      [card.cardName, card.cardNameZh, card.cardNameEn].forEach(function (name) {
        if (!name) return;
        String(name).split(/[\/|｜]/).forEach(function (part) {
          var token = normalizeCardToken(part).toLowerCase();
          if (token) tokens.add(token);
        });
      });
    }
    if (snapshot && snapshot.cards) snapshot.cards.forEach(addNames);
    if (resolved && resolved.cards) resolved.cards.forEach(addNames);
    return Array.from(tokens);
  }

  function textMentionsCardToken(text, token) {
    if (!text || !token) return false;
    if (/[A-Za-z]/.test(token)) {
      var escaped = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      try {
        return new RegExp("(^|[^A-Za-z0-9])" + escaped + "([^A-Za-z0-9]|$)", "i").test(text);
      } catch (err) {
        return text.toLowerCase().indexOf(token.toLowerCase()) !== -1;
      }
    }
    return text.indexOf(token) !== -1;
  }

  // Short, everyday names ("太阳", "世界", "Sun") are also ordinary vocabulary, so
  // they only count next to another card cue. Long or multi-word names
  // ("Dead End", "命运之轮") are distinctive enough on their own.
  function cardTokenIsDistinctive(token) {
    if (/[A-Za-z]/.test(token)) {
      return / /.test(token) || token.length >= 6;
    }
    return token.length >= 4;
  }

  // Markers that only occur when someone is actually reading cards. Deliberately
  // excludes bare 牌面: a clarification such as "在看牌面之前，你想先聊哪件事？"
  // talks about looking at the cards without having interpreted them.
  function hasStrongReadingMarker(text) {
    if (/正位|逆位|权杖|圣杯|宝剑|星币|大阿卡那|小阿卡那|第[一二三四五六七八九十百零\d]+张|这张牌|那张牌|牌阵|牌位|抽牌|抽到/.test(text)) {
      return true;
    }
    return /\b(?:upright|reversed|wands?|cups?|swords?|pentacles?|major arcana|minor arcana)\b/i.test(text);
  }

  function showsNamedArcanaWithCue(text) {
    var arcanaZh = /愚者|魔术师|女祭司|皇后|皇帝|教皇|恋人|战车|力量|隐士|命运之轮|正义|倒吊人|死神|节制|恶魔|高塔|星星|月亮|太阳|审判|世界/;
    var cueZh = /牌|张|位|抽|阵|正位|逆位/;
    if (arcanaZh.test(text) && cueZh.test(text)) return true;

    var arcanaEn = /\b(?:fool|magician|high priestess|empress|emperor|hierophant|lovers|chariot|strength|hermit|wheel of fortune|justice|hanged man|death|temperance|devil|tower|star|moon|sun|judgement|world)\b/i;
    var cueEn = /\b(?:card|position|slot|draw|spread|upright|reversed|arcana)\b/i;
    return arcanaEn.test(text) && cueEn.test(text);
  }

  function mentionsReadingCard(text, token) {
    if (!textMentionsCardToken(text, token)) return false;
    if (cardTokenIsDistinctive(token)) return true;
    var escaped = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // Bind cues to this occurrence. A card in one sentence must not turn a
    // casual reference to the sun/world elsewhere into a second interpretation.
    var name = /[a-z]/i.test(token) ? "\\b" + escaped + "\\b" : escaped;
    var before = "(?:(?:正位|逆位|第[一二三四五六七八九十百零\\d]+张|这张牌)(?:的|是|为|：|:)?\\s*|\\b(?:upright|reversed|card)\\s+(?:the\\s+)?)";
    var after = "(?:在[^。！？；，,\\n]{0,6}位|(?:这张)?牌|正位|逆位|提醒|意味着|象征|代表|提示|指向|暗示|说明|\\s+(?:card|upright|reversed|suggests?|means?|signals?|points? to)\\b)";
    return new RegExp(before + name + "|" + name + after, "i").test(normalizeCardToken(text));
  }

  function assistantMessageShowsReading(content, snapshot) {
    if (typeof content !== "string" || !content.trim()) return false;
    var tokens = collectRecordCardTokens(snapshot);
    if (tokens.length) return tokens.some(function (name) { return mentionsReadingCard(content, name); });
    return hasStrongReadingMarker(content) || showsNamedArcanaWithCue(content);
  }

  // When the same card is in two spreads, scope explicitly numbered passages to
  // the order in the actual request. Unlabelled mentions must identify one record.
  function interpretedRecordIds(text, records, useRequestOrder) {
    var ids = new Set();
    function matchPassage(passage, scope) {
      scope.forEach(function (record) {
        if (record.names.some(function (name) {
          return mentionsReadingCard(passage, name) && !scope.some(function (other) {
            return other !== record && other.names.indexOf(name) !== -1;
          });
        })) ids.add(record.id);
      });
    }
    var labels = /(?:\breading\s*#?\s*(\d+)\b|(?:占卜)?记录\s*(\d+)|第\s*(\d+|[一二三四五六七八九十])\s*(?:条记录|份记录|副牌阵|副牌|个牌阵))/gi;
    var scope = records;
    var start = 0;
    var label;
    while (useRequestOrder && (label = labels.exec(text))) {
      matchPassage(text.slice(start, label.index), scope);
      var raw = label[1] || label[2] || label[3];
      var ordinal = Number(raw) || ("一二三四五六七八九十".indexOf(raw) + 1);
      scope = records[ordinal - 1] ? [records[ordinal - 1]] : [];
      start = labels.lastIndex;
    }
    matchPassage(text.slice(start), scope);
    return Array.from(ids);
  }

  function computeHasUninterpretedReading(conv, uptoIndex, resolvedReadings) {
    if (!conv || !Array.isArray(conv.readingIds) || !conv.readingIds.length) return false;
    var snapshots = new Map((conv.readingSnapshots || []).map(function (snap) { return [snap.id, snap]; }));
    var details = new Map((resolvedReadings || []).map(function (rec) { return [rec.id, rec]; }));
    var records = conv.readingIds.map(function (id) {
      var snap = snapshots.get(id);
      return { id: id, attachedAt: Number(snap && snap.attachedAt) || 0, names: collectRecordCardTokens(snap, details.get(id)) };
    });
    var readIds = new Set();
    (conv.messages || []).slice(0, uptoIndex).forEach(function (msg) {
      if (msg.role !== "assistant" || msg.error || !msg.content) return;
      var eligible = records.filter(function (record) {
        return !record.attachedAt || record.attachedAt <= Number(msg.createdAt);
      });
      // New replies retain the attribution made at completion, even after a tab
      // removes or reorders attachments. Old backups can only use unambiguous names.
      var matched = msg.interpretedReadingIds;
      if (!Array.isArray(matched)) {
        matched = interpretedRecordIds(msg.content, eligible, false);
        if (records.length === 1 && eligible.length && !eligible[0].names.length && assistantMessageShowsReading(msg.content)) {
          matched.push(eligible[0].id);
        }
      }
      eligible.forEach(function (record) { if (matched.indexOf(record.id) !== -1) readIds.add(record.id); });
    });
    return records.some(function (record) { return !readIds.has(record.id); });
  }

  var CARD_NOTES_PREF = "quareia-ai-include-card-notes";

  function readCardNotesPreference() {
    try { return global.localStorage.getItem(CARD_NOTES_PREF) === "true"; }
    catch (_error) { return false; }
  }

  async function readAttachedCardNotes(store, records, truncate) {
    var matches = new Map();
    if (!store) return matches;
    var keys = new Map();
    records.forEach(function (record) {
      if (record.deckType === "lenormand") return;
      record.cards.forEach(function (card) {
        keys.set(record.deckType + ":" + card.cardId, { deck: record.deckType, id: card.cardId });
      });
    });
    if (!keys.size) return matches;
    // A blocked or stalled optional database must not hold up the conversation.
    var timer;
    try {
      var reads = Array.from(keys, async function ([key, card]) {
        try {
          var row = await store.get(card.deck, card.id);
          if (row && row.deckType === card.deck && row.cardId === card.id) {
            var text = truncate(row.text);
            if (text) matches.set(key, text);
          }
        } catch (_error) { /* Missing, invalid or unreadable note. */ }
      });
      return await Promise.race([
        Promise.all(reads).then(function () { return matches; }),
        new Promise(function (resolve) { timer = setTimeout(function () { resolve(new Map()); }, 1500); })
      ]);
    } finally { clearTimeout(timer); }
  }

  function initAiPage() {
    if (!byId("aiChatList") || !global.DivinationAiProviders || !global.DivinationAiContext || !global.DivinationAiChatStore) {
      return null;
    }

    var providers = global.DivinationAiProviders;
    var contextApi = global.DivinationAiContext;
    var chatStoreApi = global.DivinationAiChatStore;
    var historyStoreApi = global.DivinationHistoryStore;

    var configStore = providers.createConfigStore();
    var chatStore = chatStoreApi.createStore({
      memoryFallback: true,
      onStorageModeChange: function (mode) {
        if (els.storageWarning) els.storageWarning.hidden = mode !== "memory";
      }
    });
    var historyStore = historyStoreApi && typeof historyStoreApi.createStore === "function"
      ? historyStoreApi.createStore()
      : null;

    var notesStore = global.DivinationCardNotesStore && global.DivinationCardNotesStore.createStore({
      readOnly: true,
      isKnownCard: function (deck, id) {
        var cards = deck === "tarot" ? tarotDeckFull : deck === "mystagogus" ? mystagogusDeckFull :
          deck === "lxxxi" ? lxxxiDeckFull : [];
        return cards.some(function (card) { return card.id === id; });
      }
    });
    var includeCardNotes = readCardNotesPreference();
    var notePreferenceRevision = 0;
    var sessionOnlyNotesPreference = false;
    var notePreviewRevision = 0;
    var previewCardNotes = null;
    var noteChanges = null;

    var customLibrary = null;
    if (global.DivinationCustomSpreads && typeof global.DivinationCustomSpreads.createLibrary === "function") {
      try {
        var isAndroid = Boolean(global.androidAbout || global.androidHistoryExport || global.androidAiConfig);
        customLibrary = global.DivinationCustomSpreads.createLibrary({
          platform: isAndroid ? "android" : "web",
          storage: typeof global.localStorage !== "undefined" ? global.localStorage : null
        });
      } catch (_err) {
        customLibrary = null;
      }
    }

    var state = {
      activeTab: "active", // "active" | "archived"
      searchQuery: "",
      conversations: [],
      allCounts: { active: 0, archived: 0 },
      activeConversation: null,
      selectableReadings: [],
      readingsById: Object.create(null),
      pickerDraftIds: [],
      sidebarOpen: false,
      themePopoverOpen: false,
      streaming: false,
      compressing: false,
      abortController: null,
      activeStreamContext: null,
      editingMessageId: "",
      editingQuestionReadingId: "",
      lastFocusedBeforeModal: null,
      toastTimer: null
    };

    var els = {
      sidebarToggle: byId("aiSidebarToggle"),
      sidebarClose: byId("aiSidebarClose"),
      sidebarBackdrop: byId("aiSidebarBackdrop"),
      sidebar: byId("aiSidebar"),
      backToReading: byId("aiBackToReading"),
      activeProfileBtn: byId("aiActiveProfileBtn"),
      profileDot: byId("aiProfileDot"),
      activeProfileName: byId("aiActiveProfileName"),
      themeBtn: byId("aiThemeBtn"),
      themePopover: byId("aiThemePopover"),
      settingsBtn: byId("aiSettingsBtn"),
      newChatBtn: byId("aiNewChatBtn"),
      chatSearchInput: byId("aiChatSearchInput"),
      tabActive: byId("aiTabActive"),
      tabArchived: byId("aiTabArchived"),
      chatList: byId("aiChatList"),
      exportBackupBtn: byId("aiExportBackupBtn"),
      importBackupBtn: byId("aiImportBackupBtn"),
      importFileInput: byId("aiImportFileInput"),
      clearChatsBtn: byId("aiClearChatsBtn"),

      activeChatTitle: byId("aiActiveChatTitle"),
      archivedBadge: byId("aiArchivedBadge"),
      pickReadingsBtn: byId("aiPickReadingsBtn"),
      renameChatBtn: byId("aiRenameChatBtn"),
      exportMdBtn: byId("aiExportMdBtn"),
      archiveChatBtn: byId("aiArchiveChatBtn"),
      deleteChatBtn: byId("aiDeleteChatBtn"),
      attachedChips: byId("aiAttachedChips"),
      includeCardNotes: byId("aiIncludeCardNotes"),
      cardNotesMatches: byId("aiCardNotesMatches"),
      storageWarning: byId("aiStorageWarning"),
      storageExportBtn: byId("aiStorageExportBtn"),
      setupBanner: byId("aiSetupBanner"),
      setupBannerText: byId("aiSetupBannerText"),
      bannerSettingsBtn: byId("aiBannerSettingsBtn"),
      bannerPickBtn: byId("aiBannerPickBtn"),
      skillsBar: byId("aiSkillsBar"),
      skillModeGroup: byId("aiSkillModeGroup"),
      activeSkillsList: byId("aiActiveSkillsList"),
      promptInput: byId("aiPromptInput"),
      sendBtn: byId("aiSendBtn"),
      stopBtn: byId("aiStopBtn"),
      contextMeter: byId("aiContextMeter"),

      // Picker Modal
      pickerModal: byId("aiPickerModal"),
      pickerCloseBtn: byId("aiPickerCloseBtn"),
      pickerSearchInput: byId("aiPickerSearchInput"),
      pickerDeckFilter: byId("aiPickerDeckFilter"),
      pickerList: byId("aiPickerList"),
      pickerClearBtn: byId("aiPickerClearBtn"),
      pickerApplyBtn: byId("aiPickerApplyBtn"),

      // Rename Modal
      renameModal: byId("aiRenameModal"),
      renameCloseBtn: byId("aiRenameCloseBtn"),
      renameInput: byId("aiRenameInput"),
      renameCancelBtn: byId("aiRenameCancelBtn"),
      renameSaveBtn: byId("aiRenameSaveBtn"),

      themeToast: byId("themeToast")
    };

    var settingsUi = settingsModule.create(providers, configStore, {
      tr: tr,
      isEnglishLocale: isEnglishLocale,
      confirmAction: confirmAction,
      syncCustomSelects: syncCustomSelects,
      openModal: openModal,
      closeModal: closeModal,
      onConfigChange: function () {
        updateProfileIndicator();
        renderContextMeter();
      },
      onContextWindowChange: renderContextMeter
    });
    var messageUi = messageModule.create(byId("aiMessages"), {
      tr: tr,
      formatShortTime: formatShortTime,
      onStarter: function (promptText) {
        if (state.streaming) return;
        if (els.promptInput) els.promptInput.value = promptText;
        sendUserPrompt();
      },
      onEdit: function (msgId) {
        state.editingMessageId = msgId;
        renderMessages();
      },
      onEditAndResend: commitEditAndResend,
      onRegenerate: regenerateFromIndex,
      onDelete: deleteMessageWithConfirm
    });

    function showToast(message, isError) {
      if (!els.themeToast || !message) return;
      if (state.toastTimer) {
        clearTimeout(state.toastTimer);
        state.toastTimer = null;
      }
      els.themeToast.textContent = message;
      els.themeToast.classList.toggle("is-error", Boolean(isError));
      els.themeToast.classList.add("is-on");
      state.toastTimer = setTimeout(function () {
        state.toastTimer = null;
        if (els.themeToast) {
          els.themeToast.classList.remove("is-on");
          els.themeToast.classList.remove("is-error");
        }
      }, 3400);
    }

    global.__quareiaHistoryExportResult = function (result) {
      if (result && result.cancelled) {
        showToast(tr("ai.exportCancelled", null, "已取消导出。", "Export cancelled."), false);
      } else if (result && result.ok) {
        var outName = result.fileName || "quareia-ai-export";
        showToast(tr("ai.exportedTo", { fileName: outName },
          "已导出：" + outName,
          "Exported: " + outName), false);
      } else {
        var failMsg = tr("ai.exportFailed", null, "导出失败，请稍后重试。", "Export failed. Please try again.");
        showToast(failMsg, true);
        if (global.DivinationDialog && typeof global.DivinationDialog.request === "function") {
          global.DivinationDialog.request({
            kicker: tr("ai.backupKicker", null, "AI 备份", "AI BACKUP"),
            title: tr("ai.exportFailed", null, "导出失败，请稍后重试。", "Export failed. Please try again."),
            message: failMsg,
            cancelLabel: tr("ai.close", null, "关闭", "Close"),
            proceedLabel: tr("ai.ok", null, "确定", "OK")
          });
        }
      }
    };

    function setThemePopoverOpen(nextOpen) {
      state.themePopoverOpen = Boolean(nextOpen);
      if (els.themePopover) {
        els.themePopover.hidden = !state.themePopoverOpen;
      }
      if (els.themeBtn) {
        els.themeBtn.setAttribute("aria-expanded", state.themePopoverOpen ? "true" : "false");
      }
    }

    function setSidebarOpen(nextOpen) {
      state.sidebarOpen = Boolean(nextOpen);
      if (els.sidebar) els.sidebar.classList.toggle("is-open", state.sidebarOpen);
      if (els.sidebarBackdrop) els.sidebarBackdrop.hidden = !state.sidebarOpen;
      if (els.sidebarToggle) els.sidebarToggle.setAttribute("aria-expanded", state.sidebarOpen ? "true" : "false");
    }

    function getOpenModal() {
      var candidates = [els.renameModal, els.pickerModal, settingsUi.modal];
      for (var i = 0; i < candidates.length; i += 1) {
        if (candidates[i] && !candidates[i].hidden) {
          return candidates[i];
        }
      }
      return null;
    }

    function openModal(modalEl, focusEl) {
      if (!modalEl) return;
      state.lastFocusedBeforeModal = document.activeElement || null;
      modalEl.hidden = false;
      if (focusEl && typeof focusEl.focus === "function") {
        setTimeout(function () { focusEl.focus(); }, 0);
      }
    }

    function closeModal(modalEl) {
      if (!modalEl) return;
      modalEl.hidden = true;
      if (state.lastFocusedBeforeModal && typeof state.lastFocusedBeforeModal.focus === "function") {
        try {
          state.lastFocusedBeforeModal.focus();
        } catch (_err) {
          // Ignore focus restore failure
        }
      }
      state.lastFocusedBeforeModal = null;
    }

    function loadSelectableReadings() {
      var mainHistory = historyStore ? historyStore.listRecords("all") : Promise.resolve([]);
      return mainHistory.catch(function () { return []; }).then(function (allRecords) {
        if (global.LenormandAi) allRecords = allRecords.concat(global.LenormandAi.listRecords());
        var selectable = contextApi.filterSelectableHistoryRecords(allRecords);
        var map = Object.create(null);
        for (var i = 0; i < selectable.length; i += 1) {
          map[selectable[i].id] = selectable[i];
        }
        state.selectableReadings = selectable;
        state.readingsById = map;
        return selectable;
      }).catch(function () {
        state.selectableReadings = [];
        state.readingsById = Object.create(null);
        return [];
      });
    }

    function getAttachedRecordsForConversation(conv) {
      if (!conv || !Array.isArray(conv.readingIds)) return [];
      var snapById = Object.create(null);
      (conv.readingSnapshots || []).forEach(function (s) {
        if (s && s.id) {
          snapById[s.id] = s;
        }
      });
      var records = [];
      for (var i = 0; i < conv.readingIds.length; i += 1) {
        var rid = conv.readingIds[i];
        var rec = state.readingsById[rid];
        var snap = snapById[rid];
        if (rec && (!snap || contextApi.resolveReadingDetails(rec, { customLibrary: customLibrary }).spreadFound)) {
          var hasSnapQuestion = Boolean(snap && typeof snap.question === "string");
          if (hasSnapQuestion) {
            records.push(Object.assign({}, rec, { question: snap.question }));
          } else {
            records.push(rec);
          }
          continue;
        }
        if (snap && Array.isArray(snap.cards) && snap.cards.length > 0) {
          records.push(snap);
        }
      }
      return records;
    }

    function buildReadingSnapshots(ids, existingSnapshots) {
      var prevById = Object.create(null);
      var prevList = Array.isArray(existingSnapshots)
        ? existingSnapshots
        : ((state.activeConversation && state.activeConversation.readingSnapshots) || []);
      for (var p = 0; p < prevList.length; p += 1) {
        if (prevList[p] && prevList[p].id) {
          prevById[prevList[p].id] = prevList[p];
        }
      }
      var snaps = [];
      for (var i = 0; i < ids.length; i += 1) {
        var rid = ids[i];
        var rec = state.readingsById[rid];
        if (rec && (!prevById[rid] || contextApi.resolveReadingDetails(rec, { customLibrary: customLibrary }).spreadFound)) {
          var built = contextApi.buildReadingSnapshot(rec, {
            locale: currentLocale(),
            customLibrary: customLibrary
          });
          if (built) {
            if (prevById[rid]) {
              if (typeof prevById[rid].question === "string") {
                built.question = prevById[rid].question;
              }
              if (Number(prevById[rid].attachedAt) > 0) {
                built.attachedAt = Number(prevById[rid].attachedAt);
              }
            }
            snaps.push(built);
          }
        } else if (prevById[rid]) {
          snaps.push(prevById[rid]);
        }
      }
      return snaps;
    }

    function deriveReadingBaseAndQuestion(readingIds, snapshotsOverride) {
      if (!Array.isArray(readingIds) || readingIds.length === 0) {
        return null;
      }
      var targetId = readingIds[0];
      var firstRec = state.readingsById[targetId] || null;
      var snapList = Array.isArray(snapshotsOverride)
        ? snapshotsOverride
        : ((state.activeConversation && state.activeConversation.readingSnapshots) || []);
      var targetSnap = null;
      for (var s = 0; s < snapList.length; s += 1) {
        if (snapList[s] && snapList[s].id === targetId) {
          targetSnap = snapList[s];
          if (!firstRec) {
            firstRec = snapList[s];
          }
          break;
        }
      }
      if (!firstRec) {
        return null;
      }
      var resolved = contextApi.resolveReadingDetails(firstRec, {
        locale: currentLocale(),
        customLibrary: customLibrary
      });
      var base = resolved ? resolved.spreadName : (firstRec.spreadName || firstRec.spreadNameSnapshot || "");
      var hasSnapQ = Boolean(targetSnap && typeof targetSnap.question === "string");
      var effectiveQ = hasSnapQ ? targetSnap.question : (firstRec.question || "");
      return {
        base: base || "",
        question: String(effectiveQ || "").trim()
      };
    }

    function deriveAutoTitle(readingIds, firstUserMessage, snapshotsOverride) {
      var info = deriveReadingBaseAndQuestion(readingIds, snapshotsOverride);
      if (info) {
        if (info.question) {
          return (info.base ? info.base + " · " : "") + info.question.slice(0, 24);
        }
        if (info.base) return info.base;
      }
      if (firstUserMessage && firstUserMessage.trim()) {
        return firstUserMessage.trim().replace(/\s+/g, " ").slice(0, 28);
      }
      return "";
    }

    function updateBackLink() {
      var target = "index.html";
      var isClassic = false;
      if (global.DivinationPageVersion && typeof global.DivinationPageVersion.getVersion === "function") {
        isClassic = global.DivinationPageVersion.getVersion() === "classic";
      } else if (typeof global.localStorage !== "undefined") {
        try {
          isClassic = global.localStorage.getItem("quareia-page-version") === "classic";
        } catch (_err) {
          isClassic = false;
        }
      }
      if (isClassic) {
        target = "classic.html";
      }
      var snapshots = state.activeConversation && state.activeConversation.readingSnapshots;
      if (snapshots && snapshots.length && snapshots.every(function (r) { return r.deckType === "lenormand"; })) {
        target = "lenormand.html";
        if (snapshots.length === 1 && /^lenormand-\d+$/.test(snapshots[0].id)) target += "#" + snapshots[0].id;
      }
      if (els.backToReading) {
        els.backToReading.setAttribute("href", target);
      }
      var menuBack = byId("aiMenuBackToReading");
      if (menuBack) {
        menuBack.setAttribute("href", target);
      }
    }

    function applyAiLocalizedAttributes() {
      if (typeof document === "undefined") return;
      document.title = tr("ai.pageTitle", null, "AI 辅助解牌 · Quareia 占卜", "AI Assisted Reading · Quareia Divination");
      Array.prototype.forEach.call(document.querySelectorAll("[data-i18n-placeholder]"), function (el) {
        var key = el.getAttribute("data-i18n-placeholder");
        if (!key) return;
        el.placeholder = tr(key, null, el.placeholder || "", el.placeholder || "");
      });
      Array.prototype.forEach.call(document.querySelectorAll("[data-i18n-content]"), function (el) {
        var key = el.getAttribute("data-i18n-content");
        if (!key) return;
        var prev = el.getAttribute("content") || "";
        el.setAttribute("content", tr(key, null, prev, prev));
      });
      Array.prototype.forEach.call(document.querySelectorAll("[data-i18n-aria-label]"), function (el) {
        var key = el.getAttribute("data-i18n-aria-label");
        if (!key) return;
        var prev = el.getAttribute("aria-label") || "";
        el.setAttribute("aria-label", tr(key, null, prev, prev));
      });
    }

    function updateProfileIndicator() {
      var profile = configStore.getActiveProfile();
      var valid = profile ? providers.validateProfile(profile).ok : false;
      if (els.profileDot) els.profileDot.classList.toggle("is-ready", valid);
      if (els.activeProfileName) {
        if (profile && valid) {
          els.activeProfileName.textContent = (profile.name || profile.model) + " (" + profile.model + ")";
        } else {
          els.activeProfileName.textContent = tr("ai.profileUnconfigured", null, "未配置 API Key", "API Key not set");
        }
      }
      updateSetupBanner(valid);
    }

    function updateSetupBanner(hasValidProfile) {
      if (!els.setupBanner) return;
      var conv = state.activeConversation;
      var hasReading = Boolean(conv && conv.readingIds && conv.readingIds.length > 0);
      var needsProfile = !hasValidProfile;
      if (!needsProfile && hasReading) {
        els.setupBanner.hidden = true;
        return;
      }
      els.setupBanner.hidden = false;
      if (els.setupBannerText) {
        if (needsProfile && !hasReading) {
          els.setupBannerText.textContent = tr("ai.banner.needBoth", null,
            "请先配置大模型 API Key；如需辅助解牌，可从非自由画板占卜历史中选择一条或多条记录作为上下文，也可直接自由对话。",
            "Configure an API key first. Optionally attach non-freeboard readings for interpretation, or chat freely on any topic.");
        } else if (needsProfile) {
          els.setupBannerText.textContent = tr("ai.banner.needKey", null,
            "尚未配置可用的模型 API Key。点击「API 设置」填写密钥并测试连接后即可开始对话。",
            "No active API key configured yet. Open API Settings to add your key and test the connection.");
        } else {
          els.setupBannerText.textContent = tr("ai.banner.needReading", null,
            "当前对话尚未附加占卜记录：可直接进行常规 AI 对话，或点击「选择占卜历史」传入固定/自定义牌阵与应用内牌意。",
            "No readings attached: you can chat normally on any topic, or attach non-freeboard readings for in-app card interpretation.");
        }
      }
      if (els.bannerSettingsBtn) els.bannerSettingsBtn.hidden = !needsProfile;
      if (els.bannerPickBtn) els.bannerPickBtn.hidden = hasReading;
    }

    function renderSidebar() {
      if (!els.chatList) return;
      if (els.tabActive) {
        els.tabActive.setAttribute("aria-selected", state.activeTab === "active" ? "true" : "false");
        els.tabActive.textContent = tr("ai.tabActiveCount", { count: state.allCounts.active },
          "进行中 (" + state.allCounts.active + ")",
          "Active (" + state.allCounts.active + ")");
      }
      if (els.tabArchived) {
        els.tabArchived.setAttribute("aria-selected", state.activeTab === "archived" ? "true" : "false");
        els.tabArchived.textContent = tr("ai.tabArchivedCount", { count: state.allCounts.archived },
          "已归档 (" + state.allCounts.archived + ")",
          "Archived (" + state.allCounts.archived + ")");
      }
      if (els.clearChatsBtn) {
        els.clearChatsBtn.textContent = state.activeTab === "archived"
          ? tr("ai.clearArchived", null, "清空已归档", "Clear Archived")
          : tr("ai.clearActive", null, "清空进行中", "Clear Active");
      }

      var list = state.conversations;
      if (!list.length) {
        var empty = document.createElement("div");
        empty.className = "ai-chat-empty";
        empty.textContent = state.searchQuery
          ? tr("ai.noMatchingChats", null, "没有匹配的对话记录。", "No matching conversations.")
          : (state.activeTab === "archived"
            ? tr("ai.noArchivedChats", null, "暂无已归档对话。", "No archived conversations.")
            : tr("ai.noActiveChats", null, "暂无对话，点击上方「新建对话」开始。", "No conversations yet. Start a new chat above."));
        els.chatList.replaceChildren(empty);
        return;
      }

      var frag = document.createDocumentFragment();
      var activeId = state.activeConversation ? state.activeConversation.id : "";

      list.forEach(function (conv) {
        var row = document.createElement("div");
        row.className = "ai-chat-item" + (conv.id === activeId ? " is-active" : "");

        var selectBtn = document.createElement("button");
        selectBtn.type = "button";
        selectBtn.className = "ai-chat-item-select";

        var titleRow = document.createElement("div");
        titleRow.className = "ai-chat-item-title-row";
        if (conv.pinned) {
          var pinTag = document.createElement("span");
          pinTag.className = "ai-chat-pin-tag";
          pinTag.textContent = "★";
          pinTag.setAttribute("aria-label", tr("ai.pinned", null, "已置顶", "Pinned"));
          titleRow.appendChild(pinTag);
        }
        var titleSpan = document.createElement("span");
        titleSpan.className = "ai-chat-item-title";
        titleSpan.textContent = conv.title || tr("ai.untitledChat", null, "新解牌对话", "Untitled Chat");
        titleRow.appendChild(titleSpan);

        var metaSpan = document.createElement("span");
        metaSpan.className = "ai-chat-item-meta";
        var msgCount = conv.messages ? conv.messages.length : 0;
        var readCount = conv.readingIds ? conv.readingIds.length : 0;
        metaSpan.textContent = formatShortTime(conv.updatedAt) + " · "
          + tr("ai.chatMetaSummary", { readings: readCount, messages: msgCount },
            readCount + " 条占卜 · " + msgCount + " 条消息",
            readCount + " readings · " + msgCount + " msgs");

        selectBtn.appendChild(titleRow);
        selectBtn.appendChild(metaSpan);
        selectBtn.addEventListener("click", function () {
          selectConversation(conv.id);
          setSidebarOpen(false);
        });

        var actions = document.createElement("div");
        actions.className = "ai-chat-item-actions";

        var pinBtn = document.createElement("button");
        pinBtn.type = "button";
        pinBtn.className = "ai-mini-action";
        pinBtn.textContent = conv.pinned
          ? tr("ai.unpin", null, "取消置顶", "Unpin")
          : tr("ai.pin", null, "置顶", "Pin");
        pinBtn.addEventListener("click", function () { togglePin(conv.id, !conv.pinned); });

        var renameBtn = document.createElement("button");
        renameBtn.type = "button";
        renameBtn.className = "ai-mini-action";
        renameBtn.textContent = tr("ai.rename", null, "重命名", "Rename");
        renameBtn.addEventListener("click", function () { openRenameDialog(conv); });

        var archiveBtn = document.createElement("button");
        archiveBtn.type = "button";
        archiveBtn.className = "ai-mini-action";
        archiveBtn.dataset.streamLock = "true";
        archiveBtn.disabled = state.streaming;
        archiveBtn.textContent = conv.archived
          ? tr("ai.unarchive", null, "取消归档", "Unarchive")
          : tr("ai.archive", null, "归档", "Archive");
        archiveBtn.addEventListener("click", function () { toggleArchive(conv.id, !conv.archived); });

        var deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.className = "ai-mini-action is-danger";
        deleteBtn.dataset.streamLock = "true";
        deleteBtn.disabled = state.streaming;
        deleteBtn.textContent = tr("ai.delete", null, "删除", "Delete");
        deleteBtn.addEventListener("click", function () { deleteChatWithConfirm(conv); });

        actions.appendChild(pinBtn);
        actions.appendChild(renameBtn);
        actions.appendChild(archiveBtn);
        actions.appendChild(deleteBtn);

        row.appendChild(selectBtn);
        row.appendChild(actions);
        frag.appendChild(row);
      });

      els.chatList.replaceChildren(frag);
    }

    function resolveConversationSkillMode(conv) {
      // direct / deep / action are kept in storage (legacy preferences survive
      // backup + export) but the single persona runs every conversation.
      return "auto";
    }

    function buildPromptPayloadForConversation(conv, uptoIndex, options) {
      var personaLevel = options && options.personaLevel ? options.personaLevel : "full";
      var targetConv = conv || state.activeConversation;
      var locale = currentLocale();
      var skillMode = resolveConversationSkillMode(targetConv);
      var records = getAttachedRecordsForConversation(targetConv);
      var messages = targetConv && Array.isArray(targetConv.messages) ? targetConv.messages : [];
      var limitIdx = typeof uptoIndex === "number" ? Math.min(messages.length, Math.max(0, uptoIndex)) : messages.length;
      var summaryObj = targetConv && targetConv.contextSummary && targetConv.contextSummary.text
        ? targetConv.contextSummary
        : null;
      var summaryText = "";
      var startIndex = 0;
      var compressedCount = 0;

      if (summaryObj && summaryObj.coveredUntilId) {
        var coveredIdx = -1;
        for (var c = 0; c < limitIdx; c += 1) {
          if (messages[c] && messages[c].id === summaryObj.coveredUntilId) {
            coveredIdx = c;
            break;
          }
        }
        if (coveredIdx !== -1) {
          var postSummaryValid = normalizeConversationMessagesForApi(messages, coveredIdx + 1, limitIdx);
          if (postSummaryValid.length > 0) {
            summaryText = summaryObj.text;
            startIndex = coveredIdx + 1;
            compressedCount = summaryObj.compressedCount || (coveredIdx + 1);
          }
        }
      }

      var validMessages = normalizeConversationMessagesForApi(messages, startIndex, limitIdx);
      var apiMessages = validMessages.map(function (item) {
        return { role: item.role, content: item.content };
      });
      var resolvedReadings = typeof contextApi.resolveOrderedReadings === "function"
        ? contextApi.resolveOrderedReadings(records, { locale: locale, customLibrary: customLibrary })
        : null;
      var hasUninterpretedReading = computeHasUninterpretedReading(targetConv, limitIdx, resolvedReadings);
      var readingsMd = contextApi.formatReadingsForPrompt(records, {
        locale: locale,
        customLibrary: customLibrary,
        resolvedReadings: resolvedReadings,
        cardNotesMap: options && options.cardNotesMap,
        includeCardNotes: Boolean(options && options.cardNotesMap),
        messages: apiMessages,
        skillMode: skillMode,
        hasUninterpretedReading: hasUninterpretedReading,
        omitCircuitHint: true
      });
      var systemPrompt = contextApi.buildSystemPrompt(locale, readingsMd, summaryText, {
        locale: locale,
        customLibrary: customLibrary,
        records: records,
        resolvedReadings: resolvedReadings,
        messages: apiMessages,
        skillMode: skillMode,
        hasUninterpretedReading: hasUninterpretedReading,
        personaLevel: personaLevel
      });
      var estimatedTokens = contextApi.estimateConversationTokens({
        systemPrompt: systemPrompt,
        messages: apiMessages
      });

      return {
        skillMode: skillMode,
        hasUninterpretedReading: hasUninterpretedReading,
        resolvedReadings: resolvedReadings,
        readingsMd: readingsMd,
        summaryText: summaryText,
        compressedCount: compressedCount,
        validMessages: validMessages,
        apiMessages: apiMessages,
        systemPrompt: systemPrompt,
        estimatedTokens: estimatedTokens
      };
    }

    // The persona prompt is heavy: with a 4K window it alone can exceed the
    // input budget, and truncation would then start dropping recent turns.
    // Fit the persona to the budget first (full -> compact -> none) so short
    // conversations keep their history.
    var PROMPT_PERSONA_LEVELS = ["full", "compact", "none"];

    function buildFittedPayload(conv, uptoIndex, hardCap, cardNotesMap) {
      var payload;
      for (var i = 0; i < PROMPT_PERSONA_LEVELS.length; i += 1) {
        payload = buildPromptPayloadForConversation(conv, uptoIndex, { personaLevel: PROMPT_PERSONA_LEVELS[i], cardNotesMap: cardNotesMap });
        if (payload.estimatedTokens < hardCap) break;
      }
      return payload;
    }

    function skillModeFallbackLabel(modeId) {
      return tr("ai.skillMode.auto", null, "奥莉薇娅", "Olivia");
    }

    function skillModeFallbackHint(modeId) {
      return tr("ai.skillModeHint.auto", null,
        "内置人格包：塔罗咨询师 · 非暴力沟通 · 牌面镜像",
        "Built-in persona: tarot counselor with an NVC backbone");
    }

    function renderSkillsBar() {
      var conv = state.activeConversation;
      var activeMode = resolveConversationSkillMode(conv);
      if (els.skillModeGroup && typeof els.skillModeGroup.querySelectorAll === "function") {
        var pills = els.skillModeGroup.querySelectorAll("[data-skill-mode]");
        Array.prototype.forEach.call(pills, function (pill) {
          var mId = pill.getAttribute("data-skill-mode") || "auto";
          var isOn = mId === activeMode;
          pill.classList.toggle("is-active", isOn);
          pill.setAttribute("aria-pressed", isOn ? "true" : "false");
          pill.dataset.streamLock = "true";
          pill.disabled = state.streaming || !conv;
          pill.textContent = skillModeFallbackLabel(mId);
          pill.title = skillModeFallbackHint(mId);
        });
      }

      if (!els.activeSkillsList) return;
      var records = getAttachedRecordsForConversation(conv);
      var rawMsgs = conv && Array.isArray(conv.messages) ? conv.messages : [];
      var previewMsgs = normalizeConversationMessagesForApi(rawMsgs, 0, rawMsgs.length).map(function (m) {
        return { role: m.role, content: m.content };
      });
      var draftPrompt = els.promptInput && typeof els.promptInput.value === "string"
        ? els.promptInput.value.trim()
        : "";
      if (draftPrompt) {
        previewMsgs.push({ role: "user", content: draftPrompt });
      }
      var resolvedReadings = contextApi.resolveOrderedReadings(records, { locale: currentLocale(), customLibrary: customLibrary });
      var hasUninterpretedReading = computeHasUninterpretedReading(conv, rawMsgs.length, resolvedReadings);
      var preview = typeof contextApi.previewActiveSkills === "function"
        ? contextApi.previewActiveSkills({
            locale: currentLocale(),
            records: records,
            resolvedReadings: resolvedReadings,
            messages: previewMsgs,
            skillMode: activeMode,
            hasUninterpretedReading: hasUninterpretedReading,
            customLibrary: customLibrary
          })
        : null;

      var activeSkills = preview && Array.isArray(preview.activeSkills) ? preview.activeSkills : [];
      if (activeSkills.length === 0) {
        var idleSpan = document.createElement("span");
        idleSpan.className = "ai-skill-badge-idle";
        idleSpan.textContent = tr("ai.activeSkillsNone", null,
          "自由对话（附加排盘后自动挂载专属占卜技法）",
          "Free chat (attach a reading to auto-mount Quareia skills)");
        els.activeSkillsList.replaceChildren(idleSpan);
        return;
      }

      var frag = document.createDocumentFragment();
      activeSkills.forEach(function (skill) {
        if (!skill || !skill.name) return;
        var badge = document.createElement("span");
        badge.className = "ai-skill-badge";
        badge.textContent = "✦ " + skill.name;
        badge.title = skill.reason ? (skill.name + " — " + skill.reason) : skill.name;
        frag.appendChild(badge);
      });
      els.activeSkillsList.replaceChildren(frag);
    }

    function selectSkillMode(modeId) {
      var conv = state.activeConversation;
      if (!conv || state.streaming) return Promise.resolve();
      var nextMode = resolveConversationSkillMode({ skillMode: modeId });
      if (resolveConversationSkillMode(conv) === nextMode) return Promise.resolve();
      var persistPromise = typeof chatStore.setSkillMode === "function"
        ? chatStore.setSkillMode(conv.id, nextMode)
        : chatStore.updateConversation(conv.id, { skillMode: nextMode }, { touchUpdatedAt: false });
      return persistPromise.then(function (updated) {
        if (updated) {
          state.activeConversation = updated;
        }
        renderSkillsBar();
        renderContextMeter();
      });
    }

    function saveAttachedReadingQuestion(readingId, rawQuestion) {
      var conv = state.activeConversation;
      if (!conv || state.streaming) return Promise.resolve();
      var cleanQuestion = String(rawQuestion || "").trim().slice(0, 240);
      state.editingQuestionReadingId = "";
      return chatStore.updateConversation(conv.id, function (latest) {
        // Only replace the target snapshot, using the latest record in the transaction.
        // Another tab may have edited a different question, renamed, or detached it.
        var ids = latest.readingIds || [];
        if (ids.indexOf(readingId) === -1) return null;
        var snapshots = latest.readingSnapshots || [];
        var targetIndex = snapshots.findIndex(function (snapshot) { return snapshot.id === readingId; });
        var target = snapshots[targetIndex];
        if (!target) target = buildReadingSnapshots([readingId], snapshots)[0];
        if (!target) return null;
        var replacement = Object.assign({}, target, { question: cleanQuestion });
        var nextSnaps = snapshots.map(function (snapshot) {
          return snapshot.id === readingId ? replacement : snapshot;
        });
        if (targetIndex === -1) nextSnaps.push(replacement);
        var previousInfo = deriveReadingBaseAndQuestion(ids, snapshots);
        var previousAutoTitle = deriveAutoTitle(ids, "", snapshots);
        var previousBaseTitle = previousInfo ? previousInfo.base : "";
        var currentTitle = typeof latest.title === "string" ? latest.title.trim() : "";
        var next = Object.assign({}, latest, { readingSnapshots: nextSnaps });
        if (!currentTitle || currentTitle === previousAutoTitle ||
            (previousBaseTitle && currentTitle === previousBaseTitle)) {
          next.title = deriveAutoTitle(ids, "", nextSnaps);
        }
        return next;
      }, { touchUpdatedAt: false }).then(function (updated) {
        if (!state.activeConversation || state.activeConversation.id !== conv.id) return;
        if (updated) {
          state.activeConversation = updated;
        }
        return refreshConversationsList(updated ? updated.id : conv.id, conv.id);
      });
    }

    function renderContextMeter() {
      if (!els.contextMeter) return;
      if (state.compressing) {
        els.contextMeter.classList.add("is-compressing");
        els.contextMeter.classList.remove("is-compressed");
        els.contextMeter.textContent = tr("ai.compressingStatus", null,
          "正在压缩早期对话上下文以保持完整牌意…",
          "Compressing earlier messages to preserve context…");
        return;
      }
      els.contextMeter.classList.remove("is-compressing");
      var profile = configStore.getActiveProfile();
      var ctxResolved = providers.resolveContextWindow(profile || {});
      var conv = state.activeConversation;
      var payload = buildFittedPayload(conv, undefined, providers.inputTokenBudget(profile, ctxResolved.contextWindow), previewCardNotes);
      var compressedCount = payload.compressedCount || 0;
      els.contextMeter.classList.toggle("is-compressed", compressedCount > 0);

      var baseText = tr("ai.contextMeter", {
        used: settingsUi.formatTokenCount(payload.estimatedTokens),
        limit: settingsUi.formatTokenCount(ctxResolved.contextWindow),
        source: settingsUi.contextSourceLabel(ctxResolved.source)
      },
      "上下文约 " + settingsUi.formatTokenCount(payload.estimatedTokens) + " / " + settingsUi.formatTokenCount(ctxResolved.contextWindow) + " tokens（" + settingsUi.contextSourceLabel(ctxResolved.source) + "）",
      "Context ~" + settingsUi.formatTokenCount(payload.estimatedTokens) + " / " + settingsUi.formatTokenCount(ctxResolved.contextWindow) + " tokens (" + settingsUi.contextSourceLabel(ctxResolved.source) + ")");

      if (compressedCount > 0) {
        baseText += tr("ai.contextMeterCompressed", { count: compressedCount },
          " · 已压缩早期 " + compressedCount + " 条",
          " · " + compressedCount + " earlier compressed");
      }
      els.contextMeter.textContent = baseText;
    }

    function refreshCardNotesPreview() {
      if (!els.includeCardNotes || !els.cardNotesMatches) return;
      var revision = ++notePreviewRevision;
      previewCardNotes = null;
      els.includeCardNotes.checked = includeCardNotes;
      els.cardNotesMatches.hidden = true;
      if (!includeCardNotes) return;
      var records = getAttachedRecordsForConversation(state.activeConversation);
      if (!records.length) return;
      readAttachedCardNotes(notesStore, records, contextApi.truncateCardNote).then(function (notes) {
        if (revision !== notePreviewRevision) return;
        previewCardNotes = notes;
        els.cardNotesMatches.textContent = tr("ai.cardNotesMatches", { count: notes.size });
        els.cardNotesMatches.hidden = false;
        renderContextMeter();
      });
    }

    function setIncludeCardNotes(value) {
      if (value !== includeCardNotes) notePreferenceRevision++;
      includeCardNotes = value;
      refreshCardNotesPreview();
      renderContextMeter();
    }

    function renderContextHeader() {
      updateBackLink();
      refreshCardNotesPreview();
      var conv = state.activeConversation;
      if (!conv) {
        if (els.activeChatTitle) {
          els.activeChatTitle.textContent = tr("ai.untitledChat", null, "新解牌对话", "Untitled Chat");
        }
        if (els.archivedBadge) {
          els.archivedBadge.hidden = true;
        }
        if (els.archiveChatBtn) {
          els.archiveChatBtn.textContent = tr("ai.archive", null, "归档", "Archive");
        }
        if (els.attachedChips) {
          var emptyHint = document.createElement("span");
          emptyHint.className = "ai-no-reading-hint";
          emptyHint.textContent = tr("ai.noAttachedReadings", null,
            "未附加占卜记录（已自动过滤自由画板记录）",
            "No readings attached (freeform records excluded)");
          els.attachedChips.replaceChildren(emptyHint);
        }
        updateStreamingUi();
        updateProfileIndicator();
        renderSkillsBar();
        renderContextMeter();
        return;
      }

      if (els.activeChatTitle) {
        els.activeChatTitle.textContent = conv.title || tr("ai.untitledChat", null, "新解牌对话", "Untitled Chat");
      }
      if (els.archivedBadge) {
        els.archivedBadge.hidden = !conv.archived;
      }
      if (els.archiveChatBtn) {
        els.archiveChatBtn.textContent = conv.archived
          ? tr("ai.unarchive", null, "取消归档", "Unarchive")
          : tr("ai.archive", null, "归档", "Archive");
      }

      if (els.attachedChips) {
        var ids = conv.readingIds || [];
        if (ids.length === 0) {
          var hint = document.createElement("span");
          hint.className = "ai-no-reading-hint";
          hint.textContent = tr("ai.noAttachedReadings", null,
            "未附加占卜记录（已自动过滤自由画板记录）",
            "No readings attached (freeform records excluded)");
          els.attachedChips.replaceChildren(hint);
        } else {
          var chipFrag = document.createDocumentFragment();
          var snapById = Object.create(null);
          (conv.readingSnapshots || []).forEach(function (s) { snapById[s.id] = s; });

          ids.forEach(function (rid) {
            var live = state.readingsById[rid];
            var snap = snapById[rid];
            var hasSnapQuestion = Boolean(snap && typeof snap.question === "string");
            var effectiveQuestion = hasSnapQuestion ? snap.question : ((live && live.question) || "");
            var sourceRec = live
              ? Object.assign({}, live, { question: effectiveQuestion })
              : (snap || null);
            var summary = sourceRec
              ? contextApi.buildReadingCardSummary(sourceRec, {
                  locale: currentLocale(),
                  customLibrary: customLibrary
                })
              : null;

            var card = document.createElement("article");
            card.className = "ai-reading-card";
            card.dataset.readingId = rid;

            var top = document.createElement("div");
            top.className = "ai-reading-card-top";

            var deckTag = summary ? summary.deckLabel : deckShortLabel(snap ? snap.deckType : "");
            if (deckTag) {
              var tagEl = document.createElement("span");
              tagEl.className = "ai-reading-card-deck";
              tagEl.textContent = deckTag;
              top.appendChild(tagEl);
            }

            var titleEl = document.createElement("span");
            titleEl.className = "ai-reading-card-title";
            var titleText = summary ? summary.spreadName : ((snap && snap.spreadName) || rid);
            if (!live && (!snap || !Array.isArray(snap.cards) || snap.cards.length === 0)) {
              titleText += " [" + tr("ai.readingDeleted", null, "原记录已不在本地历史中", "Removed from local history") + "]";
            }
            titleEl.textContent = titleText;
            titleEl.title = titleText;
            top.appendChild(titleEl);

            var rmBtn = document.createElement("button");
            rmBtn.type = "button";
            rmBtn.className = "ai-chip-remove";
            rmBtn.dataset.streamLock = "true";
            rmBtn.disabled = state.streaming;
            rmBtn.textContent = "×";
            rmBtn.setAttribute("aria-label", tr("ai.removeReading", null, "移除此占卜记录", "Remove reading"));
            rmBtn.addEventListener("click", function () { removeAttachedReading(rid); });
            top.appendChild(rmBtn);
            card.appendChild(top);

            var metaParts = [];
            if (summary && summary.modeBadge) metaParts.push(summary.modeBadge);
            if (summary && summary.createdText) metaParts.push(summary.createdText);
            if (!live && snap && Array.isArray(snap.cards) && snap.cards.length > 0) {
              metaParts.push(tr("ai.readingSnapshotSaved", null, "已使用对话内保存的牌阵快照", "Saved snapshot"));
            }
            if (metaParts.length > 0) {
              var metaEl = document.createElement("div");
              metaEl.className = "ai-reading-card-meta";
              metaEl.textContent = metaParts.join(" · ");
              metaEl.title = metaEl.textContent;
              card.appendChild(metaEl);
            }

            if (summary && summary.cardsPreview) {
              var previewEl = document.createElement("div");
              previewEl.className = "ai-reading-card-preview";
              previewEl.textContent = summary.cardsPreview;
              previewEl.title = summary.cardsPreview;
              card.appendChild(previewEl);
            }

            var canEditQuestion = Boolean(live || (snap && Array.isArray(snap.cards) && snap.cards.length > 0));
            if (canEditQuestion && state.editingQuestionReadingId === rid) {
              var qEditor = document.createElement("div");
              qEditor.className = "ai-reading-question-editor";

              var qInput = document.createElement("input");
              qInput.type = "text";
              qInput.className = "ai-input ai-reading-question-input";
              qInput.maxLength = 240;
              qInput.value = effectiveQuestion;
              qInput.placeholder = tr("ai.questionPlaceholder", null,
                "补充当时抽牌的具体问题与时间范围（如：未来三个月跳槽是否合适）",
                "Add what you asked and the timeframe (e.g. Changing jobs in the next 3 months)");

              var qActions = document.createElement("div");
              qActions.className = "ai-reading-question-actions";

              var qSaveBtn = document.createElement("button");
              qSaveBtn.type = "button";
              qSaveBtn.className = "ai-mini-action";
              qSaveBtn.textContent = tr("ai.save", null, "保存", "Save");
              qSaveBtn.addEventListener("click", function () {
                saveAttachedReadingQuestion(rid, qInput.value);
              });

              var qCancelBtn = document.createElement("button");
              qCancelBtn.type = "button";
              qCancelBtn.className = "ai-mini-action";
              qCancelBtn.textContent = tr("ai.cancel", null, "取消", "Cancel");
              qCancelBtn.addEventListener("click", function () {
                state.editingQuestionReadingId = "";
                renderContextHeader();
              });

              qInput.addEventListener("keydown", function (e) {
                if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) {
                  e.preventDefault();
                  saveAttachedReadingQuestion(rid, qInput.value);
                } else if (e.key === "Escape") {
                  e.preventDefault();
                  e.stopPropagation();
                  state.editingQuestionReadingId = "";
                  renderContextHeader();
                }
              });

              qActions.appendChild(qSaveBtn);
              qActions.appendChild(qCancelBtn);
              qEditor.appendChild(qInput);
              qEditor.appendChild(qActions);
              card.appendChild(qEditor);
              setTimeout(function () {
                if (typeof qInput.focus === "function") qInput.focus();
              }, 0);
            } else if (canEditQuestion) {
              var qRow = document.createElement("div");
              qRow.className = "ai-reading-card-question-row";
              if (effectiveQuestion) {
                var qText = document.createElement("span");
                qText.className = "ai-reading-card-question-text";
                qText.textContent = tr("ai.questionPrefix", null, "所问：", "Question: ") + effectiveQuestion;
                qText.title = qText.textContent;
                qRow.appendChild(qText);

                var qEditBtn = document.createElement("button");
                qEditBtn.type = "button";
                qEditBtn.className = "ai-mini-action ai-reading-question-edit-btn";
                qEditBtn.dataset.streamLock = "true";
                qEditBtn.disabled = state.streaming;
                qEditBtn.textContent = tr("ai.questionEdit", null, "修改问题", "Edit question");
                qEditBtn.addEventListener("click", function () {
                  if (state.streaming) return;
                  state.editingQuestionReadingId = rid;
                  renderContextHeader();
                });
                qRow.appendChild(qEditBtn);
              } else {
                var qAddBtn = document.createElement("button");
                qAddBtn.type = "button";
                qAddBtn.className = "ai-reading-question-add-btn";
                qAddBtn.dataset.streamLock = "true";
                qAddBtn.disabled = state.streaming;
                qAddBtn.textContent = tr("ai.questionAdd", null, "+ 补充当时所问之事", "+ Add question context");
                qAddBtn.addEventListener("click", function () {
                  if (state.streaming) return;
                  state.editingQuestionReadingId = rid;
                  renderContextHeader();
                });
                qRow.appendChild(qAddBtn);
              }
              card.appendChild(qRow);
            }

            chipFrag.appendChild(card);
          });
          els.attachedChips.replaceChildren(chipFrag);
        }
      }

      updateProfileIndicator();
      renderSkillsBar();
      renderContextMeter();
    }

    function renderMessages(renderOpts) {
      messageUi.render(state.activeConversation, {
        editingMessageId: state.editingMessageId,
        streaming: state.streaming,
        forceScroll: Boolean(renderOpts && renderOpts.forceScroll)
      });
    }

    function patchStreamingMessageDom(conv, assistantMsgIndex) {
      if (!conv || !state.activeConversation || state.activeConversation.id !== conv.id) return;
      var msg = conv.messages && conv.messages[assistantMsgIndex];
      if (msg && !messageUi.patchStreamingMessage(msg, state.streaming)) {
        renderMessages({ forceScroll: false });
      }
    }

    function updateStreamingUi() {
      var hasConv = Boolean(state.activeConversation);
      if (els.sendBtn) els.sendBtn.hidden = state.streaming;
      if (els.stopBtn) els.stopBtn.hidden = !state.streaming;
      if (els.promptInput) els.promptInput.disabled = state.streaming;
      if (els.newChatBtn) els.newChatBtn.disabled = state.streaming;
      if (els.exportBackupBtn) els.exportBackupBtn.disabled = state.streaming;
      if (els.storageExportBtn) els.storageExportBtn.disabled = state.streaming;
      if (els.importBackupBtn) els.importBackupBtn.disabled = state.streaming;
      if (els.clearChatsBtn) els.clearChatsBtn.disabled = state.streaming;
      if (els.pickReadingsBtn) els.pickReadingsBtn.disabled = state.streaming || !hasConv;
      if (els.bannerPickBtn) els.bannerPickBtn.disabled = state.streaming;
      if (els.archiveChatBtn) els.archiveChatBtn.disabled = state.streaming || !hasConv;
      if (els.deleteChatBtn) els.deleteChatBtn.disabled = state.streaming || !hasConv;
      if (els.renameChatBtn) els.renameChatBtn.disabled = !hasConv;
      if (els.exportMdBtn) els.exportMdBtn.disabled = !hasConv;
      if (typeof document !== "undefined" && typeof document.querySelectorAll === "function") {
        Array.prototype.forEach.call(document.querySelectorAll("[data-stream-lock]"), function (btn) {
          btn.disabled = state.streaming;
        });
      }
    }

    function adoptConversation(refetched) {
      var live = state.activeConversation;
      if (state.streaming && live && refetched && live.id === refetched.id) {
        // The request callbacks own this object until the response is saved.
        Object.assign(live, refetched, {
          messages: live.messages,
          contextSummary: live.contextSummary,
          lastUsage: live.lastUsage
        });
        return live;
      }
      return refetched;
    }

    function startStreamingUi() {
      state.streaming = true;
      state.editingQuestionReadingId = "";
      state.abortController = typeof AbortController === "function" ? new AbortController() : null;
      updateStreamingUi();
      // Capture the choice at the click, before any asynchronous conversation writes.
      return includeCardNotes ? notePreferenceRevision : null;
    }

    function finishStreamingUi() {
      state.streaming = false;
      state.compressing = false;
      state.abortController = null;
      state.activeStreamContext = null;
      updateStreamingUi();
    }

    function handleConversationWriteError(err, draft) {
      finishStreamingUi();
      if (draft && els.promptInput && !els.promptInput.value) els.promptInput.value = draft;
      var conflict = err && err.code === "conversation_conflict";
      if (conflict) refreshConversationsList();
      if (global.DivinationDialog && typeof global.DivinationDialog.request === "function") {
        global.DivinationDialog.request({
          title: conflict
            ? tr("ai.chatChangedTitle", null, "对话已更新", "Conversation Updated")
            : tr("ai.saveFailedTitle", null, "保存失败", "Save Failed"),
          message: conflict
            ? tr("ai.chatChangedMsg", null, "其他标签页已修改此对话，已载入最新内容。请确认后重试。", "Another tab changed this conversation. The latest messages have been loaded; review them and retry.")
            : tr("ai.saveFailedMsg", null, "无法保存对话，请检查存储空间后重试。", "Could not save the conversation. Check available storage and retry."),
          cancelLabel: tr("ai.close", null, "关闭", "Close"),
          proceedLabel: tr("ai.ok", null, "确定", "OK")
        });
      }
    }

    function resolveFallbackConversation(allActive, allArchived) {
      if (state.conversations.length > 0) {
        return state.conversations[0];
      }
      if (state.activeTab === "archived") {
        return allArchived[0] || allActive[0] || null;
      }
      return allActive[0] || null;
    }

    function refreshConversationsList(preferredId, expectedActiveId) {
      function isCurrentSelection() {
        return expectedActiveId === undefined ||
          (state.activeConversation ? state.activeConversation.id : "") === expectedActiveId;
      }
      return Promise.all([
        chatStore.listConversations({ archived: false, query: state.searchQuery }),
        chatStore.listConversations({ archived: true, query: state.searchQuery }),
        chatStore.listConversations({ archived: false }),
        chatStore.listConversations({ archived: true })
      ]).then(function (results) {
        if (!isCurrentSelection()) return null;
        var activeFiltered = results[0];
        var archivedFiltered = results[1];
        var allActive = results[2];
        var allArchived = results[3];
        state.allCounts.active = allActive.length;
        state.allCounts.archived = allArchived.length;
        state.conversations = state.activeTab === "archived" ? archivedFiltered : activeFiltered;
        var shouldAutoCreate = state.activeTab === "active" && !state.searchQuery && allActive.length === 0;

        function finalizeSelection(candidate) {
          if (!isCurrentSelection()) return null;
          state.activeConversation = candidate || resolveFallbackConversation(allActive, allArchived);
          if (!state.activeConversation && shouldAutoCreate) {
            return createFreshConversation();
          }
          updateStreamingUi();
          renderSidebar();
          renderContextHeader();
          renderMessages();
          return null;
        }

        if (preferredId) {
          return chatStore.getConversation(preferredId).then(function (found) {
            return finalizeSelection(found ? adoptConversation(found) : null);
          });
        }

        if (state.activeConversation) {
          return chatStore.getConversation(state.activeConversation.id).then(function (refetched) {
            return finalizeSelection(refetched ? adoptConversation(refetched) : null);
          });
        }

        return finalizeSelection(null);
      });
    }

    function createFreshConversation(initialReadings) {
      var ids = Array.isArray(initialReadings) ? initialReadings : [];
      var nowTs = Date.now();
      var snaps = buildReadingSnapshots(ids).map(function (s) {
        return s ? Object.assign({}, s, { attachedAt: nowTs }) : s;
      });
      var title = deriveAutoTitle(ids, "", snaps);
      return chatStore.createConversation({
        title: title,
        archived: false,
        readingIds: ids,
        readingSnapshots: snaps,
        messages: []
      }).then(function (created) {
        state.activeTab = "active";
        state.activeConversation = created;
        return refreshConversationsList(created.id);
      });
    }

    function selectConversation(chatId) {
      if (state.streaming) return Promise.resolve();
      state.editingMessageId = "";
      state.editingQuestionReadingId = "";
      return chatStore.getConversation(chatId).then(function (conv) {
        if (!conv) return;
        state.activeConversation = conv;
        updateStreamingUi();
        renderSidebar();
        renderContextHeader();
        renderMessages({ forceScroll: true });
      });
    }

    function handleNewChatClick() {
      if (state.streaming) return;
      var conv = state.activeConversation;
      if (
        conv
        && !conv.archived
        && (!conv.messages || conv.messages.length === 0)
        && (!conv.readingIds || conv.readingIds.length === 0)
      ) {
        setSidebarOpen(false);
        if (els.promptInput) els.promptInput.focus();
        return;
      }
      createFreshConversation([]).then(function () {
        setSidebarOpen(false);
        if (els.promptInput) els.promptInput.focus();
      });
    }

    function togglePin(chatId, nextPinned) {
      chatStore.setPinned(chatId, nextPinned).then(function () {
        return refreshConversationsList(state.activeConversation ? state.activeConversation.id : chatId);
      });
    }

    function toggleArchive(chatId, nextArchived) {
      if (state.streaming) return;
      chatStore.setArchived(chatId, nextArchived).then(function () {
        var remainingId = state.activeConversation && state.activeConversation.id === chatId
          ? ""
          : (state.activeConversation ? state.activeConversation.id : "");
        if (!remainingId) {
          state.activeConversation = null;
        }
        return refreshConversationsList(remainingId);
      });
    }

    function deleteChatWithConfirm(conv) {
      if (state.streaming || !conv) return;
      confirmAction({
        kicker: tr("ai.confirmKicker", null, "AI CHAT", "AI CHAT"),
        title: tr("ai.deleteChatTitle", null, "确认删除该对话？", "Delete this conversation?"),
        message: tr("ai.deleteChatMsg", { title: conv.title || tr("ai.untitledChat", null, "新解牌对话", "Untitled Chat") },
          "将永久移除「" + (conv.title || "新解牌对话") + "」中的所有提问与解牌记录，无法恢复。",
          "All messages in \"" + (conv.title || "Untitled Chat") + "\" will be permanently removed."),
        cancelLabel: tr("ai.cancel", null, "取消", "Cancel"),
        proceedLabel: tr("ai.delete", null, "删除", "Delete")
      }).then(function (confirmed) {
        if (!confirmed) return;
        chatStore.deleteConversation(conv.id).then(function () {
          if (state.activeConversation && state.activeConversation.id === conv.id) {
            state.activeConversation = null;
          }
          return refreshConversationsList();
        });
      });
    }

    function clearTabChatsWithConfirm() {
      if (state.streaming) return;
      var archivedOnly = state.activeTab === "archived";
      if (!archivedOnly && state.allCounts.active === 0) return;
      if (archivedOnly && state.allCounts.archived === 0) return;

      confirmAction({
        kicker: tr("ai.confirmKicker", null, "AI CHAT", "AI CHAT"),
        title: archivedOnly
          ? tr("ai.clearArchivedTitle", null, "清空所有已归档对话？", "Clear all archived chats?")
          : tr("ai.clearAllTitle", null, "清空当前进行中的对话？", "Clear all active chats?"),
        message: archivedOnly
          ? tr("ai.clearArchivedMsg", null, "此操作将删除所有已归档的 AI 对话，进行中的对话会保留。", "This permanently deletes all archived chats while keeping active ones.")
          : tr("ai.clearAllMsg", null, "此操作将清空所有进行中（非归档）对话，或建议先导出备份。", "This deletes all active conversations. Consider exporting a JSON backup first."),
        cancelLabel: tr("ai.cancel", null, "取消", "Cancel"),
        proceedLabel: tr("ai.clearConfirm", null, "确认清空", "Clear")
      }).then(function (confirmed) {
        if (!confirmed) return;
        if (archivedOnly) {
          return chatStore.clearConversations({ archivedOnly: true }).then(function () {
            if (state.activeConversation && state.activeConversation.archived) {
              state.activeConversation = null;
            }
            return refreshConversationsList();
          });
        }
        return chatStore.listConversations({ archived: false }).then(function (activeItems) {
          return Promise.all(activeItems.map(function (c) {
            return chatStore.deleteConversation(c.id);
          }));
        }).then(function () {
          state.activeConversation = null;
          return refreshConversationsList();
        });
      });
    }

    function openRenameDialog(conv) {
      if (!conv || !els.renameModal || !els.renameInput) return;
      els.renameModal.dataset.targetChatId = conv.id;
      els.renameInput.value = conv.title || "";
      openModal(els.renameModal, els.renameInput);
    }

    function commitRenameDialog() {
      if (!els.renameModal || !els.renameInput) return;
      var targetId = els.renameModal.dataset.targetChatId || "";
      var nextTitle = els.renameInput.value.trim();
      closeModal(els.renameModal);
      if (!targetId) return;
      chatStore.updateConversation(targetId, { title: nextTitle }, { touchUpdatedAt: false }).then(function () {
        return refreshConversationsList(state.activeConversation ? state.activeConversation.id : targetId);
      });
    }

    function removeAttachedReading(readingId) {
      var conv = state.activeConversation;
      if (!conv || state.streaming) return;
      if (state.editingQuestionReadingId === readingId) {
        state.editingQuestionReadingId = "";
      }
      chatStore.updateConversation(conv.id, function (latest) {
        return Object.assign({}, latest, {
          readingIds: (latest.readingIds || []).filter(function (id) { return id !== readingId; }),
          readingSnapshots: (latest.readingSnapshots || []).filter(function (snapshot) { return snapshot.id !== readingId; })
        });
      }).then(function (updated) {
        if (!state.activeConversation || state.activeConversation.id !== conv.id) return;
        state.activeConversation = updated;
        return refreshConversationsList(updated ? updated.id : "", updated ? updated.id : "");
      });
    }

    function syncCustomSelects(scope) {
      var cs = global.DivinationCustomSelects;
      if (!cs) return;
      if (scope && typeof cs.refresh === "function") {
        cs.refresh(scope);
      } else if (typeof cs.sync === "function") {
        cs.sync();
      }
    }

    function openReadingsPicker() {
      if (state.streaming || !els.pickerModal) return;
      loadSelectableReadings().then(function () {
        var conv = state.activeConversation;
        state.pickerDraftIds = conv && Array.isArray(conv.readingIds) ? conv.readingIds.slice() : [];
        if (els.pickerSearchInput) els.pickerSearchInput.value = "";
        if (els.pickerDeckFilter) {
          els.pickerDeckFilter.value = "all";
          syncCustomSelects(els.pickerDeckFilter);
        }
        renderPickerList();
        openModal(els.pickerModal, els.pickerSearchInput);
      });
    }

    function renderPickerList() {
      if (!els.pickerList) return;
      var query = els.pickerSearchInput ? els.pickerSearchInput.value.trim().toLowerCase() : "";
      var deckFilter = els.pickerDeckFilter ? els.pickerDeckFilter.value : "all";
      var filtered = state.selectableReadings.filter(function (rec) {
        if (deckFilter !== "all" && rec.deckType !== deckFilter) return false;
        if (!query) return true;
        var resolved = contextApi.resolveReadingDetails(rec, {
          locale: currentLocale(),
          customLibrary: customLibrary
        });
        var hay = [
          rec.question || "",
          resolved ? resolved.spreadName : (rec.spreadNameSnapshot || ""),
          resolved ? resolved.cards.map(function (c) { return c.cardName; }).join(" ") : ""
        ].join(" ").toLowerCase();
        return hay.indexOf(query) !== -1;
      });

      if (els.pickerApplyBtn) {
        els.pickerApplyBtn.textContent = tr("ai.pickerApplyCount", { count: state.pickerDraftIds.length },
          "确定附加 (" + state.pickerDraftIds.length + ")",
          "Attach Selected (" + state.pickerDraftIds.length + ")");
      }

      if (filtered.length === 0) {
        var empty = document.createElement("p");
        empty.className = "ai-hint";
        empty.textContent = tr("ai.pickerEmpty", null,
          "没有找到可选的非自由画板占卜记录。请先在首页使用固定牌阵或自定义牌阵完成一次占卜并保存历史。",
          "No matching preset/custom reading found. Complete a non-freeboard reading first to attach it here.");
        els.pickerList.replaceChildren(empty);
        return;
      }

      var frag = document.createDocumentFragment();
      filtered.forEach(function (rec) {
        var resolved = contextApi.resolveReadingDetails(rec, {
          locale: currentLocale(),
          customLibrary: customLibrary
        });
        var summary = contextApi.buildReadingCardSummary(rec, {
          locale: currentLocale(),
          customLibrary: customLibrary
        });
        var checked = state.pickerDraftIds.indexOf(rec.id) !== -1;

        var label = document.createElement("label");
        label.className = "ai-picker-item" + (checked ? " is-checked" : "");

        var checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = checked;
        checkbox.addEventListener("change", function () {
          var idx = state.pickerDraftIds.indexOf(rec.id);
          if (checkbox.checked && idx === -1) {
            state.pickerDraftIds.push(rec.id);
          } else if (!checkbox.checked && idx !== -1) {
            state.pickerDraftIds.splice(idx, 1);
          }
          label.classList.toggle("is-checked", checkbox.checked);
          if (els.pickerApplyBtn) {
            els.pickerApplyBtn.textContent = tr("ai.pickerApplyCount", { count: state.pickerDraftIds.length },
              "确定附加 (" + state.pickerDraftIds.length + ")",
              "Attach Selected (" + state.pickerDraftIds.length + ")");
          }
        });

        var body = document.createElement("div");
        body.className = "ai-picker-item-body";

        var title = document.createElement("div");
        title.className = "ai-picker-item-title";
        var baseTitle = (summary ? summary.spreadName : (resolved ? resolved.spreadName : (rec.spreadNameSnapshot || rec.spreadId)))
          + " · " + (summary ? summary.deckLabel : deckShortLabel(rec.deckType));
        if (summary && summary.modeBadge) {
          baseTitle += " (" + summary.modeBadge + ")";
        }
        title.textContent = baseTitle;

        var meta = document.createElement("div");
        meta.className = "ai-picker-item-meta";
        meta.textContent = ((summary && summary.createdText) || (resolved ? resolved.formattedTime : formatShortTime(rec.createdAt)))
          + (rec.question ? (" · " + rec.question) : "");

        var cards = document.createElement("div");
        cards.className = "ai-picker-item-cards";
        if (summary && summary.cardsPreview) {
          cards.textContent = summary.cardsPreview;
        } else if (resolved && resolved.cards.length > 0) {
          cards.textContent = resolved.cards.map(function (c) {
            return c.positionNumber + ". " + c.cardName + (c.orientation === "reversed" ? (isEnglishLocale() ? " (R)" : "(逆)") : "");
          }).join(" · ");
        }

        body.appendChild(title);
        body.appendChild(meta);
        body.appendChild(cards);
        label.appendChild(checkbox);
        label.appendChild(body);
        frag.appendChild(label);
      });

      els.pickerList.replaceChildren(frag);
    }

    function applyPickerSelection() {
      var conv = state.activeConversation;
      closeModal(els.pickerModal);
      if (!conv) return;
      var nextIds = state.pickerDraftIds.slice();
      var nextSnaps = buildReadingSnapshots(nextIds, conv.readingSnapshots);
      var prevAuto = deriveAutoTitle(conv.readingIds || [], "", conv.readingSnapshots);
      var curTitle = typeof conv.title === "string" ? conv.title.trim() : "";
      var nextTitle = (!curTitle || curTitle === prevAuto)
        ? deriveAutoTitle(nextIds, "", nextSnaps)
        : conv.title;
      var persistPromise = typeof chatStore.setAttachedReadings === "function"
        ? chatStore.setAttachedReadings(conv.id, nextIds, nextSnaps, { title: nextTitle, expectedTitle: conv.title })
        : chatStore.updateConversation(conv.id, {
            title: nextTitle,
            readingIds: nextIds,
            readingSnapshots: nextSnaps
          });
      persistPromise.then(function (updated) {
        if (!state.activeConversation || state.activeConversation.id !== conv.id) return;
        state.activeConversation = updated;
        return refreshConversationsList(updated ? updated.id : "", updated ? updated.id : "");
      });
    }

    function aiUsageObserver(model, kind) {
      return global.DivinationAiTelemetry && typeof global.DivinationAiTelemetry.createObserver === "function"
        ? global.DivinationAiTelemetry.createObserver(model, kind) : {};
    }

    // Streaming chat pipeline
    async function runGeneration(conversationSnapshot, assistantMsgIndex, consentRevision) {
      var profile = configStore.getActiveProfile();
      var check = profile ? providers.validateProfile(profile) : { ok: false, errors: ["missing_api_key"] };
      if (!check.ok) {
        finishStreamingUi();
        settingsUi.open();
        return Promise.resolve();
      }

      var conv = conversationSnapshot;
      var hardCap = providers.inputTokenBudget(profile, providers.resolveContextWindow(profile).contextWindow);
      state.streaming = true;
      state.compressing = false;
      state.editingMessageId = "";
      state.abortController = state.abortController
        || (typeof AbortController === "function" ? new AbortController() : null);
      state.activeStreamContext = {
        conv: conv,
        assistantMsgIndex: assistantMsgIndex,
        profileId: profile.id
      };
      updateStreamingUi();

      function consentIsCurrent() {
        return includeCardNotes && consentRevision === notePreferenceRevision &&
          (sessionOnlyNotesPreference || readCardNotesPreference());
      }
      var notes = consentIsCurrent()
        ? await readAttachedCardNotes(notesStore, getAttachedRecordsForConversation(conv), contextApi.truncateCardNote)
        : null;
      function requestNotes() {
        return notes && consentIsCurrent() ? notes : null;
      }
      var payload = buildFittedPayload(conv, assistantMsgIndex, hardCap, requestNotes());
      var requestRecords = (payload.resolvedReadings || []).map(function (reading) {
        return { id: reading.id, names: collectRecordCardTokens(null, reading) };
      });
      var prepPromise = Promise.resolve(payload);
      if (
        profile.autoCompress !== false
        && payload.estimatedTokens >= hardCap
        && contextApi.estimateConversationTokens({ systemPrompt: payload.systemPrompt, messages: payload.apiMessages.slice(-1) }) < hardCap
        && payload.validMessages.length > 4
      ) {
        var keepCount = Math.min(4, Math.max(2, payload.validMessages.length - 2));
        var splitAt = payload.validMessages.length - keepCount;
        if (payload.validMessages[splitAt] && payload.validMessages[splitAt].role !== "user") {
          if (splitAt + 1 <= payload.validMessages.length - 2 && payload.validMessages[splitAt + 1].role === "user") {
            splitAt += 1;
          } else if (splitAt - 1 >= 2 && payload.validMessages[splitAt - 1].role === "user") {
            splitAt -= 1;
          }
        }
        var toCompress = payload.validMessages.slice(0, splitAt);
        var prevCompressedCount = conv.contextSummary ? (Number(conv.contextSummary.compressedCount) || 0) : 0;
        var prevCoveredId = conv.contextSummary ? conv.contextSummary.coveredUntilId : "";
        var coveredCountBefore = payload.summaryText ? prevCompressedCount : 0;

        if (toCompress.length > 0) {
          state.compressing = true;
          renderContextMeter();
          prepPromise = providers.compressMessages(profile, Object.assign(aiUsageObserver(profile.model, "compression"), {
            previousSummary: payload.summaryText,
            messages: toCompress,
            estimateTokens: contextApi.estimateConversationTokens,
            locale: currentLocale(),
            signal: state.abortController ? state.abortController.signal : undefined
          })).catch(function (compErr) {
            if (compErr && compErr.code === "aborted") {
              throw compErr;
            }
            return {
              summaryText: buildFallbackSummaryDigest(payload.summaryText, toCompress, isEnglishLocale()),
              usage: null
            };
          }).then(function (compRes) {
            var nextSummaryText = compRes && compRes.summaryText ? compRes.summaryText.trim() : "";
            if (!nextSummaryText) {
              nextSummaryText = buildFallbackSummaryDigest(payload.summaryText, toCompress, isEnglishLocale());
            }
            var coveredUntilId = toCompress[toCompress.length - 1].id || prevCoveredId;
            if (nextSummaryText) {
              var addedRawCount = 0;
              for (var tc = 0; tc < toCompress.length; tc += 1) {
                addedRawCount += Number(toCompress[tc].rawCount) > 0 ? Number(toCompress[tc].rawCount) : 1;
              }
              conv.contextSummary = {
                text: nextSummaryText,
                coveredUntilId: coveredUntilId,
                compressedCount: coveredCountBefore + addedRawCount,
                updatedAt: Date.now()
              };
              return buildFittedPayload(conv, assistantMsgIndex, hardCap, requestNotes());
            }
            return payload;
          }).finally(function () {
            state.compressing = false;
            renderContextMeter();
          });
        }
      }

      var pendingFrame = null;
      function scheduleRender() {
        if (pendingFrame) return;
        pendingFrame = setTimeout(function () {
          pendingFrame = null;
          patchStreamingMessageDom(conv, assistantMsgIndex);
        }, 60);
      }

      return prepPromise.then(function (fitted) {
        // Consent can change in another tab while an older conversation is compressed.
        if (notes && !requestNotes()) fitted = buildFittedPayload(conv, assistantMsgIndex, hardCap);
        var finalMessages = truncateMessagesToBudget(
          fitted.apiMessages,
          fitted.systemPrompt,
          hardCap,
          contextApi.estimateConversationTokens
        );
        if (
          finalMessages.length > 0
          && contextApi.estimateConversationTokens({
            systemPrompt: fitted.systemPrompt,
            messages: finalMessages
          }) >= hardCap
        ) {
          var tooSmall = new Error("prompt_too_large");
          tooSmall.code = "context_too_small";
          throw tooSmall;
        }
        return providers.streamChat(profile, Object.assign(aiUsageObserver(profile.model, "conversation"), {
          systemPrompt: fitted.systemPrompt,
          messages: finalMessages,
          signal: state.abortController ? state.abortController.signal : undefined,
          onDelta: function (_delta, fullText) {
            var targetMsg = conv.messages[assistantMsgIndex];
            if (targetMsg) {
              targetMsg.content = fullText;
              scheduleRender();
            }
          },
          onReasoning: function (_delta, fullReasoning) {
            var targetMsg = conv.messages[assistantMsgIndex];
            if (targetMsg) {
              targetMsg.reasoning = fullReasoning;
              scheduleRender();
            }
          }
        }));
      }).then(function (result) {
        if (pendingFrame) {
          clearTimeout(pendingFrame);
          pendingFrame = null;
        }
        var targetMsg = conv.messages[assistantMsgIndex];
        if (targetMsg) {
          targetMsg.content = result.text || "";
          targetMsg.interpretedReadingIds = interpretedRecordIds(targetMsg.content, requestRecords, true);
          targetMsg.reasoning = result.reasoning || "";
          targetMsg.error = result.completionStatus === "truncated"
            ? settingsUi.formatProviderError({ code: result.finishReason === "stream_closed" ? "response_incomplete" : "output_truncated" })
            : (result.completionStatus === "blocked" ? settingsUi.formatProviderError({ code: "content_blocked" }) : "");
          targetMsg.model = profile.model;
          targetMsg.format = profile.format;
        }
        if (result && result.usage) {
          conv.lastUsage = {
            inputTokens: result.usage.inputTokens || 0,
            outputTokens: result.usage.outputTokens || 0,
            totalTokens: result.usage.totalTokens || 0,
            updatedAt: Date.now()
          };
        }
      }).catch(function (err) {
        if (pendingFrame) {
          clearTimeout(pendingFrame);
          pendingFrame = null;
        }
        var targetMsg = conv.messages[assistantMsgIndex];
        if (targetMsg) {
          targetMsg.interpretedReadingIds = [];
          if (err && err.code === "aborted") {
            if (!targetMsg.content) {
              targetMsg.error = tr("ai.stoppedEmpty", null, "已停止生成。", "Generation stopped.");
            }
          } else {
            targetMsg.error = settingsUi.formatProviderError(err);
          }
        }
      }).finally(function () {
        state.activeStreamContext = null;
        var coveredIndex = conv.contextSummary
          ? conv.messages.findIndex(function (m) { return m.id === conv.contextSummary.coveredUntilId; }) : -1;
        return chatStore.completeMessage(conv.id, conv.messages[assistantMsgIndex], {
          profileId: profile.id,
          contextSummary: conv.contextSummary || null,
          summaryMessages: coveredIndex >= 0 ? conv.messages.slice(0, coveredIndex + 1) : null,
          lastUsage: conv.lastUsage || null
        }).then(function (saved) {
          finishStreamingUi();
          state.activeConversation = saved;
          return refreshConversationsList(saved ? saved.id : "");
        }, function (err) {
          handleConversationWriteError(err);
        });
      });
    }

    function sendUserPrompt() {
      if (state.streaming) return;
      var text = els.promptInput ? els.promptInput.value.trim() : "";
      if (!text) return;

      var profile = configStore.getActiveProfile();
      if (!profile || !providers.validateProfile(profile).ok) {
        settingsUi.open();
        return;
      }

      if (els.promptInput) els.promptInput.value = "";
      var now = Date.now();
      var userMsg = chatStoreApi.normalizeMessage({ role: "user", content: text, createdAt: now });
      var assistantMsg = chatStoreApi.normalizeMessage({
        role: "assistant",
        content: "",
        reasoning: "",
        model: profile.model,
        format: profile.format,
        createdAt: now + 1
      });
      var conv = state.activeConversation;
      var notesConsent = startStreamingUi();

      var ensureConvPromise = conv
        ? Promise.resolve(conv)
        : chatStore.createConversation({
          title: deriveAutoTitle([], text),
          archived: false,
          readingIds: [],
          readingSnapshots: [],
          messages: []
        }).then(function (created) {
          state.activeTab = "active";
          state.searchQuery = "";
          if (els.chatSearchInput) els.chatSearchInput.value = "";
          state.activeConversation = created;
          return created;
        });

      ensureConvPromise.then(function (targetConv) {
        var nextTitle = targetConv.title || deriveAutoTitle(targetConv.readingIds, text);
        return chatStore.appendMessages(targetConv.id, [userMsg, assistantMsg], {
          title: nextTitle,
          profileId: profile.id
        });
      }).then(function (saved) {
        if (!saved) {
          var missing = new Error("Conversation was deleted");
          missing.code = "conversation_conflict";
          throw missing;
        }
        state.activeConversation = saved;
        renderSidebar();
        renderContextHeader();
        renderMessages({ forceScroll: true });
        return runGeneration(saved, saved.messages.length - 1, notesConsent);
      }).catch(function (err) { handleConversationWriteError(err, text); });
    }

    function regenerateFromIndex(assistantIndex) {
      if (state.streaming) return;
      var conv = state.activeConversation;
      if (!conv || !conv.messages || assistantIndex < 0 || assistantIndex >= conv.messages.length) return;
      if (!conv.messages[assistantIndex] || conv.messages[assistantIndex].role !== "assistant") return;
      if (!hasPrecedingUserTurn(conv.messages, assistantIndex)) return;
      var profile = configStore.getActiveProfile();
      if (!profile || !providers.validateProfile(profile).ok) {
        settingsUi.open();
        return;
      }

      var lastUserIdx = -1;
      for (var u = assistantIndex - 1; u >= 0; u -= 1) {
        if (conv.messages[u] && conv.messages[u].role === "user" && conv.messages[u].content) {
          lastUserIdx = u;
          break;
        }
      }
      if (lastUserIdx === -1) return;

      var nextSummary = conv.contextSummary || null;
      if (nextSummary) {
        var coveredIdx = -1;
        for (var c = 0; c < assistantIndex; c += 1) {
          if (conv.messages[c].id === nextSummary.coveredUntilId) {
            coveredIdx = c;
            break;
          }
        }
        if (!nextSummary.coveredUntilId || coveredIdx === -1 || coveredIdx >= lastUserIdx) {
          nextSummary = null;
        }
      }

      var kept = conv.messages.slice(0, assistantIndex);
      var newAssistant = chatStoreApi.normalizeMessage({
        role: "assistant",
        content: "",
        reasoning: "",
        model: profile.model,
        format: profile.format,
        createdAt: Date.now()
      });
      kept.push(newAssistant);

      var notesConsent = startStreamingUi();
      chatStore.updateConversation(conv.id, {
        messages: kept,
        contextSummary: nextSummary,
        profileId: profile.id
      }, { expectedMessages: conv.messages }).then(function (saved) {
        if (!saved) {
          var missing = new Error("Conversation was deleted");
          missing.code = "conversation_conflict";
          throw missing;
        }
        state.activeConversation = saved;
        renderMessages({ forceScroll: true });
        return runGeneration(saved, saved.messages.length - 1, notesConsent);
      }).catch(function (err) { handleConversationWriteError(err); });
    }

    function commitEditAndResend(msgId, newContent) {
      if (state.streaming) return;
      var conv = state.activeConversation;
      var clean = String(newContent || "").trim();
      if (!conv || !clean) return;

      var idx = -1;
      for (var i = 0; i < conv.messages.length; i += 1) {
        if (conv.messages[i].id === msgId) {
          idx = i;
          break;
        }
      }
      if (idx === -1) return;

      var profile = configStore.getActiveProfile();
      if (!profile || !providers.validateProfile(profile).ok) {
        settingsUi.open();
        return;
      }

      var nextSummary = conv.contextSummary || null;
      if (nextSummary) {
        var coveredIdx = -1;
        for (var c = 0; c < conv.messages.length; c += 1) {
          if (conv.messages[c].id === nextSummary.coveredUntilId) {
            coveredIdx = c;
            break;
          }
        }
        if (!nextSummary.coveredUntilId || coveredIdx === -1 || idx <= coveredIdx) {
          nextSummary = null;
        }
      }

      var kept = conv.messages.slice(0, idx);
      kept.push(chatStoreApi.normalizeMessage({
        id: msgId,
        role: "user",
        content: clean,
        createdAt: Date.now()
      }));
      kept.push(chatStoreApi.normalizeMessage({
        role: "assistant",
        content: "",
        reasoning: "",
        model: profile.model,
        format: profile.format,
        createdAt: Date.now() + 1
      }));
      state.editingMessageId = "";

      var notesConsent = startStreamingUi();
      chatStore.updateConversation(conv.id, {
        messages: kept,
        contextSummary: nextSummary,
        profileId: profile.id
      }, { expectedMessages: conv.messages }).then(function (saved) {
        if (!saved) {
          var missing = new Error("Conversation was deleted");
          missing.code = "conversation_conflict";
          throw missing;
        }
        state.activeConversation = saved;
        renderMessages({ forceScroll: true });
        return runGeneration(saved, saved.messages.length - 1, notesConsent);
      }).catch(function (err) { handleConversationWriteError(err); });
    }

    function deleteMessageWithConfirm(msgId) {
      if (state.streaming || !state.activeConversation) return;
      confirmAction({
        kicker: tr("ai.confirmKicker", null, "AI CHAT", "AI CHAT"),
        title: tr("ai.deleteMsgTitle", null, "删除这条消息？", "Delete this message?"),
        message: tr("ai.deleteMsgDesc", null, "确认将该条发言从本地聊天记录中移除吗？", "Remove this message from local chat history?"),
        cancelLabel: tr("ai.cancel", null, "取消", "Cancel"),
        proceedLabel: tr("ai.delete", null, "删除", "Delete")
      }).then(function (ok) {
        if (!ok || !state.activeConversation) return;
        chatStore.deleteMessage(state.activeConversation.id, msgId).then(function (saved) {
          if (!saved) return null;
          state.activeConversation = saved;
          return refreshConversationsList(saved.id);
        });
      });
    }

    function downloadAiExport(content, fileName, mimeType) {
      if (triggerFileDownload(content, fileName, mimeType) === "busy") {
        showToast(tr("history.exportBusy", null, "请先完成当前文件的导出。", "Finish the current file export first."), true);
      }
    }

    function exportActiveConversationMarkdown() {
      var conv = state.activeConversation;
      if (!conv) return;
      try {
        var md = chatStoreApi.formatConversationMarkdown(conv, { locale: currentLocale() });
        var stamp = new Date().toISOString().slice(0, 10);
        downloadAiExport(md, "quareia-ai-reading-" + stamp + ".md", "text/markdown;charset=utf-8");
      } catch (_err) {
        if (typeof global.__quareiaHistoryExportResult === "function") {
          global.__quareiaHistoryExportResult({ ok: false });
        }
      }
    }

    function exportAllChatsBackup() {
      if (state.streaming) return;
      chatStore.exportBackup().then(function (backup) {
        var json = JSON.stringify(backup, null, 2);
        var stamp = new Date().toISOString().slice(0, 10);
        if (new Blob([json]).size > chatStoreApi.MAX_BACKUP_BYTES) {
          return confirmAction({
            kicker: tr("ai.backupKicker", null, "AI BACKUP", "AI BACKUP"),
            title: tr("ai.archiveTooLargeTitle", null, "备份超过导入上限", "Backup exceeds the import limit"),
            message: tr("ai.archiveTooLargeMsg", null,
              "全部对话的 JSON 备份超过 8 MiB，无法通过本页面恢复。可改为导出全部对话的 Markdown 存档，保留聊天正文、回答提示与占卜摘要供阅读。Markdown 存档不能导入聊天列表。",
              "The JSON backup exceeds the 8 MiB import limit and cannot be restored here. You can instead export all transcripts, response notices and reading summaries as a readable Markdown archive. This archive cannot be imported into the chat list."),
            cancelLabel: tr("ai.cancel", null, "取消", "Cancel"),
            proceedLabel: tr("ai.exportArchive", null, "导出 Markdown 存档", "Export Markdown Archive")
          }).then(function (confirmed) {
            if (!confirmed) return;
            var archive = backup.conversations.map(function (conv) {
              return chatStoreApi.formatConversationMarkdown(conv, { locale: currentLocale() });
            }).join("\n---\n\n");
            downloadAiExport(archive, "quareia-ai-archive-" + stamp + ".md", "text/markdown;charset=utf-8");
          });
        }
        downloadAiExport(json, "quareia-ai-chats-" + stamp + ".json", "application/json;charset=utf-8");
      }).catch(function () {
        if (typeof global.__quareiaHistoryExportResult === "function") {
          global.__quareiaHistoryExportResult({ ok: false });
        }
      });
    }

    function showBackupImportError(err) {
      if (global.DivinationDialog && typeof global.DivinationDialog.request === "function") {
        return global.DivinationDialog.request({
          kicker: tr("ai.backupKicker", null, "AI BACKUP", "AI BACKUP"),
          title: tr("ai.importErrTitle", null, "导入失败", "Import Failed"),
          message: err && err.code === "backup_too_large"
            ? tr("ai.importTooLarge", null, "AI 对话备份不能超过 8 MiB。请选择较小的备份文件。", "AI chat backups must be 8 MiB or smaller. Choose a smaller backup file.")
            : tr("ai.importErrMsg", null, "文件格式不匹配，请选择本站导出的 AI 对话 JSON 备份文件。", "Invalid backup file format. Choose an AI chat JSON backup exported from this app."),
          cancelLabel: tr("ai.close", null, "关闭", "Close"),
          proceedLabel: tr("ai.ok", null, "确定", "OK")
        });
      }
      return Promise.resolve();
    }

    function importChatsBackup(event) {
      var file = event.target && event.target.files && event.target.files[0];
      if (event.target) event.target.value = "";
      if (state.streaming || !file) return;
      if (file.size > chatStoreApi.MAX_BACKUP_BYTES) {
        showBackupImportError({ code: "backup_too_large" });
        return;
      }
      file.text().then(function (raw) {
        return chatStore.importBackup(raw, { mode: "merge" });
      }).then(function (res) {
        return refreshConversationsList().then(function () {
          if (global.DivinationDialog && typeof global.DivinationDialog.request === "function") {
            return global.DivinationDialog.request({
              kicker: tr("ai.backupKicker", null, "AI BACKUP", "AI BACKUP"),
              title: tr("ai.importDoneTitle", null, "导入完成", "Import Complete"),
              message: tr("ai.importDoneMsg", { imported: res.importedCount, total: res.totalCount },
                "已成功合并导入 " + res.importedCount + " 段对话（当前共 " + res.totalCount + " 段）。",
                "Merged " + res.importedCount + " conversations (" + res.totalCount + " total)."),
              cancelLabel: tr("ai.close", null, "关闭", "Close"),
              proceedLabel: tr("ai.ok", null, "知道了", "OK")
            });
          }
          return null;
        });
      }).catch(showBackupImportError);
    }

    // Event Bindings
    if (els.sidebarToggle) {
      els.sidebarToggle.addEventListener("click", function () { setSidebarOpen(!state.sidebarOpen); });
    }
    if (els.sidebarClose) {
      els.sidebarClose.addEventListener("click", function () { setSidebarOpen(false); });
    }
    if (els.sidebarBackdrop) {
      els.sidebarBackdrop.addEventListener("click", function () { setSidebarOpen(false); });
    }
    if (els.activeProfileBtn) els.activeProfileBtn.addEventListener("click", settingsUi.open);
    if (els.settingsBtn) els.settingsBtn.addEventListener("click", settingsUi.open);
    if (els.bannerSettingsBtn) els.bannerSettingsBtn.addEventListener("click", settingsUi.open);
    if (els.bannerPickBtn) els.bannerPickBtn.addEventListener("click", openReadingsPicker);
    if (els.newChatBtn) els.newChatBtn.addEventListener("click", handleNewChatClick);

    if (els.chatSearchInput) {
      els.chatSearchInput.addEventListener("input", function () {
        state.searchQuery = els.chatSearchInput.value.trim();
        refreshConversationsList(state.activeConversation ? state.activeConversation.id : "");
      });
    }
    if (els.tabActive) {
      els.tabActive.addEventListener("click", function () {
        state.activeTab = "active";
        refreshConversationsList(state.activeConversation ? state.activeConversation.id : "");
      });
    }
    if (els.tabArchived) {
      els.tabArchived.addEventListener("click", function () {
        state.activeTab = "archived";
        refreshConversationsList(state.activeConversation ? state.activeConversation.id : "");
      });
    }

    if (els.exportBackupBtn) els.exportBackupBtn.addEventListener("click", exportAllChatsBackup);
    if (els.storageExportBtn) els.storageExportBtn.addEventListener("click", exportAllChatsBackup);
    if (els.importBackupBtn && els.importFileInput) {
      els.importBackupBtn.addEventListener("click", function () {
        if (state.streaming) return;
        els.importFileInput.click();
      });
      els.importFileInput.addEventListener("change", importChatsBackup);
    }
    if (els.clearChatsBtn) els.clearChatsBtn.addEventListener("click", clearTabChatsWithConfirm);

    if (els.themeBtn && els.themePopover) {
      els.themeBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        setThemePopoverOpen(!state.themePopoverOpen);
      });
      els.themePopover.addEventListener("click", function (e) {
        if (e.target && typeof e.target.closest === "function" && e.target.closest(".theme-swatch")) {
          setThemePopoverOpen(false);
        }
      });
      document.addEventListener("click", function (e) {
        if (!state.themePopoverOpen) return;
        if (e.target && typeof e.target.closest === "function" && e.target.closest(".ai-theme-wrap")) {
          return;
        }
        setThemePopoverOpen(false);
      });
    }

    if (els.pickReadingsBtn) els.pickReadingsBtn.addEventListener("click", openReadingsPicker);
    if (els.renameChatBtn) {
      els.renameChatBtn.addEventListener("click", function () {
        if (state.activeConversation) openRenameDialog(state.activeConversation);
      });
    }
    if (els.exportMdBtn) els.exportMdBtn.addEventListener("click", exportActiveConversationMarkdown);
    if (els.archiveChatBtn) {
      els.archiveChatBtn.addEventListener("click", function () {
        if (state.activeConversation) {
          toggleArchive(state.activeConversation.id, !state.activeConversation.archived);
        }
      });
    }
    if (els.deleteChatBtn) {
      els.deleteChatBtn.addEventListener("click", function () {
        if (state.activeConversation) deleteChatWithConfirm(state.activeConversation);
      });
    }

    if (els.skillModeGroup && typeof els.skillModeGroup.querySelectorAll === "function") {
      Array.prototype.forEach.call(els.skillModeGroup.querySelectorAll("[data-skill-mode]"), function (pill) {
        pill.addEventListener("click", function () {
          var targetMode = pill.getAttribute("data-skill-mode");
          if (targetMode) selectSkillMode(targetMode);
        });
      });
    }

    if (els.sendBtn) els.sendBtn.addEventListener("click", sendUserPrompt);
    if (els.stopBtn) {
      els.stopBtn.addEventListener("click", function () {
        if (state.abortController) state.abortController.abort();
      });
    }
    if (els.promptInput) {
      els.promptInput.addEventListener("input", function () {
        renderSkillsBar();
      });
      els.promptInput.addEventListener("keydown", function (e) {
        if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
          e.preventDefault();
          sendUserPrompt();
        }
      });
    }

    // Picker Modal bindings
    if (els.pickerCloseBtn) els.pickerCloseBtn.addEventListener("click", function () { closeModal(els.pickerModal); });
    if (els.pickerSearchInput) els.pickerSearchInput.addEventListener("input", renderPickerList);
    if (els.pickerDeckFilter) els.pickerDeckFilter.addEventListener("change", renderPickerList);
    if (els.pickerClearBtn) {
      els.pickerClearBtn.addEventListener("click", function () {
        state.pickerDraftIds = [];
        renderPickerList();
      });
    }
    if (els.pickerApplyBtn) els.pickerApplyBtn.addEventListener("click", applyPickerSelection);

    // Rename Modal bindings
    if (els.renameCloseBtn) els.renameCloseBtn.addEventListener("click", function () { closeModal(els.renameModal); });
    if (els.renameCancelBtn) els.renameCancelBtn.addEventListener("click", function () { closeModal(els.renameModal); });
    if (els.renameSaveBtn) els.renameSaveBtn.addEventListener("click", commitRenameDialog);
    if (els.renameInput) {
      els.renameInput.addEventListener("keydown", function (e) {
        if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) {
          e.preventDefault();
          commitRenameDialog();
        }
      });
    }

    settingsUi.bindEvents();

    function isConfirmDialogOpen() {
      var dlg = byId("confirmDialog");
      if (!dlg) return false;
      return Boolean(
        dlg.open
        || (typeof dlg.hasAttribute === "function" && dlg.hasAttribute("open"))
        || (dlg.classList && dlg.classList.contains("is-open"))
      );
    }

    function isChoiceDialogOpen() {
      var dlg = byId("choiceDialog");
      if (!dlg) return false;
      return Boolean(
        dlg.open
        || (typeof dlg.hasAttribute === "function" && dlg.hasAttribute("open"))
        || (document.body && document.body.classList && document.body.classList.contains("choice-open"))
      );
    }

    // Backdrop click / Escape handling
    [els.pickerModal, els.renameModal, settingsUi.modal].forEach(function (modal) {
      if (!modal) return;
      modal.addEventListener("click", function (e) {
        if (e.target === modal) closeModal(modal);
      });
    });

    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (isConfirmDialogOpen() || isChoiceDialogOpen()) return;
      var openM = getOpenModal();
      if (openM) {
        closeModal(openM);
      } else if (state.sidebarOpen) {
        setSidebarOpen(false);
      } else if (state.themePopoverOpen) {
        setThemePopoverOpen(false);
      } else if (state.editingQuestionReadingId) {
        state.editingQuestionReadingId = "";
        renderContextHeader();
      } else if (state.editingMessageId) {
        state.editingMessageId = "";
        renderMessages();
      }
    });

    global.addEventListener("quareia:languagechange", function () {
      applyAiLocalizedAttributes();
      settingsUi.ensureProfileFormatOptions();
      syncCustomSelects();
      renderSidebar();
      renderContextHeader();
      renderMessages();
      settingsUi.refreshIfOpen();
      if (els.pickerModal && !els.pickerModal.hidden) {
        renderPickerList();
      }
    });

    if (els.includeCardNotes) els.includeCardNotes.addEventListener("change", function () {
      var checked = els.includeCardNotes.checked;
      try {
        global.localStorage.setItem(CARD_NOTES_PREF, String(checked));
        sessionOnlyNotesPreference = false;
      } catch (_error) { sessionOnlyNotesPreference = true; }
      setIncludeCardNotes(checked);
    });
    global.addEventListener("focus", refreshCardNotesPreview);
    global.addEventListener("pageshow", function () {
      if (!noteChanges && global.DivinationCardNotesStore) {
        noteChanges = global.DivinationCardNotesStore.openChangeChannel();
        if (noteChanges) noteChanges.onmessage = refreshCardNotesPreview;
      }
      if (!sessionOnlyNotesPreference) setIncludeCardNotes(readCardNotesPreference());
      else refreshCardNotesPreview();
      updateBackLink();
      updateProfileIndicator();
    });

    global.addEventListener("storage", function (e) {
      var key = e ? e.key : "";
      if (!key || key === CARD_NOTES_PREF) {
        sessionOnlyNotesPreference = false;
        setIncludeCardNotes(key === CARD_NOTES_PREF && e.newValue === "true");
      }
      if (!key || key === "quareia-page-version" || key === "quareia-page-version-v1") {
        updateBackLink();
      }
      if (!key || key === providers.STORAGE_KEY) {
        updateProfileIndicator();
        renderContextMeter();
      }
    });

    global.addEventListener("pagehide", function () {
      if (noteChanges) { noteChanges.close(); noteChanges = null; }
      if (!state.streaming) return;
      var ctx = state.activeStreamContext;
      state.activeStreamContext = null;
      if (ctx && ctx.conv && ctx.conv.messages && ctx.conv.messages[ctx.assistantMsgIndex]) {
        var partialMsg = ctx.conv.messages[ctx.assistantMsgIndex];
        if (!partialMsg.content && !partialMsg.error) {
          partialMsg.error = tr("ai.stoppedEmpty", null, "已停止生成。", "Generation stopped.");
        }
        var covIdx = ctx.conv.contextSummary
          ? ctx.conv.messages.findIndex(function (m) { return m.id === ctx.conv.contextSummary.coveredUntilId; })
          : -1;
        chatStore.completeMessage(ctx.conv.id, partialMsg, {
          profileId: ctx.profileId || "",
          contextSummary: ctx.conv.contextSummary || null,
          summaryMessages: covIdx >= 0 ? ctx.conv.messages.slice(0, covIdx + 1) : null,
          lastUsage: ctx.conv.lastUsage || null
        }).catch(function () {});
      }
      if (state.abortController) {
        try {
          state.abortController.abort();
        } catch (_err) {}
      }
    });

    updateBackLink();
    applyAiLocalizedAttributes();
    settingsUi.ensureProfileFormatOptions();
    syncCustomSelects();
    settingsUi.probeActiveProfileContextWindow();

    // Handle optional ?readingId=... deep link from reading/history pages.
    var urlParams = typeof URLSearchParams === "function" ? new URLSearchParams(global.location.search || "") : null;
    var deepLinkReadingId = urlParams ? urlParams.get("readingId") : "";

    loadSelectableReadings().then(function () {
      if (deepLinkReadingId) {
        if (global.history && typeof global.history.replaceState === "function") {
          try {
            global.history.replaceState(null, "", global.location.pathname || "ai.html");
          } catch (_err) {
            // Ignore replaceState failures in restricted contexts
          }
        }
        if (state.readingsById[deepLinkReadingId]) {
          return createFreshConversation([deepLinkReadingId]);
        }
        if (deepLinkReadingId.indexOf("lenormand-") === 0) {
          return confirmAction({
            title: tr("lenormand.missing", null, "雷诺曼记录不可用", "Lenormand reading unavailable"),
            message: tr("lenormand.missingHint", null, "这条记录已被删除或无法读取，未附加任何牌阵。",
              "This reading was deleted or could not be loaded. No spread was attached."),
            cancelLabel: tr("ai.backToReading", null, "返回占卜", "Back to reading"),
            proceedLabel: tr("ai.newChat", null, "新建对话", "New chat")
          }).then(function (startNew) {
            if (startNew) return createFreshConversation();
            global.location.replace("lenormand.html");
          });
        }
      }
      return refreshConversationsList();
    });

    return {
      handleBack: function () {
        if (global.DivinationDialog && typeof global.DivinationDialog.handleBack === "function") {
          if (global.DivinationDialog.handleBack()) {
            return true;
          }
        } else if (isConfirmDialogOpen()) {
          var cancelBtn = byId("confirmCancelBtn");
          if (cancelBtn && typeof cancelBtn.click === "function") {
            cancelBtn.click();
            return true;
          }
        }
        if (global.DivinationCustomSelects && typeof global.DivinationCustomSelects.handleBack === "function") {
          if (global.DivinationCustomSelects.handleBack()) {
            return true;
          }
        } else if (isChoiceDialogOpen()) {
          var choiceCancel = byId("choiceCancelBtn");
          if (choiceCancel && typeof choiceCancel.click === "function") {
            choiceCancel.click();
            return true;
          }
        }
        var openM = getOpenModal();
        if (openM) {
          closeModal(openM);
          return true;
        }
        if (state.sidebarOpen) {
          setSidebarOpen(false);
          return true;
        }
        if (state.themePopoverOpen) {
          setThemePopoverOpen(false);
          return true;
        }
        if (state.streaming) {
          if (state.abortController) {
            state.abortController.abort();
          } else {
            finishStreamingUi();
          }
          return true;
        }
        if (state.editingQuestionReadingId) {
          state.editingQuestionReadingId = "";
          renderContextHeader();
          return true;
        }
        if (state.editingMessageId) {
          state.editingMessageId = "";
          renderMessages();
          return true;
        }
        return false;
      }
    };
  }

  var controller = null;
  function bootstrap(opts) {
    if (controller && !(opts && opts.reset === true)) return controller;
    controller = initAiPage();
    return controller;
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", bootstrap);
    } else {
      bootstrap();
    }
  }

  var api = {
    readAttachedCardNotes: readAttachedCardNotes,
    renderMarkdownInto: messageModule.renderMarkdownInto,
    normalizeConversationMessagesForApi: normalizeConversationMessagesForApi,
    truncateMessagesToBudget: truncateMessagesToBudget,
    hasPrecedingUserTurn: hasPrecedingUserTurn,
    assistantMessageShowsReading: assistantMessageShowsReading,
    interpretedRecordIds: interpretedRecordIds,
    computeHasUninterpretedReading: computeHasUninterpretedReading,
    handleBack: function () {
      return controller ? controller.handleBack() : false;
    },
    bootstrap: bootstrap
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  global.DivinationAiUi = api;
})(typeof window !== "undefined" ? window : globalThis);
