(function (root) {
  "use strict";

  const SYSTEMS = Object.freeze(["P", "W", "E", "O", "R", "C", "K", "B", "V", "X", "M", "T"]);
  const rad = Math.PI / 180;
  const sin = angle => Math.sin(angle * rad);
  const cos = angle => Math.cos(angle * rad);
  const tan = angle => Math.tan(angle * rad);
  const wrap = angle => ((angle % 360) + 360) % 360;
  const clean = n => Math.abs(n) < 1e-14 ? 0 : n;
  const angleOf = (y, x) => wrap(Math.atan2(clean(y), clean(x)) / rad);

  function houseOf(lon, cusps) {
    if (!Number.isFinite(lon) || !Array.isArray(cusps) || cusps.length !== 12 || !cusps.every(Number.isFinite)) {
      throw new TypeError("Expected a longitude and twelve house cusps");
    }
    const direction = wrap(cusps[1] - cusps[0]) > 180 ? -1 : 1;
    const distance = wrap(direction * (lon - cusps[0]));
    for (let i = 11; i > 0; --i) {
      if (distance >= wrap(direction * (cusps[i] - cusps[0]))) return i + 1;
    }
    return 1;
  }

  function calculate({ armc, lat, eps, system = "P" }) {
    if (![armc, lat, eps].every(Number.isFinite) || Math.abs(lat) >= 90 || eps < 0 || eps >= 90) {
      throw new RangeError("Invalid ARMC, geographic latitude or obliquity");
    }
    if (!SYSTEMS.includes(system)) throw new RangeError("Unsupported house system");
    armc = wrap(armc);
    const ce = cos(eps);
    const se = sin(eps);
    const slope = tan(lat);
    if (clean(cos(armc)) === 0 && clean(ce * sin(armc) + se * slope) === 0) {
      throw new RangeError("The ecliptic coincides with the horizon, so the ascendant is undefined");
    }
    const meridian = ra => angleOf(sin(ra), ce * cos(ra));
    const rising = ra => angleOf(cos(ra), -ce * sin(ra) - se * slope);
    const east = meridian(armc + 90);
    const upper = meridian(armc);
    const horizon = rising(armc);
    const inverted = wrap(horizon - upper) > 180;
    const polar = Math.abs(lat) >= 90 - eps;
    const requested = system;
    if (polar && (system === "P" || system === "K")) system = "O";

    // The vertex lies on the western half of the prime vertical, including inside the tropics.
    const s = Math.abs(sin(lat));
    let vertex = angleOf(-cos(armc) * s, ce * sin(armc) * s - se * cos(lat) * (lat < 0 ? -1 : 1));
    const vertexArc = wrap(vertex - upper);
    if (Math.abs(lat) <= eps && vertexArc > 0 && vertexArc < 180) vertex = wrap(vertex + 180);

    // At high latitudes these planes can intersect the ecliptic in reverse zodiacal order.
    const reverse = inverted && ["R", "C", "T"].includes(system);
    const asc = inverted ? wrap(horizon + 180) : horizon;
    const mc = reverse ? wrap(upper + 180) : upper;
    const quadrant = wrap(asc - mc);
    const ascRA = angleOf(ce * sin(asc), cos(asc));
    const semiArc = wrap(ascRA - armc);
    const adFactor = slope * tan(eps);
    const kochArc = system === "K" ? 90 + Math.asin(adFactor * sin(armc)) / rad : 0;

    // Placidus divides the semi-arc of the cusp itself. Solve in right ascension.
    function placidus(step) {
      const day = step < 3;
      const fraction = (day ? step : 6 - step) / 3;
      let low = armc;
      let high = armc + 180;
      for (let i = 0; i < 48; i++) {
        const ra = (low + high) / 2;
        const ad = Math.asin(adFactor * sin(ra)) / rad;
        const target = day ? fraction * (90 + ad) : 180 - fraction * (90 - ad);
        if (ra - armc < target) low = ra;
        else high = ra;
      }
      return meridian((low + high) / 2);
    }

    // Intersection of each house plane with the ecliptic, in local equatorial axes.
    function plane(x, y, z) {
      const u = x * sin(armc) + y * cos(armc);
      const v = x * cos(armc) - y * sin(armc);
      const lon = angleOf(u, ce * v - se * z);
      return reverse ? wrap(lon + 180) : lon;
    }

    function cusp(step) {
      const angle = step * 30;
      const offset = angle - 90;
      const trisect = arc => step < 3 ? step * arc / 3 : arc + (step - 3) * (180 - arc) / 3;
      if (system === "W") return wrap(Math.floor(asc / 30) * 30 + offset);
      if (system === "E" || system === "V") return wrap(asc + offset - (system === "V" ? 15 : 0));
      if (system === "X") return meridian(armc + angle);
      if (system === "M") return angleOf(ce * sin(armc + angle), cos(armc + angle));
      if (step === 0) return mc;
      if (step === 3) return asc;
      switch (system) {
        case "O": return wrap(mc + trisect(quadrant));
        case "B": return meridian(armc + trisect(semiArc));
        case "P": return placidus(step);
        case "K": return rising(armc + (step - 3) * kochArc / 3);
        case "R": return plane(cos(angle), sin(angle), slope * sin(angle));
        case "C": return plane(cos(angle), cos(lat) * sin(angle), sin(lat) * sin(angle));
        case "T": return plane(cos(angle), sin(angle), slope * (1 - Math.abs(offset) / 90));
      }
    }

    const cusps = Array(12);
    for (let step = 0; step < 6; step++) {
      const lon = cusp(step);
      cusps[(step + 9) % 12] = lon;
      cusps[step + 3] = wrap(lon + 180);
    }
    // Topocentric planes can cross in polar regions, leaving overlapping houses.
    if (system === "T" && cusps.some((lon, i) => houseOf(lon, cusps) !== i + 1)) {
      return { ...calculate({ armc, lat, eps, system: "O" }), fallback: requested };
    }
    return { asc, mc, cusps, vertex, east, armc, system, fallback: requested === system ? null : requested };
  }

  const api = Object.freeze({ SYSTEMS, calculate, houseOf });
  root.AstroHouses = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
