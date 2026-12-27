/* Local geocentric ephemeris and chart construction. Angles in degrees, time in UTC ms. */
(function (root) {
  "use strict";
  const node = typeof module === "object" && module.exports;
  const A = node ? require("./vendor/astronomy-engine.js") : root.Astronomy;
  const H = node ? require("./astro-houses.js") : root.AstroHouses;
  const P = node ? require("./astro-places.js") : root.AstroPlaces;
  const minorData = node ? require("./astro-minors.js") : root.AstroMinorData;
  const DAY = 86400000, YEAR = 365.24219, RAD = Math.PI / 180;
  const majors = ["sun","moon","mercury","venus","mars","jupiter","saturn","uranus","neptune","pluto"];
  const objects = majors.concat("node", "southNode", "lilith", Object.keys(minorData));
  const optionalPoints = ["node","southNode","lilith","chiron","ceres","pallas","juno","vesta"];
  const defaultPoints = ["node","chiron"];
  const types = ["event","natal","transit","synastry","composite","davison","solar","lunar",
    "progression","arc","horary","election","relocation","draconic"];
  const defaults = { house: "P", zodiac: "tropical", orb: 1, minor: false, trueNode: true, traditional: false };
  const orbs = { 0: 8, 60: 4, 90: 6, 120: 6, 180: 8 };
  const extraOrbs = { 30: 2, 45: 2, 72: 1.5, 135: 2, 144: 1.5, 150: 3 };
  const wrap = deg => ((deg % 360) + 360) % 360;
  const delta = deg => wrap(deg + 180) - 180;
  const midpoint = (a,b) => wrap(a + delta(b-a)/2);
  const sin = deg => Math.sin(deg * RAD);
  const cos = deg => Math.cos(deg * RAD);
  const jd = ms => ms / DAY + 2440587.5;
  const makeTime = ms => A.MakeTime(new Date(Math.round(ms)));
  const decoded = {};
  const ayanamsas = { lahiri: 23.8570923, fagan: 24.7403000, raman: 22.4107910, krishnamurti: 23.7602400 };
  function ayanamsa(t, zodiac) {
    if (!zodiac || zodiac === "tropical") return 0;
    if (!Object.hasOwn(ayanamsas, zodiac)) throw new RangeError("zodiac");
    const T = t.tt / 36525;
    const precession = T * (5028.796195 + T * (1.1054348 + T * (.00007964 - T * .000023857)));
    return ayanamsas[zodiac] + (precession + A.e_tilt(t).dpsi) / 3600;
  }

  // Eight-point interpolation of public Horizons heliocentric ICRF samples.
  function sample(id, epoch) {
    const data = minorData[id];
    if (!decoded[id]) {
      const bytes = Uint8Array.from(atob(data.data), c => c.charCodeAt(0));
      decoded[id] = new DataView(bytes.buffer);
    }
    const table = decoded[id];
    const n = table.byteLength/12;
    const u = (epoch - data.start) / data.step;
    if (u < 0 || u > n - 1) return null;
    const left = Math.max(0, Math.min(n - 8, Math.floor(u)-3));
    const result = [0,0,0];
    for (let i = left; i < left + 8; i++) {
      let weight = 1;
      for (let j = left; j < left + 8; j++) if (j !== i) weight *= (u-j)/(i-j);
      for (let j = 0; j < 3; j++) result[j] += weight * table.getFloat32(i*12+j*4, true);
    }
    return result;
  }

  function minorPosition(id, t) {
    const earth = A.HelioState(A.Body.Earth, t);
    const epoch = t.tt + 2451545;
    let xyz = sample(id, epoch);
    if (!xyz) return null;
    const delay = Math.hypot(xyz[0]-earth.x, xyz[1]-earth.y, xyz[2]-earth.z)/A.C_AUDAY;
    xyz = sample(id, epoch-delay);
    if (!xyz) return null;
    // Light time and first-order annual aberration.
    return new A.Vector(xyz[0]-earth.x+earth.vx*delay, xyz[1]-earth.y+earth.vy*delay,
      xyz[2]-earth.z+earth.vz*delay, t);
  }

  function lunarPoint(id, t, trueNode) {
    const T = t.tt / 36525;
    const nutation = A.e_tilt(t).dpsi/3600;
    const mean = 125.0445479 + T*(-1934.1362891 + T*(.0020754 + T/467441)) + nutation;
    if (id === "lilith") {
      const perigee = 83.3532465 + T*(4069.0137287 - T*(.0103200 + T/80053)) + nutation;
      const u = 180 + perigee - mean;
      return { lon: wrap(mean + Math.atan2(sin(u)*cos(5.145396), cos(u))/RAD),
        lat: Math.asin(sin(u)*sin(5.145396))/RAD };
    }
    let ascending = mean;
    if (trueNode) {
      const v = A.RotateState(A.Rotation_EQJ_ECT(t), A.GeoMoonState(t));
      const hx = v.y*v.vz - v.z*v.vy, hy = v.z*v.vx - v.x*v.vz;
      ascending = Math.atan2(hx, -hy) / RAD;
    }
    return { lon: wrap(ascending + (id === "southNode" ? 180 : 0)), lat: 0 };
  }

  function apparent(id, t, trueNode) {
    if (id === "node" || id === "southNode" || id === "lilith") return lunarPoint(id,t,trueNode);
    const vector = minorData[id] ? minorPosition(id,t) : A.GeoVector(id[0].toUpperCase()+id.slice(1),t,true);
    if (!vector) return null;
    const ecl = A.Ecliptic(vector);
    return { lon: ecl.elon, lat: ecl.elat, distance: vector.Length() };
  }

  function longitude(id, ms, settings = defaults) {
    const time = makeTime(ms);
    const p = apparent(id, time, settings.trueNode !== false);
    return p ? wrap(p.lon - ayanamsa(time,settings.zodiac)) : NaN;
  }

  function equatorial(lon, lat, eps) {
    const y = sin(lon)*cos(lat)*cos(eps) - sin(lat)*sin(eps);
    const z = sin(lon)*cos(lat)*sin(eps) + sin(lat)*cos(eps);
    return { ra: wrap(Math.atan2(y,cos(lon)*cos(lat))/RAD), dec: Math.asin(Math.max(-1, Math.min(1,z)))/RAD };
  }

  function position(id, ms, settings = defaults, time = makeTime(ms)) {
    const pos = apparent(id,time,settings.trueNode !== false);
    if (!pos) return null;
    const step = DAY / 48;
    const past = longitude(id, ms - step, settings), future = longitude(id, ms + step, settings);
    if (!Number.isFinite(past + future)) return null;
    return { id, ...pos, ...equatorial(pos.lon,pos.lat,A.e_tilt(time).tobl),
      lon: wrap(pos.lon - ayanamsa(time,settings.zodiac)), speed: delta(future-past)*24 };
  }

  // A single table compares the moving bodies to the radix for all double wheels.
  function aspects(first, second, settings = defaults, moving = false) {
    const out = [];
    const same = first === second;
    const cuts = settings.minor ? { ...orbs, ...extraOrbs } : orbs;
    for (const [i,a] of first.entries()) {
      for (const [j,b] of second.entries()) {
        if (same && (j <= i || (a.id === "node" && b.id === "southNode"))) continue;
        const arc = delta(a.lon-b.lon);
        const separation = Math.abs(arc);
        let best;
        for (const key of Object.keys(cuts)) {
          const angle = +key;
          const base = settings.orbs?.[key] ?? cuts[key];
          if (base === 0) continue;
          const orb = Math.abs(separation-angle);
          const luminary = [a.id,b.id].some(id => id === "sun" || id === "moon");
          const limit = (base+(luminary && orbs[key] ? 1 : 0)) * (settings.orb ?? 1);
          if (orb > limit || (best && orb >= best.orb)) continue;
          const rate = a.speed - (moving ? 0 : b.speed);
          // Two separate birth instants have no shared direction of motion.
          // We do not estimate diurnal angular speeds from a static wheel.
          const timed = (same || moving) && !["asc","mc"].includes(a.id) &&
            (moving || !["asc","mc"].includes(b.id));
          const applying = !timed || orb < 1e-5 || Math.abs(rate) < 1e-7 ? null :
            Math.abs(Math.abs(delta(arc+rate/1440))-angle) < orb;
          best = { a: a.id, b: b.id, angle, orb, applying, limit };
        }
        if (best) out.push(best);
      }
    }
    return out.sort((a,b) => a.orb-b.orb);
  }

  function angles(houses) {
    return !houses ? [] : ["asc","mc"].map(id => ({ id,lon:houses[id],speed:0,lat:0 }));
  }
  function bodiesForAspects(chart, settings) {
    const selected=settings.points??defaultPoints;
    return chart.bodies.filter(b => majors.slice(0,settings.traditional ? 7 : 10).includes(b.id)
      || (!settings.traditional && selected.includes(b.id))).concat(angles(chart.houses));
  }
  function decorate(chart, settings) {
    const cusps = chart.houses?.cusps;
    for (const body of chart.bodies) body.house = cusps ? H.houseOf(body.lon,cusps) : null;
    const points = bodiesForAspects(chart,settings);
    chart.aspects = aspects(points,points,settings);
    return chart;
  }

  function houseFrame(armc, lat, eps, system, offset) {
    const houses = H.calculate({armc,lat,eps,system});
    for (const id of ["asc","mc","vertex","east"]) houses[id] = wrap(houses[id]-offset);
    houses.cusps = houses.cusps.map((x,i) => system === "W" ?
      wrap(Math.floor(houses.asc/30)*30 + i*30) : wrap(x-offset));
    return houses;
  }

  function instant(source) {
    return P.resolve(source.unknown ? {...source, time:"12:00", fold:0} : source);
  }

  function chart(source, settings = defaults, ms = instant(source).ms, ids = objects) {
    const time = makeTime(ms), eps = A.e_tilt(time).tobl;
    const offset = ayanamsa(time,settings.zodiac), gmst = A.SiderealTime(time)*15;
    const armc = wrap(gmst + source.lon);
    const houses = source.unknown ? null : houseFrame(armc,source.lat,eps,settings.house || "P",offset);
    const bodies = ids.map(id => position(id,ms,settings,time)).filter(Boolean);
    const sun = bodies.find(b => b.id === "sun");
    const altitude = sun && A.Horizon(time,new A.Observer(source.lat,source.lon,0),sun.ra/15,sun.dec).altitude;
    return decorate({ ms, jd: jd(ms), source, offset, eps, gmst, houses, bodies,
      sect: houses && sun ? altitude >= 0 ? "day" : "night" : null },settings);
  }

  function crossing(fn, lo, hi) {
    const negative = fn(lo) < 0;
    while (hi - lo > 200) {
      const mid = (lo+hi)/2;
      if ((fn(mid) < 0) === negative) lo = mid;
      else hi = mid;
    }
    return Math.round((lo+hi)/2);
  }

  function nearestReturn(id, target, ms, settings) {
    const step = (id === "moon" ? 2 : 22) * DAY;
    const difference = t => delta(longitude(id,t,settings)-target);
    let best;
    let lo = ms - 10 * step, prev = difference(lo);
    for (let i = 0; i < 20; i++) {
      const hi = lo + step, now = difference(hi);
      if (prev <= 0 && now >= 0 && now - prev < 90) {
        const exact = crossing(difference,lo,hi);
        if (best === undefined || Math.abs(ms-exact) < Math.abs(ms-best)) best = exact;
      }
      prev = now;
      lo = hi;
    }
    if (best === undefined) throw new RangeError("return");
    return best;
  }

  function shifted(base, amount, settings, draconic = false) {
    const houses = base.houses ? {...base.houses} : null;
    const shift = v => wrap(v+amount);
    if (houses) {
      for (const k of ["asc","mc","vertex","east"]) houses[k] = shift(houses[k]);
      houses.cusps = houses.cusps.map(shift);
      if (draconic && settings.house === "W") {
        houses.cusps = houses.cusps.map((_,i) => wrap((Math.floor(houses.asc/30)+i)*30));
      }
    }
    const bodies = base.bodies.map(b => ({...b, lon:shift(b.lon),speed:draconic ? b.speed : 0}));
    return decorate({...base,houses,bodies,derived:true,shift:amount},settings);
  }

  function geographicalMidpoint(a,b) {
    const d = b.lon-a.lon, x = cos(a.lat)+cos(b.lat)*cos(d), y = cos(b.lat)*sin(d), z = sin(a.lat)+sin(b.lat);
    if (Math.hypot(x,y,z) < 1e-10) throw new RangeError("antipodes");
    return { lat: Math.atan2(z,Math.hypot(x,y))/RAD, lon: delta(a.lon+Math.atan2(y,x)/RAD) };
  }

  function compose({type,source,second,settings}) {
    if (!types.includes(type)) throw new RangeError("type");
    const base = chart(source, settings);
    const report = { type, base, chart: base, outer:null, cross:[] };
    if (["natal","event","horary","election"].includes(type)) return report;
    if (type === "draconic") {
      report.chart = shifted(base,-base.bodies.find(p => p.id==="node").lon,settings,true);
      return report;
    }
    const at = type === "relocation" ? base.ms : instant(second).ms;
    const target = {...second,unknown:source.unknown || second.unknown};
    switch (type) {
      case "relocation":
        report.chart = chart({...target,unknown:source.unknown},settings,base.ms);
        break;
      case "composite": {
        const partner = chart(second,settings,at);
        const common = geographicalMidpoint(source,second);
        const houses = target.unknown ? null : houseFrame(midpoint(base.houses.armc, partner.houses.armc),
          common.lat,(base.eps+partner.eps)/2,settings.house,(base.offset+partner.offset)/2);
        const bodies = base.bodies.flatMap(a => {
          const b = partner.bodies.find(item => item.id===a.id);
          return b ? [{ id:a.id,lon:midpoint(a.lon,b.lon),lat:(a.lat+b.lat)/2,speed:0 }] : [];
        });
        report.chart = decorate({ ...base,derived:true,source:{...common,zone:"UTC",unknown:target.unknown},
          bodies, houses,sect:null,ms:(base.ms+at)/2,jd:jd((base.ms+at)/2) },settings);
        break;
      }
      case "davison":
        report.chart = chart({...geographicalMidpoint(source,second),zone:"UTC",unknown:target.unknown},
          settings, (base.ms+at)/2);
        break;
      case "progression":
      case "arc": {
        const progressed = chart(source,settings,base.ms + (at-base.ms)/YEAR);
        report.outer = type === "arc" ? shifted(base,wrap(progressed.bodies[0].lon-base.bodies[0].lon),settings) : progressed;
        break;
      }
      case "solar":
      case "lunar": {
        const body = type === "solar" ? base.bodies[0] : base.bodies[1];
        report.outer = chart(target,settings,nearestReturn(body.id,body.lon,at,settings));
        break;
      }
      default: report.outer = chart(second,settings,at);
    }
    if (report.outer) {
      for (const p of report.outer.bodies) p.natalHouse = base.houses ? H.houseOf(p.lon,base.houses.cusps) : null;
      const first = bodiesForAspects(report.outer,settings), secondSet = bodiesForAspects(base,settings);
      report.cross = type === "synastry" ? aspects(secondSet,first,settings) : aspects(first,secondSet,settings,true);
    }
    return report;
  }

  // Reflect about the solstice axis in tropical coordinates and convert back.
  function antiscia(lon,offset=0) {
    const anti=wrap(180-(lon+offset)-offset);
    return {anti,contra:wrap(anti+180)};
  }
  const api = { DAY,YEAR,RAD,wrap,delta,midpoint,antiscia,jd,majors,objects,types,defaults,orbs,extraOrbs,
    ayanamsa,equatorial,longitude,position,chart,instant,compose,aspects,angles,nearestReturn,crossing,
    optionalPoints,defaultPoints,bodiesForAspects };
  root.AstroEngine = api;
  if (node) module.exports = api;
})(globalThis);
