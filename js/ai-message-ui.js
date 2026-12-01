(function (global) {
  "use strict";

  function isSafeExternalUrl(rawUrl) {
    try {
      var parsed = new URL(rawUrl);
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch (_err) {
      return false;
    }
  }

  function appendInlineMarkdown(parent, text) {
    var doc = parent.ownerDocument || document;
    var source = typeof text === "string" ? text : "";
    var pattern = /(`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|~~[^~]+~~|\*[^*\n]+\*|\[[^\]]+\]\([^)]+\))/g;
    var lastIndex = 0;
    var match;

    while ((match = pattern.exec(source)) !== null) {
      if (match.index > lastIndex) {
        parent.appendChild(doc.createTextNode(source.slice(lastIndex, match.index)));
      }
      var token = match[0];
      if (token.charAt(0) === "`") {
        var codeEl = doc.createElement("code");
        codeEl.textContent = token.slice(1, -1);
        parent.appendChild(codeEl);
      } else if (token.slice(0, 2) === "**" || token.slice(0, 2) === "__") {
        var strongEl = doc.createElement("strong");
        appendInlineMarkdown(strongEl, token.slice(2, -2));
        parent.appendChild(strongEl);
      } else if (token.slice(0, 2) === "~~") {
        var delEl = doc.createElement("del");
        appendInlineMarkdown(delEl, token.slice(2, -2));
        parent.appendChild(delEl);
      } else if (token.charAt(0) === "*") {
        var emEl = doc.createElement("em");
        appendInlineMarkdown(emEl, token.slice(1, -1));
        parent.appendChild(emEl);
      } else if (token.charAt(0) === "[") {
        var sepIdx = token.indexOf("](");
        var label = token.slice(1, sepIdx);
        var href = token.slice(sepIdx + 2, -1).trim();
        if (isSafeExternalUrl(href)) {
          var link = doc.createElement("a");
          link.href = href;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          appendInlineMarkdown(link, label);
          parent.appendChild(link);
        } else {
          parent.appendChild(doc.createTextNode(token));
        }
      } else {
        parent.appendChild(doc.createTextNode(token));
      }
      lastIndex = pattern.lastIndex;
    }

    if (lastIndex < source.length) {
      parent.appendChild(doc.createTextNode(source.slice(lastIndex)));
    }
  }

  function isTableSeparatorLine(line) {
    return /^\|?(\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?$/.test(line.trim());
  }

  function splitTableRow(line) {
    var trimmed = line.trim();
    if (trimmed.charAt(0) === "|") trimmed = trimmed.slice(1);
    if (trimmed.charAt(trimmed.length - 1) === "|") trimmed = trimmed.slice(0, -1);
    return trimmed.split("|").map(function (cell) {
      return cell.trim();
    });
  }

  function renderMarkdownInto(container, markdownText, depth) {
    if (!container) return;
    var curDepth = typeof depth === "number" ? depth : 0;
    var doc = container.ownerDocument || document;
    var frag = doc.createDocumentFragment();
    var lines = String(markdownText || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
    var i = 0;

    while (i < lines.length) {
      var line = lines[i];
      var trimmed = line.trim();

      if (!trimmed) {
        i += 1;
        continue;
      }

      // Fenced code block
      if (trimmed.indexOf("```") === 0) {
        var codeLines = [];
        i += 1;
        while (i < lines.length && lines[i].trim().indexOf("```") !== 0) {
          codeLines.push(lines[i]);
          i += 1;
        }
        if (i < lines.length) i += 1;
        var pre = doc.createElement("pre");
        var code = doc.createElement("code");
        code.textContent = codeLines.join("\n");
        pre.appendChild(code);
        frag.appendChild(pre);
        continue;
      }

      // Horizontal rule
      if (/^([-*_])\s*\1\s*\1[\s\-*_]*$/.test(trimmed)) {
        frag.appendChild(doc.createElement("hr"));
        i += 1;
        continue;
      }

      // Heading (# to ####)
      var headingMatch = /^(#{1,4})\s+(.*)$/.exec(trimmed);
      if (headingMatch) {
        var level = headingMatch[1].length;
        var heading = doc.createElement("h" + level);
        appendInlineMarkdown(heading, headingMatch[2]);
        frag.appendChild(heading);
        i += 1;
        continue;
      }

      // Blockquote
      if (trimmed.charAt(0) === ">") {
        var quoteLines = [];
        while (i < lines.length && lines[i].trim().charAt(0) === ">") {
          quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
          i += 1;
        }
        var quote = doc.createElement("blockquote");
        if (curDepth + 1 < 6) {
          renderMarkdownInto(quote, quoteLines.join("\n"), curDepth + 1);
        } else {
          var fallbackQuotePara = doc.createElement("p");
          for (var qIdx = 0; qIdx < quoteLines.length; qIdx += 1) {
            if (qIdx > 0) fallbackQuotePara.appendChild(doc.createElement("br"));
            appendInlineMarkdown(fallbackQuotePara, quoteLines[qIdx].replace(/^(?:>\s?)+/, ""));
          }
          quote.appendChild(fallbackQuotePara);
        }
        frag.appendChild(quote);
        continue;
      }

      // Markdown Table
      if (trimmed.indexOf("|") !== -1 && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1])) {
        var table = doc.createElement("table");
        var thead = doc.createElement("thead");
        var headRow = doc.createElement("tr");
        var headers = splitTableRow(line);
        for (var h = 0; h < headers.length; h += 1) {
          var th = doc.createElement("th");
          appendInlineMarkdown(th, headers[h]);
          headRow.appendChild(th);
        }
        thead.appendChild(headRow);
        table.appendChild(thead);
        i += 2;
        var tbody = doc.createElement("tbody");
        while (i < lines.length && lines[i].trim().indexOf("|") !== -1) {
          var cells = splitTableRow(lines[i]);
          var trEl = doc.createElement("tr");
          for (var c = 0; c < Math.max(headers.length, cells.length); c += 1) {
            var td = doc.createElement("td");
            appendInlineMarkdown(td, cells[c] || "");
            trEl.appendChild(td);
          }
          tbody.appendChild(trEl);
          i += 1;
        }
        table.appendChild(tbody);
        frag.appendChild(table);
        continue;
      }

      // Unordered / Ordered Lists
      if (/^[-*+]\s+/.test(trimmed) || /^\d+\.\s+/.test(trimmed)) {
        var ordered = /^\d+\.\s+/.test(trimmed);
        var listEl = doc.createElement(ordered ? "ol" : "ul");
        var itemRegex = ordered ? /^\d+\.\s+(.*)$/ : /^[-*+]\s+(.*)$/;
        while (i < lines.length) {
          var itemMatch = itemRegex.exec(lines[i].trim());
          if (!itemMatch) break;
          var li = doc.createElement("li");
          appendInlineMarkdown(li, itemMatch[1]);
          listEl.appendChild(li);
          i += 1;
        }
        frag.appendChild(listEl);
        continue;
      }

      // Paragraph block
      var paraLines = [];
      while (i < lines.length) {
        var cur = lines[i];
        var curTrim = cur.trim();
        if (
          !curTrim
          || curTrim.indexOf("```") === 0
          || /^(#{1,4})\s+/.test(curTrim)
          || curTrim.charAt(0) === ">"
          || /^[-*+]\s+/.test(curTrim)
          || /^\d+\.\s+/.test(curTrim)
          || /^([-*_])\s*\1\s*\1[\s\-*_]*$/.test(curTrim)
          || (curTrim.indexOf("|") !== -1 && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1]))
        ) {
          break;
        }
        paraLines.push(cur);
        i += 1;
      }
      var p = doc.createElement("p");
      for (var pIdx = 0; pIdx < paraLines.length; pIdx += 1) {
        if (pIdx > 0) p.appendChild(doc.createElement("br"));
        appendInlineMarkdown(p, paraLines[pIdx]);
      }
      frag.appendChild(p);
    }

    container.replaceChildren(frag);
  }

  function copyTextToClipboard(text) {
    if (navigator && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(text).then(function () {
        return true;
      }, function () {
        return fallbackCopy(text);
      });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      var ok = document.execCommand("copy");
      ta.remove();
      return Boolean(ok);
    } catch (_err) {
      return false;
    }
  }

  function hasPrecedingUserTurn(messages, assistantIndex) {
    var list = Array.isArray(messages) ? messages : [];
    for (var i = assistantIndex - 1; i >= 0; i -= 1) {
      var m = list[i];
      if (!m || (m.role !== "user" && m.role !== "assistant")) continue;
      if (typeof m.content === "string" && m.content.trim()) {
        return m.role === "user";
      }
    }
    return false;
  }

  function createMessageUi(container, options) {
    var { tr, formatShortTime, onStarter, onEdit, onEditAndResend, onRegenerate, onDelete } = options;
    var lastRenderedConvId = "";

    function createStarterEmptyState() {
      var box = document.createElement("section");
      box.className = "ai-empty-state";

      var h2 = document.createElement("h2");
      h2.textContent = tr("ai.emptyHeading", null, "AI 辅助解牌助手", "AI Assisted Reading");
      box.appendChild(h2);

      var p = document.createElement("p");
      p.textContent = tr("ai.emptyDesc", null,
        "选择一条或多条非自由画板占卜记录后，系统会自动挂载对应的牌阵拓扑与牌组解牌技法（提纯意象底稿、告别照念说明书）。建议在上方卡片补充当时所问之事，或点击下方提问直接开始：",
        "Attach one or more non-freeboard readings to auto-mount Quareia spread topology and deck skills (synthesizing dynamic patterns rather than reciting a manual). Optionally add your question on the card chip above, or pick a starter:");
      box.appendChild(p);

      var starters = [
        tr("ai.starter.core", null,
          "直说核心结论：这副牌眼下最核心的矛盾卡在哪？牌势正往哪边推？",
          "Give me the straight verdict: what is the most central tension and momentum here?"),
        tr("ai.starter.action", null,
          "先一句话交代稳固的基本盘，再重点深挖我没意识到的盲点与破局抓手。",
          "Briefly anchor what is stable on the board, then dig into the blind spots and key levers I haven't noticed."),
        tr("ai.starter.compare", null,
          "若关联了多条记录，请对比局势在时间线上的真实演变，看看哪些隐患正在缓解或加剧。",
          "Across the attached readings, trace how the underlying pattern has shifted and which pressures are easing or intensifying.")
      ];

      var list = document.createElement("div");
      list.className = "ai-starter-list";
      starters.forEach(function (promptText) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ai-starter-btn";
        btn.textContent = promptText;
        btn.addEventListener("click", function () {
          onStarter(promptText);
        });
        list.appendChild(btn);
      });
      box.appendChild(list);
      return box;
    }

    function isMessagesNearBottom() {
      if (!container) return true;
      var distance = (container.scrollHeight || 0) - (container.scrollTop || 0) - (container.clientHeight || 0);
      return !(distance > 72);
    }

    function scrollMessagesToBottom() {
      if (!container) return;
      container.scrollTop = container.scrollHeight;
    }

    function render(conv, view) {
      if (!container) return;
      var streaming = view.streaming;
      var currentConvId = conv ? conv.id : "";
      var switchedConv = currentConvId !== lastRenderedConvId;
      var shouldScroll = Boolean(view.forceScroll || switchedConv || isMessagesNearBottom());
      var openReasoningIds = Object.create(null);
      if (!switchedConv && typeof container.querySelectorAll === "function") {
        Array.prototype.forEach.call(container.querySelectorAll(".ai-msg"), function (art) {
          var det = art.querySelector ? art.querySelector("details.ai-reasoning") : null;
          var isOpen = Boolean(det && (det.open || (typeof det.hasAttribute === "function" && det.hasAttribute("open"))));
          if (isOpen && art.dataset && art.dataset.msgId) {
            openReasoningIds[art.dataset.msgId] = true;
          }
        });
      }
      lastRenderedConvId = currentConvId;

      if (!conv || !conv.messages || conv.messages.length === 0) {
        container.replaceChildren(createStarterEmptyState());
        return;
      }

      var frag = document.createDocumentFragment();
      var messages = conv.messages;

      messages.forEach(function (msg, index) {
        var article = document.createElement("article");
        article.className = "ai-msg " + (msg.role === "assistant" ? "ai-msg-assistant" : "ai-msg-user");
        article.dataset.msgId = msg.id;

        var head = document.createElement("div");
        head.className = "ai-msg-head";
        var roleLabel = msg.role === "assistant"
          ? (msg.model ? ("AI · " + msg.model) : "AI")
          : tr("ai.roleUser", null, "你", "You");
        var timeLabel = formatShortTime(msg.createdAt);
        head.textContent = timeLabel ? (roleLabel + " · " + timeLabel) : roleLabel;
        article.appendChild(head);

        if (msg.role === "assistant" && msg.reasoning) {
          var details = document.createElement("details");
          details.className = "ai-reasoning";
          if (openReasoningIds[msg.id]) {
            details.open = true;
          }
          var summary = document.createElement("summary");
          summary.textContent = tr("ai.reasoningSummary", null, "思考过程 / 推理摘要", "Reasoning Summary");
          var bodyDiv = document.createElement("div");
          bodyDiv.className = "ai-reasoning-body";
          bodyDiv.textContent = msg.reasoning;
          details.appendChild(summary);
          details.appendChild(bodyDiv);
          article.appendChild(details);
        }

        var bubble = document.createElement("div");
        bubble.className = "ai-msg-bubble";

        if (msg.role === "user" && view.editingMessageId === msg.id) {
          var editArea = document.createElement("textarea");
          editArea.className = "ai-textarea";
          editArea.rows = 3;
          editArea.value = msg.content;
          bubble.appendChild(editArea);

          var editActions = document.createElement("div");
          editActions.className = "ai-msg-actions";
          editActions.style.marginTop = "8px";

          var saveResendBtn = document.createElement("button");
          saveResendBtn.type = "button";
          saveResendBtn.className = "btn btn-accent";
          saveResendBtn.textContent = tr("ai.saveAndResend", null, "保存并重新发送", "Save & Resend");
          saveResendBtn.addEventListener("click", function () {
            onEditAndResend(msg.id, editArea.value);
          });

          var cancelEditBtn = document.createElement("button");
          cancelEditBtn.type = "button";
          cancelEditBtn.className = "btn btn-secondary";
          cancelEditBtn.textContent = tr("ai.cancel", null, "取消", "Cancel");
          cancelEditBtn.addEventListener("click", function () {
            onEdit("");
          });

          editActions.appendChild(saveResendBtn);
          editActions.appendChild(cancelEditBtn);
          bubble.appendChild(editActions);
          article.appendChild(bubble);
          frag.appendChild(article);
          return;
        }

        var isLiveStreamingTurn = Boolean(streaming && index === messages.length - 1);
        if (msg.role === "assistant") {
          var mdContainer = document.createElement("div");
          mdContainer.className = "ai-markdown";
          if (msg.content) {
            renderMarkdownInto(mdContainer, msg.content);
          } else if (isLiveStreamingTurn) {
            var waiting = document.createElement("span");
            waiting.className = "ai-streaming-cursor";
            mdContainer.appendChild(waiting);
          }
          if (isLiveStreamingTurn && msg.content) {
            var cursor = document.createElement("span");
            cursor.className = "ai-streaming-cursor";
            mdContainer.appendChild(cursor);
          }
          bubble.appendChild(mdContainer);
        } else {
          bubble.textContent = msg.content;
        }

        var canRegenerate = msg.role === "assistant" && hasPrecedingUserTurn(messages, index);
        var effectiveError = msg.error || (
          msg.role === "assistant" && !isLiveStreamingTurn && !msg.content
            ? tr("ai.stoppedEmpty", null, "已停止生成。", "Generation stopped.")
            : ""
        );
        if (effectiveError) {
          var errBox = document.createElement("div");
          errBox.className = "ai-msg-error";
          var errText = document.createElement("span");
          errText.textContent = effectiveError;
          errBox.appendChild(errText);
          if (msg.role === "assistant" && !streaming && canRegenerate) {
            var retryBtn = document.createElement("button");
            retryBtn.type = "button";
            retryBtn.className = "ai-mini-action";
            retryBtn.textContent = tr("ai.retry", null, "重试", "Retry");
            retryBtn.addEventListener("click", function () { onRegenerate(index); });
            errBox.appendChild(retryBtn);
          }
          bubble.appendChild(errBox);
        }

        article.appendChild(bubble);

        if (!isLiveStreamingTurn) {
          var msgActions = document.createElement("div");
          msgActions.className = "ai-msg-actions";

          var copyBtn = document.createElement("button");
          copyBtn.type = "button";
          copyBtn.className = "ai-mini-action";
          copyBtn.textContent = tr("ai.copy", null, "复制", "Copy");
          copyBtn.addEventListener("click", function () {
            copyTextToClipboard(msg.content || "").then(function (ok) {
              if (ok) {
                copyBtn.textContent = tr("ai.copied", null, "已复制", "Copied");
                setTimeout(function () {
                  copyBtn.textContent = tr("ai.copy", null, "复制", "Copy");
                }, 1400);
              }
            });
          });
          msgActions.appendChild(copyBtn);

          if (msg.role === "user") {
            var editBtn = document.createElement("button");
            editBtn.type = "button";
            editBtn.className = "ai-mini-action";
            editBtn.textContent = tr("ai.editResend", null, "编辑并重发", "Edit & Resend");
            editBtn.disabled = streaming;
            editBtn.addEventListener("click", function () {
              onEdit(msg.id);
            });
            msgActions.appendChild(editBtn);
          } else {
            var regenBtn = document.createElement("button");
            regenBtn.type = "button";
            regenBtn.className = "ai-mini-action";
            regenBtn.textContent = tr("ai.regenerate", null, "重新生成", "Regenerate");
            regenBtn.disabled = streaming || !canRegenerate;
            regenBtn.addEventListener("click", function () {
              onRegenerate(index);
            });
            msgActions.appendChild(regenBtn);
          }

          var delMsgBtn = document.createElement("button");
          delMsgBtn.type = "button";
          delMsgBtn.className = "ai-mini-action is-danger";
          delMsgBtn.textContent = tr("ai.delete", null, "删除", "Delete");
          delMsgBtn.disabled = streaming;
          delMsgBtn.addEventListener("click", function () {
            onDelete(msg.id);
          });
          msgActions.appendChild(delMsgBtn);

          article.appendChild(msgActions);
        }

        frag.appendChild(article);
      });

      container.replaceChildren(frag);
      if (shouldScroll) {
        scrollMessagesToBottom();
      }
    }

    function patchStreamingMessage(msg, streaming) {
      if (!container) return false;
      var targetArticle = null;
      if (typeof container.querySelectorAll === "function") {
        var articles = container.querySelectorAll(".ai-msg");
        for (var i = articles.length - 1; i >= 0; i -= 1) {
          if (articles[i].dataset && articles[i].dataset.msgId === msg.id) {
            targetArticle = articles[i];
            break;
          }
        }
      }
      if (!targetArticle) {
        return false;
      }
      var shouldScroll = isMessagesNearBottom();
      var bubble = targetArticle.querySelector ? targetArticle.querySelector(".ai-msg-bubble") : null;
      if (!bubble) {
        return false;
      }

      if (msg.reasoning) {
        var details = targetArticle.querySelector ? targetArticle.querySelector("details.ai-reasoning") : null;
        if (!details) {
          details = document.createElement("details");
          details.className = "ai-reasoning";
          var summary = document.createElement("summary");
          summary.textContent = tr("ai.reasoningSummary", null, "思考过程 / 推理摘要", "Reasoning Summary");
          var bodyDiv = document.createElement("div");
          bodyDiv.className = "ai-reasoning-body";
          details.appendChild(summary);
          details.appendChild(bodyDiv);
          if (typeof targetArticle.insertBefore === "function") {
            targetArticle.insertBefore(details, bubble);
          } else {
            targetArticle.appendChild(details);
          }
        }
        var reasonBody = details.querySelector ? details.querySelector(".ai-reasoning-body") : details.lastChild;
        if (reasonBody) {
          reasonBody.textContent = msg.reasoning;
        }
      }

      var mdContainer = bubble.querySelector ? bubble.querySelector(".ai-markdown") : null;
      if (!mdContainer) {
        mdContainer = document.createElement("div");
        mdContainer.className = "ai-markdown";
        bubble.replaceChildren(mdContainer);
      }
      if (msg.content) {
        renderMarkdownInto(mdContainer, msg.content);
        if (streaming) {
          var cursor = document.createElement("span");
          cursor.className = "ai-streaming-cursor";
          mdContainer.appendChild(cursor);
        }
      } else if (streaming) {
        var waiting = document.createElement("span");
        waiting.className = "ai-streaming-cursor";
        mdContainer.replaceChildren(waiting);
      }

      if (shouldScroll) {
        scrollMessagesToBottom();
      }
      return true;
    }

    return {
      render: render,
      patchStreamingMessage: patchStreamingMessage
    };
  }

  var api = {
    create: createMessageUi,
    renderMarkdownInto: renderMarkdownInto,
    hasPrecedingUserTurn: hasPrecedingUserTurn
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    global.DivinationAiMessageUi = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
