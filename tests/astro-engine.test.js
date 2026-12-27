"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const E = require("../js/astro-engine");
const P = require("../js/astro-places");
const F = require("../js/astro-events");
const M = require("../js/astro-medical");
const T = require("../js/astro-tradition");
const Store = require("../js/astro-store");

const source = { name:"", place:"Greenwich", date:"2000-01-01", time:"12:00", zone:"UTC", fold:0,
  lat:51.4779, lon:0, unknown:false };
const second = { ...source, place:"Tokyo", date:"2026-08-12", time:"05:08", zone:"Asia/Tokyo", lat:35.68, lon:139.65 };
const epoch = Date.UTC(2000,0,1,12);
const body = (chart, id) => chart.bodies.find(b => b.id === id);
const request = (type, settings={}) => ({ type, source, second, settings:{...E.defaults,...settings} });
function near(x,y,max=1e-6) {
  assert.ok(Number.isFinite(x) && Math.abs(E.delta(x-y)) < max, `${x} vs ${y}, tolerance ${max} degrees`);
}

test("geocentric ecliptic longitudes, true lunar nodes and apogee agree with reference dates", () => {
  // Independent geocentric apparent positions using Swiss Ephemeris 2.10.03 (Moshier).
  const fixtures = [
    [2451545, [280.368920,223.323775,271.889275,241.565798,327.963313,25.253030,40.395639,314.809223,303.192981,251.454709,123.952895,263.464333]],
    [2440000, [62.399884,20.961823,84.942821,54.829605,70.409330,147.302719,21.125676,175.114778,234.961201,170.187673,18.059252,57.082609]],
    [2460850, [92.278799,65.582440,115.440456,47.891290,153.464362,93.104379,1.610770,59.336384,2.139871,303.292681,351.945805,219.847825]]
  ];
  for (const [jd, expected] of fixtures) {
    const ms=(jd-2440587.5)*E.DAY;
    const c=E.chart(source,E.defaults,ms);
    assert.equal(c.jd,jd);
    E.majors.concat("node","lilith").forEach((id,i)=>near(body(c,id).lon,expected[i],1/60));
    near(body(c,"node").lon,body(c,"southNode").lon+180);
    assert.ok(Math.abs(E.longitude("node",ms,{trueNode:false})-body(c,"node").lon)>.01);
    assert.ok(c.bodies.every(b=>[b.ra,b.dec,b.speed,b.lat,b.lon].every(Number.isFinite)));
  }
});

test("five asteroid samples cross-check JPL Horizons geocentric observer quantity 31 at J2000", () => {
  const longs={chiron:251.617609,ceres:184.4530625,pallas:134.043348,juno:277.9960713,vesta:245.9719858};
  for (const [id,lon] of Object.entries(longs)) {
    near(E.longitude(id,epoch),lon,2/3600);
    assert.equal(E.position(id,Date.UTC(1500,0,1)),null);
  }
  assert.throws(()=>F.contacts("chiron",[{id:"moon",lon:20}],Date.UTC(1500,0,1),Date.UTC(1500,1,1),
    [0],E.defaults),/unavailable-ephemeris/);
});

test("ASC, MC, vertex, polar fallback, unknown time and sidereal whole sign boundaries", () => {
  const c=E.chart(source);
  near(c.houses.asc,24.266189,.0001);
  near(c.houses.mc,279.611088,.0001);
  near(c.houses.vertex,188.469389,.0001);
  assert.equal(c.sect,"day");
  const high=E.chart({...source,lat:89});
  assert.equal(high.houses.system,"O");
  assert.ok(high.houses.fallback);
  const untimed=E.chart({...source,unknown:true,time:"03:15"});
  assert.equal(untimed.ms,epoch);
  assert.equal(untimed.houses,null);
  assert.equal(untimed.sect,null);
  assert.ok(untimed.bodies.every(b=>b.house===null));
  for (const zodiac of ["lahiri","fagan","raman","krishnamurti"]) {
    const sidereal=E.chart(source,{...E.defaults,zodiac,house:"W"});
    near(sidereal.houses.asc,c.houses.asc-sidereal.offset);
    near(sidereal.bodies[1].lon,c.bodies[1].lon-sidereal.offset);
    near(sidereal.bodies[1].ra,c.bodies[1].ra);
    sidereal.houses.cusps.forEach((cusp,i)=>near(cusp,(Math.floor(sidereal.houses.asc/30)+i)*30));
  }
});

