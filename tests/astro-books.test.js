"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const E = require("../js/astro-engine");
let english = false;
globalThis.DivinationI18n = { isEnglish:()=>english };
for(const id of ["events","tradition","horary","meaning","glyphs","view","wheel","books-classical","books-ancient",
  "books-modern","books-horary","tables","calendar","methods","workbooks","study","medical","guide","context","sky"]) require("../js/astro-"+id);

const { AstroBooks:books, AstroGuide:guide, AstroMethods:methods, AstroWheel:wheel }=globalThis;
const birth={name:"",place:"",lat:31.23,lon:121.47,date:"2000-01-01",time:"20:00",fold:0,unknown:false,zone:"Asia/Shanghai"};
function state(method="auto",type="natal",unknown=false) {
  const record={type,source:{...birth,unknown},second:{...birth,unknown,date:"2026-05-01",time:"08:00"},
    settings:{...E.defaults,method},title:"",notes:"",journal:[]};
  return {record,report:E.compose(record),study:{},horary:{},cal:{},work:{},tools:"classical"};
}
function valid(text,context) {
  assert.ok(typeof text==="string" && text.trim() && !/(?:\bundefined\b|\bNaN\b|object Object|\bnull\b)/.test(text),
    context+" returned "+JSON.stringify(text)?.slice(0,125));
}

test("the five shelves expose 27 distinct sources with bilingual exercises and page references",()=>{
  assert.deepEqual(new Set(books.map(b=>b.category)),new Set(["modern","classical","ancient","horary","medical"]));
  assert.equal(books.length,27);
  assert.equal(new Set(books.map(b=>b.id)).size,books.length);
  assert.equal(books.flatMap(b=>b.steps).length,93);
  const covered=new Set();
  for(const method of Object.keys(guide.methods)) {
    const choices=guide.recommendations(state(method));
    for(const id of choices) {
      assert.ok(books.some(b=>b.id===id)||["m1-old","m1-new"].includes(id),id);
      covered.add(id);
    }
  }
  for (const book of books) {
    assert.ok(covered.has(book.id),book.id);
    assert.ok(E.types.includes(book.mode));
    for (const step of book.steps) {
      for(const pair of [book.title,book.intro,step.title,step.text]) {
        assert.equal(pair.length,2);
        pair.forEach(s=>valid(s,book.id));
      }
      assert.match(step.ref,/\d/);
    }
  }
});

test("book guide routes track technique, chart and horary subject, including medical-only work",()=>{
  const s=state("auto","horary");
  for(const [house,id] of [[7,"horary-04"],[10,"horary-05"],[6,"horary-02"],[2,"horary-07"]]) {
    s.horary.house=house;
    assert.equal(guide.recommendations(s)[0],id);
  }
  for(const [method,type,id] of [["auto","transit","modern-03"],["auto","synastry","modern-06"],
    ["auto","election","horary-06"],["pet","natal","modern-05"],["sports","event","horary-03"],
    ["ancient","horary","ancient-08"],["classical","natal","classical-03"],["medical","event","medical-01"]]) {
    assert.equal(guide.recommendations(state(method,type))[0],id);
  }
  assert.deepEqual(guide.recommendations(state("quareia")),["m1-new","m1-old"]);
  for(const m of Object.keys(guide.methods)) {
    assert.equal(guide.recommendations(state(m)).includes("medical-01"),m==="medical");
  }
});

test("all book steps calculate actual facts in both languages, with and without houses",()=>{
  for(english of [false,true]) for(const unknown of [false,true]) {
    const cached=new Map();
    for(const b of books) {
      const key=b.category+"-"+b.mode;
      if(!cached.has(key))cached.set(key,state(b.category,b.mode,unknown));
      const s=cached.get(key);
      b.steps.forEach((step,i)=>{
        const text=guide.evidence(s,b,i);
        valid(text,b.id+" / "+i+" / "+unknown);
        if(unknown)assert.doesNotMatch(text,/第 \d+ 宫|House \d+/);
      });
    }
    const s=state("quareia","transit",unknown);
    const cross=AstroContext.reading(s,{layer:"cross"});
    for(const id of ["m1-old","m1-new"])assert.ok(cross.includes(id));
  }
});

test("medical rulership follows the active basis and the worksheets remain distinct",()=>{
  english=false;
  const s=state("medical","horary");
  assert.match(AstroContext.reading(s),/一宫主/);
  assert.doesNotMatch(AstroContext.reading(s),/六宫主/);
  let edit;
  guide.act("medical-kind","event",s,{edit:opts=>edit=opts});
  assert.equal(edit.type,"event");
  assert.equal(edit.method,"medical");
  const event=state("medical","event");
  assert.match(AstroContext.reading(event),/六宫主/);
  assert.match(AstroMedical.render(event),/卧床时刻/);
  assert.match(AstroMedical.render(event),/360°/);
  const natal=state("medical","natal");
  assert.match(AstroContext.reading(natal),/六宫主/);
  assert.match(AstroMedical.render(natal),/六宫内的七曜/);
});

