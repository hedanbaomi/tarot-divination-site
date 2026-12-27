"use strict";

(function (root) {
  const day = 86400000;
  const planets = ["moon", "sun", "mercury", "venus", "mars", "jupiter", "saturn"];
  const names = ["月亮", "太阳", "水星", "金星", "火星", "木星", "土星"];
  const rulers = ["mars", "venus", "mercury", "moon", "sun", "mercury",
    "venus", "mars", "jupiter", "saturn", "saturn", "jupiter"];
  const angles = [0, 60, 90, 120, 180];
  const sign = lon => Math.floor(lon / 30);
  const arc = x => ((x % 360 + 540) % 360) - 180;
  const nearest = separation => angles.reduce((a, b) =>
    Math.abs(a - separation) <= Math.abs(b - separation) ? a : b);

  function solarState(lon, sun) {
    const gap = Math.abs(arc(lon - sun));
    if (gap <= 17 / 60 + 1e-10) return "cazimi";
    if (gap <= 8.5 && sign(lon) === sign(sun)) return "combust";
    return gap <= 17 ? "beams" : "clear";
  }

  // Refine a bracket in either time direction. Keep the bracket if a secant step stalls.
  function refine(start, end, left, right, error) {
    for (let i = 0; i < 28 && Math.abs(end - start) > 1; i++) {
      if (Math.abs(right) < 1e-10) return end;
      const ratio = i < 6 ? left / (left - right) : 0.5;
      const t = Math.round(start + ratio * (end - start));
      if (t === start || t === end) return t;
      const value = error(t);
      if (Math.abs(value) < 1e-9) return t;
      if (value * left > 0) {
        start = t;
        left = value;
      } else {
        end = t;
        right = value;
      }
    }
    return Math.abs(left) < Math.abs(right) ? start : end;
  }

  function calculate(chart, longitude, { house = 7, from = 1, en = false }, full) {
    const { ms, bodies, houses } = chart;
    if (![house, from].every(h => Number.isInteger(h) && h >= 1 && h <= 12))
      throw new RangeError("House numbers must be 1–12");
    const validLon = x => Number.isFinite(x) && x >= 0 && x < 360;
    const body = Object.fromEntries(bodies.map(b => [b.id, b]));
    if (!Number.isSafeInteger(ms) || typeof longitude !== "function" || !validLon(houses.asc)
        || houses.cusps?.length !== 12 || !houses.cusps.every(validLon)
        || planets.some(id => !validLon(body[id]?.lon) || !Number.isFinite(body[id].speed)))
      throw new TypeError("Expected chart time, twelve cusps, seven classical planets and longitude callback");

    const cache = new Map(planets.map(id => [id, new Map([[ms, body[id].lon]])]));
    function lon(id, time) {
      const samples = cache.get(id);
      if (!samples.has(time)) {
        const value = longitude(id, time);
        if (!validLon(value)) throw new RangeError("Invalid ephemeris longitude: " + id);
        samples.set(time, value);
      }
      return samples.get(time);
    }
    const unchanged = (id, t) => sign(lon(id, t)) === sign(body[id].lon);
    const moonLon = body.moon.lon;
    const edge = (sign(moonLon) + 1) * 30;
    const exitError = t => arc(lon("moon", t) - edge);
    const far = ms + 4 * day;
    if (exitError(far) <= 0) throw new RangeError("Moon ingress could not be bracketed");
    const exitMs = refine(ms, far, moonLon - edge, exitError(far), exitError);

    // Geocentric tropical motion. In one day the Moon moves less than 30 degrees relative to any classical planet.
    function contacts(a, b, direction, lunar) {
      const hits = [];
      const step = direction * day;
      let start = ms;
      let previous = lon(a, ms) - lon(b, ms);
      let same = true;
      for (let n = 1; n <= (lunar ? 5 : 30); n++) {
        const end = ms + n * step;
        const current = lon(a, end) - lon(b, end);
        const delta = arc(current - previous);
        const target = (delta > 0 ? Math.floor(previous / 30) + 1 : Math.ceil(previous / 30) - 1) * 30;
        const left = previous - target;
        const right = left + delta;
        const angle = Math.abs(arc(target));
        if (left * right <= 0 && angles.includes(angle)) {
          const t = refine(start, end, left, right, time => arc(lon(a, time) - lon(b, time) - target));
          const sameSign = same && unchanged(a, t) && unchanged(b, t);
          if (t !== ms && (lunar || sameSign)) hits.push({ a, b, angle, ms: t, sameSign });
        }
        same = same && unchanged(a, end) && unchanged(b, end);
        if (!lunar && (!same || hits.length)) break;
        if (lunar && hits.length && (direction < 0 || end >= exitMs)) break;
        previous = current;
        start = end;
      }
      return hits;
    }

    const ascending = (x, y) => x.ms - y.ms;
    const others = planets.slice(1);
    const past = others.flatMap(id => contacts("moon", id, -1, true)).sort(ascending);
    const future = others.flatMap(id => contacts("moon", id, 1, true)).sort(ascending);
    const hits = future.filter(hit => hit.ms < exitMs);
    const moon = { previous: past.at(-1) ?? null, next: future[0] ?? null, exitMs, hits, void: !hits.length };
    const resolved = (from + house - 2) % 12 + 1;
    const querent = rulers[sign(houses.cusps[0])];
    const quesited = rulers[sign(houses.cusps[resolved - 1])];
    const primary = [...new Set([querent, quesited])];
    const flags = [];
    const considerations = [];
    const result = { house: resolved, querent, quesited, moon, flags, considerations };
    const text = (zh, english) => en ? english : zh;
    const name = id => text(names[planets.indexOf(id)], id[0].toUpperCase() + id.slice(1));
    const flag = (kind, zh, english) => flags.push({ kind, text: text(zh, english) });
    const asc = houses.asc % 30;
    if (asc < 3) considerations.push(text("上升在本座前 3°，核实问题是否已经明确。",
      "Ascendant in the first 3°. Check whether the question is settled."));
    if (asc >= 27) considerations.push(text("上升在本座末 3°，核实事情进展。",
      "Ascendant in the last 3°. Check how far events have progressed."));
    if (body.saturn.house === 7) considerations.push(text("土星在七宫，复核判断者的立场和取宫。",
      "Saturn in house 7. Review the reader’s perspective and house selection."));
    if (querent === quesited) considerations.push(text("双方共用宫主星，需另辨征象星。",
      "Both houses share a ruler. Consider another significator."));
    if (moon.void) flag("caution", "月亮换座前不再与其余六曜形成精确主要相位。",
      "No further exact major lunar aspect to another classical planet before ingress.");
    else {
      const { b, angle } = moon.next;
      const soft = [0, 60, 120].includes(angle) && ["venus", "jupiter"].includes(b);
      const hard = [0, 90, 180].includes(angle) && ["mars", "saturn"].includes(b);
      flag(soft ? "support" : hard ? "caution" : "info",
        "月亮下次成相为与" + name(b) + "成 " + angle + "°。",
        "Next lunar aspect is " + angle + "° to " + name(b) + ".");
    }
    const solar = {};
    for (const id of new Set([...primary, "moon"])) {
      const p = body[id];
      const label = name(id);
      if (id !== "sun") {
        solar[id] = solarState(p.lon, body.sun.lon);
        if (solar[id] === "cazimi") flag("support", label + "在日核。", label + " is cazimi.");
        if (solar[id] === "combust") flag("caution", label + "受燃烧。", label + " is combust.");
        if (solar[id] === "beams") flag("caution", label + "在日光下。", label + " is under the beams.");
      }
      if (p.speed < 0) flag("caution", label + "逆行。", label + " is retrograde.");
      if ([1, 4, 7, 10].includes(p.house)) flag("support", label + "落角宫。", label + " is angular.");
      if ([3, 6, 9, 12].includes(p.house)) flag("caution", label + "落果宫。", label + " is cadent.");
      if (rulers[sign(p.lon)] === id) flag("support", label + "入庙。", label + " is in domicile.");
      if (rulers[(sign(p.lon) + 6) % 12] === id) flag("caution", label + "失势。", label + " is in detriment.");
    }
    result.solar = solar;
    if (!full) return result;

    const aspects = [];
    const events = { future: [...future.filter(h => h.sameSign)], past: [...past.filter(h => h.sameSign)] };
    const speed = id => Math.abs(body[id].speed);
    const via = planets.filter(id => !primary.includes(id));
    const fast = via.filter(id => primary.every(other => speed(id) > speed(other)));
    for (const [index, a] of planets.entries()) {
      for (const b of planets.slice(index + 1)) {
        const distance = arc(body[a].lon - body[b].lon);
        const angle = nearest(Math.abs(distance));
        const error = Math.abs(distance) - angle;
        const rate = Math.sign(distance) * (body[a].speed - body[b].speed);
        const orb = Math.abs(error);
        const phase = orb < 1e-8 ? "exact" : Math.abs(rate) < 1e-8 ? "stationary"
          : error * rate < 0 ? "applying" : "separating";
        if (orb <= 8) aspects.push({ a, b, angle, orb, phase });
        if (a === "moon" || primary.length < 2) continue;
        const mediates = fast.includes(a) || fast.includes(b);
        if (mediates || primary.includes(a) || primary.includes(b))
          events.future.push(...contacts(a, b, 1, false));
        if (mediates) events.past.push(...contacts(a, b, -1, false));
      }
    }
    events.future.sort(ascending);
    events.past.sort((a, b) => b.ms - a.ms);
    const joins = (h, id) => h.a === id || h.b === id;
    const connects = (h, a, b) => joins(h, a) && joins(h, b);
    const direct = primary.length === 2 ? events.future.find(h => connects(h, querent, quesited)) ?? null : null;
    const translations = [];
    const collections = [];
    if (primary.length === 2) {
      for (const id of via) {
        if (fast.includes(id)) {
          const previous = events.past.find(h => joins(h, id));
          const next = events.future.find(h => joins(h, id));
          if (previous && next && primary.every(p => joins(previous, p) || joins(next, p)))
            translations.push({ via: id, previous, next });
        }
        if (primary.every(p => speed(id) < speed(p))) {
          const pair = events.future.filter(h => joins(h, id) && primary.some(p => joins(h, p)));
          if (pair.length === 2 && pair[0].ms < pair[1].ms)
            collections.push({ via: id, first: pair[0], second: pair[1] });
        }
      }
    }
    return { ...result, aspects, direct, translations, collections };
  }

  const api = {
    analyze: (chart, longitude, opts = {}) => calculate(chart, longitude, opts, true),
    election: (chart, longitude, opts = {}) => calculate(chart, longitude, opts, false),
    solarState
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.AstroHorary = api;
})(globalThis);