test("all supported reports have a valid chart and are accepted by the common archive", () => {
  assert.equal(E.types.length,14);
  for (const type of E.types) {
    const input=request(type);
    const snapshot=structuredClone(input);
    const r=E.compose(input);
    assert.deepEqual(input,snapshot);
    const double=["transit","synastry","solar","lunar","progression","arc"].includes(type);
    assert.equal(!!r.outer,double,type);
    assert.equal(r.cross.length>0,double,type);
    for(const chart of [r.chart,r.outer].filter(Boolean)) {
      assert.equal(chart.houses.cusps.length,12);
      assert.ok(chart.bodies.every(b=>b.lon>=0&&b.lon<360&&b.house>=1&&b.house<=12));
      assert.ok(chart.aspects.every(a=>a.orb<=a.limit));
    }
    Store.validateRecords([{...input,id:type,title:type,notes:"",journal:[],createdAt:0,updatedAt:0}]);
  }
});

test("solar and lunar returns use actual crossings nearest the selected date", () => {
  for (const type of ["solar","lunar"]) {
    const id=type==="solar"?"sun":"moon";
    const r=E.compose(request(type));
    near(body(r.outer,id).lon,body(r.base,id).lon,.00003);
    assert.ok(Math.abs(r.outer.ms-E.instant(second).ms) < (type==="solar"?184:15)*E.DAY);
    assert.equal(r.outer.source.zone,second.zone);
    assert.ok(r.outer.bodies.every(b=>b.natalHouse>=1&&b.natalHouse<=12));
  }
});

test("secondary progression, directed solar arc and draconic rotation preserve their definitions", () => {
  const progressed=E.compose(request("progression"));
  assert.equal(progressed.outer.ms,epoch+(E.instant(second).ms-epoch)/365.24219);
  const directed=E.compose(request("arc"));
  near(body(directed.outer,"sun").lon,body(progressed.outer,"sun").lon);
  for(const p of directed.outer.bodies) near(p.lon,body(directed.base,p.id).lon+directed.outer.shift);
  const draco=E.compose(request("draconic"));
  near(body(draco.chart,"node").lon,0);
  near(draco.chart.houses.mc,draco.base.houses.mc-body(draco.base,"node").lon);
});

test("relationship charts distinguish simultaneous transits from two birth instants", () => {
  const syn=E.compose(request("synastry"));
  assert.ok(syn.cross.every(a=>a.applying===null));
  assert.ok(E.compose(request("transit")).cross.some(a=>a.applying!==null));
  const composite=E.compose(request("composite"));
  near(body(composite.chart,"moon").lon,E.midpoint(body(syn.base,"moon").lon,body(syn.outer,"moon").lon));
  const davison=E.compose(request("davison"));
  assert.equal(davison.chart.ms,(syn.base.ms+syn.outer.ms)/2);
  assert.equal(davison.chart.source.zone,"UTC");
  near(E.midpoint(353,7),0);
  assert.throws(()=>E.compose({...request("davison"),second:{...second,lat:-source.lat,lon:180}}),/antipodes/);
  const uncertain={...second,unknown:true};
  assert.equal(E.compose({...request("composite"),second:uncertain}).chart.houses,null);
  assert.equal(E.compose({...request("synastry"),second:uncertain}).outer.houses,null);
});

test("point selection and individual orb controls change the chart, survive backup and reject malformed limits", () => {
  const r=request("natal",{points:["ceres","vesta"],orbs:{"0":0,"90":2}});
  const c=E.compose(r).chart;
  const ids=E.bodiesForAspects(c,r.settings).map(b=>b.id);
  assert.deepEqual(ids,E.majors.concat("ceres","vesta","asc","mc"));
  assert.equal(E.bodiesForAspects(c,{...r.settings,traditional:true}).length,9);
  assert.ok(c.aspects.every(a=>a.angle!==0&&ids.includes(a.a)&&ids.includes(a.b)));
  const direct=[{id:"sun",lon:0,speed:1},{id:"moon",lon:1,speed:13}];
  assert.equal(E.aspects(direct,direct,r.settings).length,0);
  direct[1].lon=92.9;
  assert.equal(E.aspects(direct,direct,r.settings)[0].limit,3);
  const entry={...r,id:"custom",title:"",notes:"",journal:[],createdAt:0,updatedAt:0};
  assert.deepEqual(Store.validateRecords([entry]),[entry]);
  for(const extra of [{points:["venus"]},{points:["node","node"]},{orbs:{"14":2}},
    {orbs:{"60":-1}},{orbs:{"60":"bad"}},{orbs:{"90":16}},{orbs:[]}]) {
    assert.throws(()=>Store.validateRecords([{...entry,settings:{...entry.settings,...extra}}]));
  }
});