test("the first chart is a neutral current-sky overview without a book exercise",()=>{
  const s=state("auto","event");
  assert.equal(guide.method(s.record),"sky");
  const html=AstroTables.rail({...s,rail:"bodies",layer:"inner"});
  assert.match(html,/sky-summary/);
  assert.doesNotMatch(html,/guide-book|guide-hop|打开伴读|研习步骤|Quareia|定位星/);
  assert.match(AstroContext.reading(s),/下一月相/);
  assert.equal(s.record.settings.house,"P");
  assert.equal(s.record.settings.zodiac,"tropical");
});

test("house synonyms and phonetic searches return the existing single-letter codes",()=>{
  const V=AstroView;
  assert.equal(Object.keys(V.houses).length,12);
  for(const k of Object.keys(V.houses)){
    assert.deepEqual(V.searchHouses(k),[k]);
    for(const q of [...V.houses[k],...V.houseAliases[k]])assert.ok(V.searchHouses(q).includes(k),q);
  }
  for(const term of ["芮氏","芮氏分宮制","瑞士","瑞式","芮久蒙塔努司","雷格蒙塔努斯","雷吉奧蒙塔努斯","R","Regio","regiomontanus"])
    assert.deepEqual(V.searchHouses(term),["R"],term);
  assert.deepEqual(V.searchHouses("完全不匹配"),[]);
  assert.match(V.houseLabel("R"),/芮氏制.*Regiomontanus/);
  assert.doesNotMatch(V.houseLabel("R"),/瑞士/);
});

test("the classical reading uses both volumes and follows the actual focus and house ruler",()=>{
  const s=state("classical"),c=s.report.chart,V=AstroView;
  const before=JSON.stringify(s.record);
  for(english of [false,true]) {
    const preview=AstroContext.preview(s.record);
    for(const id of ["classical-03","classical-04"])assert.ok(preview.includes(id));
    for(const b of c.bodies.slice(0,7)) {
      const data=AstroContext.explain(s,{id:b.id}), text=data.lines.join(" ");
      for(const id of ["classical-03","classical-04"])assert.ok(data.refs.some(ref=>ref.id===id));
      assert.ok(text.includes(V.name(b.id)));
      assert.ok(text.includes(V.house(b.house)));
      assert.ok(text.includes(V.position(180-b.lon)));
      assert.ok(text.includes(V.position(-b.lon)));
      const ruler=AstroTradition.ruler(Math.floor(b.lon/30));
      assert.ok(text.includes(V.name(ruler)),text);
      const html=AstroTables.detail(s,b.id).html;
      assert.ok(html.includes(V.position(180-b.lon)));
      assert.doesNotMatch(html,/guide-hop|guide-step|guide-book|book-tool/);
    }
    for(let n=1;n<=12;n++) {
      const l=AstroTradition.ruler(Math.floor(c.houses.cusps[n-1]/30));
      const data=AstroContext.explain(s,{n});
      assert.ok(data.lines[0].includes(V.house(n)));
      assert.ok(data.lines[0].includes(V.name(l)));
      assert.ok(data.refs[1].pages.includes("PDF "+(73+c.bodies.find(b=>b.id===l).house)));
    }
    const a=c.aspects.find(a=>a.applying!=null);
    const ax=AstroContext.explain(s,{aspect:a}).lines.join(" ");
    const point=id=>c.bodies.find(b=>b.id===id).lon;
    assert.ok(ax.includes(V.position(E.midpoint(point(a.a),point(a.b)))));
    assert.ok(ax.includes(a.applying?V.tr("入相","applying"):V.tr("离相","separating")));
    const untimed=AstroContext.reading(state("classical","natal",true),{id:"moon"});
    assert.doesNotMatch(untimed,/第 \d+ 宫|House \d+|昼盘|夜盘|入相|离相|day chart|night chart|applying|separating/);
    assert.ok(untimed.includes("classical-04"));
  }
  assert.equal(JSON.stringify(s.record),before);
  const sidereal=E.antiscia(342,24);
  assert.deepEqual(sidereal,{anti:150,contra:330});
  english=false;
});

