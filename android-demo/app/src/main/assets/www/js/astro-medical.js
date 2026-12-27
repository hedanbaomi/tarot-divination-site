/* Oscar Hofman, Classical Medical Astrology. The comparison is symbolic.
   Notes about real observations are local and separate from computed positions. */
(function(root) {
  "use strict";
  const node=typeof module==="object" && module.exports;
  const E=node?require("./astro-engine.js"):root.AstroEngine;
  const T=node?require("./astro-tradition.js"):root.AstroTradition;
  const H=node?require("./astro-horary.js"):root.AstroHorary;
  const types={horary:["医学卜卦","Medical horary"],event:["疾运盘","Decumbiture"],natal:["医学本命","Medical natal"]};
  const slots={horary:["理解提问的时刻与地点","When and where the question was understood"],
    event:["因病卧床的已知时刻与地点","Known time and place of taking to bed"],
    natal:["出生资料","Birth data"]};
  const planetElements={sun:0,mars:0,saturn:1,mercury:1,jupiter:2,moon:3,venus:3};
  const elements=[["火 · 热干","Fire · hot and dry"],["土 · 冷干","Earth · cold and dry"],
    ["风 · 热湿","Air · hot and moist"],["水 · 冷湿","Water · cold and moist"]];
  const solar={clear:["在日光外","Clear"],beams:["日光下","Under beams"],combust:["焦伤","Combust"],cazimi:["日核","Cazimi"]};
  const safety=["医学占星只解释传统象征。星盘无法诊断疾病、判断病情或决定就医、手术和用药时间。请以医疗专业人员的意见为准。",
    "Medical astrology describes traditional symbols only. A chart cannot diagnose illness, assess its course or set the timing of care, surgery or medication. Consult a qualified clinician."];
  function analyze(chart,type,settings) {
    if(!types[type]||!chart.houses||!chart.sect||chart.derived)return null;
    const classical=chart.bodies.slice(0,7);
    const point=id=>classical.find(b=>b.id===id);
    const ruler=lon=>T.ruler(Math.floor(lon/30));
    const lord=n=>point(ruler(chart.houses.cusps[n-1]));
    const first=lord(1), sixth=lord(6);
    const primary=type==="horary"?first:sixth;
    const dispositor=point(ruler(primary.lon));
    const team=T.dignity(primary.id,primary.lon,chart.sect);
    const essential=team.dignities.filter(k=>k!=="triplicity");
    // Hofman's day/night table gives Mars the water triplicity by both day and night (p. 72).
    const triplicity=(chart.sect==="day"?["sun","venus","saturn","mars"]:["jupiter","moon","mercury","mars"])[team.sign%4];
    if(primary.id===triplicity)essential.push("triplicity");
    const planetElement=planetElements[primary.id], signElement=team.sign%4;
    const moon=H.analyze(chart,(id,ms)=>E.longitude(id,ms,settings),{house:6}).moon;
    const contact=other=>{
      const angle=Math.abs(E.delta(primary.lon-other.lon));
      const nearest=[0,60,90,120,180].sort((a,b)=>Math.abs(angle-a)-Math.abs(angle-b))[0];
      return {other:other.id,angle,nearest,orb:Math.abs(angle-nearest)};
    };
    const receptions=classical.filter(b=>b.id!==primary.id).flatMap(b=>{
      const by=id=>T.dignity(id,point(id).lon,chart.sect).rulers;
      const hosts=(host,guest)=>["domicile","exaltation"].filter(k=>by(guest)[k]===host);
      const direct=hosts(primary.id,b.id),reverse=hosts(b.id,primary.id);
      return direct.length||reverse.length?[{id:b.id,direct,reverse}]:[];
    });
    return {first,sixth,primary,dispositor,planetElement,signElement,essential,triplicity,debilities:team.debilities,
      self:primary.id===dispositor.id,same:planetElement===signElement,moon,receptions,
      solarArc:Math.abs(E.delta(primary.lon-point("sun").lon)),
      rays:primary.id==="sun"?null:H.solarState(primary.lon,point("sun").lon),
      occupants:classical.filter(b=>b.house===6),
      connections:classical.filter(b=>b!==primary).map(contact).sort((a,b)=>a.orb-b.orb)};
  }

  function intervals(c,settings) {
    const start=c.bodies.find(b=>b.id==="moon").lon;
    // Count advances in longitude. Dividing an average lunar month into equal hours is incorrect.
    return Array.from({length:16},(_,i)=>{
      const advance=(i+1)*22.5, target=E.wrap(start+advance);
      const approx=c.ms+E.DAY*27.32166*advance/360;
      const exact=E.crossing(ms=>E.delta(E.longitude("moon",ms,settings)-target),approx-3*E.DAY,approx+3*E.DAY);
      return {advance,ms:exact,lon:target};
    });
  }

  function intro(s,report) {
    const {tr,get,name,house,position}=root.AstroView;
    const b=report.primary, d=report.dispositor;
    const type=s.record.type;
    const basis=type==="horary"?tr("一宫主","First ruler"):tr("六宫主","Sixth ruler");
    return [
      get(types[type])+" · "+get(slots[type]),
      basis+" · "+name(b.id)+" · "+position(b.lon)+" · "+house(b.house),
      tr("定位星","Dispositor")+" · "+name(d.id)+" · "+position(d.lon)+" · "+house(d.house),
      tr("星体象征","Planet")+" · "+get(elements[report.planetElement])+" / "+tr("落座","Sign")+" · "+get(elements[report.signElement])
    ];
  }

  function render(s) {
    const {tr,get,name,house,position,date,button,esc,degrees}=root.AstroView;
    const B=root.AstroTables, c=s.report.base, type=s.record.type;
    const info=analyze(c,type,s.record.settings);
    const head=`<section class="surface stack">
      <div class="between"><h2>${tr("医学占星","Medical astrology")}</h2>
        ${button("page",tr("查看星盘","View chart"),"subtle","chart","arrow")}</div>
      <div class="wrap">${Object.entries(types).map(([key,label])=>button("medical-kind",get(label),key===type&&info?"primary":"btn",key)).join("")}</div>
      <p>${tr("先确认起盘依据。卜卦使用理解问题的时刻，疾运盘使用明确的卧床时刻，本命盘使用出生时刻。不要拿其中一个时刻替代另一个。","Choose the event first. Horary uses the moment a question was understood, decumbiture a known onset of bed rest, and natal work the birth time. Keep these times distinct.")}</p>
      <small>Oscar Hofman · ${tr("《古典医学占星》","Classical Medical Astrology")} · PDF 66 · 82–85 · 208–209</small>
      <div class="notice">${get(safety)}</div></section>`;
    if(!info||s.record.settings.method!=="medical")return `<div class="stack">${head}
      <p class="note">${tr("请选择上方一种方式并填写可靠的时间和地点，再计算宫位。","Choose a method above and supply a reliable time and place to calculate houses.")}</p></div>`;
    const rows=intro(s,info),z=c.source.zone;
    const a=info.primary, d=info.dispositor;
    const rulerRow=(title,b)=>`<tr><td>${title}</td><td><button data-body="${b.id}">${B.mark(b.id)}</button></td>
      <td>${position(b.lon)}</td><td>${house(b.house)}</td><td>${b.speed.toFixed(3)}°</td></tr>`;
    const two=type==="horary"?[rulerRow(tr("一宫主","First ruler"),info.first)]:[
      rulerRow(tr("六宫主","Sixth ruler"),info.sixth),rulerRow(tr("一宫主","First ruler"),info.first)];
    const description=type==="horary"?tr("只从一宫主开始。沿着它所在星座找定位星，月亮留作旁证。这里不套用疾运盘的六宫主规则。","Start with the ruler of the first house and follow its sign ruler. Treat lunar contacts as context. The sixth-ruler rule belongs to a different chart."):
      type==="event"?tr("以六宫主为线索，同时核对它与一宫主、日月的方位。下表按实际月亮进度计算十六分位。","Compare the sixth ruler with the first ruler and luminaries. The sixteen intervals below follow the Moon’s actual motion."):
      tr("并列六宫主、宫内七曜与上升主。保留这张本命基准，另开观察时刻，分别记录两个盘面的条件。","Compare the sixth ruler, occupants among the seven planets and Ascendant ruler. Keep this natal baseline distinct from a later observation.");
    const links=info.receptions.map(row=>`<p>${name(row.id)}　${row.direct.length?name(a.id)+" ← "+name(row.id)+" ("+row.direct.map(name).join(" / ")+")":""}
      ${row.reverse.length?name(row.id)+" ← "+name(a.id)+" ("+row.reverse.map(name).join(" / ")+")":""}</p>`).join("");
    const exceptions=[info.self?tr("主星入庙，定位链回到自身。","In domicile the dispositor chain returns to the same planet."):null,
      info.same?tr("星体与落座同质，另核对光线、运动和接纳。","Planet and sign agree in quality. Check solar distance, motion and reception separately."):null].filter(Boolean);
    return `<div class="stack">${head}<section class="surface stack">
      <div class="between"><h2>${get(types[type])}</h2>${button("page",tr("回到星盘","View wheel"),"btn","chart","chart")}</div>
      <p class="gold">${get(slots[type])} · ${date(c.ms,z)} · ${esc(c.source.place)} · ${esc(z)}</p>
      <p class="muted">${description}</p>
      ${B.table([tr("角色","Role"),tr("星体","Body"),tr("落座","Position"),tr("落宫","House"),tr("日速","Daily motion")],[
        ...two,rulerRow(tr("定位星","Dispositor"),d),rulerRow(tr("月亮","Moon"),c.bodies[1])])}
      ${type==="natal"?`<p>${tr("六宫内的七曜","Classical occupants of H6")} · ${info.occupants.map(b=>name(b.id)).join(" / ")||"—"}</p>`:""}
      <div class="between">${button("medical-observe",tr("写观察与对照记录","Record observation"),"primary","","edit")}
        <small>${tr("仅保存在本机，随档案备份。","Stored locally with this chart and its backup.")}</small></div>
      </section>
      <div class="duo">
        <section class="surface stack"><h3>${tr("星体、落座与定位星","Planet, sign and dispositor")}</h3>
          <p class="live-facts">${rows[3]}</p>
          <p>${tr("定位星落座","Dispositor’s sign")} · ${position(d.lon)} · ${get(elements[Math.floor(d.lon/30)%4])}</p>
          <p>${tr("尊贵","Dignity")} · ${info.essential.concat(info.debilities).map(name).join(" / ")||"—"}<br>
          ${tr("本书三分主","Triplicity ruler in this source")} · ${name(info.triplicity)} · ${c.sect==="day"?tr("昼","Day"):tr("夜","Night")}</p>
          <p>${tr("距日","Solar distance")} · ${a.id==="sun"?"—":degrees(info.solarArc)+" · "+get(solar[info.rays])}</p>
          ${exceptions.map(x=>'<p class="gold">'+x+'</p>').join("")}
          <small>PDF 68–73 · 78 · 82 · 86–87 · 96–98</small>
        </section>
        <section class="surface stack"><h3>${tr("接纳与月亮旁证","Reception and lunar testimony")}</h3>
          <p class="muted">${tr("箭头指向接纳方，仅列庙与旺。","Arrows point to the host. Domicile and exaltation only.")}</p>
          <div>${links||"—"}</div>
          <p>${tr("刚分离","Last contact")} · ${root.AstroMethods.hitText(info.moon.previous,z)}</p>
          <p>${tr("下一次","Next contact")} · ${root.AstroMethods.hitText(info.moon.next,z)}</p>
          <small>PDF 80–82 · 97–98</small>
        </section>
      </div>
      ${type==="event"?`<section class="surface stack"><h3>${tr("疾运盘 · 月亮十六分位","Decumbiture · sixteen lunar intervals")}</h3>
        <p>${tr("以起盘月亮黄经为零点，显示下一周天的几何节点，用来对照已有记录。节点不代表病程或治疗窗口。","These checkpoints mark successive arcs from the chart Moon for comparison with existing records. They do not indicate a clinical course or treatment windows.")}</p>
        ${B.table([tr("分位","Step"),tr("累计转角","Advance"),tr("月亮黄经","Moon"),tr("当地时刻","Local time")],intervals(c,s.record.settings).map((v,i)=>
          `<tr class="${i%4===3?"hot":""}"><td>${i+1}</td><td>${v.advance}°</td><td>${position(v.lon)}</td><td>${date(v.ms,z)}</td></tr>`))}<small>PDF 84–85</small></section>`:""}
      <section class="surface stack"><h3>${tr("已记观察","Observation log")}</h3>
        ${s.record.journal.filter(n=>n.lesson?.startsWith("medical-record")).map(n=>`<div class="journal-entry"><small>${esc(n.topic)}</small>
          <p class="pre">${esc(n.observation)}</p><details><summary>${tr("查看当时盘面","Chart at the time")}</summary><p class="pre">${esc(n.text)}</p></details></div>`).join("")||tr("暂无观察记录。","No entries yet.")}
        ${button("medical-observe",tr("添加记录","Add entry"),"btn","","plus")}</section></div>`;
  }
  root.AstroMedical={types,slots,safety,analyze,intervals,intro,render};
  if(node)module.exports=root.AstroMedical;
})(globalThis);
