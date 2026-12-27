"use strict";

(function (root) {
  const dayMs = 86400000;
  const chaldean = ["saturn", "jupiter", "mars", "sun", "venus", "mercury", "moon"];
  const domiciles = ["mars", "venus", "mercury", "moon", "sun", "mercury",
    "venus", "mars", "jupiter", "saturn", "saturn", "jupiter"];
  const exaltations = ["sun", "moon", null, "jupiter", null, "mercury",
    "saturn", null, null, "mars", null, "venus"];
  // Dorothean rulers by element, in day/night/participating order.
  const triplicities = [
    ["sun", "jupiter", "saturn"], ["venus", "moon", "mars"],
    ["saturn", "mercury", "jupiter"], ["venus", "mars", "moon"]
  ];
  // Egyptian bounds: exclusive upper degrees and the corresponding rulers.
  const terms = [
    [[6, 12, 20, 25, 30], ["jupiter", "venus", "mercury", "mars", "saturn"]],
    [[8, 14, 22, 27, 30], ["venus", "mercury", "jupiter", "saturn", "mars"]],
    [[6, 12, 17, 24, 30], ["mercury", "jupiter", "venus", "mars", "saturn"]],
    [[7, 13, 19, 26, 30], ["mars", "venus", "mercury", "jupiter", "saturn"]],
    [[6, 11, 18, 24, 30], ["jupiter", "venus", "saturn", "mercury", "mars"]],
    [[7, 17, 21, 28, 30], ["mercury", "venus", "jupiter", "mars", "saturn"]],
    [[6, 14, 21, 28, 30], ["saturn", "mercury", "jupiter", "venus", "mars"]],
    [[7, 11, 19, 24, 30], ["mars", "venus", "mercury", "jupiter", "saturn"]],
    [[12, 17, 21, 26, 30], ["jupiter", "venus", "mercury", "saturn", "mars"]],
    [[7, 14, 22, 26, 30], ["mercury", "jupiter", "venus", "saturn", "mars"]],
    [[7, 13, 20, 25, 30], ["mercury", "venus", "jupiter", "mars", "saturn"]],
    [[12, 16, 19, 28, 30], ["venus", "jupiter", "mercury", "mars", "saturn"]]
  ];
  const weights = { domicile: 5, exaltation: 4, triplicity: 3, term: 2, face: 1, detriment: -5, fall: -4 };
  const firdarYears = { sun: 10, venus: 8, mercury: 13, moon: 9, saturn: 11, jupiter: 12, mars: 7,
    node: 3, southNode: 2 };
  const releaseYears = [15, 8, 20, 25, 19, 20, 8, 15, 12, 27, 30, 12];

  function normalize(lon) {
    if (!Number.isFinite(lon)) throw new RangeError("Invalid longitude");
    const angle = lon % 360;
    return angle < 0 ? (angle + 360) % 360 : angle || 0;
  }

  function isDay(sect) {
    if (sect !== "day" && sect !== "night") throw new RangeError("Expected day or night sect");
    return sect === "day";
  }

  function ruler(sign) {
    if (!Number.isInteger(sign) || sign < 0 || sign > 11) throw new RangeError("Invalid sign");
    return domiciles[sign];
  }

  function dignity(id, lon, sect) {
    if (!chaldean.includes(id)) throw new RangeError("Expected a classical planet");
    const angle = normalize(lon);
    const sign = Math.floor(angle / 30);
    const degree = angle % 30;
    const [limits, owners] = terms[sign];
    const triplicity = triplicities[sign % 4];
    const rulers = {
      domicile: ruler(sign),
      exaltation: exaltations[sign],
      triplicity: triplicity[isDay(sect) ? 0 : 1],
      term: owners[limits.findIndex(limit => degree < limit)],
      face: chaldean[(2 + Math.floor(angle / 10)) % 7]
    };
    const dignities = Object.keys(rulers).filter(key => rulers[key] === id);
    const opposite = (sign + 6) % 12;
    const debilities = [];
    if (ruler(opposite) === id) debilities.push("detriment");
    if (exaltations[opposite] === id) debilities.push("fall");
    const score = [...dignities, ...debilities].reduce((sum, key) => sum + weights[key], 0);
    return { id, sign, degree, rulers, participating: triplicity[2], dignities, debilities,
      peregrine: !dignities.length, score };
  }

  function longitude(chart, id) {
    return normalize(chart.bodies.find(body => body.id === id)?.lon);
  }

  function sect(chart) {
    const day = isDay(chart.sect);
    const elongation = normalize(longitude(chart, "mercury") - longitude(chart, "sun"));
    const mercury = elongation === 0 || elongation === 180 ? null : elongation > 180 ? "day" : "night";
    const solar = ["sun", "jupiter", "saturn"];
    const lunar = ["moon", "venus", "mars"];
    if (mercury) (mercury === "day" ? solar : lunar).push("mercury");
    return { sect: chart.sect, light: day ? "sun" : "moon", inSect: day ? solar : lunar,
      outOfSect: day ? lunar : solar, mercury };
  }

  function lots(chart) {
    const asc = normalize(chart.houses.asc);
    const direction = isDay(chart.sect) ? 1 : -1;
    const point = (from, to) => {
      const lon = normalize(asc + direction * (to - from));
      const sign = Math.floor(lon / 30);
      const house = chart.houses.cusps ? root.AstroHouses?.houseOf(lon, chart.houses.cusps) ?? null : null;
      return { lon, sign, house, ruler: ruler(sign) };
    };
    const sun = longitude(chart, "sun");
    const moon = longitude(chart, "moon");
    const fortune = point(sun, moon);
    const spirit = point(moon, sun);
    return {
      fortune, spirit,
      eros: point(spirit.lon, longitude(chart, "venus")),
      necessity: point(longitude(chart, "mercury"), fortune.lon),
      courage: point(longitude(chart, "mars"), fortune.lon),
      victory: point(spirit.lon, longitude(chart, "jupiter")),
      nemesis: point(longitude(chart, "saturn"), fortune.lon)
    };
  }

  function receptions(chart) {
    const planets = chart.bodies.filter(body => chaldean.includes(body.id))
      .map(body => dignity(body.id, body.lon, chart.sect));
    const rows = [];
    const reception = (host, guest) => Object.keys(guest.rulers).filter(key => guest.rulers[key] === host.id);
    for (const [i, a] of planets.entries()) {
      for (const b of planets.slice(i + 1)) {
        const by = reception(a, b);
        const reverse = reception(b, a);
        if (by.length) rows.push({ host: a.id, guest: b.id, by, mutual: !!reverse.length, reverse });
        else if (reverse.length) rows.push({ host: b.id, guest: a.id, by: reverse, mutual: false, reverse: [] });
      }
    }
    return rows;
  }

  function profection(chart, age) {
    if (!Number.isSafeInteger(age) || age < 0) throw new RangeError("Expected completed years of age");
    const sign = (Math.floor(normalize(chart.houses.asc) / 30) + age % 12) % 12;
    return { age, house: age % 12 + 1, sign, lord: ruler(sign) };
  }

  function birthTime(chart) {
    const ms = chart.ms ?? (chart.jd - 2440587.5) * dayMs;
    if (!Number.isFinite(ms)) throw new RangeError("Invalid birth time");
    return Math.round(ms);
  }

  function firdaria(chart) {
    const epoch = birthTime(chart);
    const first = chaldean.indexOf(isDay(chart.sect) ? "sun" : "moon");
    const sequence = [...chaldean.slice(first), ...chaldean.slice(0, first), "node", "southNode"];
    const at = age => epoch + Math.round(age * 365.25 * dayMs);
    let age = 0;
    return sequence.map((lord, i) => {
      const years = firdarYears[lord];
      const subperiods = i >= 7 ? [] : Array.from({ length: 7 }, (_, j) => ({
        lord: sequence[(i + j) % 7], start: at(age + j * years / 7), end: at(age + (j + 1) * years / 7)
      }));
      const start = at(age);
      age += years;
      return { lord, start, end: at(age), years, subperiods };
    });
  }

  function releasing(chart, lotKey = "spirit", years = 100) {
    if (!Number.isFinite(years) || years <= 0 || years > 1000) throw new RangeError("Invalid period horizon");
    const points = lots(chart);
    if (!Object.hasOwn(points, lotKey)) throw new RangeError("Unknown lot");
    let sign = points[lotKey].sign;
    if (lotKey === "spirit" && sign === points.fortune.sign) sign = (sign + 1) % 12;
    const epoch = birthTime(chart);
    const periods = [];
    let start = epoch;
    while (start < epoch + years * 360 * dayMs) {
      const end = start + releaseYears[sign] * 360 * dayMs;
      const subperiods = [];
      let cursor = start;
      for (let i = 0; cursor < end; i++) {
        // After one full circuit jump to the sign opposite the parent, then resume zodiacal order.
        const sub = (sign + i + (i >= 12 ? 6 : 0)) % 12;
        const stop = Math.min(end, cursor + releaseYears[sub] * 30 * dayMs);
        subperiods.push({ sign: sub, lord: ruler(sub), start: cursor, end: stop, loosing: i === 12 });
        cursor = stop;
      }
      periods.push({ sign, lord: ruler(sign), start, end, years: releaseYears[sign], subperiods });
      start = end;
      sign = (sign + 1) % 12;
    }
    return periods;
  }

  const api = { ruler, dignity, sect, lots, receptions, profection, firdaria, releasing };
  root.AstroTradition = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
