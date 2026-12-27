(function (root) {
  "use strict";

  const KEY = "quareia-astrology-v1";
  const HOME_KEY = "quareia-astro-home-v1";
  // A destination WebView may have older time zone data. Preserve regional
  // identifiers in backups and require local support when calculating a chart.
  const REGIONAL_ZONE = /^(?:Africa|America|Antarctica|Arctic|Asia|Atlantic|Australia|Europe|Indian|Pacific|Etc)\/[A-Za-z_][A-Za-z0-9_+-]*(?:\/[A-Za-z_][A-Za-z0-9_+-]*)?$/;
  const TYPES = ["natal", "transit", "synastry", "composite", "davison", "solar", "lunar",
    "progression", "arc", "horary", "election", "relocation", "event", "draconic"];
  const ZODIACS = ["tropical", "lahiri", "fagan", "raman", "krishnamurti"];
  const POINTS = ["node","southNode","lilith","chiron","ceres","pallas","juno","vesta"];
  const ANGLES = ["0","30","45","60","72","90","120","135","144","150","180"];

  function check(ok, field) {
    if (!ok) throw new TypeError("Invalid astrology " + field);
  }

  // Fixed key order makes comparisons independent of the JSON writer.
  function fields(value, names) {
    check(value && typeof value === "object" && !Array.isArray(value) &&
      Reflect.ownKeys(value).length === names.length, "object");
    const result = {};
    for (const name of names) {
      check(Object.prototype.hasOwnProperty.call(value, name), name);
      result[name] = value[name];
    }
    return result;
  }

  function timestamp(value) {
    return Number.isSafeInteger(value) && value >= 0 && value <= 8640000000000000;
  }

  function source(input) {
    const s = fields(input, ["name", "date", "time", "zone", "fold", "place", "lat", "lon", "unknown"]);
    check(typeof s.name === "string" && typeof s.place === "string", "name or place");
    check(typeof s.unknown === "boolean" && [0, 1].includes(s.fold), "time flags");
    check(typeof s.date === "string" && /^(?:1\d{3}|2[0-4]\d{2}|2500)-\d{2}-\d{2}$/.test(s.date) &&
      Number.isFinite(Date.parse(s.date)) && new Date(s.date).toISOString().startsWith(s.date), "date");
    check(typeof s.time === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(s.time), "time");
    check(Number.isFinite(s.lat) && Math.abs(s.lat) < 90, "latitude");
    check(Number.isFinite(s.lon) && Math.abs(s.lon) <= 180, "longitude");
    check(typeof s.zone === "string" && s.zone.length > 0, "zone");
    if (/^[+-]/.test(s.zone)) {
      check(/^[+-](?:(?:0\d|1[0-3]):[0-5]\d|14:00)$/.test(s.zone), "offset");
    } else {
      if (!REGIONAL_ZONE.test(s.zone)) new Intl.DateTimeFormat("en", { timeZone: s.zone });
    }
    return s;
  }

  function settings(input) {
    const names = ["house", "zodiac", "orb", "minor", "trueNode", "traditional"];
    for(const k of ["method","points","orbs"])if(input&&Object.hasOwn(input,k))names.push(k);
    const s = fields(input, names);
    check(typeof s.house === "string" && /^[PWEORCKBVXMT]$/.test(s.house), "house");
    check(ZODIACS.includes(s.zodiac), "zodiac");
    check(Number.isFinite(s.orb) && s.orb >= 0.1 && s.orb <= 3, "orb");
    check([s.minor, s.trueNode, s.traditional].every(v => typeof v === "boolean"), "settings flags");
    if (names.includes("method")) check(["auto","modern","classical","ancient","horary","election","sports","medical","pet","quareia"].includes(s.method), "method");
    if (names.includes("points")) {
      check(Array.isArray(s.points) && s.points.length<=POINTS.length && new Set(s.points).size===s.points.length &&
        s.points.every(id=>POINTS.includes(id)),"points");
      s.points=POINTS.filter(id=>s.points.includes(id));
    }
    if (names.includes("orbs")) {
      check(s.orbs && typeof s.orbs==="object" && !Array.isArray(s.orbs),"orbs");
      const keys=Reflect.ownKeys(s.orbs);
      check(keys.every(k=>ANGLES.includes(k)&&Number.isFinite(s.orbs[k])&&s.orbs[k]>=0&&s.orbs[k]<=15),"aspect limits");
      s.orbs=Object.fromEntries(keys.map(k=>[k,s.orbs[k]]));
    }
    return s;
  }

  function record(input) {
    const r = fields(input, ["id", "createdAt", "updatedAt", "title", "type", "source", "second",
      "settings", "notes", "journal"]);
    check(typeof r.id === "string" && r.id.trim(), "id");
    check(timestamp(r.createdAt) && timestamp(r.updatedAt) && r.updatedAt >= r.createdAt, "timestamps");
    check(typeof r.title === "string" && typeof r.notes === "string", "title or notes");
    check(TYPES.includes(r.type), "type");
    r.source = source(r.source);
    r.second = source(r.second);
    r.settings = settings(r.settings);
    if (r.settings.method === "medical") check(["natal","event","horary"].includes(r.type), "medical chart type");
    if (r.settings.method === "sports") check(["event","horary"].includes(r.type), "sports chart type");
    check(Array.isArray(r.journal), "journal");
    r.journal = Array.from(r.journal, entry => {
      const keys = ["time", "topic", "text"];
      if (Object.hasOwn(entry, "lesson")) keys.push("lesson");
      if (Object.hasOwn(entry, "diagram")) keys.push("diagram");
      if (Object.hasOwn(entry, "observation")) keys.push("observation");
      const j = fields(entry, keys);
      check(timestamp(j.time) && typeof j.topic === "string" && typeof j.text === "string", "journal entry");
      if (keys.includes("observation")) check(typeof j.observation === "string", "observation");
      if (keys.includes("lesson")) check(typeof j.lesson === "string" && /^[a-z0-9-]{1,48}$/.test(j.lesson), "lesson");
      if (keys.includes("diagram")) {
        const diagram = fields(j.diagram, ["ms", "colors", "planets", "houses"]);
        check(Number.isSafeInteger(diagram.ms) && diagram.ms >= Date.UTC(1000, 0) && diagram.ms < Date.UTC(2501, 0), "diagram date");
        check(typeof diagram.houses === "boolean" && Array.isArray(diagram.colors) && diagram.colors.length === 5 &&
          diagram.colors.every(v => typeof v === "string" && /^#[a-fA-F0-9]{6}$/.test(v)), "diagram colors");
        check(Array.isArray(diagram.planets) && diagram.planets.length >= 1 && diagram.planets.length <= 3 &&
          new Set(diagram.planets).size === diagram.planets.length &&
          diagram.planets.every(v => ["sun","moon","mercury","venus","mars","jupiter","saturn","uranus","neptune","pluto","chiron"].includes(v)), "diagram planets");
        j.diagram = diagram;
      }
      return j;
    });
    return r;
  }

  function validateRecords(records) {
    check(Array.isArray(records), "records");
    const ids = new Set();
    return Array.from(records, input => {
      const r = record(input);
      check(!ids.has(r.id), "duplicate ID");
      ids.add(r.id);
      return r;
    });
  }

  function newId(ids) {
    let id;
    do {
      id = root.crypto && root.crypto.randomUUID ? root.crypto.randomUUID()
        : "astro-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
    } while (ids.has(id));
    return id;
  }

  function validateHome(input) {
    const home = fields(input, ["name", "nameEn", "zone", "lat", "lon"]);
    for (const name of [home.name, home.nameEn]) {
      check(typeof name === "string" && name.length <= 100 && name === name.trim() &&
        /\p{L}/u.test(name) && !/[\p{C}<>\p{Zl}\p{Zp}]/u.test(name), "city name");
    }
    check(Number.isFinite(home.lat) && Math.abs(home.lat) < 90, "latitude");
    check(Number.isFinite(home.lon) && Math.abs(home.lon) <= 180, "longitude");
    check(typeof home.zone === "string" && home.zone.length <= 80 &&
      /^[A-Za-z][A-Za-z0-9_+/-]*$/.test(home.zone), "zone");
    if (!REGIONAL_ZONE.test(home.zone)) new Intl.DateTimeFormat("en", { timeZone: home.zone });
    return home;
  }

  function createStore(storage) {
    function loadHome() {
      const raw = storage.getItem(HOME_KEY);
      return raw === null ? null : validateHome(JSON.parse(raw));
    }

    function saveHome(input) {
      const home = validateHome(input);
      const raw = JSON.stringify(home);
      storage.setItem(HOME_KEY, raw);
      if (storage.getItem(HOME_KEY) !== raw) throw new Error("Astrology city was not persisted");
      return home;
    }

    function clearHome() {
      storage.removeItem(HOME_KEY);
      if (storage.getItem(HOME_KEY) !== null) throw new Error("Astrology city was not cleared");
    }

    function list() {
      if (!storage) throw new Error("Astrology storage unavailable");
      const raw = storage.getItem(KEY);
      if (raw === null) return [];
      return validateRecords(JSON.parse(raw)).sort((a, b) => b.updatedAt - a.updatedAt);
    }

    function write(records) {
      const raw = JSON.stringify(records);
      storage.setItem(KEY, raw);
      if (storage.getItem(KEY) !== raw) throw new Error("Astrology archive was not persisted");
    }

    function conflict() {
      throw Object.assign(new Error("Astrology archive changed in another view"),{code:"chart-changed"});
    }

    function save(input,{existing=false}={}) {
      const rows = list();
      const prev = rows.find(row => row.id === input.id);
      if(existing && !prev)conflict();
      const now = Date.now();
      const next = record({
        notes: "", journal: [], ...prev, ...input,
        id: input.id === undefined ? newId(new Set(rows.map(r => r.id))) : input.id,
        createdAt: prev ? prev.createdAt : (input.createdAt === undefined ? now : input.createdAt),
        updatedAt: prev ? Math.min(8640000000000000,Math.max(now, prev.updatedAt+1)) : (input.updatedAt === undefined ? now : input.updatedAt)
      });
      if(prev && input.updatedAt!==undefined && prev.updatedAt!==input.updatedAt) {
        // A stale view can add to an unchanged chart but cannot replace new
        // birth data, the title or notes. Journal entries are append-only.
        const base=r=>JSON.stringify({...r,updatedAt:0,journal:[]});
        if(base(prev)!==base(next))conflict();
        const present=new Set(prev.journal.map(j=>JSON.stringify(j)));
        const additional=next.journal.filter(j=>!present.has(JSON.stringify(j)));
        next.journal=additional.concat(prev.journal);
      }
      write([next, ...rows.filter(row => row.id !== next.id)]);
      return next;
    }

    function remove(id,updatedAt) {
      const rows = list();
      if(updatedAt!==undefined&&rows.some(r=>r.id===id&&r.updatedAt!==updatedAt))conflict();
      const kept = rows.filter(row => row.id !== id);
      if (kept.length === rows.length) return false;
      write(kept);
      return true;
    }

    function merge(records, home) {
      const incoming = validateRecords(records);
      const rows = list();
      const ids = new Set(rows.map(r => r.id));
      // Ignore only identity, so retrying a remapped import cannot duplicate it.
      const content = r => JSON.stringify({ ...r, id: "" });
      const known = new Set(rows.map(content));
      const summary = { imported: 0, skipped: 0, remapped: 0 };
      for (const r of incoming) {
        const key = content(r);
        if (known.has(key)) {
          summary.skipped++;
          continue;
        }
        if (ids.has(r.id)) {
          r.id = newId(ids);
          summary.remapped++;
        }
        ids.add(r.id);
        known.add(key);
        rows.push(r);
        summary.imported++;
      }
      if (home === undefined || loadHome()) {
        if (home !== undefined) summary.skipped++;
        if (summary.imported) write(rows);
        return summary;
      }
      // Only a newly added city needs undoing if the archive exceeds quota.
      const saved = saveHome(home);
      try {
        if (summary.imported) write(rows);
      } catch (error) {
        if (storage.getItem(HOME_KEY) === JSON.stringify(saved)) clearHome();
        throw error;
      }
      summary.imported++;
      return summary;
    }

    return { list, save, remove, merge, loadHome, saveHome, clearHome };
  }

  // Access localStorage lazily so a blocked origin can still validate backup files.
  const api = {
    createStore, validateRecords, validateHome,
    loadHome: () => createStore(root.localStorage).loadHome(),
    saveHome: input => createStore(root.localStorage).saveHome(input),
    clearHome: () => createStore(root.localStorage).clearHome(),
    list: () => createStore(root.localStorage).list(),
    save: (input,options) => createStore(root.localStorage).save(input,options),
    remove: (id,updatedAt) => createStore(root.localStorage).remove(id,updatedAt),
    merge: (input, home) => createStore(root.localStorage).merge(input, home)
  };
  root.AstroStore = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
