(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.DivinationHistoryDetailUi = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var fallbackI18n = typeof require === "function" ? require("./i18n.js") : null;

  function i18n() {
    return globalThis.DivinationI18n || fallbackI18n;
  }

  function t(key, values) {
    var api = i18n();
    return api ? api.t(key, values) : key;
  }

  function localized(value, field) {
    if (!value) return "";
    var api = i18n();
    return api
      ? api.field(value, field)
      : value[field];
  }

  function currentSpread(record, customResolver) {
    if (!record || record.layoutMode === "freeform" || !record.spreadId) return null;
    if (typeof customResolver === "function") {
      var resolved = customResolver(record);
      if (resolved && resolved.id === record.spreadId && Array.isArray(resolved.positions)) {
        return resolved;
      }
    }
    if (typeof getSpreadById !== "function") return null;
    var spread = getSpreadById(record.deckType, record.spreadId);
    return spread && spread.id === record.spreadId && Array.isArray(spread.positions) ? spread : null;
  }

  function canRenderActualSpread(record, spread) {
    return Boolean(
      record &&
      record.layoutMode !== "freeform" &&
      spread &&
      Array.isArray(spread.positions) &&
      spread.positions.length > 0 &&
      Array.isArray(record.cards) &&
      record.cards.length > 0 &&
      record.cards.every(function (card) {
        return Number.isInteger(card.slotIndex) && Boolean(spread.positions[card.slotIndex]);
      })
    );
  }

  function currentDeck(record) {
    if (record.deckType === "tarot" && typeof tarotDeckFull !== "undefined") return tarotDeckFull;
    if (record.deckType === "mystagogus" && typeof mystagogusDeckFull !== "undefined") return mystagogusDeckFull;
    if (record.deckType === "lxxxi" && typeof lxxxiDeckFull !== "undefined") return lxxxiDeckFull;
    return [];
  }

  function displaySpreadName(record, customResolver) {
    if (record && record.layoutMode === "freeform") return t("history.freeBoard");
    var spread = currentSpread(record, customResolver);
    return localized(spread, "name") || record.spreadName;
  }

  function displayPositionName(record, card, customResolver) {
    var spread = currentSpread(record, customResolver);
    var position = spread && spread.positions && spread.positions[card.slotIndex];
    return localized(position, "name") || card.positionName;
  }

  function sourceForCard(record, card) {
    return currentDeck(record).find(function (item) { return item.id === card.cardId; });
  }

  function displayCardName(record, card) {
    return localized(sourceForCard(record, card), "name") || card.cardName;
  }

  function cardSearchNames(record, card) {
    const source = sourceForCard(record, card);
    if (record.deckType !== "mystagogus" || !source) return [displayCardName(record, card)];
    return [source.name, source.nameEn, source.legacyName, card.cardName];
  }

  function getCardInterpretation(record, card, sourceCard) {
    if (!sourceCard) return { keywords: [], meaning: "" };
    var showReversed = record.orientationMode === "mixed" && card.orientation === "reversed";
    return {
      keywords: localized(sourceCard, showReversed ? "reversedKeywords" : "uprightKeywords") || [],
      meaning: localized(sourceCard, showReversed ? "reversedMeaning" : "uprightMeaning") || ""
    };
  }

  function displayDeckName(record) {
    return t("deck.name." + record.deckType) || record.deckName;
  }

  function formatMarkdown(records, resolveSpread) {
    return globalThis.DivinationHistoryMarkdown.format(records, {
      t: t,
      formatTime: formatTime,
      deckName: displayDeckName,
      spreadName: function (record) { return displaySpreadName(record, resolveSpread); },
      positionName: function (record, card) { return displayPositionName(record, card, resolveSpread); },
      cardName: displayCardName,
      interpretation: function (record, card) {
        return getCardInterpretation(record, card, sourceForCard(record, card));
      }
    });
  }

  // Only bundled deck entries supply media URLs. Imported snapshots supply
  // names and geometry when a definition is no longer installed.
  function imageModel(record, resolveSpread) {
    var spread = currentSpread(record, resolveSpread);
    var freeform = record.layoutMode === "freeform";
    var credit = globalThis.DivinationHistoryMarkdown.deckCredit(record.deckType, t)
      .replace(/\[([^\]]+)\]\((https:[^)]+)\)/g, "$1 ($2)");
    var artCredit = record.deckType === "tarot" ? t("image.tarotArt") : t("attribution." + record.deckType + "Rights");
    var cards = record.cards.slice().sort(function (a, b) {
      if (freeform) return a.drawOrder - b.drawOrder;
      return a.slotIndex - b.slotIndex || (a.layer === "minor") - (b.layer === "minor");
    }).map(function (card) {
      var hidden = freeform && card.revealed === false;
      var source = hidden ? null : sourceForCard(record, card);
      var pos = spread && spread.positions[card.slotIndex];
      return {
        number: freeform ? card.drawOrder : card.positionNumber,
        positionName: freeform ? "" : localized(pos, "name") || card.positionName,
        name: hidden ? t("history.freeBoardHidden") : localized(source, "name") || card.cardName,
        hidden: hidden,
        image: source && source.image || "",
        orientation: hidden ? "upright" : card.orientation,
        orientationLabel: hidden ? "" : t("orientation." + card.orientation),
        realmLabel: localized(source && source.realm, "name"),
        realmBorder: source && source.realm ? source.realm.border : "",
        layer: card.layer || null,
        layerLabel: card.layer ? t("history.layer." + card.layer).replace(/^\s*[·•]\s*/, "") : "",
        column: pos && pos.column, row: pos && pos.row,
        columnSpan: pos && pos.columnSpan, rowSpan: pos && pos.rowSpan,
        offsetX: pos && pos.offsetX, offsetY: pos && pos.offsetY, rotation: pos && pos.rotation,
        x: card.x, y: card.y, z: card.z, boardRotation: card.boardRotation
      };
    });
    return {
      title: displaySpreadName(record, resolveSpread), deckName: displayDeckName(record),
      date: formatTime(record.createdAt), question: record.question || "", freeform: freeform,
      columns: spread && spread.columns, rows: spread && spread.rows, cards: cards,
      labels: { hidden: t("history.freeBoardHidden"), question: t("history.question"), index: t("image.positions"), sources: t("history.sourcesAndCredits") },
      credit: [credit, artCredit, t("image.unofficial")].join("\n"),
      projectUrl: "https://github.com/hedanbaomi/tarot-divination-site", officialUrl: "https://www.quareia.com"
    };
  }

  function formatTime(value) {
    var date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat(
      i18n() && i18n().isEnglish() ? "en-US" : "zh-CN",
      {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
      }
    ).format(date);
  }

  function button(text, className) {
    var element = document.createElement("button");
    element.type = "button";
    element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function createDefinition(label, value) {
    var row = document.createElement("div");
    row.className = "history-definition-row";
    var term = document.createElement("dt");
    term.textContent = label;
    var description = document.createElement("dd");
    description.textContent = value;
    row.appendChild(term);
    row.appendChild(description);
    return row;
  }

  function textElement(tagName, className, value) {
    var element = document.createElement(tagName);
    element.className = className;
    element.textContent = value;
    return element;
  }

  function calculateFreeformPreviewLayout(cards) {
    var cardWidth = 104;
    var cardHeight = 158;
    var padding = 18;
    var minCardScale = 0.5;
    var minX = cards.reduce(function (value, card) { return Math.min(value, card.x); }, 0);
    var minY = cards.reduce(function (value, card) { return Math.min(value, card.y); }, 0);
    var maxX = cards.reduce(function (value, card) { return Math.max(value, card.x); }, 0);
    var maxY = cards.reduce(function (value, card) { return Math.max(value, card.y); }, 0);
    var positionWidth = Math.max(0, maxX - minX);
    var positionHeight = Math.max(0, maxY - minY);
    var widthScale = positionWidth === 0
      ? 1
      : Math.max(0, (560 - cardWidth * minCardScale) / positionWidth);
    var heightScale = positionHeight === 0
      ? 1
      : Math.max(0, (340 - cardHeight * minCardScale) / positionHeight);
    var positionScale = Math.min(1, widthScale, heightScale);
    var cardScale = Math.max(minCardScale, positionScale);
    return {
      minX: minX,
      minY: minY,
      positionScale: positionScale,
      cardScale: cardScale,
      cardWidth: cardWidth,
      cardHeight: cardHeight,
      padding: padding,
      stageWidth: Math.max(260, positionWidth * positionScale + cardWidth * cardScale + padding * 2),
      stageHeight: Math.max(190, positionHeight * positionScale + cardHeight * cardScale + padding * 2)
    };
  }

  function createRenderer(title, body, resolveSpread, toggleActualLayout) {
    function renderCard(record, card) {
      var item = document.createElement("li");
      item.className = "history-detail-card";
      var name = document.createElement("h4");
      name.textContent = card.positionNumber + ". " + displayPositionName(record, card, resolveSpread);
      var cardName = document.createElement("p");
      var orientation = card.orientation === "reversed"
        ? t("history.orientation.reversed")
        : t("history.orientation.upright");
      var layer = card.layer === "major" ? t("history.layer.major") :
        card.layer === "minor" ? t("history.layer.minor") : "";
      var source = sourceForCard(record, card);
      var realm = source && localized(source.realm, "name");
      cardName.textContent = displayCardName(record, card) + " (" + card.cardNumber + ") · " + orientation + layer +
        (realm ? " · " + realm : "");
      item.appendChild(name);
      item.appendChild(cardName);
      if (globalThis.DivinationCardNotes) {
        var note = globalThis.DivinationCardNotes.createButton(record.deckType, card.cardId);
        if (note) item.appendChild(note);
      }
      return item;
    }

    function renderFreeformCard(record, card, positionNumber) {
      var item = document.createElement("li");
      item.className = "history-detail-card history-free-board-card-summary";
      var name = document.createElement("h4");
      name.textContent = t("freeBoard.drawOrder", { order: positionNumber }) +
        " · " + displayCardName(record, card);
      var orientation = card.orientation === "reversed"
        ? t("history.orientation.reversed")
        : t("history.orientation.upright");
      var state = card.revealed
        ? t("history.freeBoardRevealed", { orientation: orientation })
        : t("history.freeBoardHidden");
      var details = document.createElement("p");
      var source = card.revealed && sourceForCard(record, card);
      var realm = source && localized(source.realm, "name");
      details.textContent = t("history.freeBoardCardState", {
        card: displayCardName(record, card),
        state: state
      }) + (realm ? " · " + realm : "");
      item.appendChild(name);
      item.appendChild(details);
      if (card.revealed && globalThis.DivinationCardNotes) {
        var note = globalThis.DivinationCardNotes.createButton(record.deckType, card.cardId);
        if (note) item.appendChild(note);
      }
      return item;
    }

    function renderFreeformBoard(record) {
      var section = document.createElement("section");
      section.className = "history-free-board-preview";
      section.setAttribute("aria-label", t("history.freeBoardPreview"));

      var heading = document.createElement("h3");
      heading.textContent = t("history.freeBoardPreview");
      section.appendChild(heading);

      var stage = document.createElement("div");
      stage.className = "history-free-board-stage";
      stage.setAttribute("role", "list");

      var layout = calculateFreeformPreviewLayout(record.cards);
      stage.style.width = layout.stageWidth + "px";
      stage.style.height = layout.stageHeight + "px";

      record.cards.slice().sort(function (a, b) { return a.z - b.z; }).forEach(function (card) {
        var source = currentDeck(record).filter(function (item) { return item.id === card.cardId; })[0] || card;
        var cardElement = document.createElement("article");
        cardElement.className = "history-free-board-card";
        cardElement.setAttribute("role", "listitem");
        var cardName = displayCardName(record, card);
        var orientation = card.orientation === "reversed"
          ? t("history.orientation.reversed")
          : t("history.orientation.upright");
        var stateText = card.revealed
          ? t("history.freeBoardRevealed", { orientation: orientation })
          : t("history.freeBoardHidden");
        cardElement.setAttribute("aria-label", t("history.freeBoardCardState", {
          card: cardName,
          state: stateText
        }));
        cardElement.style.left = (layout.padding + (card.x - layout.minX) * layout.positionScale) + "px";
        cardElement.style.top = (layout.padding + (card.y - layout.minY) * layout.positionScale) + "px";
        cardElement.style.width = (layout.cardWidth * layout.cardScale) + "px";
        cardElement.style.height = (layout.cardHeight * layout.cardScale) + "px";
        cardElement.style.zIndex = String(card.z);
        cardElement.style.transform = "rotate(" + card.boardRotation + "deg)";

        var inner = document.createElement("div");
        inner.className = "history-free-board-card-inner" +
          (card.orientation === "reversed" ? " is-reversed" : "");
        if (card.revealed) {
          if (source.image) {
            var image = document.createElement("img");
            image.src = source.image;
            image.alt = cardName;
            inner.appendChild(image);
          }
          inner.appendChild(textElement("span", "history-free-board-card-name", cardName));
          inner.appendChild(textElement("span", "history-free-board-card-state", stateText));
        } else {
          inner.appendChild(textElement("span", "history-free-board-card-back", t("history.freeBoardHidden")));
        }
        cardElement.appendChild(inner);
        stage.appendChild(cardElement);
      });
      section.appendChild(stage);
      return section;
    }

    function renderActualSpreadCard(record, card, spread, boardStacking) {
      var position = spread.positions[card.slotIndex];
      var posNumber = position && position.number ? position.number : card.positionNumber;
      var posName = displayPositionName(record, card, resolveSpread);
      var cardName = displayCardName(record, card);
      var orientationLabel = card.orientation === "reversed"
        ? t("history.orientation.reversed")
        : t("history.orientation.upright");
      var cardStacking = Boolean(boardStacking && card.layer);
      var sourceCard = sourceForCard(record, card);
      var interpretation = getCardInterpretation(record, card, sourceCard);

      var cardEl = document.createElement("div");
      cardEl.className = "spread-card revealed history-spread-card" +
        (cardStacking ? " overview-stack-card stack-layer-" + card.layer : "");
      cardEl.setAttribute("role", "listitem");
      cardEl.setAttribute("data-slot-index", String(card.slotIndex));
      if (cardStacking) cardEl.setAttribute("data-layer", card.layer);
      var realm = sourceCard && sourceCard.realm;
      if (realm) cardEl.setAttribute("data-lxxxi-border", realm.border);
      var realmLabel = localized(realm, "name");
      cardEl.style.gridColumn = position.column + " / span " + (position.columnSpan || 1);
      cardEl.style.gridRow = position.row + " / span " + (position.rowSpan || 1);
      cardEl.style.setProperty(
        "--position-offset-x",
        (cardStacking ? (card.layer === "major" ? -8 : 8) : (position.offsetX || 0)) + "%"
      );
      cardEl.style.setProperty(
        "--position-offset-y",
        (cardStacking ? (card.layer === "major" ? -10 : 12) : (position.offsetY || 0)) + "%"
      );
      cardEl.style.setProperty("--position-rotation", (position.rotation || 0) + "deg");
      cardEl.style.zIndex = String(posNumber + (cardStacking && card.layer === "minor" ? 100 : 0));

      var flipButton = document.createElement("button");
      flipButton.className = "spread-card-flip";
      flipButton.type = "button";

      var inner = document.createElement("div");
      inner.className = "spread-card-inner";

      var back = document.createElement("div");
      back.className = "spread-card-face spread-card-back" +
        (record.deckType === "mystagogus" ? " spread-card-back-m" : "") +
        (record.deckType === "lxxxi" ? " spread-card-back-lxxxi" : "");
      var meaningPanel = document.createElement("div");
      meaningPanel.className = "spread-card-meaning";
      meaningPanel.appendChild(
        textElement("span", "spread-card-meaning-kicker", posNumber + ". " + posName + " · " + (realmLabel || t("app.meaningTitle")))
      );
      meaningPanel.appendChild(textElement("strong", "spread-card-meaning-name", cardName));
      if (interpretation.keywords.length) {
        meaningPanel.appendChild(
          textElement("span", "spread-card-meaning-keywords", interpretation.keywords.join(" · "))
        );
      }
      meaningPanel.appendChild(textElement("span", "spread-card-meaning-text", interpretation.meaning));
      back.appendChild(meaningPanel);

      var front = document.createElement("div");
      front.className = "spread-card-face spread-card-front" +
        (card.orientation === "reversed" ? " reversed" : "");
      if (sourceCard && sourceCard.image) {
        var faceImg = document.createElement("img");
        faceImg.className = "card-image" +
          (card.orientation === "reversed" ? " reversed" : "") +
          (record.deckType === "mystagogus" ? " card-image-m" : "") +
          (record.deckType === "lxxxi" ? " card-image-lxxxi" : "");
        faceImg.src = sourceCard.image;
        faceImg.alt = cardName;
        faceImg.loading = "lazy";
        faceImg.decoding = "async";
        front.appendChild(faceImg);
      }
      var posBadge = textElement("span", "history-spread-pos-badge", String(posNumber));
      posBadge.setAttribute("title", posNumber + ". " + posName);
      front.appendChild(posBadge);

      var caption = document.createElement("div");
      caption.className = "spread-card-caption";
      if (cardStacking) {
        caption.appendChild(
          textElement(
            "span",
            "stack-layer-caption",
            card.layer === "major" ? t("app.layerMajorCaption") : t("app.layerMinorCaption")
          )
        );
      }
      caption.appendChild(textElement("span", "name", cardName));
      caption.appendChild(textElement("span", "ori " + card.orientation, orientationLabel));
      front.appendChild(caption);

      inner.appendChild(back);
      inner.appendChild(front);
      flipButton.appendChild(inner);
      cardEl.appendChild(flipButton);
      var note = globalThis.DivinationCardNotes && globalThis.DivinationCardNotes.createButton(record.deckType, card.cardId);
      if (note) {
        note.hidden = true;
        cardEl.appendChild(note);
      }

      function syncFlipAria() {
        var meaningVisible = cardEl.classList.contains("meaning-visible");
        if (note) note.hidden = !meaningVisible;
        var layerLabel = cardStacking
          ? " · " + (card.layer === "major" ? t("app.layerMajorBase") : t("app.layerMinorTop"))
          : "";
        flipButton.setAttribute(
          "aria-label",
          t(meaningVisible ? "app.meaningAria" : "app.revealedAria", {
            number: posNumber,
            position: posName,
            layer: layerLabel,
            card: cardName,
            orientation: orientationLabel
          }) + (realmLabel ? " · " + realmLabel : "")
        );
        flipButton.setAttribute("aria-pressed", String(meaningVisible));
      }

      flipButton.addEventListener("click", function () {
        cardEl.classList.toggle("meaning-visible");
        syncFlipAria();
      });
      syncFlipAria();
      return cardEl;
    }

    function renderActualSpreadBoard(record, spread) {
      var section = document.createElement("section");
      section.className = "history-actual-layout";
      section.setAttribute("aria-label", t("history.actualLayoutAria"));

      var hint = textElement("p", "history-actual-layout-hint", t("history.actualLayoutHint"));
      section.appendChild(hint);

      var boardStacking = record.overviewMethod === "stacked" || record.cards.some(function (card) {
        return Boolean(card.layer);
      });
      var boardScroll = document.createElement("div");
      boardScroll.className = "spread-board-scroll history-spread-board-scroll" +
        (spread.isCustom ? " custom-spread-board" : "");

      var grid = document.createElement("div");
      grid.className = "spread-grid history-spread-grid" +
        (boardStacking ? " overview-stacking" : "") +
        (spread.isCustom ? " custom-spread-layout" : "");
      grid.setAttribute("role", "list");
      grid.style.setProperty("--spread-columns", String(spread.columns));
      grid.style.setProperty("--spread-rows", String(spread.rows));
      grid.style.setProperty("--spread-min-width", Math.max(280, spread.columns * 76) + "px");

      var orderedCards = record.cards.slice().sort(function (a, b) {
        if (a.slotIndex !== b.slotIndex) return a.slotIndex - b.slotIndex;
        if (a.layer === b.layer) return 0;
        return a.layer === "major" ? -1 : 1;
      });
      orderedCards.forEach(function (card) {
        grid.appendChild(renderActualSpreadCard(record, card, spread, boardStacking));
      });

      boardScroll.appendChild(grid);
      section.appendChild(boardScroll);
      return section;
    }

    return function renderDetail(record, actualLayoutOpen) {
      title.textContent = record.layoutMode === "freeform"
        ? t("history.freeBoardDetail")
        : displaySpreadName(record, resolveSpread);
      body.replaceChildren();

      var definitions = document.createElement("dl");
      definitions.className = "history-definitions";
      definitions.appendChild(createDefinition(t("history.field.time"), formatTime(record.createdAt)));
      definitions.appendChild(createDefinition(t("history.field.deck"), displayDeckName(record)));
      definitions.appendChild(createDefinition(t("history.field.cards"), String(record.cards.length)));
      body.appendChild(definitions);

      if (record.layoutMode === "freeform") {
        var freeBoardHeading = document.createElement("h3");
        freeBoardHeading.textContent = t("history.completePositions");
        var freeBoardCards = document.createElement("ol");
        freeBoardCards.className = "history-detail-cards";
        record.cards.slice().sort(function (a, b) { return a.drawOrder - b.drawOrder; }).forEach(function (card, index) {
          freeBoardCards.appendChild(renderFreeformCard(record, card, index + 1));
        });
        body.appendChild(freeBoardHeading);
        body.appendChild(freeBoardCards);
        return;
      }

      var spread = currentSpread(record, resolveSpread);
      var positionsHeader = document.createElement("div");
      positionsHeader.className = "history-positions-head";
      var cardsHeading = document.createElement("h3");
      cardsHeading.textContent = t("history.completePositions");
      positionsHeader.appendChild(cardsHeading);

      var openInAiLink = document.createElement("a");
      openInAiLink.className = "btn btn-secondary btn-mini history-open-ai-link";
      openInAiLink.href = "ai.html?readingId=" + encodeURIComponent(record.id);
      openInAiLink.style.textDecoration = "none";
      openInAiLink.textContent = t("history.openInAi");
      positionsHeader.appendChild(openInAiLink);

      var actualLayoutSection = null;
      if (canRenderActualSpread(record, spread)) {
        var actualLayoutBtn = button(
          t(actualLayoutOpen ? "history.hideActualLayout" : "history.actualLayout"),
          "btn btn-secondary btn-mini history-actual-layout-btn" + (actualLayoutOpen ? " is-active" : "")
        );
        actualLayoutBtn.setAttribute("aria-expanded", String(actualLayoutOpen));
        actualLayoutSection = renderActualSpreadBoard(record, spread);
        actualLayoutSection.hidden = !actualLayoutOpen;
        actualLayoutBtn.addEventListener("click", function () {
          actualLayoutOpen = toggleActualLayout();
          actualLayoutSection.hidden = !actualLayoutOpen;
          actualLayoutBtn.classList.toggle("is-active", actualLayoutOpen);
          actualLayoutBtn.setAttribute("aria-expanded", String(actualLayoutOpen));
          actualLayoutBtn.textContent = t(
            actualLayoutOpen ? "history.hideActualLayout" : "history.actualLayout"
          );
          var boardScroll = actualLayoutSection.querySelector(".spread-board-scroll");
          if (actualLayoutOpen && boardScroll && typeof requestAnimationFrame === "function") {
            requestAnimationFrame(function () {
              boardScroll.scrollLeft = Math.max(
                0,
                (boardScroll.scrollWidth - boardScroll.clientWidth) / 2
              );
            });
          }
        });
        positionsHeader.appendChild(actualLayoutBtn);
      }
      var cards = document.createElement("ol");
      cards.className = "history-detail-cards";
      record.cards.forEach(function (card) {
        cards.appendChild(renderCard(record, card));
      });
      body.appendChild(positionsHeader);
      if (actualLayoutSection) {
        body.appendChild(actualLayoutSection);
        var activeScroll = actualLayoutSection.querySelector(".spread-board-scroll");
        if (actualLayoutOpen && activeScroll && typeof requestAnimationFrame === "function") {
          requestAnimationFrame(function () {
            activeScroll.scrollLeft = Math.max(
              0,
              (activeScroll.scrollWidth - activeScroll.clientWidth) / 2
            );
          });
        }
      }
      body.appendChild(cards);
    };
  }

  return {
    t: t,
    localized: localized,
    displayDeckName: displayDeckName,
    displaySpreadName: displaySpreadName,
    displayPositionName: displayPositionName,
    displayCardName: displayCardName,
    cardSearchNames: cardSearchNames,
    formatTime: formatTime,
    formatMarkdown: formatMarkdown,
    imageModel: imageModel,
    calculateFreeformPreviewLayout: calculateFreeformPreviewLayout,
    canRenderActualSpread: canRenderActualSpread,
    createRenderer: createRenderer
  };
});
