(function () {
  "use strict";

  const { cards, spreads, shuffle, position, neighbours, historyKey, records, readingId, example } = window.Lenormand;
  const { field, isEnglish, getLocale } = window.DivinationI18n;
  const byId = id => document.getElementById(id);
  const name = item => field(item, "name");
  const card = id => cards[id - 1];
  const spreadById = id => spreads.find(item => item.id === id);
  const spreadKey = "quareia-lenormand-spread-v1";
  const labels = {
    home: ["主牌桌", "Main table"], title: ["雷诺曼", "Lenormand"],
    atlas: ["图鉴", "Cards"], history: ["历史", "History"], spreads: ["选择牌阵", "Spreads"],
    switch: ["更换牌阵", "Change spread"], ask: ["记录问题", "Add question"], edit: ["修改问题", "Edit question"],
    prompt: ["这次想问什么？（选填）", "What would you like to ask? (optional)"],
    done: ["完成", "Done"], cancel: ["取消", "Cancel"], close: ["关闭", "Close"],
    shuffle: ["洗牌", "Shuffle"], shuffled: ["已洗牌，请选牌", "Shuffled. Pick a card"],
    draw: ["轻点下方牌堆抽牌", "Pick from the fan"], deal: ["一键抽齐", "Deal all"],
    finish: ["抽齐余牌", "Deal the rest"], flip: ["轻点牌背逐张翻开", "Tap a card to turn it over"],
    revealOne: ["翻开这张牌", "Turn over"], reveal: ["全部翻开", "Reveal all"], again: ["再占一次", "New reading"],
    view: ["点击牌面查看牌意", "Select a card to read its meaning"],
    collection: ["经典雷诺曼 · 36 张", "Petit Lenormand · 36 cards"], credit: ["牌面馆藏", "Card scans"],
    source: ["Geûens-Seaux 版，约 1895–1901 年。点选任意一张查看大图和牌意。",
      "Geûens-Seaux edition, c. 1895–1901. Select a card for a closer look and its meaning."],
    prev: ["上一张", "Previous"], next: ["下一张", "Next"],
    nearby: ["相邻牌", "Neighbours"], mirror: ["镜像配对", "Mirror pairs"],
    topic: ["主题", "Subject"], modifier: ["修饰", "Modifier"], find: ["找牌", "Locate"],
    zoom: ["放大牌阵", "Enlarge"], fit: ["查看全阵", "Fit spread"],
    meaning: ["牌意", "Meaning"], contexts: ["情境", "In context"], pairs: ["组合", "Pairs"],
    house: ["宫位", "Houses"], love: ["感情与人际", "Relationships"], work: ["工作与资源", "Work and resources"],
    combine: ["组合连读", "Read together"], swap: ["交换牌序", "Swap order"], partner: ["搭配牌", "Pair with"],
    sample: ["情境示例", "Example"], here: ["本次落宫", "Current house"], own: ["对应宫位", "Own house"],
    pairTip: ["先读主题，再看第二张怎样修饰它。换序会改变侧重点，同一对牌共用一个示例。",
      "Read the subject first, then its modifier. Swapping the order changes the emphasis. The example is shared."],
    houseTip: ["大牌阵从左向右逐行编号。宫位代表生活领域，落在这里的牌说明这个领域发生了什么。",
      "Number the tableau in rows from left to right. Each house describes an area of life. Its visitor shows what is happening there."],
    atHome: ["这张牌落在本宫，牌义与宫位的主题一致。", "This card falls in its own house, reinforcing its theme."],
    across: ["横读", "Across"], down: ["竖读", "Down"], end: ["底部四张", "Last four"],
    discard: ["离开本次占卜？", "Leave this reading?"],
    warning: ["当前的牌和问题尚未保存，继续会丢失本次进度。", "The current reading has not been saved. Continuing will discard it."],
    proceed: ["放弃本次", "Discard reading"], saved: ["已存入本机雷诺曼历史", "Saved to Lenormand history on this device"],
    reopened: ["正在查看本机历史中的牌阵", "Viewing a saved reading"],
    missing: ["原记录已不在本机雷诺曼历史中。", "The original reading is no longer in Lenormand history."],
    failed: ["本机无法保存记录。你仍可查看牌阵。", "Unable to save on this device. You can still read the cards."],
    unavailable: ["无法读取雷诺曼历史，原有数据已保留。", "Unable to read Lenormand history. Existing data was left intact."],
    empty: ["还没有记录。翻开完整牌阵后会自动保存在这里。", "No readings yet. Reveal a full spread to save it here."],
    local: ["雷诺曼历史仅存本机，不计入主牌桌的抽牌统计，也不随主牌桌历史备份。开启匿名统计后会计入牌组和抽牌张数。选择 AI 解牌会在对话中另存问题和牌阵，发送消息时会交给所选模型服务。",
      "These readings stay on this device, outside the main table’s card statistics and history backup. Optional anonymous counts include the deck and card count. AI Reading saves a copy in the chat. Sending a message shares the question and spread with your chosen model service."],
    remove: ["删除", "Delete"], removeTitle: ["删除这次占卜？", "Delete this reading?"],
    removeWarning: ["将从雷诺曼历史中永久删除这条记录。已附加到 AI 对话的副本仍会保留。",
      "This permanently removes the reading from Lenormand history. Copies already attached to AI chats will remain."],
    removed: ["已删除这条记录", "Reading deleted"], error: ["未能删除，请重试。", "Could not delete. Please try again."]
  };
  const t = key => labels[key][isEnglish() ? 1 : 0];
  const numbered = id => String(id).padStart(2, "0") + " " + name(card(id));
  const house = index => isEnglish() ? "House " + (index + 1) + " · " + name(cards[index])
    : "第 " + (index + 1) + " 宫 · " + name(cards[index]) + "宫";
  const board = byId("board");
  const fan = byId("fan");
  const panel = byId("panel");
  const detail = byId("detail");
  let spread = spreadById("three");
  let pile = shuffle();
  let drawn = [];
  const revealed = new Set();
  let question = "";
  let saveStatus = "";
  let savedRecord = null;
  let focus = 0;
  let zoomed = false;
  let viewing;
  let currentIndex;
  let shuffled = false;
  const complete = () => revealed.size === spread.count;
  const grand = () => spread.count === 36;

  try {
    spread = spreadById(localStorage.getItem(spreadKey)) || spread;
    if (localStorage.getItem("quareia-page-version") === "classic") byId("home").href = "classic.html";
  } catch (_) { /* Draws still work without storage. */ }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function button(className, text, handler) {
    const node = element("button", className, text);
    node.type = "button";
    node.addEventListener("click", handler);
    return node;
  }

  function image(id) {
    const img = element("img", "face");
    img.src = card(id).image;
    img.alt = numbered(id);
    img.draggable = false;
    return img;
  }

  function back() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = '<use href="#backArt"/>';
    return svg;
  }

  function aiLink(entry) {
    return "ai.html?readingId=" + encodeURIComponent(readingId(entry));
  }

  // Returning from the AI workbench reopens the local table without a second save or event.
  function reopenReading() {
    const id = location.hash.slice(1);
    if (!/^lenormand-\d+$/.test(id)) return;
    try { history.replaceState(null, "", location.pathname + location.search); } catch (_) { /* file URLs */ }
    let entry;
    try { entry = records().find(row => readingId(row) === id); }
    catch (_) { saveStatus = "unavailable"; return; }
    if (!entry) { saveStatus = "missing"; return; }
    spread = spreadById(entry.spread);
    drawn = entry.cards;
    drawn.forEach((_, i) => revealed.add(i));
    question = entry.question;
    savedRecord = entry;
    saveStatus = "reopened";
    focus = grand() ? 0 : Math.floor((spread.count - 1) / 2);
  }

  function save() {
    const entry = { time: Date.now(), spread: spread.id, question, cards: drawn };
    try {
      const previous = records();
      while (previous.some(row => row.time === entry.time)) entry.time++;
      localStorage.setItem(historyKey, JSON.stringify([entry, ...previous]));
      savedRecord = entry;
      saveStatus = "saved";
    } catch (_) {
      saveStatus = "failed";
    }
    try {
      const telemetry = window.DivinationPlatform.readingTelemetry();
      if (telemetry && telemetry.isEnabled()) telemetry.logReadingCompleted("lenormand", drawn.length);
    } catch (_) { /* Optional statistics must not interrupt a reading. */ }
  }

  function confirmChange(remove = false) {
    return window.DivinationDialog.request({
      kicker: "PETIT LENORMAND",
      title: t(remove ? "removeTitle" : "discard"),
      message: t(remove ? "removeWarning" : "warning"),
      cancelLabel: t("cancel"), proceedLabel: t(remove ? "remove" : "proceed")
    });
  }

  function pending() {
    return saveStatus === "failed" || (!complete() && (drawn.length > 0 || question !== ""));
  }

  async function reset(next, isShuffle = false) {
    if (drawn.length && pending() && !await confirmChange()) return;
    if (drawn.length) question = "";
    spread = next;
    try { localStorage.setItem(spreadKey, spread.id); } catch (_) { /* Session only. */ }
    pile = shuffle();
    drawn = [];
    revealed.clear();
    saveStatus = "";
    savedRecord = null;
    shuffled = isShuffle;
    focus = 0;
    zoomed = false;
    render();
    if (isShuffle && !matchMedia("(prefers-reduced-motion: reduce)").matches && fan.animate) {
      fan.animate([{ transform: "scaleX(.22) translateY(5px)" }, { transform: "scaleX(1)" }], { duration: 420 });
    }
  }

  function draw(index, all = false) {
    if (drawn.length === spread.count) return;
    const keyboard = fan.contains(document.activeElement) && document.activeElement.matches(":focus-visible");
    const start = drawn.length;
    const dealt = pile.splice(index, all ? spread.count - start : 1);
    drawn.push(...dealt);
    shuffled = false;
    renderTable(dealt.map((_, i) => start + i));
    if (keyboard) (fan.children[Math.min(index, fan.childElementCount - 1)] || byId("action")).focus();
  }

  function animateReveal(before, turns) {
    // The finished spread moves up and the two largest layouts also expand.
    // Start at the old screen positions, including any in-flight movement.
    const slots = Array.from(board.children);
    for (const slot of slots) {
      for (const motion of slot.getAnimations()) if (motion.id === "settle") motion.cancel();
    }
    const after = slots.map(slot => slot.getBoundingClientRect());
    slots.forEach((slot, i) => {
      const from = before[i], to = after[i];
      if (!to.width || (from.x === to.x && from.y === to.y && from.width === to.width)) return;
      slot.animate([
        { translate: (from.x - to.x) + "px " + (from.y - to.y) + "px", scale: from.width / to.width },
        { translate: "0px 0px", scale: 1 }
      ], { id: "settle", duration: 500, easing: "cubic-bezier(.3,.6,.25,1)" });
    });

    const stagger = Math.min(95, 525 / Math.max(1, turns.length - 1));
    turns.forEach((i, order) => {
      const slot = slots[i];
      const face = slot.querySelector(".face");
      const reverse = element("span", "back");
      const turn = element("span", "turning");
      reverse.append(back());
      face.replaceWith(turn);
      turn.append(reverse, face);
      const delay = order * stagger;
      const flip = turn.animate([
        { transform: "perspective(800px) rotateY(-180deg)" },
        { transform: "perspective(800px) rotateY(0deg)" }
      ], { duration: 600, delay, easing: "cubic-bezier(.35,.65,.25,1)", fill: "backwards" });
      flip.onfinish = flip.oncancel = () => turn.replaceWith(face);
      slot.querySelector(".caption").animate([{ opacity: 0 }, { opacity: 1 }],
        { duration: 190, delay: delay + 220, fill: "backwards" });
    });
    if (complete()) {
      byId("reading").animate([{ opacity: 0 }, { opacity: 1 }],
        { duration: 230, delay: 320 + (turns.length - 1) * stagger, fill: "backwards" });
    }
  }

  function reveal(index) {
    if (complete()) return;
    const turns = index === undefined ? drawn.map((_, i) => i).filter(i => !revealed.has(i)) : [index];
    const animate = board.animate && board.getAnimations && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    const before = animate && Array.from(board.children, slot => slot.getBoundingClientRect());
    turns.forEach(i => revealed.add(i));
    if (complete()) {
      save();
      focus = grand() ? 0 : Math.floor((spread.count - 1) / 2);
    }
    renderTable(turns);
    if (animate) animateReveal(before, turns);
    if (index !== undefined) board.children[index].focus({ preventScroll: true });
  }

  function place(node, layout, index) {
    const { row, col } = position(layout, index);
    node.style.gridArea = (row + 1) + " / " + (col + 1);
  }

  function renderSpreads() {
    const list = byId("spreads");
    list.replaceChildren();
    for (const layout of spreads) {
      const item = button("layout", "", () => {
        byId("switchSpread").setAttribute("aria-expanded", "false");
        if (spread !== layout) reset(layout);
      });
      const diagram = element("span", "diagram diagram-" + layout.count);
      diagram.setAttribute("aria-hidden", "true");
      diagram.style.setProperty("--cols", layout.columns);
      for (let i = 0; i < layout.count; i++) {
        const dot = element("i");
        place(dot, layout, i);
        diagram.append(dot);
      }
      item.append(diagram, element("span", "", name(layout)));
      item.setAttribute("aria-pressed", String(layout === spread));
      list.append(item);
    }
    byId("currentSpread").textContent = name(spread);
  }

  function renderFan() {
    fan.replaceChildren();
    const full = drawn.length === spread.count;
    fan.hidden = full;
    if (full) return;
    const width = Math.min(1, (pile.length - 1) / 21);
    pile.forEach((_, i) => {
      const pick = button("pick", "", () => draw(i));
      const offset = pile.length > 1 ? (i * 2 / (pile.length - 1) - 1) * width : 0;
      pick.setAttribute("aria-label", (isEnglish() ? "Draw card " : "抽牌 ") + (i + 1));
      pick.style.setProperty("--x", (offset * 43) + "%");
      pick.style.setProperty("--y", (offset * offset * 30) + "%");
      pick.style.setProperty("--angle", (offset * 21) + "deg");
      pick.append(back());
      fan.append(pick);
    });
  }

  function renderBoard(container, layout, ids, open, changed) {
    // A quick second tap should leave the first card's flip running.
    if (!changed) container.replaceChildren();
    container.className = "grid size-" + layout.count;
    container.style.setProperty("--cols", layout.columns);
    for (let i = 0; i < layout.count; i++) {
      if (changed && !changed.includes(i)) continue;
      const id = ids[i];
      const shown = id && (!open || open.has(i));
      const slot = element(id ? "button" : "div", "slot");
      place(slot, layout, i);
      const label = layout.count === 36 ? house(i) : (isEnglish() ? "Position " : "牌位 ") + (i + 1);
      if (!id) {
        slot.classList.add("empty");
        slot.append(element("span", "", i + 1));
      } else if (!shown) {
        slot.classList.add("back");
        slot.append(back());
        slot.addEventListener("click", () => reveal(i));
      } else {
        slot.append(image(id), element("span", "caption", name(card(id))));
        slot.addEventListener("click", () => {
          if (!slot.querySelector(".turning")) showCard({ ids, layout, open }, i);
        });
      }
      slot.setAttribute("aria-label", label + (shown ? " · " + numbered(id) : id ? " · " + t("revealOne") : ""));
      if (changed) container.children[i].replaceWith(slot);
      else container.append(slot);
    }
  }

  function selectFocus(index) {
    focus = index;
    const near = neighbours(spread, index);
    Array.from(board.children).forEach((slot, i) => {
      slot.classList.toggle("focus", i === index);
      slot.classList.toggle("near", near.includes(i));
    });
    if (grand()) {
      byId("focus").value = drawn[index];
      if (zoomed) board.children[index].scrollIntoView({ block: "nearest", inline: "center" });
    }
    renderReading();
  }

  function pairText(a, b) {
    const section = element("div", "pair-text");
    section.setAttribute("aria-live", "polite");
    function part(label, text) {
      const line = element("p");
      line.append(element("strong", "", label), document.createTextNode(text));
      section.append(line);
    }
    part(name(card(a)) + " · " + t("topic"), field(card(a), "subject"));
    part(name(card(b)) + " · " + t("modifier"), field(card(b), "modifier"));
    part(t("sample"), example(a, b, isEnglish()));
    return section;
  }

  function tablePairs() {
    const indices = drawn.length >= 9
      ? neighbours(spread, focus).map(i => [Math.min(i, focus), Math.max(i, focus)])
      : drawn.slice(1).map((_, i) => [i, i + 1]);
    if (drawn.length === 5) indices.push([0, 4], [1, 3]);
    const box = element("section", "combinations");
    const select = element("select");
    select.setAttribute("aria-label", t("combine"));
    indices.forEach(([a, b], i) => {
      select.add(new Option(name(card(drawn[a])) + " ＋ " + name(card(drawn[b])), i));
    });
    const header = element("h3");
    header.append(t("combine"), select.length > 1 ? select : element("span", "", select.options[0].text));
    box.append(header);
    const output = element("div");
    box.append(output);
    function update() {
      const [a, b] = indices[select.selectedIndex];
      output.replaceChildren(pairText(drawn[a], drawn[b]));
    }
    select.addEventListener("change", update);
    update();
    return box;
  }

  function renderReading() {
    const area = byId("reading");
    const names = indices => indices.map(i => name(card(drawn[i]))).join(" · ");
    area.replaceChildren();
    const pair = (a, b) => names([a, b]);
    function row(title, text) {
      const line = element("p");
      line.append(element("strong", "", title), document.createTextNode(text));
      area.append(line);
    }
    if (grand()) {
      row(numbered(drawn[focus]), house(focus));
      area.append(element("div", "house-note", field(cards[focus], "house")));
      row(t("nearby"), names(neighbours(spread, focus)));
      if (spread.columns === 8) row(t("end"), names([32, 33, 34, 35]));
    } else if (spread.count === 9) {
      const { row: r, col: c } = position(spread, focus);
      row(t("across"), names([3*r, 3*r+1, 3*r+2]));
      row(t("down"), names([c, c+3, c+6]));
    } else {
      drawn.forEach((id, i) => {
        const role = drawn.length === 2 ? t(i ? "modifier" : "topic") : "";
        row((role ? role + " · " : "") + numbered(id), field(card(id), drawn.length === 1 ? "meaning" : "keywords"));
      });
      if (drawn.length === 5) row(t("mirror"), pair(0, 4) + "　/　" + pair(1, 3));
    }
    if (drawn.length > 1) area.append(tablePairs());
    area.append(element("small", "", t("view")));
  }

  function renderTable(changed) {
    const full = drawn.length === spread.count;
    document.querySelector(".felt").classList.toggle("finished", complete());
    document.querySelector(".felt").classList.toggle("dealing", !complete());
    byId("spreadHeading").textContent = name(spread);
    byId("guide").textContent = field(spread, "guide");
    byId("edit").disabled = complete();
    byId("edit").querySelector("span").textContent = question ? t("edit") : t("ask");
    byId("questionText").hidden = !question;
    byId("questionText").textContent = question;
    byId("shuffle").hidden = complete();
    byId("draw").hidden = complete();
    byId("hint").textContent = t(full ? "flip" : shuffled ? "shuffled" : "draw");
    byId("count").textContent = (full ? revealed.size : drawn.length) + " / " + spread.count;
    byId("action").textContent = t(complete() ? "again" : full ? "reveal" : drawn.length ? "finish" : "deal");
    byId("saved").textContent = saveStatus ? t(saveStatus) : "";
    byId("readingAiBtn").hidden = !savedRecord;
    if (savedRecord) byId("readingAiBtn").href = aiLink(savedRecord);
    byId("action").classList.toggle("secondary", !!savedRecord);
    byId("reading").hidden = !complete();
    byId("tools").hidden = !grand() || !complete();
    renderBoard(board, spread, drawn, revealed, changed);
    board.classList.toggle("zoomed", zoomed);
    byId("zoom").setAttribute("aria-pressed", String(zoomed));
    byId("zoom").textContent = t(zoomed ? "fit" : "zoom");
    renderFan();
    if (!complete()) return;
    if (grand()) {
      byId("focus").replaceChildren(...cards.map(item => new Option(numbered(item.id), item.id)));
    }
    if (spread.count >= 9) selectFocus(focus);
    else renderReading();
  }

  function render() {
    document.title = name(spread) + " · " + t("title");
    document.querySelectorAll("[data-label]").forEach(node => { node.textContent = t(node.dataset.label); });
    document.querySelectorAll("[data-label-aria]").forEach(node => {
      node.setAttribute("aria-label", t(node.dataset.labelAria));
    });
    renderSpreads();
    renderTable();
  }

  function pairLookup(id, adjacent) {
    const box = element("div", "lookup");
    const tools = element("div", "lookup-tools");
    const select = element("select");
    select.setAttribute("aria-label", t("partner"));
    cards.forEach(other => {
      if (other.id !== id) select.add(new Option(numbered(other.id), other.id));
    });
    if (adjacent.length) select.value = adjacent[0];
    let switched = false;
    const output = element("div");
    const swap = button("swap", t("swap"), () => {
      switched = !switched;
      update();
    });
    function update() {
      const other = Number(select.value);
      output.replaceChildren(switched ? pairText(other, id) : pairText(id, other));
      swap.setAttribute("aria-pressed", String(switched));
    }
    select.addEventListener("change", update);
    tools.append(select, swap);
    box.append(tools, output, element("small", "", t("pairTip")));
    update();
    return box;
  }

  function showCard(context, index, tab = "meaning") {
    viewing = context;
    currentIndex = index;
    const { ids, layout, open } = context;
    if (open && complete() && layout.count >= 9) selectFocus(index);
    const id = ids[index];
    const item = card(id);
    const body = byId("detailBody");
    const info = element("div", "info");
    const title = element("h2", "", numbered(id));
    title.id = "detailTitle";
    title.append(element("span", "pip", item.pip));
    const adjacent = layout ? neighbours(layout, index).filter(i => ids[i] && (!open || open.has(i))) : [];
    const isTableau = layout && layout.count === 36;
    const tabs = element("div", "tabs");
    const section = element("div", "explanation");
    function paragraph(text) {
      section.append(element("p", "", text));
    }
    function heading(text) {
      section.append(element("h3", "", text));
    }
    function selectTab(key) {
      Array.from(tabs.children).forEach(node => node.setAttribute("aria-pressed", String(node.dataset.tab === key)));
      section.replaceChildren();
      if (key === "meaning") {
        paragraph(field(item, "meaning"));
        if (isTableau) {
          heading(house(index));
          paragraph(field(cards[index], "house"));
        } else {
          section.append(element("p", "prompt", field(item, "prompt")));
        }
        if (adjacent.length) {
          heading(t("nearby"));
          adjacent.forEach(i => section.append(button("near-card", name(card(ids[i])), () => showCard(context, i))));
        }
      } else if (key === "contexts") {
        heading(t("love"));
        paragraph(field(item, "love"));
        heading(t("work"));
        paragraph(field(item, "work"));
      } else if (key === "pairs") {
        section.append(pairLookup(id, adjacent.map(i => ids[i])));
      } else {
        if (isTableau) {
          heading(t("here") + " · " + house(index));
          paragraph(field(cards[index], "house"));
          paragraph(id === index + 1 ? t("atHome") : name(item) + " · " + field(item, "subject"));
        }
        if (!isTableau || id !== index + 1) {
          heading(t("own") + " · " + house(id - 1));
          paragraph(field(item, "house"));
        }
        section.append(element("p", "prompt", t("houseTip")));
      }
    }
    for (const key of ["meaning", "contexts", "pairs", "house"]) {
      const choice = button("", t(key), () => selectTab(key));
      choice.dataset.tab = key;
      tabs.append(choice);
    }
    selectTab(tab);
    info.append(title, element("p", "keywords", field(item, "keywords")), tabs, section);
    body.replaceChildren(image(id), info);
    detail.querySelector(".pages").hidden = (open ? open.size : ids.length) < 2;
    if (!detail.open) detail.showModal();
    detail.scrollTop = 0;
  }


  function step(delta) {
    const { ids, open } = viewing;
    let index = currentIndex;
    do {
      index = (index + delta + ids.length) % ids.length;
    } while (open && !open.has(index));
    showCard(viewing, index, detail.querySelector("[aria-pressed=true][data-tab]").dataset.tab);
  }

  function openPanel(title) {
    byId("panelTitle").textContent = title;
    const body = byId("panelBody");
    body.replaceChildren();
    panel.showModal();
    panel.scrollTop = 0;
    return body;
  }

  function showAtlas() {
    const body = openPanel(t("collection"));
    const grid = element("div", "atlas-grid");
    const ids = cards.map(item => item.id);
    cards.forEach((item, i) => {
      const tile = button("tile", "", () => showCard({ ids }, i));
      tile.append(image(item.id), element("span", "", numbered(item.id)));
      grid.append(tile);
    });
    body.append(element("p", "", t("source")), grid);
  }

  function editQuestion() {
    const body = openPanel(t("prompt"));
    const text = element("textarea");
    text.maxLength = 2000;
    text.dir = "auto";
    text.value = question;
    text.setAttribute("aria-label", t("prompt"));
    const actions = element("div", "confirm-actions");
    actions.append(button("", t("cancel"), () => panel.close()), button("primary", t("done"), () => {
      question = text.value.trim();
      panel.close();
      renderTable();
    }));
    body.append(text, actions);
    text.focus();
  }

  function showHistory() {
    const body = openPanel(t("history"));
    let entries;
    try { entries = records(); } catch (_) {
      body.append(element("p", "", t("unavailable")));
      return;
    }
    body.append(element("p", "", t("local")));
    if (!entries.length) body.append(element("p", "", t("empty")));
    entries.forEach(entry => {
      const layout = spreadById(entry.spread);
      const record = element("details", "record");
      const summary = element("summary");
      summary.append(element("strong", "", name(layout)),
        element("time", "", new Date(entry.time).toLocaleString(getLocale())),
        element("span", "", entry.question || entry.cards.map(id => name(card(id))).join(" · ")));
      record.append(summary);
      record.addEventListener("toggle", () => {
        if (!record.open || record.children.length > 1) return;
        const grid = element("div");
        renderBoard(grid, layout, entry.cards);
        const ai = element("a", "record-ai", window.DivinationI18n.t("reading.ai"));
        ai.href = aiLink(entry);
        ai.addEventListener("click", async event => {
          if (!pending() || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          if (await confirmChange()) location.assign(ai.href);
        });
        const remove = button("delete", t("remove"), async () => {
          if (!await confirmChange(true)) return;
          try {
            const same = row => row.time === entry.time && row.spread === entry.spread &&
              row.cards.join() === entry.cards.join();
            localStorage.setItem(historyKey, JSON.stringify(records().filter(row => !same(row))));
            if (savedRecord && same(savedRecord)) {
              savedRecord = null;
              saveStatus = "removed";
              renderTable();
            }
            record.remove();
            if (!body.querySelector("details")) body.append(element("p", "", t("empty")));
          } catch (_) { remove.textContent = t("error"); }
        });
        record.append(grid, ai, remove);
      });
      body.append(record);
    });
  }

  function closeOverlay() {
    if (window.DivinationDialog.handleBack()) return true;
    if (detail.open) detail.close();
    else if (panel.open) panel.close();
    else if (byId("themePanel").open) byId("themePanel").close();
    else if (byId("switchSpread").getAttribute("aria-expanded") === "true") {
      byId("switchSpread").setAttribute("aria-expanded", "false");
    } else return false;
    return true;
  }

  async function leave() {
    if (!pending() || await confirmChange()) location.replace(byId("home").href);
  }

  byId("switchSpread").addEventListener("click", event => {
    const node = event.currentTarget;
    node.setAttribute("aria-expanded", String(node.getAttribute("aria-expanded") !== "true"));
  });
  byId("edit").addEventListener("click", editQuestion);
  byId("shuffle").addEventListener("click", () => reset(spread, true));
  byId("action").addEventListener("click", () => {
    if (complete()) reset(spread);
    else if (drawn.length === spread.count) reveal();
    else draw(0, true);
  });
  byId("zoom").addEventListener("click", () => {
    zoomed = !zoomed;
    renderTable();
  });
  byId("focus").addEventListener("change", event => selectFocus(drawn.indexOf(Number(event.target.value))));
  byId("atlas").addEventListener("click", showAtlas);
  byId("themes").addEventListener("click", () => byId("themePanel").showModal());
  byId("edition").addEventListener("click", showAtlas);
  byId("history").addEventListener("click", showHistory);
  byId("prev").addEventListener("click", () => step(-1));
  byId("next").addEventListener("click", () => step(1));
  detail.addEventListener("keydown", event => {
    if (event.target.tagName === "SELECT") return;
    if (event.key === "ArrowRight") step(1);
    if (event.key === "ArrowLeft") step(-1);
  });
  for (const dialog of [detail, panel, byId("themePanel")]) {
    dialog.querySelector("[data-dismiss]").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
    });
  }
  byId("home").addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    leave();
  });
  window.DivinationUiBack = { handleBack() {
    if (closeOverlay()) return true;
    if (!pending()) return false;
    leave();
    return true;
  } };
  window.addEventListener("quareia:languagechange", render);
  reopenReading();
  render();
})();