test("every chart, method, layer and detail renders in place in both languages",()=>{
  for(english of [false,true]) for(const type of E.types) {
    const s=state("auto",type);
    const modes=["auto","modern","classical","ancient","quareia"];
    if(["horary","election"].includes(type))modes.push(type);
    if(type==="natal")modes.push("pet");
    if(AstroMedical.types[type])modes.push("medical");
    if(AstroWorkbooks.sportTypes[type])modes.push("sports");
    for(const mode of modes) {
      s.record.settings.method=mode;
      valid(AstroContext.preview(s.record),mode);
      for(const layer of s.report.outer?["inner","outer","cross"]:["inner"]) {
        const key=[mode,type,layer,english].join("-");
        const html=AstroContext.reading(s,{layer,print:true});
        valid(html,key);
        if(mode!=="medical")assert.ok(!html.includes('data-source="medical-01"'));
        if(layer==="cross"&&type==="synastry")assert.doesNotMatch(html,/行运|入相|离相|[Tt]ransiting|applying|separating/);
        for(const rail of ["bodies","houses","aspects","reading"]) {
          if(layer==="cross"&&!["aspects","reading"].includes(rail))continue;
          const content=AstroTables.rail({...s,rail,layer});
          valid(content,key+"-"+rail);
          assert.doesNotMatch(content,/data-act="guide-|guide-book|data-value="guide"/);
        }
        if(layer!=="cross") {
          for(const id of ["sun","h6","asc","s2"])valid(AstroTables.detail(s,id,layer).html,key+"-"+id);
        }
        const list=layer==="cross"?s.report.cross:layer==="outer"?s.report.outer.aspects:s.report.chart.aspects;
        if(list.length)valid(AstroTables.aspectDetail(s,layer+":0").html,key);
      }
    }
  }
  english=false;
});

test("election comparison computes different rising signs at the same place, with independent lunar and angular evidence",()=>{
  const s=state("election","election");
  const arrival=E.instant(s.record.second).ms;
  const a=methods.travelFacts(s.report.chart,s.record.settings,arrival);
  const b=methods.travelFacts(s.report.chart,s.record.settings,arrival+3*3600000);
  assert.notEqual(a.mode,b.mode);
  assert.notEqual(a.fields[4][1],b.fields[4][1]);
  assert.match(a.fields[1][1],/2026-/);
  assert.match(b.fields[2][1],/2026-/);
});

test("sports sources distinguish supporters' questions from a kickoff and withhold assignments if neutral",()=>{
  for(const kickoff of [true,false]) {
    const s=state("sports",kickoff?"event":"horary");
    assert.equal(guide.recommendations(s)[0],kickoff?"horary-03":"horary-01");
    const rows=AstroWorkbooks.teamFacts(s.report.chart,kickoff);
    assert.deepEqual(rows.map(r=>r.n),kickoff?[1,10,7,4]:[1,7]);
    assert.ok(rows.every(r=>Number.isFinite(r.nearest.arc)));
    s.work.match={a:"<A>",b:"<B>",side:""};
    assert.doesNotMatch(AstroWorkbooks.sports(s),/travel-comparison/);
    s.work.match.side="b";
    const rendered=AstroWorkbooks.sports(s);
    assert.match(rendered,/&lt;B&gt;/);
    assert.doesNotMatch(rendered,/<B>/);
  }
});

test("an uncertain birth window reports a sign change even when endpoints return to the same sign",()=>{
  const s=state("pet","natal",true);
  const start=Date.UTC(2026,2,5);
  const rows=AstroWorkbooks.intervalRows(s,start,start+E.DAY*27.32);
  const lunar=rows.find(b=>b.id==="moon");
  assert.equal(Math.floor(lunar.first/30),Math.floor(lunar.last/30));
  assert.equal(lunar.entries.length,12);
  assert.equal(rows.find(b=>b.id==="sun").entries.length,1);
});

test("wheel labels stay distinct across zero degrees and preserve input order",()=>{
  const bodies=E.objects.map((id,i)=>({id,lon:E.wrap(353+i*.5)}));
  const snapshot=structuredClone(bodies);
  const marks=wheel.arrange(bodies,10);
  assert.deepEqual(bodies,snapshot);
  const angles=Object.values(marks).sort((a,b)=>a-b);
  assert.equal(angles.length,bodies.length);
  angles.forEach((a,i)=>assert.ok(E.wrap(angles[(i+1)%angles.length]-a)>9.999));
  const s=state("modern","transit");
  const svg=wheel.draw(s.report,{ids:E.objects});
  valid(svg,"dual wheel");
  assert.equal((svg.match(/class="moving-mark"/g)||[]).length,E.objects.length*2);
});

test("cross readings distinguish both people and keep the selected chart layer on body links",()=>{
  for(english of [false,true]) {
    for(const type of ["synastry","transit","solar","lunar","arc","progression"]) {
      const s=state("auto",type);
      const text=AstroTables.crossReading(s.report);
      valid(text,type);
      assert.match(text,/data-layer="outer"/);
      if(type==="synastry")assert.match(text,/data-layer="inner"/);
      if(type!=="transit")assert.doesNotMatch(text,/During this transit|留意行运/);
      assert.match(AstroTables.interpret(s.report.outer,"outer"),/data-body="sun" data-layer="outer"/);
    }
  }
});
