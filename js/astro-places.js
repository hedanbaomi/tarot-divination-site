(function (root) {
  "use strict";

  const minute = 60000;
  const day = 1440 * minute;
  let formatter;

  function fail(code) {
    throw Object.assign(new Error(code), { code });
  }

  function offsetAt(ms, zone) {
    if (typeof zone !== "string" || !zone.trim()) fail("zone");
    if (/^[+-]/.test(zone)) {
      const parts = /^([+-])(\d{2}):(\d{2})$/.exec(zone);
      if (!parts || +parts[2] > 23 || +parts[3] > 59) fail("zone");
      return (parts[1] === "-" ? -1 : 1) * (+parts[2] * 60 + +parts[3]) * minute || 0;
    }
    if (formatter?.zone !== zone) {
      try {
        formatter = { zone, fmt: new Intl.DateTimeFormat("en-US", {
          timeZone: zone, calendar: "gregory", numberingSystem: "latn", hourCycle: "h23",
          year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric"
        }) };
      } catch {
        fail("zone");
      }
    }
    const p = {};
    for (const { type, value } of formatter.fmt.formatToParts(ms)) p[type] = Number(value);
    const wall = Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second);
    return wall - Math.floor(ms / 1000) * 1000;
  }

  function local(ms, zone) {
    if (!Number.isFinite(ms) || ms < Date.UTC(999, 0) || ms >= Date.UTC(2502, 0)) fail("invalid");
    const offset = offsetAt(Math.floor(ms), zone);
    const iso = new Date(Math.floor(ms) + offset).toISOString();
    return { date: iso.slice(0, 10), time: iso.slice(11, 19), offset: offset / minute };
  }

  // A local clock value alone cannot distinguish the two sides of a DST fold.
  function localInput(ms, zone) {
    const {date,time}=local(ms,zone);
    const earlier=resolve({date,time,zone,fold:0});
    const fold=earlier.ambiguous && Math.abs(earlier.ms-ms)>=1000 ? 1 : 0;
    return {date,time,fold};
  }

  // A datetime-local control normalizes an integral minute to HH:mm.
  // Preserve a preselected second occurrence when only formatting changed.
  function editedInstant(date,time,zone,previous) {
    const prev=localInput(previous,zone);
    const same=prev.date===date && (time.length===5?prev.time.slice(0,5):prev.time)===time;
    return resolve({date,time,zone,fold:same?prev.fold:0});
  }

  function resolve(input) {
    const { date, time, zone, fold = 0 } = input || {};
    if (typeof date !== "string" || !/^\d{4}-\d\d-\d\d$/.test(date) ||
        typeof time !== "string" || !/^\d\d:\d\d(:\d\d)?$/.test(time) || ![0, 1].includes(fold)) fail("invalid");
    const stamp = date + "T" + time + (time.length === 5 ? ":00" : "") + ".000Z";
    const wall = Date.parse(stamp);
    if (!Number.isFinite(wall) || wall < Date.UTC(1000, 0) || wall >= Date.UTC(2501, 0) ||
        new Date(wall).toISOString() !== stamp) fail("invalid");

    // Probe both sides of the transition, then require an exact wall-clock round trip.
    const offsets = new Set([wall - day, wall, wall + day].map(ms => offsetAt(ms, zone)));
    const matches = [...offsets].map(delta => wall - delta)
      .filter(ms => ms + offsetAt(ms, zone) === wall).sort((a, b) => a - b);
    if (!matches.length) fail("gap");
    const ms = matches[fold] ?? matches[0];
    return { ms, offset: (wall - ms) / minute, ambiguous: matches.length > 1 };
  }

  const atlas = typeof module !== "undefined" && module.exports ? require("./astro-atlas.js") : root.AstroAtlas;
  let index;

  function normalize(value) {
    return value.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f\s'’.,，·()（）-]/g, "");
  }

  function search(query, limit = 12) {
    if (typeof query !== "string" || !Number.isInteger(limit) || limit < 1) return [];
    const key = normalize(query);
    if (!key) return [];
    if (!index) {
      index = atlas.places.map(([zh, en, group, lat, lon, aliases = ""]) => {
        const [country, zone, region] = atlas.groups[group];
        const name = (zh || en) + (region ? "（" + region + "）" : "");
        const keys = normalize([zh, en, aliases].join("|"));
        const area = normalize(region);
        const context = normalize([country, region, country + (zh || en), area + zh, zh + area, en + area].join("|"));
        return { keys: "|" + keys + "|", context, place: { name, nameEn: en, country, lat, lon, zone } };
      });
    }

    const hits = [[], [], [], []];
    const prefix = "|" + key;
    const exact = prefix + "|";
    const address = key.replace(/[省市](?=.)/g, "");
    for (const { keys, context, place } of index) {
      const rank = keys.includes(exact) ? 0 : keys.includes(prefix) ? 1 : keys.includes(key) ? 2 :
        context.includes(address) ? 3 : -1;
      if (rank !== -1 && hits[rank].length < limit) hits[rank].push(place);
      if (hits[0].length === limit) break;
    }
    return hits.flat().slice(0, limit).map(place => ({ ...place }));
  }

  // A nearby town suggests a time zone, never a replacement for the pin.
  function nearest(lat,lon) {
    if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)fail("coordinates");
    const rad=Math.PI/180,cos=Math.cos(lat*rad);
    let hit,dist=Infinity;
    for(const row of atlas.places) {
      const h=Math.sin((lat-row[3])*rad/2)**2 +
        cos*Math.cos(row[3]*rad)*Math.sin((lon-row[4])*rad/2)**2;
      if(h<dist){hit=row;dist=h;}
    }
    const [zh,en,group]=hit;
    const [country,zone]=atlas.groups[group];
    return {name:zh||en,nameEn:en,country,zone,km:12742*Math.asin(Math.sqrt(Math.min(1,dist)))};
  }

  root.AstroPlaces = { search, nearest, local, localInput, editedInstant, resolve };
  if (typeof module !== "undefined" && module.exports) module.exports = root.AstroPlaces;
})(globalThis);
