(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.DivinationHistoryStatsUi = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function formatPercent(ratio) {
    if (!ratio || ratio <= 0) return "0";
    var pct = ratio * 100;
    if (pct < 1) return pct.toFixed(1);
    return String(Math.round(pct));
  }

  function textElement(tagName, className, value) {
    var element = document.createElement(tagName);
    element.className = className;
    element.textContent = value;
    return element;
  }

  function button(text, className) {
    var element = document.createElement("button");
    element.type = "button";
    element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function syncControls(decks, periods, statsDeck, statsPeriod) {
    if (decks) {
      Array.prototype.forEach.call(decks.querySelectorAll("[data-stats-deck]"), function (btn) {
        var active = btn.getAttribute("data-stats-deck") === statsDeck;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    }
    if (periods) {
      Array.prototype.forEach.call(periods.querySelectorAll("[data-stats-period]"), function (btn) {
        var active = btn.getAttribute("data-stats-period") === statsPeriod;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    }
  }

  function createRenderer(body, statsApi, actions, t, localized) {
    function createStatsKpi(label, value) {
      var card = document.createElement("div");
      card.className = "history-stats-kpi";
      card.appendChild(textElement("span", "history-stats-kpi-label", label));
      card.appendChild(textElement("strong", "history-stats-kpi-value", value));
      return card;
    }

    function renderArcana(summary) {
      var arcanaCard = document.createElement("section");
      arcanaCard.className = "history-stats-section history-stats-arcana";
      arcanaCard.appendChild(textElement("h3", "history-stats-heading", t("history.stats.arcanaTitle")));

      var majorPct = summary.arcana.major.share * 100;
      var minorPct = summary.arcana.minor.share * 100;
      var bar = document.createElement("div");
      bar.className = "history-stats-arcana-bar";
      bar.setAttribute("aria-hidden", "true");
      var majorSeg = document.createElement("span");
      majorSeg.className = "history-stats-arcana-major";
      majorSeg.style.width = majorPct.toFixed(1) + "%";
      var minorSeg = document.createElement("span");
      minorSeg.className = "history-stats-arcana-minor";
      minorSeg.style.width = minorPct.toFixed(1) + "%";
      bar.appendChild(majorSeg);
      bar.appendChild(minorSeg);
      arcanaCard.appendChild(bar);

      var legend = document.createElement("div");
      legend.className = "history-stats-arcana-legend";
      var majorItem = document.createElement("span");
      majorItem.className = "history-stats-arcana-item";
      majorItem.appendChild(textElement("span", "history-stats-swatch history-stats-swatch-major", ""));
      majorItem.appendChild(textElement("span", "", t("history.stats.major") + " · " +
        t("history.stats.countAndPct", {
          count: summary.arcana.major.count,
          pct: formatPercent(summary.arcana.major.share)
        })));
      var minorItem = document.createElement("span");
      minorItem.className = "history-stats-arcana-item";
      minorItem.appendChild(textElement("span", "history-stats-swatch history-stats-swatch-minor", ""));
      minorItem.appendChild(textElement("span", "", t("history.stats.minor") + " · " +
        t("history.stats.countAndPct", {
          count: summary.arcana.minor.count,
          pct: formatPercent(summary.arcana.minor.share)
        })));
      legend.appendChild(majorItem);
      legend.appendChild(minorItem);
      arcanaCard.appendChild(legend);

      if (summary.orientation && summary.orientation.hasReversed) {
        arcanaCard.appendChild(textElement(
          "p",
          "history-stats-subline",
          t("history.stats.orientationSummary", {
            upright: summary.orientation.upright.count,
            uprightPct: formatPercent(summary.orientation.upright.share),
            reversed: summary.orientation.reversed.count,
            reversedPct: formatPercent(summary.orientation.reversed.share)
          })
        ));
      }
      body.appendChild(arcanaCard);

    }

    function renderCategories(summary, statsCategoryId) {
      var catSection = document.createElement("section");
      catSection.className = "history-stats-section";
      catSection.appendChild(textElement(
        "h3",
        "history-stats-heading",
        t(summary.deckType === "all" ? "history.stats.decksTitle" : "history.stats.categoriesTitle")
      ));
      catSection.appendChild(textElement("p", "history-stats-hint", t("history.stats.hint." + summary.deckType)));

      var catList = document.createElement("div");
      catList.className = "history-stats-categories";
      summary.categories.forEach(function (cat) {
        var row = document.createElement("button");
        row.type = "button";
        row.className = "history-stats-cat-row";
        row.setAttribute("data-stats-category", cat.id);
        var selected = statsCategoryId === cat.id;
        row.classList.toggle("is-selected", selected);
        row.setAttribute("aria-pressed", String(selected));

        var head = document.createElement("div");
        head.className = "history-stats-cat-head";
        var labelWrap = document.createElement("span");
        labelWrap.className = "history-stats-cat-name";
        if (cat.swatch) {
          var swatch = document.createElement("span");
          swatch.className = "history-stats-swatch";
          swatch.setAttribute("data-stats-swatch", cat.swatch);
          swatch.setAttribute("aria-hidden", "true");
          labelWrap.appendChild(swatch);
        }
        labelWrap.appendChild(textElement("span", "", localized(cat, "name")));

        var metricWrap = document.createElement("span");
        metricWrap.className = "history-stats-cat-metrics";
        metricWrap.appendChild(textElement("strong", "", t("history.stats.countAndPct", {
          count: cat.count,
          pct: formatPercent(cat.share)
        })));
        if (summary.deckType !== "all") {
          metricWrap.appendChild(textElement("span", "history-stats-baseline", t("history.stats.deckBaseline", {
            pct: formatPercent(cat.expectedShare)
          })));
        }
        head.appendChild(labelWrap);
        head.appendChild(metricWrap);
        row.appendChild(head);

        var track = document.createElement("div");
        track.className = "history-stats-bar-track";
        track.setAttribute("aria-hidden", "true");
        var fill = document.createElement("span");
        fill.className = "history-stats-bar-fill";
        if (cat.swatch) fill.setAttribute("data-stats-swatch", cat.swatch);
        fill.style.width = (cat.share * 100).toFixed(1) + "%";
        track.appendChild(fill);
        if (summary.deckType !== "all") {
          var baseline = document.createElement("span");
          baseline.className = "history-stats-bar-baseline";
          baseline.style.left = (cat.expectedShare * 100).toFixed(1) + "%";
          track.appendChild(baseline);
        }
        row.appendChild(track);

        row.addEventListener("click", function () {
          actions.selectCategory(cat.id);
        });
        catList.appendChild(row);
      });
      catSection.appendChild(catList);
      body.appendChild(catSection);
    }

    function renderTopCards(summary, categoryById, statsCategoryId, statsExpanded) {
      var cardsSection = document.createElement("section");
      cardsSection.className = "history-stats-section";
      var cardsHead = document.createElement("div");
      cardsHead.className = "history-stats-cards-head";
      cardsHead.appendChild(textElement("h3", "history-stats-heading", t("history.stats.topCardsTitle")));
      if (statsCategoryId && categoryById.has(statsCategoryId)) {
        var filterWrap = document.createElement("div");
        filterWrap.className = "history-stats-filter-tag";
        filterWrap.appendChild(textElement("span", "", t("history.stats.filterActive", {
          category: localized(categoryById.get(statsCategoryId), "name")
        })));
        var clearFilterBtn = button(t("history.stats.clearFilter"), "btn-mini");
        clearFilterBtn.addEventListener("click", function () {
          actions.selectCategory(null);
        });
        filterWrap.appendChild(clearFilterBtn);
        cardsHead.appendChild(filterWrap);
      }
      cardsSection.appendChild(cardsHead);

      var filteredCards = statsCategoryId
        ? summary.cards.filter(function (entry) { return entry.categoryId === statsCategoryId; })
        : summary.cards;

      if (!filteredCards.length) {
        cardsSection.appendChild(textElement("p", "history-stats-empty", t("history.stats.noCardsInCategory")));
      } else {
        var topLimit = 10;
        var visibleCards = statsExpanded ? filteredCards : filteredCards.slice(0, topLimit);
        var cardList = document.createElement("ol");
        cardList.className = "history-stats-cards";

        visibleCards.forEach(function (entry, index) {
          var item = document.createElement("li");
          item.className = "history-stats-card-row";
          item.appendChild(textElement("span", "history-stats-rank", "#" + (index + 1)));

          var info = document.createElement("div");
          info.className = "history-stats-card-info";
          var cardTitle = (entry.sourceCard && localized(entry.sourceCard, "name")) || entry.fallbackName;
          info.appendChild(textElement("strong", "history-stats-card-name", cardTitle));

          var meta = document.createElement("span");
          meta.className = "history-stats-card-meta";
          var realmBorder = entry.sourceCard && entry.sourceCard.realm && entry.sourceCard.realm.border;
          if (realmBorder) {
            var realmDot = document.createElement("span");
            realmDot.className = "history-stats-swatch";
            realmDot.setAttribute("data-stats-swatch", realmBorder);
            realmDot.setAttribute("aria-hidden", "true");
            meta.appendChild(realmDot);
          }
          var badgeParts = [];
          if (summary.deckType === "all") {
            badgeParts.push(t("deck.name." + entry.deckType));
          }
          var detailCategory = entry.sourceCard && entry.sourceCard.realm
            ? localized(entry.sourceCard.realm, "name")
            : localized(
              summary.deckType === "all"
                ? statsApi.getCategoryInfo(entry.deckType, entry.subCategoryId)
                : categoryById.get(entry.categoryId),
              "name"
            );
          if (detailCategory) badgeParts.push(detailCategory);
          if (entry.deckType === "tarot" && entry.reversedCount > 0) {
            badgeParts.push(t("history.stats.uprightReversed", {
              upright: entry.uprightCount,
              reversed: entry.reversedCount
            }));
          }
          meta.appendChild(textElement("span", "", badgeParts.join(" · ")));
          info.appendChild(meta);
          item.appendChild(info);

          var side = document.createElement("div");
          side.className = "history-stats-card-side";
          side.appendChild(textElement("span", "history-stats-card-count", t("history.stats.countAndPct", {
            count: entry.count,
            pct: formatPercent(entry.share)
          })));
          var viewRecords = button(t("history.viewCardRecords"), "btn-mini");
          viewRecords.setAttribute("data-view-card-records", entry.cardId);
          viewRecords.addEventListener("click", function () {
            actions.viewCardRecords(entry, summary);
          });
          side.appendChild(viewRecords);
          if (globalThis.DivinationCardNotes && typeof globalThis.DivinationCardNotes.createButton === "function") {
            var noteBtn = globalThis.DivinationCardNotes.createButton(entry.deckType, entry.cardId);
            if (noteBtn) side.appendChild(noteBtn);
          }
          item.appendChild(side);
          cardList.appendChild(item);
        });
        cardsSection.appendChild(cardList);

        if (filteredCards.length > topLimit) {
          var toggleBtn = button(
            statsExpanded
              ? t("history.stats.showTop", { count: topLimit })
              : t("history.stats.showAll", { count: filteredCards.length }),
            "btn btn-secondary history-stats-more-btn"
          );
          toggleBtn.addEventListener("click", function () {
            actions.toggleExpanded();
          });
          cardsSection.appendChild(toggleBtn);
        }
      }
      body.appendChild(cardsSection);
    }

    return function render(summary, statsCategoryId, statsExpanded) {
      body.replaceChildren();

      if (summary.totalDraws === 0) {
        body.appendChild(textElement(
          "p",
          "history-stats-empty",
          t(summary.deckType === "all" ? "history.stats.emptyAll" : "history.stats.empty")
        ));
        return;
      }

      var kpis = document.createElement("div");
      kpis.className = "history-stats-kpis";
      kpis.appendChild(createStatsKpi(t("history.stats.readings"), String(summary.readingCount)));
      kpis.appendChild(createStatsKpi(t("history.stats.draws"), String(summary.totalDraws)));
      kpis.appendChild(createStatsKpi(t("history.stats.unique"), summary.uniqueCards + " / " + summary.deckSize));
      body.appendChild(kpis);

      var categoryById = new Map();
      summary.categories.forEach(function (cat) { categoryById.set(cat.id, cat); });
      if (summary.arcana) renderArcana(summary);
      renderCategories(summary, statsCategoryId);
      renderTopCards(summary, categoryById, statsCategoryId, statsExpanded);
    };
  }

  return { createRenderer: createRenderer, syncControls: syncControls };
});
