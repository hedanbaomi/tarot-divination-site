/* Civil-day calendar boundaries are handled outside the ephemeris. */
(function(root) {
  "use strict";
  const node = typeof module === "object" && module.exports;
  const E = node ? require("./astro-engine.js") : root.AstroEngine;
  const A = node ? require("./vendor/astronomy-engine.js") : root.Astronomy;
  const P = node ? require("./astro-places.js") : root.AstroPlaces;
  const stars = node ? require("./astro-stars.js") : root.AstroStars;
  const { delta, wrap, DAY, RAD, longitude } = E;
  const dateKey = ms => new Date(ms).toISOString().slice(0,10);
  const weekdayRulers = ["sun","moon","mars","mercury","jupiter","venus","saturn"];
  const chaldean = ["saturn","jupiter","mars","sun","venus","mercury","moon"];

  function civilStart(date, zone) {
    // Exclusive upper endpoint for the last selectable calendar month.
    if(date==="2501-01-01")return P.resolve({date:"2500-12-31",time:"23:59:59",zone,fold:1}).ms+1000;
    // Midnight itself may be skipped. Return the first valid local minute.
    for (let minutes=0; minutes<1440; minutes++) {
      const time = new Date(minutes*60000).toISOString().slice(11,16);
      try { return P.resolve({date,time,zone}).ms; }
      catch (e) { if (e.code !== "gap") throw e; }
    }
    throw new Error("gap");
  }

  function monthRange(month,zone) {
    const start = Date.parse(month + "-01T00:00:00Z");
    const next = Date.parse(dateKey(start+32*DAY).slice(0,7)+"-01T00:00:00Z");
    return { start:civilStart(dateKey(start),zone), end:civilStart(dateKey(next),zone),
      dates:Array.from({length:Math.round((next-start)/DAY)},(_,i)=>dateKey(start+i*DAY)) };
  }

  function hours(ms,source) {
    const obs = new A.Observer(source.lat,source.lon,0);
    const rise = (direction,from,limit) => A.SearchRiseSet(A.Body.Sun,obs,direction,new Date(from),limit)?.date.getTime();
    const dawn = rise(1,ms+1,-1.5);
    if (!dawn) return null;
    const sunset = rise(-1,dawn,1.5);
    const next = rise(1,dawn+60000,1.5);
    if (!sunset || !next || sunset>=next || ms>=next) return null;
    const day = new Date(P.local(dawn,source.zone).date+"T00:00:00Z").getUTCDay();
    const first = chaldean.indexOf(weekdayRulers[day]);
    const rows = Array.from({length:24},(_,i)=>{
      const step = (i<12 ? sunset-dawn : next-sunset)/12;
      const start = (i<12 ? dawn : sunset)+(i%12)*step;
      return {start,end:start+step,id:chaldean[(first+i)%7],day:i<12};
    });
    return { dawn,sunset,next,ruler:weekdayRulers[day],rows,current:rows.find(row=>ms>=row.start && ms<row.end) };
  }

  // Split at every speed reversal before looking for contacts. A planet can
  // cross a target twice within a single sampling interval near a station.
  function* arcs(id,pos,start,end) {
    const step=id==="moon"?DAY/4:DAY/2;
    const monotone=id==="sun"||id==="moon";
    const rate=t=>monotone?1:delta(pos(t+DAY/240)-pos(t-DAY/240));
    let a=pos(start), va=rate(start);
    for(let t=start;t<end;t+=step) {
      const next=Math.min(t+step,end), b=pos(next), vb=rate(next);
      if(!Number.isFinite(a+b+va+vb))throw new RangeError("unavailable-ephemeris");
      if(va*vb<0) {
        const station=E.crossing(rate,t,next);
        const pivot=pos(station);
        yield {lo:t,hi:station,a,b:pivot,station,retro:vb<0};
        yield {lo:station,hi:next,a:pivot,b};
      } else yield {lo:t,hi:next,a,b};
      a=b;va=vb;
    }
  }

  function skyEvents(start,end,settings) {
    const result = [];
    let quarter = A.SearchMoonQuarter(new Date(start));
    while (quarter.time.date.getTime()<end) {
      result.push({type:"phase",ms:quarter.time.date.getTime(),quarter:quarter.quarter});
      quarter = A.NextMoonQuarter(quarter);
    }
    for (const [type,search,next] of [
      ["solarEclipse",A.SearchGlobalSolarEclipse,A.NextGlobalSolarEclipse],
      ["lunarEclipse",A.SearchLunarEclipse,A.NextLunarEclipse]
    ]) {
      let event = search(new Date(start-3*DAY));
      while (event.peak.date.getTime()<end) {
        const ms = event.peak.date.getTime();
        if (ms>=start) result.push({type, ms,kind:event.kind,lat:event.latitude,lon:event.longitude});
        event = next(event.peak);
      }
    }
    const ids = E.majors.slice(0,settings.traditional?7:10);
    for (const id of ids) {
      const pos = t => longitude(id,t,settings);
      for (const {lo,hi,a,b,station,retro} of arcs(id,pos,start,end)) {
        if (Math.floor(a/30)!==Math.floor(b/30)) {
          const target = Math.round((a+delta(b-a)/2)/30)*30;
          const ms = E.crossing(x=>delta(pos(x)-target),lo,hi);
          result.push({type:"ingress",id,ms,sign:Math.floor(b/30),retro:delta(b-a)<0});
        }
        if(station!==undefined)result.push({type:"station",id,ms:station,retro});
      }
    }
    return result.sort((a,b)=>a.ms-b.ms);
  }

  // Find exact contacts without counting the +/-180 degree discontinuity as a crossing.
  function contacts(id, targets, start, end, angles, settings) {
    const result = [];
    const pos = t => longitude(id,t,settings);
    const marks = [];
    for (const body of targets) {
      for (const angle of angles) {
        marks.push({id:body.id,lon:wrap(body.lon+angle),angle});
        if (angle !== 0 && angle !== 180) marks.push({id:body.id,lon:wrap(body.lon-angle),angle});
      }
    }
    for (const {lo,hi,a,b} of arcs(id,pos,start,end)) {
      for (const mark of marks) {
        const x = delta(a-mark.lon), y = delta(b-mark.lon);
        if (!(x*y<=0 && Math.abs(y-x)<90 && y!==0)) continue;
        const ms = x===0 ? lo : E.crossing(v=>delta(pos(v)-mark.lon),lo,hi);
        result.push({ id, type:"contact",other:mark.id, angle:mark.angle, ms, retro:delta(b-a)<0 });
      }
    }
    return result.sort((a,b)=>a.ms-b.ms);
  }

  function fixedStars(chart) {
    const time = A.MakeTime(new Date(chart.ms));
    const years = time.tt / 365.25;
    const bodies = chart.bodies.concat(E.angles(chart.houses));
    return stars.map(([hr,zh,en,ra,dec,pmRA,pmDE,mag])=>{
      const a = (ra+years*pmRA/3600/Math.cos(dec*RAD))*RAD, d = (dec+years*pmDE/3600)*RAD;
      const vector = new A.Vector(Math.cos(a)*Math.cos(d), Math.sin(a)*Math.cos(d), Math.sin(d), time);
      const {elon,elat} = A.Ecliptic(vector);
      const lon = wrap(elon-chart.offset);
      const near = bodies.map(b=>({id:b.id,orb:Math.abs(delta(b.lon-lon))}))
        .filter(b=>b.orb<=1).sort((a,b)=>a.orb-b.orb);
      return {hr,zh,en,mag,lon,lat:elat,near};
    }).sort((a,b)=>a.lon-b.lon);
  }

  function patterns(chart) {
    const bodies = chart.bodies.filter(b=>E.majors.includes(b.id));
    const pair = new Map();
    for (const {a,b,angle} of chart.aspects) {
      pair.set(a+"/"+b,angle);
      pair.set(b+"/"+a,angle);
    }
    const out = [];
    for (let i=0;i<bodies.length;i++) for (let j=i+1;j<bodies.length;j++) for (let k=j+1;k<bodies.length;k++) {
      const ids = [bodies[i].id,bodies[j].id,bodies[k].id];
      const angles = ids.map((id,x)=>pair.get(id+"/"+ids[(x+1)%3]));
      const key = angles.sort((a,b)=>a-b).join(",");
      const type = {"120,120,120":"grandTrine","90,90,180":"tSquare","60,150,150":"yod","60,60,120":"minorTrine"}[key];
      if (type) out.push({type,ids});
      if (type==="tSquare") for (let m=k+1;m<bodies.length;m++) {
        const b = bodies[m].id, extra = ids.map(id=>pair.get(id+"/"+b)).sort((a,b)=>a-b);
        if (extra.join(",")==="90,90,180") out.push({type:"grandCross",ids:ids.concat(b)});
      }
    }
    for (let sign=0;sign<12;sign++) {
      const ids = bodies.filter(b=>Math.floor(b.lon/30)===sign).map(b=>b.id);
      if (ids.length>=3) out.push({type:"stellium",sign,ids});
    }
    return out;
  }

  function ephemeris(date,zone,ids,settings) {
    const ms = P.resolve({date,zone,time:"12:00"}).ms;
    return {date,ms,positions:ids.map(id=>E.position(id,ms,settings))};
  }

  function moon(ms) {
    const time = new Date(ms);
    const angle = A.MoonPhase(time);
    const q = A.SearchMoonQuarter(time);
    return { angle, fraction:A.Illumination(A.Body.Moon,time).phase_fraction,
      quarter:q.quarter, next:q.time.date.getTime() };
  }

  const api = { civilStart, monthRange, hours, skyEvents, contacts, fixedStars, patterns, ephemeris, moon };
  root.AstroEvents = api;
  if (node) module.exports=api;
})(globalThis);
