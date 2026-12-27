(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.DivinationHistoryUi = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var activeController = null;

  var detailUi = globalThis.DivinationHistoryDetailUi;
  var statsUi = globalThis.DivinationHistoryStatsUi;
  var fallbackStats = null;
  if (typeof require === "function") {
    detailUi = require("./history-detail-ui.js");
    statsUi = require("./history-stats-ui.js");
    fallbackStats = require("./history-stats.js");
  }
  var t = detailUi.t;

  function byId(id) {
    return document.getElementById(id);
  }

  function button(text, className) {
    var element = document.createElement("button");
    element.type = "button";
    element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function textElement(tagName, className, value) {
    var element = document.createElement(tagName);
    element.className = className;
    element.textContent = value;
    return element;
  }

  function createSerialTaskQueue() {
    var tail = Promise.resolve();
    return function enqueue(task) {
      var run = tail.then(task, task);
      tail = run.catch(function () {});
      return run;
    };
  }

  function init(options) {
    options = options || {};
    var store = options.store;
    var recordsApi = options.recordsApi || globalThis.DivinationHistoryRecords;
    var statsApi = options.statsApi || globalThis.DivinationHistoryStats || fallbackStats;
    var createSnapshot = options.createSnapshot;
    var resolveSpread = options.resolveSpread;
    var actualLayoutOpen = false;
    var available = false;
    var readingComplete = false;
    var storeReady = null;
    var enqueueSave = createSerialTaskQueue();
    var selectedRecordId = null;
    var selectedRecord = null;
    var restoreFocusTo = null;
    var allRecords = [];
    var selecting = false;
    var selectedIds = new Set();
    var questionRevision = 0;
    var tableRecord = null;
    var tableSave = null;
    var editingField = null;
    var cardFilter = null;
    var reviewFilter = "all";
    var reviewButtons = {};
    var resetFilters = button("", "btn-mini");
    var visibleRecords = [];
    var useSavedQuestion = false;
    var listRevision = 0;
    var activeTab = "list";
    var statsDeck = null;
    var statsDeckUserPicked = false;
    var statsPeriod = "all";
    var statsCategoryId = null;
    var statsExpanded = false;

    var elements = {
      question: byId("readingQuestion"),
      questionToggle: byId("readingQuestionToggle"),
      questionCaption: byId("readingQuestionCaption"),
      questionPanel: byId("readingQuestionPanel"),
      summary: byId("readingQuestionSummary"),
      tabs: byId("historyTabs"),
      tabList: byId("historyTabList"),
      tabStats: byId("historyTabStats"),
      toolbar: byId("historyToolbar"),
      listView: byId("historyListView"),
      statsView: byId("historyStatsView"),
      statsDecks: byId("historyStatsDecks"),
      statsPeriods: byId("historyStatsPeriods"),
      statsBody: byId("historyStatsBody"),
      search: byId("historySearch"),
      review: byId("historyReview"),
      resultCount: byId("historyResultCount"),
      cardFilter: byId("historyCardFilter"),
      readingStatus: byId("readingActionStatus"),
      clearReflection: byId("historyClearReflection"),
      select: byId("historySelectBtn"),
      exportSelected: byId("historyExportSelectedBtn"),
      markdown: byId("historyMarkdownBtn"),
      image: byId("historyImageBtn"),
      open: byId("historyOpenBtn"),
      saveStatus: byId("historySaveStatus"),
      dialog: byId("historyDialog"),
      close: byId("historyCloseBtn"),
      filter: byId("historyDeckFilter"),
      exportButton: byId("historyExportBtn"),
      importInput: byId("historyImportInput"),
      importLabel: byId("historyImportLabel"),
      actionStatus: byId("historyActionStatus"),
      list: byId("historyList"),
      empty: byId("historyEmpty"),
      detail: byId("historyDetail"),
      detailTitle: byId("historyDetailTitle"),
      detailBody: byId("historyDetailBody"),
      back: byId("historyBackBtn"),
      deleteButton: byId("historyDeleteBtn"),
      clear: byId("historyClearBtn")
    };

    var renderDetail = detailUi.createRenderer(elements.detailTitle, elements.detailBody, resolveSpread, function () {
      actualLayoutOpen = !actualLayoutOpen;
      return actualLayoutOpen;
    });
    var renderStatsBody = statsUi.createRenderer(elements.statsBody, statsApi, {
      selectCategory: function (categoryId) {
        statsCategoryId = statsCategoryId === categoryId ? null : categoryId;
        statsExpanded = false;
        renderStats();
      },
      toggleExpanded: function () {
        statsExpanded = !statsExpanded;
        renderStats();
      },
      viewCardRecords: function (entry, summary) {
        var previousDeck = cardFilter ? cardFilter.previousDeck : elements.filter.value;
        cardFilter = {
          deckType: entry.deckType, cardId: entry.cardId, entry: entry,
          period: summary.period, cutoffMs: summary.cutoffMs, previousDeck: previousDeck
        };
        setDeckFilter(entry.deckType);
        reviewFilter = "all";
        elements.search.value = "";
        renderList();
        elements.cardFilter.focus();
      }
    }, t, detailUi.localized);

    var noteEditors = {
      question: {
        text: byId("historyQuestionText"), edit: byId("historyEditQuestionBtn"),
        panel: byId("historyQuestionEditor"), input: byId("historyQuestionInput"),
        save: byId("historySaveQuestionBtn"), cancel: byId("historyCancelQuestionBtn"),
        addKey: "history.addQuestion", editKey: "history.editQuestion",
        savedKey: "history.questionSaved", failedKey: "history.questionFailed",
        update: function (id, value) { return store.updateQuestion(id, value); }
      },
      reflection: {
        text: byId("historyReflectionText"), edit: byId("historyEditReflection"),
        panel: byId("historyReflectionEditor"), input: byId("historyReflectionInput"),
        save: byId("historySaveReflection"), cancel: byId("historyCancelReflection"),
        addKey: "history.addReflection", editKey: "history.editReflection",
        savedKey: "history.reflectionSaved", failedKey: "history.reflectionFailed",
        update: function (id, value) { return store.updateReflection(id, value); }
      }
    };

    // The Android host opens the system save picker and calls this callback
    // only after it has written the selected content:// destination.
    function onHistoryExportResult(status, result) {
      if (result && result.cancelled) {
        setTranslatedStatus(status, "history.exportCancelled", null, false);
      } else if (result && result.ok) {
        setTranslatedStatus(status, "history.fileSaved", {
          fileName: result.fileName || "tarot-history.json"
        }, false);
      } else {
        setTranslatedStatus(status, "history.exportFailed", null, true);
      }
    }

    function setStatus(target, message, isError, renderMessage) {
      if (!target) return;
      target.textContent = message;
      target.classList.toggle("is-error", Boolean(isError));
      target._historyStatusRender = typeof renderMessage === "function" ? renderMessage : null;
    }

    function setTranslatedStatus(target, key, values, isError) {
      var renderMessage = function () {
        return t(key, values);
      };
      setStatus(target, renderMessage(), isError, renderMessage);
    }

    function refreshStatus(target) {
      if (!target || typeof target._historyStatusRender !== "function") return;
      target.textContent = target._historyStatusRender();
    }

    function setUnavailable() {
      available = false;
      if (elements.review) elements.review.hidden = true;
      if (elements.importLabel) {
        elements.importLabel.setAttribute("aria-disabled", "true");
        elements.importLabel.classList.add("is-disabled");
      }
      [elements.exportButton, elements.clear, elements.filter, elements.select, elements.search, elements.tabStats].forEach(function (element) {
        if (element) element.disabled = true;
      });
      if (readingComplete) {
        setTranslatedStatus(elements.saveStatus, "history.unavailableSave", null, true);
      } else {
        setStatus(elements.saveStatus, "", true);
      }
      setTranslatedStatus(elements.actionStatus, "history.unavailable", null, true);
    }

    function syncDialogViews() {
      var inDetail = Boolean(selectedRecordId);
      var inStats = !inDetail && activeTab === "stats" && Boolean(elements.statsView);
      if (elements.tabs) elements.tabs.hidden = inDetail;
      if (elements.toolbar) elements.toolbar.hidden = inDetail || inStats;
      elements.cardFilter.hidden = inDetail || inStats || !cardFilter;
      if (elements.listView) elements.listView.hidden = inDetail || inStats;
      if (elements.statsView) elements.statsView.hidden = !inStats;
      if (elements.tabList) {
        elements.tabList.classList.toggle("is-active", !inStats);
        elements.tabList.setAttribute("aria-selected", String(!inStats));
      }
      if (elements.tabStats) {
        elements.tabStats.classList.toggle("is-active", inStats);
        elements.tabStats.setAttribute("aria-selected", String(inStats));
      }
    }

    function showListView() {
      activeTab = "list";
      actualLayoutOpen = false;
      selectedRecordId = null;
      selectedRecord = null;
      if (elements.list) elements.list.hidden = false;
      if (elements.empty) elements.empty.hidden = true;
      if (elements.detail) elements.detail.hidden = true;
      if (elements.back) elements.back.hidden = true;
      if (elements.deleteButton) elements.deleteButton.hidden = true;
      syncDialogViews();
    }

    function preferredStatsDeck() {
      if (elements.filter && elements.filter.value) {
        return elements.filter.value;
      }
      return "all";
    }

    function renderStats() {
      if (!elements.statsBody || !statsApi) return;
      if (!statsDeck || !statsDeckUserPicked) {
        statsDeck = statsApi.pickDefaultDeck(allRecords, preferredStatsDeck());
      }
      statsUi.syncControls(elements.statsDecks, elements.statsPeriods, statsDeck, statsPeriod);
      syncDialogViews();

      var summary = statsApi.summarize(allRecords, {
        deckType: statsDeck,
        period: statsPeriod
      });
      if (statsCategoryId && !summary.categories.some(function (category) { return category.id === statsCategoryId; })) {
        statsCategoryId = null;
      }
      renderStatsBody(summary, statsCategoryId, statsExpanded);
    }

    function showStatsView() {
      activeTab = "stats";
      selecting = false;
      selectedIds.clear();
      actualLayoutOpen = false;
      selectedRecordId = null;
      selectedRecord = null;
      if (elements.detail) elements.detail.hidden = true;
      if (elements.back) elements.back.hidden = true;
      if (elements.deleteButton) elements.deleteButton.hidden = true;
      renderStats();
    }

    function updateSelectionActions() {
      elements.select.setAttribute("aria-pressed", String(selecting));
      elements.select.textContent = t(selecting ? "history.cancelSelection" : "history.selectReadings");
      elements.select.disabled = !allRecords.length;
      elements.exportSelected.hidden = !selecting;
      elements.exportSelected.disabled = !selectedIds.size;
      elements.exportSelected.textContent = t("history.exportSelected", { count: selectedIds.size });
    }

    function matchesSearch(record, query) {
      if (!query) return true;
      function contains(value) {
        return value && value.toLocaleLowerCase().includes(query);
      }
      return contains(record.question) || contains(record.reflection) || contains(detailUi.displaySpreadName(record, resolveSpread)) ||
        contains(detailUi.displayDeckName(record)) || record.cards.some(function (card) {
          return detailUi.cardSearchNames(record, card).some(contains) ||
            contains(detailUi.displayPositionName(record, card, resolveSpread));
        });
    }

    function filterByReview(matches, canReset) {
      if (!elements.review) return matches;
      var done = matches.filter(function (record) { return record.reflection; }).length;
      var counts = { all: matches.length, pending: matches.length - done, done: done };
      elements.review.hidden = !allRecords.length || !available;
      Object.keys(reviewButtons).forEach(function (key) {
        var control = reviewButtons[key];
        control.textContent = t(control.dataset.label, { count: counts[key] });
        control.classList.toggle("is-active", key === reviewFilter);
        control.setAttribute("aria-pressed", String(key === reviewFilter));
      });
      resetFilters.hidden = !canReset && reviewFilter === "all";
      resetFilters.textContent = t("history.resetFilters");
      elements.resultCount.textContent = t("history.resultCount", { count: counts[reviewFilter] });
      if (reviewFilter === "all") return matches;
      return matches.filter(function (record) { return Boolean(record.reflection) === (reviewFilter === "done"); });
    }

    function renderList() {
      var deck = elements.filter.value;
      var query = elements.search.value.trim().toLocaleLowerCase();
      var matches = allRecords.filter(function (record) {
        return (!deck || deck === "all" || deck === record.deckType) &&
          (!cardFilter || statsApi.matchesCardFilter(record, cardFilter)) && matchesSearch(record, query);
      });
      if (cardFilter) {
        var entry = cardFilter.entry;
        var label = t("history.cardFilter", {
          card: detailUi.localized(entry.sourceCard, "name") || entry.fallbackName,
          deck: t("deck.name." + entry.deckType)
        });
        if (cardFilter.period !== "all") label += " · " + t("history.stats.period" + cardFilter.period);
        elements.cardFilter.textContent = label + " ×";
        elements.cardFilter.setAttribute("aria-label", t("history.clearCardFilter", { filter: label }));
      }
      var records = filterByReview(matches, query || cardFilter || (deck && deck !== "all"));
      visibleRecords = records;
      updateSelectionActions();
      showListView();
      elements.list.replaceChildren();
      elements.empty.hidden = records.length !== 0;
      var emptyKey = allRecords.length ? "history.noMatches" : "history.empty";
      if (matches.length && !records.length) {
        emptyKey = reviewFilter === "pending" ? "history.reviewComplete" : "history.noReflections";
      }
      elements.empty.textContent = t(emptyKey);
      records.forEach(function (record) {
        var item = document.createElement("li");
        item.className = "history-list-item";
        var openButton = selecting ? document.createElement("label") : button("", "history-record-open");
        openButton.className = "history-record-open";
        if (selecting) {
          openButton.classList.add("history-choice");
          var checkbox = document.createElement("input");
          checkbox.type = "checkbox";
          checkbox.checked = selectedIds.has(record.id);
          checkbox.addEventListener("change", function () {
            if (checkbox.checked) selectedIds.add(record.id);
            else selectedIds.delete(record.id);
            updateSelectionActions();
          });
          openButton.appendChild(checkbox);
        }

        var heading = document.createElement("span");
        heading.className = "history-record-title";
        heading.textContent = detailUi.displaySpreadName(record, resolveSpread);
        var meta = document.createElement("span");
        meta.className = "history-record-meta";
        meta.textContent = detailUi.formatTime(record.createdAt) + " · " +
          detailUi.displayDeckName(record) + " · " +
          t("history.cards", { count: record.cards.length });
        openButton.appendChild(heading);
        if (record.question) {
          openButton.appendChild(textElement("span", "history-question-preview", record.question));
        }
        if (record.reflection) {
          openButton.appendChild(textElement("span", "history-reflection-badge", t("history.hasReflection")));
        }
        openButton.appendChild(meta);
        if (!selecting) {
          openButton.addEventListener("click", function () {
            actualLayoutOpen = false;
            showDetail(record);
          });
        }
        item.appendChild(openButton);
        if (!selecting && reviewFilter === "pending") {
          item.classList.add("history-review-item");
          var write = button(t("history.addReflection"), "btn-mini");
          write.setAttribute("aria-label", write.textContent + " · " + heading.textContent + " · " + meta.textContent);
          write.addEventListener("click", function () {
            openButton.click();
            noteEditors.reflection.edit.click();
          });
          item.appendChild(write);
        }
        elements.list.appendChild(item);
      });
    }

    function renderNotes() {
      Object.keys(noteEditors).forEach(function (field) {
        var editor = noteEditors[field];
        var value = selectedRecord[field] || "";
        var editing = editingField === field;
        editor.text.textContent = value;
        editor.text.hidden = editing || !value;
        editor.edit.textContent = t(value ? editor.editKey : editor.addKey);
        editor.edit.hidden = editing;
        editor.edit.disabled = Boolean(editingField);
        editor.panel.hidden = !editing;
      });
      elements.clearReflection.hidden = editingField !== "reflection" || !selectedRecord.reflection;
      elements.markdown.disabled = Boolean(editingField);
      if (elements.image) elements.image.disabled = Boolean(editingField);
    }

    function finishNoteEdit(editor) {
      editingField = null;
      renderNotes();
      editor.edit.focus();
    }

    async function saveNote(field, value) {
      var editor = noteEditors[field];
      var id = selectedRecordId;
      if (!id || editor.save.disabled) return;
      editor.save.disabled = editor.cancel.disabled = editor.input.disabled = true;
      if (field === "reflection") elements.clearReflection.disabled = true;
      try {
        var updated = await editor.update(id, value);
        if (!updated) throw new Error("Reading no longer exists");
        if (tableRecord && tableRecord.id === id) tableRecord = updated;
        if (selectedRecordId !== id) return;
        selectedRecord = updated;
        finishNoteEdit(editor);
        var cleared = field === "reflection" && !updated.reflection;
        setTranslatedStatus(elements.actionStatus, cleared ? "history.reflectionCleared" : editor.savedKey, null, false);
      } catch (_error) {
        if (selectedRecordId === id) setTranslatedStatus(elements.actionStatus, editor.failedKey, null, true);
      } finally {
        editor.save.disabled = editor.cancel.disabled = editor.input.disabled = false;
        if (field === "reflection") elements.clearReflection.disabled = false;
      }
    }

    function showDetail(record) {
      if (selectedRecordId !== record.id) editingField = null;
      listRevision++;
      selectedRecordId = record.id;
      selectedRecord = record;
      renderNotes();
      syncDialogViews();
      elements.list.hidden = true;
      elements.empty.hidden = true;
      elements.detail.hidden = false;
      elements.back.hidden = false;
      elements.deleteButton.hidden = false;
      renderDetail(record, actualLayoutOpen);
      elements.back.focus();
    }

    async function refreshList() {
      var revision = ++listRevision;
      if (!available && !(await storeReady)) {
        elements.list.replaceChildren();
        elements.empty.hidden = false;
        return;
      }
      try {
        var records = await store.listRecords("all");
        if (revision !== listRevision) return;
        allRecords = records;
        var liveIds = new Set(records.map(function (record) { return record.id; }));
        selectedIds.forEach(function (id) { if (!liveIds.has(id)) selectedIds.delete(id); });
        if (activeTab === "stats" && !selectedRecordId) {
          renderStats();
        } else {
          renderList();
        }
      } catch (_error) {
        setUnavailable();
      }
    }

    function setDeckFilter(deck) {
      elements.filter.value = deck;
      if (globalThis.DivinationCustomSelects) globalThis.DivinationCustomSelects.sync();
    }

    function clearCardFilter() {
      if (cardFilter) setDeckFilter(cardFilter.previousDeck);
      cardFilter = null;
    }

    function openDialog() {
      clearCardFilter();
      restoreFocusTo = document.activeElement;
      selecting = false;
      selectedIds.clear();
      reviewFilter = "all";
      elements.search.value = "";
      statsDeck = null;
      statsDeckUserPicked = false;
      statsPeriod = "all";
      statsCategoryId = null;
      statsExpanded = false;
      showListView();
      setStatus(elements.actionStatus, "", false);
      if (typeof elements.dialog.showModal === "function") {
        elements.dialog.showModal();
      } else {
        elements.dialog.setAttribute("open", "");
      }
      refreshList();
      elements.close.focus();
    }

    function closeDialog() {
      if (typeof elements.dialog.close === "function") elements.dialog.close();
      else {
        elements.dialog.removeAttribute("open");
        if (restoreFocusTo && typeof restoreFocusTo.focus === "function") restoreFocusTo.focus();
      }
    }

    function handleBack() {
      if (!elements.dialog || !elements.dialog.open) return false;
      closeDialog();
      return true;
    }

    function setQuestionExpanded(expanded) {
      elements.questionToggle.setAttribute("aria-expanded", String(expanded));
      elements.questionPanel.inert = !expanded;
      if (expanded) elements.question.focus();
    }

    function renderQuestionSummary() {
      var summary = elements.question.value.trim();
      elements.summary.textContent = summary;
      elements.questionCaption.textContent = t(summary ? "history.question" : "history.addQuestion");
    }

    function resetQuestion(options) {
      tableRecord = null;
      useSavedQuestion = false;
      questionRevision++;
      tableSave = null;
      setStatus(elements.saveStatus, "", false);
      setStatus(elements.readingStatus, "", false);
      if (!options || !options.preserveQuestionDraft) clearQuestionDraft();
    }

    function clearQuestionDraft() {
      elements.question.value = "";
      renderQuestionSummary();
      setQuestionExpanded(false);
    }

    function saveRecord(record, saveOptions) {
      saveOptions = saveOptions || {};
      // Capture the question before queuing. A later save or reset may belong to a different reading.
      var revision = questionRevision;
      var draftQuestion = elements.question.value;
      tableRecord = record;
      useSavedQuestion = false;
      var isFreeBoard = saveOptions.kind === "freeform" || record && record.layoutMode === "freeform";
      var savingKey = isFreeBoard ? "history.savingFreeBoard" : "history.saving";
      var savedKey = isFreeBoard ? "history.savedFreeBoard" : "history.saved";
      var duplicateKey = isFreeBoard ? "history.duplicateFreeBoard" : "history.duplicate";
      var failedKey = "history.saveSnapshotError";
      setTranslatedStatus(elements.saveStatus, savingKey, null, false);
      setStatus(elements.readingStatus, "", false);
      tableSave = enqueueSave(async function () {
        var ready = available || await storeReady;
        if (!ready) {
          if (revision === questionRevision) setTranslatedStatus(elements.saveStatus, "history.saveUnavailable", null, true);
          return null;
        }
        try {
          var question = recordsApi.normalizeQuestion(draftQuestion);
          if (question) record.question = question;
          var result = await store.saveRecord(record);
          if (revision === questionRevision && tableRecord === record) {
            if (elements.question.value === draftQuestion) {
              clearQuestionDraft();
              useSavedQuestion = true;
            }
            tableRecord = result.record;
            setTranslatedStatus(elements.saveStatus, result.duplicate ? duplicateKey : savedKey, null, false);
          }
          if (elements.dialog.open && !selectedRecordId) await refreshList();
          return result;
        } catch (_error) {
          if (revision === questionRevision) setTranslatedStatus(elements.saveStatus, failedKey, null, true);
          return null;
        }
      });
      return tableSave;
    }

    async function openTableInAi() {
      var pending = tableSave;
      try {
        var result = await pending;
        if (pending !== tableSave || !readingComplete) return;
        var saved = result && result.record && await store.getRecord(result.record.id);
        if (pending !== tableSave || !readingComplete) return;
        if (saved && saved.layoutMode !== "freeform") {
          globalThis.location.assign("ai.html?readingId=" + encodeURIComponent(saved.id));
          return;
        }
      } catch (_error) {
        // Local history may have been cleared or become unavailable after the draw.
      }
      if (pending === tableSave) setTranslatedStatus(elements.readingStatus, "reading.aiUnavailable", null, true);
    }

    function saveCurrentReading() {
      if (!readingComplete) return;
      tableSave = null;
      var record;
      try {
        record = createSnapshot();
      } catch (_error) {
        setTranslatedStatus(elements.saveStatus, "history.saveSnapshotError", null, true);
        return;
      }
      return saveRecord(record, { kind: "preset" });
    }

    /* 自由画板没有预设牌位，用它的摆牌记录单独建一条 history 记录 */
    function saveFreeformReading(input) {
      var record;
      try {
        record = recordsApi.buildFreeformLayoutRecord(input);
      } catch (_error) {
        setTranslatedStatus(elements.saveStatus, "history.saveSnapshotError", null, true);
        return null;
      }
      return saveRecord(record, { kind: "freeform" });
    }

    async function deleteSelected() {
      if (!available || !selectedRecordId) return;
      if (!(await requestDeletion(t("history.deleteConfirm")))) return;
      try {
        await store.deleteRecord(selectedRecordId);
        setTranslatedStatus(elements.actionStatus, "history.deleted", null, false);
        await refreshList();
        elements.filter.focus();
      } catch (_error) {
        setTranslatedStatus(elements.actionStatus, "history.deleteFailed", null, true);
      }
    }

    async function clearAll() {
      if (!available) return;
      if (!(await requestDeletion(t("history.clearConfirm")))) return;
      try {
        await store.clearRecords();
        setTranslatedStatus(elements.actionStatus, "history.cleared", null, false);
        await refreshList();
        elements.clear.focus();
      } catch (_error) {
        setTranslatedStatus(elements.actionStatus, "history.clearFailed", null, true);
      }
    }

    function requestDeletion(message) {
      if (!globalThis.DivinationDialog) return Promise.resolve(false);
      return globalThis.DivinationDialog.request({
        kicker: t("history.confirmKicker"),
        title: t("history.confirmTitle"),
        message: message,
        cancelLabel: t("history.confirmCancel"),
        proceedLabel: t("history.confirmProceed")
      });
    }

    function downloadFile(content, fileName, mimeType, status) {
      status = status || elements.actionStatus;
      var nativeBridge = globalThis.androidHistoryExport;
      if (nativeBridge && typeof nativeBridge.save === "function") {
        setTranslatedStatus(status, "history.exportChoosing", { fileName: fileName }, false);
        if (!globalThis.DivinationNativeFileExport.save(content, fileName, function (result) {
          onHistoryExportResult(status, result);
        })) {
          setTranslatedStatus(status, "history.exportBusy", null, true);
        }
        return;
      }
      var blob = new Blob([content], { type: mimeType + ";charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 0);
      setTranslatedStatus(status, "history.fileDownloaded", { fileName: fileName }, false);
    }

    function openImage(record, freeCardWidth) {
      var model = detailUi.imageModel(record, resolveSpread);
      model.freeCardWidth = freeCardWidth;
      globalThis.DivinationReadingImageUi.open(model, record.createdAt);
    }

    function annotateTableSnapshot(record) {
      var question = recordsApi.normalizeQuestion(elements.question.value);
      var sameReading = tableRecord && tableRecord.deckType === record.deckType &&
        tableRecord.spreadId === record.spreadId && tableRecord.cards.length === record.cards.length &&
        tableRecord.cards.every(function (card, i) {
          var other = record.cards[i];
          return card.cardId === other.cardId && card.orientation === other.orientation &&
            card.slotIndex === other.slotIndex && card.layer === other.layer && card.drawOrder === other.drawOrder;
        });
      if (sameReading) {
        record.createdAt = tableRecord.createdAt;
        if (tableRecord.reflection) record.reflection = tableRecord.reflection;
        if (!question && useSavedQuestion) question = tableRecord.question;
      }
      if (question) record.question = question;
      else delete record.question;
      return record;
    }

    function exportTableImage(record, freeCardWidth) {
      openImage(annotateTableSnapshot(record), freeCardWidth);
    }

    function exportTableMarkdown(record, status) {
      exportMarkdown([annotateTableSnapshot(record)], status || elements.readingStatus);
    }

    function exportMarkdown(records, status) {
      if (!records.length) return;
      try {
        var content = detailUi.formatMarkdown(records, resolveSpread);
        var stamp = records.length === 1 ? records[0].createdAt : new Date().toISOString();
        var fileName = (records.length === 1 ? "reading-" : "readings-") +
          new Date(stamp).toISOString().replace(/[:.]/g, "-") + ".md";
        downloadFile(content, fileName, "text/markdown", status);
      } catch (_error) {
        setTranslatedStatus(status || elements.actionStatus, "history.exportFailed", null, true);
      }
    }

    async function exportAll() {
      if (!available) return;
      try {
        var records = await store.listRecords("all");
        var fileName = "tarot-history-" + new Date().toISOString().slice(0, 10) + ".json";
        downloadFile(recordsApi.serializeExport(records), fileName, "application/json");
      } catch (_error) {
        setTranslatedStatus(elements.actionStatus, "history.exportFailed", null, true);
      }
    }

    async function importFile(event) {
      var file = event.target.files && event.target.files[0];
      event.target.value = "";
      if (!available || !file) return;
      try {
        if (file.size > recordsApi.MAX_IMPORT_BYTES) throw new Error("too large");
        var envelope = recordsApi.parseImportJson(await file.text());
        var result = await store.importRecords(envelope.records);
        var renderMessage = function () {
          var message = t("history.imported", { count: result.importedCount });
          if (result.remappedCount) message += t("history.remapped", { count: result.remappedCount });
          return message;
        };
        setStatus(elements.actionStatus, renderMessage(), false, renderMessage);
        await refreshList();
      } catch (_error) {
        setTranslatedStatus(elements.actionStatus, "history.importFailed", null, true);
      }
    }

    function updateSaveAvailability(complete) {
      readingComplete = Boolean(complete);
      if (!readingComplete) setStatus(elements.saveStatus, "", false);
      else if (!available) setTranslatedStatus(elements.saveStatus, "history.unavailableSave", null, true);
    }

    function refreshLanguage() {
      renderQuestionSummary();
      refreshStatus(elements.saveStatus);
      refreshStatus(elements.actionStatus);
      refreshStatus(elements.readingStatus);
      if (selectedRecord) {
        showDetail(selectedRecord);
        return Promise.resolve();
      }
      if (activeTab === "stats" && elements.statsView) {
        renderStats();
        return Promise.resolve();
      }
      return refreshList();
    }

    async function canLeaveTable(hasCards, destination) {
      if (!hasCards && !elements.question.value.trim()) return true;
      var pending = tableSave;
      var saved = readingComplete && pending && await pending;
      if (pending !== tableSave) return false;
      if (saved && !elements.question.value.trim()) return true;
      return globalThis.DivinationDialog.request({
        kicker: t("confirm.kicker"), title: t(destination + ".open"), message: t(destination + ".leave"),
        cancelLabel: t("confirm.keep"), proceedLabel: t(destination + ".continue")
      });
    }

    elements.open.addEventListener("click", openDialog);
    elements.close.addEventListener("click", closeDialog);
    elements.dialog.addEventListener("keydown", function (event) {
      if (globalThis.DivinationCardNotes && globalThis.DivinationCardNotes.isOpen()) return;
      if (event.key === "Escape" && typeof elements.dialog.close !== "function") {
        event.preventDefault();
        closeDialog();
        return;
      }
      if (event.key !== "Tab" || typeof elements.dialog.showModal === "function") return;
      var focusable = Array.prototype.slice.call(elements.dialog.querySelectorAll(
        "button:not([disabled]), select:not([disabled]), textarea, input:not([tabindex='-1']), [href], [tabindex]:not([tabindex='-1'])"
      )).filter(function (element) { return element.getClientRects().length > 0; });
      if (focusable.length === 0) return;
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
    elements.dialog.addEventListener("close", function () {
      if (restoreFocusTo && typeof restoreFocusTo.focus === "function") restoreFocusTo.focus();
    });
    elements.questionToggle.addEventListener("click", function () {
      setQuestionExpanded(elements.questionToggle.getAttribute("aria-expanded") !== "true");
    });
    elements.question.addEventListener("input", function () {
      useSavedQuestion = false;
      renderQuestionSummary();
    });
    Object.keys(noteEditors).forEach(function (field) {
      var editor = noteEditors[field];
      editor.edit.addEventListener("click", function () {
        editingField = field;
        editor.input.value = selectedRecord[field] || "";
        renderNotes();
        editor.input.focus();
      });
      editor.cancel.addEventListener("click", function () { finishNoteEdit(editor); });
      editor.save.addEventListener("click", function () { saveNote(field, editor.input.value); });
    });
    elements.clearReflection.addEventListener("click", function () { saveNote("reflection", ""); });
    if (elements.tabList) {
      elements.tabList.addEventListener("click", function () {
        if (activeTab === "list") return;
        renderList();
      });
    }
    if (elements.tabStats) {
      elements.tabStats.addEventListener("click", function () {
        if (!available) return;
        showStatsView();
      });
    }
    if (elements.tabs) {
      elements.tabs.addEventListener("keydown", function (event) {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        if (!elements.tabList || !elements.tabStats || elements.tabStats.disabled) return;
        event.preventDefault();
        if (activeTab === "list") {
          showStatsView();
          elements.tabStats.focus();
        } else {
          renderList();
          elements.tabList.focus();
        }
      });
    }
    if (elements.statsDecks) {
      elements.statsDecks.addEventListener("click", function (event) {
        var btn = event.target && event.target.closest ? event.target.closest("[data-stats-deck]") : null;
        if (!btn) return;
        var nextDeck = btn.getAttribute("data-stats-deck");
        if (!nextDeck || nextDeck === statsDeck) return;
        clearCardFilter();
        statsDeck = nextDeck;
        statsDeckUserPicked = true;
        statsCategoryId = null;
        statsExpanded = false;
        renderStats();
      });
    }
    if (elements.statsPeriods) {
      elements.statsPeriods.addEventListener("click", function (event) {
        var btn = event.target && event.target.closest ? event.target.closest("[data-stats-period]") : null;
        if (!btn) return;
        var nextPeriod = btn.getAttribute("data-stats-period");
        if (!nextPeriod || nextPeriod === statsPeriod) return;
        statsPeriod = nextPeriod;
        statsExpanded = false;
        renderStats();
      });
    }
    elements.cardFilter.addEventListener("click", function () {
      clearCardFilter();
      renderList();
      (byId("historyDeckFilterTrigger") || elements.filter).focus();
    });
    elements.filter.addEventListener("change", function () {
      cardFilter = null;
      renderList();
    });
    elements.search.addEventListener("input", renderList);
    if (elements.review) {
      var labels = { all: "history.reviewAll", pending: "history.reviewPending", done: "history.reviewDone" };
      Object.keys(labels).forEach(function (key) {
        var control = button("", "history-stats-pill");
        control.dataset.review = key;
        control.dataset.label = labels[key];
        control.addEventListener("click", function () {
          reviewFilter = key;
          renderList();
        });
        reviewButtons[key] = elements.review.appendChild(control);
      });
      resetFilters.addEventListener("click", function () {
        cardFilter = null;
        setDeckFilter("all");
        elements.search.value = "";
        reviewFilter = "all";
        renderList();
        elements.search.focus();
      });
      elements.review.appendChild(resetFilters);
    }
    elements.select.addEventListener("click", function () {
      selecting = !selecting;
      selectedIds.clear();
      renderList();
    });
    elements.exportSelected.addEventListener("click", function () {
      exportMarkdown(allRecords.filter(function (record) { return selectedIds.has(record.id); }));
    });
    if (elements.image) elements.image.addEventListener("click", function () {
      if (selectedRecord) openImage(selectedRecord);
    });
    elements.markdown.addEventListener("click", function () {
      if (selectedRecord) exportMarkdown([selectedRecord]);
    });
    elements.back.addEventListener("click", function () {
      var id = selectedRecordId;
      var previous = visibleRecords.findIndex(function (record) { return record.id === id; });
      refreshList().then(function () {
        if (!elements.dialog.open || selectedRecordId || activeTab !== "list") return;
        var current = visibleRecords.findIndex(function (record) { return record.id === id; });
        var index = current < 0 ? Math.min(previous, visibleRecords.length - 1) : current;
        var item = elements.list.children[index];
        var target = item && item.querySelector(".history-record-open");
        (target || (elements.review && !elements.review.hidden && reviewButtons[reviewFilter]) || elements.search).focus();
      });
    });
    elements.deleteButton.addEventListener("click", deleteSelected);
    elements.clear.addEventListener("click", clearAll);
    elements.exportButton.addEventListener("click", exportAll);
    elements.importInput.addEventListener("change", importFile);
    elements.importLabel.addEventListener("keydown", function (event) {
      if (!available || (event.key !== "Enter" && event.key !== " ")) return;
      event.preventDefault();
      elements.importInput.click();
    });

    updateSaveAvailability(false);
    storeReady = Promise.resolve()
      .then(function () { return store.open(); })
      .then(function () {
        available = true;
        elements.importLabel.removeAttribute("aria-disabled");
        elements.importLabel.classList.remove("is-disabled");
        return true;
      })
      .catch(function () {
        setUnavailable();
        return false;
      });

    var controller = {
      resetQuestion: resetQuestion,
      canLeaveTable: canLeaveTable,
      updateSaveAvailability: updateSaveAvailability,
      saveCompletedReading: saveCurrentReading,
      openTableInAi: openTableInAi,
      exportTableMarkdown: exportTableMarkdown,
      exportTableImage: exportTableImage,
      saveFreeformReading: saveFreeformReading,
      saveRecord: saveRecord,
      refresh: refreshList,
      refreshLanguage: refreshLanguage,
      handleBack: handleBack
    };
    activeController = controller;
    return controller;
  }

  return {
    init: init,
    formatMarkdown: detailUi.formatMarkdown,
    imageModel: detailUi.imageModel,
    createSerialTaskQueue: createSerialTaskQueue,
    calculateFreeformPreviewLayout: detailUi.calculateFreeformPreviewLayout,
    canRenderActualSpread: detailUi.canRenderActualSpread,
    handleBack: function () {
      return activeController ? activeController.handleBack() : false;
    }
  };
});
