(function (root) {
  "use strict";

  const rad = Math.PI / 180;
  const wrap = angle => ((angle + 180) % 360 + 360) % 360 - 180;
  const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
  const bodies = {
    sun: ["☉", "太阳", "Sun", "#ffcf72", "#985100"],
    moon: ["☽", "月亮", "Moon", "#b9daff", "#38529b"],
    mercury: ["☿", "水星", "Mercury", "#c1db84", "#4f6905"],
    venus: ["♀", "金星", "Venus", "#70eed2", "#00715c"],
    mars: ["♂", "火星", "Mars", "#ff8d79", "#ac2c14"],
    jupiter: ["♃", "木星", "Jupiter", "#e0aaff", "#803e96"],
    saturn: ["♄", "土星", "Saturn", "#efb28d", "#834633"],
    uranus: ["♅", "天王星", "Uranus", "#54d7ff", "#006882"],
    neptune: ["♆", "海王星", "Neptune", "#9baeff", "#4642b0"],
    pluto: ["♇", "冥王星", "Pluto", "#ff8fc0", "#a42d69"],
    node: ["☊", "北交点", "North Node", "#d7eeac", "#526c03"],
    southNode: ["☋", "南交点", "South Node", "#efc59b", "#945b27"],
    lilith: ["⚸", "莉莉丝", "Lilith", "#d3a6d9", "#793c80"],
    chiron: ["⚷", "凯龙星", "Chiron", "#84ddb3", "#236349"]
  };
  const angles = {
    MC: ["天顶", "Culminating", ""],
    IC: ["天底", "Lower transit", "7 4"],
    ASC: ["上升", "Rising", "2 3"],
    DSC: ["下降", "Setting", "8 3 2 3"]
  };

  // Degrees, east positive. Null means the body does not cross this latitude's horizon.
  function longitudes({ ra, dec }, gast, lat) {
    const MC = wrap(ra - gast);
    const IC = wrap(MC + 180);
    if (Math.abs(lat) >= 90 || Math.abs(lat) > 90 - Math.abs(dec)) {
      return { MC, IC, ASC: null, DSC: null };
    }
    const cosH = Math.abs(lat) === 90 - Math.abs(dec) ? -Math.sign(lat * dec) :
      -Math.tan(lat * rad) * Math.tan(dec * rad);
    const hour = Math.acos(clamp(cosH, -1, 1)) / rad;
    return { MC, IC, ASC: wrap(MC - hour), DSC: wrap(MC + hour) };
  }

  // Split at both edges, retaining the crossing instead of drawing a chord through the map.
  function horizonPath(body, gast, key) {
    const limit = 90 - Math.abs(body.dec);
    if (limit === 90) return meridian(longitudes(body, gast, 0)[key]);
    const point = (x, y) => x.toFixed(3) + "," + y.toFixed(3);
    let path = "", prevX, prevY;
    for (let i = 0; i <= 360; i++) {
      const lat = limit * Math.sin((i - 180) * rad / 2);
      const x = longitudes(body, gast, lat)[key] + 180;
      const y = 90 - lat;
      if (Math.abs(x - prevX) > 180) {
        const edge = x < prevX ? 360 : 0;
        const t = (edge - prevX) / (x - prevX + 2 * edge - 360);
        const cross = prevY + t * (y - prevY);
        path += "L" + point(edge, cross) + "M" + point(360 - edge, cross);
      }
      path += (i ? "L" : "M") + point(x, y);
      prevX = x;
      prevY = y;
    }
    return path;
  }

  function meridian(lon) {
    return "M" + (lon + 180).toFixed(3) + ",0V180" + (lon === -180 ? "M360,0V180" : "");
  }

  function mount(container, chart, { en = false, onLocation } = {}) {
    const t = (zh, english) => en ? english : zh;
    const name = id => bodies[id][en ? 2 : 1];
    const list = chart.bodies.filter(b => Object.hasOwn(bodies, b.id) &&
      Number.isFinite(b.ra) && Number.isFinite(b.dec) && Math.abs(b.dec) < 90);
    if (!list.length || !Number.isFinite(chart.gmst) || !root.AstroLand) {
      container.textContent = t("地图或赤道坐标不可用", "Map or equatorial coordinates unavailable");
      return;
    }
    const source = { lat: Number(chart.source.lat), lon: Number(chart.source.lon) };
    if (!Number.isFinite(source.lat) || !Number.isFinite(source.lon) ||
        Math.abs(source.lat) > 90 || Math.abs(source.lon) > 180) {
      container.textContent = t("请检查原始地点的经纬度", "Check the original coordinates");
      return;
    }
    const enabled = new Set(list.filter(b => ["sun", "moon", "venus"].includes(b.id)).map(b => b.id));
    if (!enabled.size) enabled.add(list[0].id);
    const lines = new Set(Object.keys(angles));
    const coord = (value, lat) => Math.abs(value).toFixed(2) + "°" +
      (lat ? (value < 0 ? "S" : "N") : (value < 0 ? "W" : "E"));
    let lat = source.lat, lon = source.lon, zoom = 1;
    const host = document.createElement("section");
    host.className = "astro-map";
    const color = id => 'style="--am-dark:' + bodies[id][3] + ';--am-light:' + bodies[id][4] + '"';
    const glyph = id => '<span class="am-glyph" aria-hidden="true">' + bodies[id][0] + '</span>';
    const grid = Array.from({ length: 11 }, (_, i) => "M" + (i + 1) * 30 + ",0V180").join("") +
      [30, 60, 120, 150].map(y => "M0," + y + "H360").join("");
    const tip = t("点选地图或用方向键移动，按住 Shift 每次移动 5°。",
      "Select a point or use arrow keys to move. Hold Shift for 5° steps.");
    host.innerHTML = `
      <div class="am-bodies" role="group" aria-label="${t("星体", "Bodies")}">
        ${list.map(({id}) => `<button type="button" data-map-body="${id}" ${color(id)}>${glyph(id)}${name(id)}</button>`).join("")}
      </div>
      <div class="am-lines" role="group" aria-label="${t("角线", "Angles")}">
        ${Object.entries(angles).map(([key, [zh, english, dash]]) =>
          `<button type="button" data-line="${key}"><svg width="26" height="6" aria-hidden="true">
          <path d="M0,3H26" stroke="currentColor" stroke-width="2" stroke-dasharray="${dash}"/></svg>
          ${key} ${t(zh, english)}</button>`).join("")}
      </div>
      <div class="am-frame">
        <svg class="am-world" viewBox="0 0 360 180" tabindex="0" role="application"
          aria-label="${t("星体角线地图", "Astrocartography map")}. ${tip}">
          <path class="am-land" fill-rule="evenodd"/>
          <path class="am-grid" d="${grid}"/>
          <path class="am-equator" d="M0,90H360M180,0V180"/>
          <g class="am-labels"></g><g class="am-tracks"></g>
          <circle class="am-origin" cx="${180 + source.lon}" cy="${90 - source.lat}" r="1.2"/>
          <g class="am-marker"><circle r="4"/><path d="M-7,0H-2M2,0H7M0,-7V-2M0,2V7"/></g>
        </svg>
      </div>
      <div class="am-tools">
        <output aria-live="polite"></output>
        <button type="button" data-action="home">${t("回到原点", "Origin")}</button>
        <button type="button" data-action="out" aria-label="${t("缩小", "Zoom out")}">−</button>
        <span class="am-scale"></span>
        <button type="button" data-action="in" aria-label="${t("放大", "Zoom in")}">+</button>
        <button type="button" data-action="use">${t("查看此地迁移盘", "Relocate chart")}</button>
      </div>
      <p>${tip} ${t("圆点为原始地点。", "The dot marks the original location.")}</p>
      <div class="am-scroll"><table></table></div>
      <p>${t("虚线与实线对应上方图例。— 表示该纬度无升落交点。采用几何地平线，未计折射和视差。",
        "Line patterns match the legend. A dash means no rise or set at this latitude. Geometric horizon without refraction or parallax.")}
        · Made with Natural Earth</p>`;
    const find = selector => host.querySelector(selector);
    const world = find(".am-world");
    find(".am-land").setAttribute("d", root.AstroLand);
    find('[data-action="use"]').hidden = typeof onLocation !== "function";
    container.replaceChildren(host);

    function selectPoint() {
      const x = 180 + lon, y = 90 - lat;
      const w = 360 / zoom, h = 180 / zoom;
      const left = clamp(x - w / 2, 0, 360 - w);
      const top = clamp(y - h / 2, 0, 180 - h);
      world.setAttribute("viewBox", [left, top, w, h].join(" "));
      find(".am-marker").setAttribute("transform", `translate(${x} ${y}) scale(${1 / zoom})`);
      find(".am-origin").setAttribute("r", 1.4 / zoom);
      const step = 60 / zoom;
      let labels = "";
      for (let a = Math.ceil(left / step) * step; a < left + w - 10 / zoom; a += step) {
        const value = a - 180;
        labels += `<text x="${a + 2 / zoom}" y="${top + 6 / zoom}">${Math.abs(value)}°${value < 0 ? "W" : "E"}</text>`;
      }
      for (let b = Math.ceil((top + 9 / zoom) / step) * step; b < top + h; b += step) {
        const value = 90 - b;
        labels += `<text x="${left + 2 / zoom}" y="${b - 1 / zoom}">${Math.abs(value)}°${value < 0 ? "S" : "N"}</text>`;
      }
      find(".am-labels").setAttribute("font-size", 4 / zoom);
      find(".am-labels").innerHTML = labels;
      find("output").textContent = coord(lat, true) + "  ·  " + coord(lon);
      find(".am-scale").textContent = zoom + "×";
      find('[data-action="out"]').disabled = zoom === 1;
      find('[data-action="in"]').disabled = zoom === 4;
      const keys = Object.keys(angles).filter(k => lines.has(k));
      find("table").innerHTML = `<caption>${t("此纬度的角线经度", "Line longitudes at")} · ${coord(lat, true)}</caption>
        <thead><tr><th>${t("星体", "Body")}</th>${keys.map(k => "<th>" + k + "</th>").join("")}</tr></thead>
        <tbody>${list.filter(b => enabled.has(b.id)).map(b => {
          const values = longitudes(b, chart.gmst, lat);
          return `<tr ${color(b.id)}><th scope="row">${glyph(b.id)}${name(b.id)}</th>${keys.map(k =>
            values[k] === null ? "<td>—</td>" :
            `<td><button type="button" data-lon="${values[k]}" aria-label="${name(b.id)} ${k} ${coord(values[k])}">
              ${coord(values[k])}</button></td>`).join("")}</tr>`;
        }).join("")}</tbody>`;
    }

    function render() {
      for (const btn of host.querySelectorAll("[data-map-body],[data-line]")) {
        const { mapBody:body, line } = btn.dataset;
        const set = body ? enabled : lines;
        const active = set.has(body || line);
        btn.setAttribute("aria-pressed", String(active));
        btn.setAttribute("aria-disabled", String(active && set.size === 1));
      }
      let tracks = "";
      for (const b of list) {
        if (!enabled.has(b.id)) continue;
        const values = longitudes(b, chart.gmst, 0);
        for (const key of lines) {
          const d = key === "MC" || key === "IC" ? meridian(values[key]) : horizonPath(b, chart.gmst, key);
          tracks += `<path ${color(b.id)} d="${d}" stroke-dasharray="${angles[key][2]}">
            <title>${name(b.id)} · ${key}</title></path>`;
        }
      }
      find(".am-tracks").innerHTML = tracks;
      selectPoint();
    }

    world.addEventListener("click", event => {
      const pt = new DOMPoint(event.clientX, event.clientY).matrixTransform(world.getScreenCTM().inverse());
      lat = clamp(90 - pt.y, -90, 90);
      lon = clamp(pt.x - 180, -180, 180);
      selectPoint();
    });
    world.addEventListener("keydown", event => {
      const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
      if (!dir) return;
      event.preventDefault();
      const step = event.shiftKey ? 5 : 1;
      lon = wrap(lon + dir[0] * step);
      lat = clamp(lat + dir[1] * step, -90, 90);
      selectPoint();
    });
    host.addEventListener("click", event => {
      const btn = event.target.closest("button");
      if (!btn || btn.getAttribute("aria-disabled") === "true") return;
      const { mapBody:body, line, action, lon: target } = btn.dataset;
      if (body || line) {
        const set = body ? enabled : lines;
        if (!set.delete(body || line)) set.add(body || line);
        render();
        return;
      }
      if (action === "use") return onLocation(lat, lon);
      if (action === "home") {
        lat = source.lat;
        lon = source.lon;
        zoom = 1;
      }
      if (action === "in") zoom *= 2;
      if (action === "out") zoom /= 2;
      if (target != null) lon = Number(target);
      selectPoint();
      if (target != null) world.focus({ preventScroll: true });
    });
    render();
    return () => host.remove();
  }

  root.AstroMap = { mount, longitudes, horizonPath };
  if (typeof module !== "undefined" && module.exports) module.exports = root.AstroMap;
})(globalThis);