test("relocation holds UTC fixed even across a calendar boundary", () => {
  const r=E.compose({...request("relocation"),source:{...source,zone:"Asia/Shanghai",time:"01:30"},
    second:{...second,zone:"America/Los_Angeles",lon:-118.24,lat:34.05}});
  assert.equal(r.base.ms,r.chart.ms);
  const local=P.local(r.chart.ms,r.chart.source.zone);
  assert.equal(local.date,"1999-12-31");
  assert.equal(local.time,"09:30:00");
  near(body(r.base,"moon").lon,body(r.chart,"moon").lon);
  assert.ok(Math.abs(E.delta(r.base.houses.asc-r.chart.houses.asc))>20);
});

test("maps retain pin coordinates and civil time edits preserve a repeated minute", () => {
  const shanghai=P.nearest(31.23,121.47);
  assert.equal(shanghai.zone,"Asia/Shanghai");
  assert.ok(shanghai.km<10);
  assert.equal(P.nearest(40.71,-74).zone,"America/New_York");
  const zone="America/New_York", ms=Date.UTC(2025,10,2,6,30);
  assert.equal(P.editedInstant("2025-11-02","01:30",zone,ms).ms,ms);
  assert.equal(P.editedInstant("2025-11-02","01:30:00",zone,ms).ms,ms);
  assert.equal(P.editedInstant("2025-11-02","01:31",zone,ms).ms,ms-59*60000);
  assert.throws(()=>P.editedInstant("2025-03-09","02:30",zone,ms),{code:"gap"});
  const end=F.monthRange("2500-12","Asia/Shanghai");
  assert.equal(end.end, Date.UTC(2500,11,31,16));
  assert.equal(end.dates.at(-1),"2500-12-31");
});

test("a contact on each side of a Mercury station is found within one sample interval", () => {
  const start=Date.UTC(2026,1,26);
  const result=F.contacts("mercury",[{id:"sun",lon:352.563}],start,start+E.DAY,[0],E.defaults);
  assert.deepEqual(result.map(r=>r.retro),[false,true]);
  for(const hit of result)near(E.longitude("mercury",hit.ms),352.563);
  const station=F.skyEvents(start,start+E.DAY,E.defaults).find(e=>e.id==="mercury"&&e.type==="station");
  assert.ok(station.retro&&station.ms>result[0].ms&&station.ms<result[1].ms);
  assert.equal(F.contacts("mercury",[{id:"sun",lon:172.563}],start,start+E.DAY,[0],E.defaults).length,0);
});

test("calendar respects DST, eclipse kind, nullable polar hours and planetary day boundaries", () => {
  const range=F.monthRange("2026-03","America/New_York");
  assert.equal(range.end-range.start,31*E.DAY-3600000);
  const events=F.skyEvents(Date.UTC(2026,7,1),Date.UTC(2026,8,1),E.defaults);
  assert.deepEqual(events.filter(e=>e.kind).map(e=>[e.type,new Date(e.ms).getUTCDate(),e.kind]),
    [["solarEclipse",12,"total"],["lunarEclipse",28,"partial"]]);
  const h=F.hours(epoch,source);
  assert.equal(h.rows.length,24);
  assert.equal(h.rows[0].id,"saturn");
  assert.equal(h.dawn,h.rows[0].start);
  assert.equal(h.sunset,h.rows[12].start);
  assert.ok(Math.abs(h.next-h.rows.at(-1).end)<1);
  assert.ok(h.current.start<=epoch&&h.current.end>epoch);
  assert.equal(F.hours(epoch,{...source,lat:85}),null);
  const stars=F.fixedStars(E.chart(source));
  near(stars.find(s=>s.en==="Spica").lon,203.84,.01);
});

test("medical horary and decumbiture select different rulers and use true lunar advances", () => {
  const c=E.chart(source);
  const q=M.analyze(c,"horary",E.defaults);
  assert.equal(q.primary.id,T.ruler(Math.floor(c.houses.cusps[0]/30)));
  assert.equal(q.dispositor.id,T.ruler(Math.floor(q.primary.lon/30)));
  for(const type of ["event","natal"]) {
    const m=M.analyze(c,type,E.defaults);
    assert.equal(m.primary.id,T.ruler(Math.floor(c.houses.cusps[5]/30)));
    assert.notEqual(q.primary.id,m.primary.id);
  }
  assert.equal(M.analyze(E.chart({...source,unknown:true}),"natal",E.defaults),null);
  const steps=M.intervals(c,E.defaults);
  assert.equal(steps.length,16);
  const start=body(c,"moon").lon;
  for (const [i,row] of steps.entries()) {
    assert.equal(row.advance,(i+1)*22.5);
    assert.ok(row.ms>(i===0?c.ms:steps[i-1].ms));
    near(E.longitude("moon",row.ms),start+row.advance,.00003);
  }
  assert.ok(Math.abs((steps[1].ms-steps[0].ms)-(steps[0].ms-c.ms))>60000);
});
