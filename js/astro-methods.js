(function(root) {
  "use strict";
  const V=AstroView,E=AstroEngine,B=AstroTables,T=AstroTradition,H=AstroHorary,P=AstroPlaces;
  const {tr,get,en,esc,el,button,sign,position,date,name,house,option,degrees,glyph} = V;
  const sections={
    classical:["尊贵与接纳","Dignity & reception"], lots:["希腊点","Hermetic lots"],timing:["时间主星","Time lords"],
    matrix:["相位矩阵","Aspect grid"], midpoints:["中点与映点","Midpoints & antiscia"],stars:["恒星合相","Fixed stars"],
    harmonic:["谐波盘","Harmonics"], parallels:["赤纬与平行","Declination"], window:["出生时间范围","Birth time window"]
  };
  const topics=[
    ["自己与处境","Self"],["财物与失物","Possessions"],["同胞与消息","Siblings & news"],["居所与根基","Home"],
    ["子女与创作","Children & creativity"],["日常与差事","Daily work"],["对方与关系","Other person"],["共享资源","Shared assets"],
    ["远行与研习","Journeys & learning"],["事业与职责","Career"],["朋友与愿望","Friends & hopes"],["隐情与独处","Seclusion"]
  ];
  const yesNo = yes=>yes?tr("是","Yes"):tr("否","No");
  const fields = rows=>'<div class="stat-grid">'+rows.map(([k,v])=>`<div class="stat"><small>${k}</small><strong>${v}</strong></div>`).join("")+'</div>';
  const block=(title,main)=>`<article class="surface stack"><h2>${title}</h2>${main}</article>`;
  const unavailable=()=>`<div class="notice">${tr("此技法需要有可靠时间的实际星盘。请使用已知时间的本命盘或天象盘。","Use a timed natal or event chart for this technique.")}</div>${button("edit",tr("调整资料","Edit chart"),"btn")}`;
  const sky=c=>!!c.houses && !!c.sect && !c.derived;
  const labels = list=>list.map(name).join(" · ")||"—";
  const bodyLink = id=>`<button data-body="${id}">${B.mark(id)}</button>`;
  const showDate = (ms,c)=>new Date(ms).getUTCFullYear()<=2501?P.local(ms,c.source.zone).date:new Date(ms).toISOString().slice(0,10);
  function classical(c) {
    if(!sky(c))return unavailable();
    const team=T.sect(c);
    const rows=c.bodies.slice(0,7).map(b=>T.dignity(b.id,b.lon,c.sect));
    const dignity=B.table([tr("星体","Body"),tr("尊贵与失势","Essential state"),tr("庙主","Ruler"),tr("旺主","Exalt."),tr("三分","Triplicity"),tr("界","Term"),tr("面","Face"),tr("计分","Points")],
      rows.map(b=>`<tr><td>${bodyLink(b.id)}</td><td>${labels([...b.dignities,...b.debilities])}${b.peregrine?" · "+tr("游走","Peregrine"):""}</td>
      ${Object.values(b.rulers).map(id=>`<td>${name(id)}</td>`).join("")}<td class="${b.score<0?"hard":"soft"}">${b.score}</td></tr>`));
    const receptions=T.receptions(c);
    const chain=c.bodies.slice(0,7).map(start=>{
      const trace=[];let current=start;
      while(!trace.includes(current.id)){
        trace.push(current.id);current=c.bodies.find(b=>b.id===T.ruler(Math.floor(current.lon/30)));
      }
      return `<p>${trace.concat(current.id).map(name).join(" → ")}</p>`;
    }).join("");
    return block(get(sections.classical),fields([[tr("昼夜","Sect"),team.sect==="day"?tr("昼盘","Day"):tr("夜盘","Night")],
      [tr("当令光体","Sect light"),name(team.light)],[tr("同派","In sect"),labels(team.inSect)]])+dignity+
      `<p class="note">${tr("计分仅比较先天尊贵。庙、旺、三分、界、面依次为 5、4、3、2、1，失势与落陷扣 5 和 4 分。无先天尊贵标游走。三分按昼夜主星，界用埃及界。","Essential points only. Domicile, exaltation, triplicity, Egyptian term and face carry 5, 4, 3, 2 and 1. Detriment and fall subtract 5 and 4. Triplicity follows sect. Peregrine means no positive dignity.")}</p>`)+
      block(tr("接纳关系","Receptions"),`<p class="muted">${tr("从尊贵关系观察谁接纳谁，成事还需核实相位。","Hosts receive guests by dignity. Check perfection separately.")}</p>`+
      B.table([tr("主星","Host"),tr("接纳","Guest"),tr("依据","By"),tr("互容依据","In return")],receptions.map(r=>
        `<tr><td>${bodyLink(r.host)}</td><td>${bodyLink(r.guest)}</td><td>${labels(r.by)}</td><td class="teal">${labels(r.reverse)}</td></tr>`))+
      `<details class="disclosure"><summary>${tr("定位星链","Dispositor chains")}</summary><div class="article">${chain}</div></details>`);
  }

  function lots(c) {
    if(!sky(c))return unavailable();
    const values=T.lots(c);
    const pairs={fortune:["sun","moon"],spirit:["moon","sun"],eros:["spirit","venus"],necessity:["mercury","fortune"],
      courage:["mars","fortune"],victory:["spirit","jupiter"],nemesis:["saturn","fortune"]};
    return block(get(sections.lots),`<p class="muted">${tr("从上升点出发，量取两颗星体或点位之间的有向弧。夜盘时对调起点和终点。","Project a directed arc from the Ascendant. A night chart reverses each arc.")}</p>`+
      B.table([tr("点位","Lot"),tr("位置","Longitude"),tr("宫位","House"),tr("定位星","Ruler"),tr("本盘公式","Formula")],Object.entries(values).map(([id,l])=>{
        const [from,to]=c.sect==="day"?pairs[id]:[...pairs[id]].reverse();
        return `<tr><td>${name(id)}</td><td>${position(l.lon)}</td><td>${house(l.house)}</td><td>${bodyLink(l.ruler)}</td><td>ASC + ${name(to)} − ${name(from)}</td></tr>`;
      }))+
      `<p class="note">${tr("本表采用七个赫尔墨斯点的昼夜反转算法。福点与精神点互为反向弧。","All seven Hermetic lots use sect reversal. Fortune and Spirit use opposite arcs.")}</p>`);
  }

  function timing(s,c) {
    if(!sky(c))return unavailable();
    const now=Date.now(), today=P.local(now,c.source.zone).date;
    const birth=showDate(c.ms,c);
    const age=Math.min(150,Math.max(0,+today.slice(0,4)-(+birth.slice(0,4))-(today.slice(5)<birth.slice(5)?1:0)));
    const prof=T.profection(c,s.profectionAge??age);
    const lot=s.releaseLot||"spirit";
    function periodRow(r) {
      const lead=r.sign==null?name(r.lord):sign(r.sign*30)+" · "+name(r.lord);
      const current=r.start<=now&&now<r.end;
      return `<details class="period" ${current?"open":""}><summary><strong class="${current?"gold":""}">${lead}</strong>
        <span>${showDate(r.start,c)} — ${showDate(r.end,c)}</span></summary>
        ${r.subperiods.length?B.table([tr("次级","Level 2"),tr("起点","Start"),tr("终点","End")],r.subperiods.map(t=>
          `<tr class="${t.start<=now&&now<t.end?"hot":""}"><td>${t.sign==null?name(t.lord):sign(t.sign*30)+" · "+name(t.lord)}
          ${t.loosing?'<span class="tag">'+tr("解缚","Loosing")+'</span>':""}</td><td>${showDate(t.start,c)}</td><td>${showDate(t.end,c)}</td></tr>`)):
          '<p class="note">'+tr("交点大限不细分。","Node periods have no subdivisions.")+'</p>'}</details>`;
    }
    return block(tr("年小限","Annual profections"),`<div class="row">
        <label>${tr("已满周岁","Completed years")}<input id="prof-age" type="number" min="0" max="150" value="${prof.age}"></label>
        ${button("prof-update",tr("推算","Calculate"),"btn")}</div>`+fields([[tr("小限宫","Activated house"),house(prof.house)],
        [tr("整宫星座","Whole sign"),sign(prof.sign*30)],[tr("年主星","Lord of the year"),bodyLink(prof.lord)]]))+
      block(tr("法达星限","Firdaria"),`<p class="note">${tr("首个 75 年周期，交点列于七曜之后。点开主限查看子限。","First 75-year cycle, with the nodes following the classical planets. Expand any period for subperiods.")}</p><div>${T.firdaria(c).map(periodRow).join("")}</div>`)+
      block(tr("黄道释放","Zodiacal releasing"),`<label>${tr("起算点","Release from")}<select id="release-lot">${Object.keys(T.lots(c)).map(k=>option(k,name(k),lot)).join("")}</select></label>
        <p class="note">${tr("采用 360 日年、30 日月。精神点与福点同座时，从下一座释放精神点。展开查看二级与解缚。","Uses 360-day years and 30-day months. Spirit starts in the next sign if co-present with Fortune. Expand for level two and loosing of the bond.")}</p>
        <div>${T.releasing(c,lot,120).map(periodRow).join("")}</div>`);
  }
  function midpoints(c) {
    const planets=c.bodies.slice(0,10).concat(E.angles(c.houses));
    const rows=[];
    for (let i=0;i<planets.length;i++) for(let j=i+1;j<planets.length;j++) {
      const a=planets[i],b=planets[j], lon=E.midpoint(a.lon,b.lon);
      const contacts=planets.filter(p=>p!==a&&p!==b&&Math.abs(E.delta(p.lon-lon))<=1);
      rows.push({a,b,lon,contacts});
    }
    return block(tr("中点表","Midpoint tree"),B.table([tr("星体对","Pair"),tr("短弧中点","Near midpoint"),tr("对跖点","Far midpoint"),tr("1° 内合相","Within 1°")],
      rows.sort((a,b)=>b.contacts.length-a.contacts.length||a.lon-b.lon).map(r=>
        `<tr><td>${name(r.a.id)} / ${name(r.b.id)}</td><td>${position(r.lon)}</td><td>${position(r.lon+180)}</td><td class="teal">${labels(r.contacts.map(p=>p.id))}</td></tr>`)))+
      block(tr("映点与反映点","Antiscia & contra-antiscia"),
        B.table([tr("星体","Body"),tr("映点","Antiscion"),tr("反映点","Contra-antiscion")],
          planets.map(b=>{
            const {anti,contra}=E.antiscia(b.lon,c.offset);
            return `<tr><td>${bodyLink(b.id)}</td><td>${position(anti)}</td><td>${position(contra)}</td></tr>`;
          })));
  }
  function stars(c) {
    if(c.derived) return unavailable();
    return block(get(sections.stars),`<p class="note">${tr("按黄经排列，标注相距 1° 以内的星体与四轴点。采用 J2000 坐标，计入自行与岁差。","Selected stars in ecliptic order. Conjunctions within 1° of longitude. J2000 positions corrected for proper motion and precession.")}</p>`+
      B.table([tr("恒星","Star"),tr("黄经","Longitude"),tr("黄纬","Latitude"),tr("星等","Mag."),tr("合相","Contacts")],
        AstroEvents.fixedStars(c).map(r=>`<tr><td><strong>${en()?r.en:r.zh}</strong> <small>HR ${r.hr}</small></td>
          <td>${position(r.lon)}</td><td>${degrees(r.lat)}</td><td>${r.mag.toFixed(2)}</td><td class="teal">${r.near.map(x=>name(x.id)+" "+degrees(x.orb)).join(" · ")||"—"}</td></tr>`)));
  }
  function parallels(c) {
    if(c.derived) return unavailable();
    const rows=[];
    for(const [i,a] of c.bodies.entries()) for(const b of c.bodies.slice(i+1)) {
      if(a.id==="node"&&b.id==="southNode") continue;
      const orb=Math.abs(Math.abs(a.dec)-Math.abs(b.dec));
      if(orb<=1)rows.push({a,b,orb});
    }
    return block(get(sections.parallels),`<p class="note">${tr("比较赤道两侧的赤纬绝对值，容许度 1°。","Compare absolute declinations north and south of the equator using a 1° orb.")}</p>`+
      (rows.length?B.table([tr("星体","Body"),tr("赤纬","Decl."),tr("星体","Body"),tr("赤纬","Decl."),tr("关系","Type"),tr("偏差","Orb")],
        rows.sort((a,b)=>a.orb-b.orb).map(({a,b,orb})=>`<tr><td>${bodyLink(a.id)}</td><td>${degrees(a.dec)}</td><td>${bodyLink(b.id)}</td><td>${degrees(b.dec)}</td>
        <td>${a.dec*b.dec>=0?tr("平行","Parallel"):tr("反平行","Contra-parallel")}</td><td>${degrees(orb)}</td></tr>`)):tr("没有符合条件的配对。","No pairs within this orb.")));
  }

  function matrix(s,c) {
    const planets=E.bodiesForAspects(c,s.record.settings).map(b=>b.id);
    const idx=new Map(c.aspects.map((a,i)=>[a.a+"/"+a.b,i]));
    return block(get(sections.matrix),`<div class="table-wrap"><table class="astro-table aspect-matrix">
      <thead><tr><th></th>${planets.map(id=>'<th title="'+name(id)+'">'+glyph(id,16)+'</th>').join("")}</tr></thead>
      <tbody>${planets.map((id,j)=>`<tr><th>${glyph(id,16)} ${name(id)}</th>${planets.map((other,k)=>{
        const i=idx.get(id+"/"+other)??idx.get(other+"/"+id),a=c.aspects[i];
        if(k===j)return '<td class="self-cell"></td>';
        if(!a) return '<td></td>';
        return `<td><button data-act="aspect" data-value="inner:${i}" title="${name(a.a)} · ${get(V.aspects[a.angle])} · ${name(a.b)}" class="${[90,180].includes(a.angle)?"hard":"soft"}">${k>j?a.orb.toFixed(1)+"°":root.AstroGlyphs["a"+a.angle]?glyph("a"+a.angle,16):a.angle+"°"}</button></td>`;
      }).join("")}</tr>`).join("")}</tbody></table></div>
      <p class="note">${tr("下三角是相位，上三角是偏差。点任意标记查看解释。","Aspects below the diagonal, orbs above it. Select a mark to read the aspect.")}</p>`);
  }
  function harmonicChart(s,c) {
    const n=s.harmonic||5;
    const bodies=c.bodies.slice(0,10).map(b=>({...b,lon:E.wrap(b.lon*n),house:null,speed:0}));
    return {...c,derived:true,houses:null,bodies,aspects:E.aspects(bodies,bodies,s.record.settings)};
  }
  function harmonic(s,c) {
    const n=s.harmonic||5,chart=harmonicChart(s,c);
    return block(get(sections.harmonic),`<div class="between"><label>${tr("谐波序号","Harmonic")}<select id="harmonic">${Array.from({length:35},(_,i)=>option(i+2,"H"+(i+2),n)).join("")}</select></label>
      <p class="muted">${tr("星体黄经乘以阶数后取 360° 余数，不设宫位。","Longitudes multiplied by the harmonic, modulo 360°. No houses.")}</p></div>
      <div class="harmonic">${AstroWheel.draw({chart},{paper:s.paper,ids:E.majors})}</div>${B.bodyTable(chart)}`);
  }
  function tools(s) {
    const c=s.report.chart;
    const sectionsHtml=Object.keys(sections).map(k=>button("technique",get(sections[k]),s.tools===k?"active":"",k)).join("");
    const renderers={classical,lots,timing:()=>timing(s,c),stars,midpoints,parallels,matrix:()=>matrix(s,c),harmonic:()=>harmonic(s,c),
      window:()=>AstroWorkbooks.uncertain(s)};
    return `<div class="cols"><aside class="surface side-list">${sectionsHtml}${button("medical-kind",tr("医学占星","Medical astrology"),"","horary")}</aside><div class="stack">
      ${root.AstroContext.tool(s,s.tools)}
      ${s.report.outer?'<p class="notice">'+tr("本页分析当前内盘。","These techniques use the inner wheel.")+'</p>':""}
      ${renderers[s.tools](c)}${button("method-note",tr("记录本次研习","Log this study"),"btn","","book")}</div></div>`;
  }

  const topicSelect=(id,label,n)=>`<label>${label}<select id="${id}">${topics.map((p,i)=>option(i+1,house(i+1)+" · "+get(p),n)).join("")}</select></label>`;
  const hitText=(hit,z)=>hit?name(hit.a)+" "+get(V.aspects[hit.angle])+" "+name(hit.b)+" · "+date(hit.ms,z):"—";
  function horary(s) {
    const c=s.report.chart, opts=s.horary;
    const horaryMode=s.record.type==="horary"||s.record.type==="election";
    const settings=s.record.settings;
    const prep=block(tr("取宫与转宫","House selection"),`<div class="between">
      <p class="muted">${tr("采用当前星盘的时间和地点。卜卦以问题被理解的时刻起盘。","Uses the active chart. For horary, use the moment the question was understood.")}</p>
      ${button("set-horary",tr("按问题起盘","Set question time"),"btn")}</div>
      ${horaryMode?"":'<p class="note">'+tr("当前为练习示例，若要判断具体问题，请先另起卜卦盘。","Practice only. Set a horary chart before considering a specific question.")+'</p>'}
      ${root.AstroContext.tool(s,"horary")}
      <div class="form-grid">${topicSelect("house-from",tr("起算宫（算作第一宫）","Count from"),opts.from||1)}
      ${topicSelect("house-to",tr("所问事项（相对宫位）","Subject (relative house)"),opts.house||7)}</div>`);
    if (!sky(c)) return prep+unavailable();
    const z=c.source.zone;
    const a=H.analyze(c,(id,ms)=>E.longitude(id,ms,settings),{...opts,en:en()});
    const direct=a.direct?hitText(a.direct,z):tr("30 天内、任一方换座前未检出直接成相。","No direct perfection found in 30 days before either ruler changes sign.");
    const captures=[...a.translations.map(hit=>[tr("光线传递","Translation"),hit.via,hit.previous,hit.next]),
      ...a.collections.map(hit=>[tr("光线聚集","Collection"),hit.via,hit.first,hit.second])];
    const inner=fields([[tr("问卜者","Querent"),bodyLink(a.querent)],[tr("所问宫位","Radical house"),house(a.house)],
      [tr("事项征象星","Quesited"),bodyLink(a.quesited)]])+
      `<div class="article"><h3>${tr("直接成相","Direct perfection")}</h3><p>${direct}</p>
        ${a.considerations.map(x=>'<p class="caution">'+esc(x)+'</p>').join("")}
        <h3>${tr("传递与聚集候选","Translation and collection candidates")}</h3>
        ${captures.length?captures.map(([type,id,first,second])=>`<p><b class="gold">${type} · ${name(id)}</b><br>${hitText(first,z)}<br>${hitText(second,z)}</p>`).join(""):
        `<p>${tr("未检出符合次序与速度条件的候选。","No candidates satisfy the speed and sequence tests.")}</p>`}
      </div><p class="note">${tr("候选仍需核实接纳、阻碍与转向。搜索按时间步长采样，极近停留点的折返可能遗漏。","Check receptions, prohibitions and changes of direction. Samples may miss very close reversals at a station.")}</p>
      <div class="wrap">${button("technique",tr("检查接纳","Review receptions"),"btn","classical")}${button("question-note",tr("记录判断","Log judgement"),"btn","","book")}</div>`;
    const moon=fields([[tr("月亮空亡","Void of course"),yesNo(a.moon.void)],[tr("月亮换座","Moon ingress"),date(a.moon.exitMs,z)]])+
      `<div class="article"><p>${tr("上一次成相","Previous contact")} · ${hitText(a.moon.previous,z)}</p>
      <p>${tr("下一次成相","Next contact")} · ${hitText(a.moon.next,z)}</p>
      <p class="note">${tr("空亡采用月亮离开本座前不再与其余六曜形成精确主要相位的定义。","Void here means no exact major contact with the other six classical planets before the Moon changes sign.")}</p></div>
      ${a.moon.hits.map(t=>button("look-time",hitText(t,z),"item-row",t.ms,"clock")).join("")}
      <div class="tags">${a.flags.map(flag=>`<span class="flag ${flag.kind}">${esc(flag.text)}</span>`).join("")}</div>`;
    const reading=`<div class="duo">${block(tr("问题与征象星","Significators"),inner)}${block(tr("月亮的下一步","Lunar sequence"),moon)}</div>`;
    const election=electionForm(s)+`<section id="compare-times">${comparison(s)}</section>`;
    return `<div class="stack">${prep}${s.record.type==="election"?election+reading:reading+election}</div>`;
  }

  // Dykes, Choices & Inceptions VII.71. Recompute both moments at one place.
  // No general score: travel purpose changes which evidence is interesting.
  function travelFacts(c,settings,ms) {
    const a=E.chart(c.source,settings,ms,E.majors.slice(0,7));
    const h=a.houses, z=c.source.zone, {moon}=H.election(a,(id,t)=>E.longitude(id,t,settings),{house:9});
    const mode=Math.floor(h.asc/30)%3;
    const proximity=id=>{
      const b=a.bodies.find(x=>x.id===id);
      return ["asc","mc"].map(k=>k.toUpperCase()+" "+degrees(Math.abs(E.delta(b.lon-h[k])))).join(" · ");
    };
    const lunar=hit=>hitText(hit,z)+(hit&&["venus","jupiter"].includes(hit.b)?tr(" · 金木"," · benefic"):"");
    const fields=[
      [name("asc"),position(h.asc)+" · "+tr(["基本","固定","变动"],["Cardinal","Fixed","Mutable"])[mode]],
      [tr("上一次月相位","Last lunar contact"),lunar(moon.previous)],
      [tr("下一次月相位","Next lunar contact"),lunar(moon.next)],
      [tr("换座前空亡","Void before ingress"),yesNo(moon.void)],
      [name("jupiter"),proximity("jupiter")],[name("venus"),proximity("venus")]
    ];
    return {mode,fields};
  }
  function candidateFacts(c,settings,ms,{house:subject=7,from=1}={}) {
    const chart=E.chart(c.source,settings,ms,E.majors.slice(0,7));
    const result=H.election(chart,(id,t)=>E.longitude(id,t,settings),{house:subject,from,en:en()});
    const {moon,quesited,solar}=result;
    const p=chart.bodies.find(b=>b.id===quesited),z=c.source.zone;
    const motion=p.speed<0?tr("逆行","Retrograde"):tr("顺行","Direct");
    return [
      [name("asc"),position(chart.houses.asc)],
      [tr("所取宫位","Selected house"),house(result.house)+" · "+get(topics[result.house-1])],
      [tr("事项宫主","Subject ruler"),name(p.id)+" · "+position(p.lon)+" · "+house(p.house)+" · "+motion],
      [tr("燃烧","Combust"),yesNo(solar[p.id]==="combust")],
      [tr("月亮换座","Moon ingress"),date(moon.exitMs,z)],
      [tr("换座前下一次成相","Next contact before ingress"),moon.void?tr("空亡","Void of course"):hitText(moon.hits[0],z)]
    ];
  }
  const aims={open:["按所取宫位","Selected house"],tour:["陆路出行 · 多地走访","Land travel · touring"],stay:["陆路出行 · 驻留休息","Land travel · staying"]};
  function comparison(s) {
    const c=s.report.chart, opts=s.horary, zone=c.source.zone;
    const times=opts.pair ||= [c.ms,c.ms+7200000];
    const clocks=times.map((ms,i)=>{
      const t=P.local(ms,zone);
      return `<label>${i?"B":"A"} · ${V.offset(t.offset)}
        <input required name="when" type="datetime-local" step="1" value="${t.date}T${t.time}"></label>`;
    });
    return block(tr("比较两个时刻","Compare two times"),`
      <form class="stack" id="compare-form">
        <div class="form-grid">${clocks.join("")}
          <label>${tr("对照依据","Compare by")}<select name="aim">${V.opts(aims,opts.aim||"open")}</select></label>
          <div class="actions"><button class="primary" type="submit">${tr("对照星盘","Compare charts")}</button></div></div>
        <small>${esc(c.source.place||"")} · ${esc(zone)} · ${tr("可手动输入或从上方搜索结果填入 A、B。","Enter local times or assign A and B from search results above.")}</small>
        <div class="error" role="alert"></div>
      </form>
      <p id="travel-basis" class="note" ${!opts.aim||opts.aim==="open"?"hidden":""}>${tr("《选择与开始》第 VII.71 节 · PDF 389。基本星座对应走访，固定星座对应驻留。变动星座另列。","Choices & Inceptions VII.71 · PDF 389. Cardinal rising signs correspond to touring, fixed to staying. Mutable signs are listed separately.")}</p>
      <div id="comparison" aria-live="polite">${opts.compared?compareReport(s):""}</div>`);
  }
  function compareReport(s,note=false) {
    const {pair,aim="open"}=s.horary, c=s.report.chart, zone=c.source.zone;
    const lines=pair.map((ms,i)=>{
      const {mode,fields}=aim==="open"?{fields:candidateFacts(c,s.record.settings,ms,s.horary)}:travelFacts(c,s.record.settings,ms);
      const title=(i?"B":"A")+"  ·  "+date(ms,zone)+" "+V.offset(P.local(ms,zone).offset);
      if(aim!=="open") {
        const match=mode===2?tr("变动 · 另列","Mutable · separate"):
          (mode===0)===(aim==="tour")?tr("与节奏相符","Matches pace"):tr("不同节奏","Different pace");
        fields.push([get(aims[aim]),match]);
      }
      if(note)return [title,...fields.map(x=>x.join("  "))].join("\n");
      return `<article class="travel-comparison stack"><strong class="gold">${title}</strong>
        ${fields.map(([k,v])=>`<div><small>${k}</small><p>${v}</p></div>`).join("")}
        ${button("elect",tr("打开择时盘","Open electional chart"),"subtle",ms,"arrow")}</article>`;
    });
    return note?zone+"\n"+lines.join("\n\n"):`<div class="duo">${lines.join("")}</div>
      ${button("compare-note",tr("把对照写入日志","Save comparison to journal"),"btn","","book")}`;
  }
  function bindComparison(s) {
    const form=el("compare-form");
    if(!form)return;
    const opts=s.horary,zone=s.report.chart.source.zone;
    form.elements.aim.onchange=()=>{el("travel-basis").hidden=form.elements.aim.value==="open";};
    form.oninput=()=>{opts.compared=false;el("comparison").replaceChildren();};
    form.onsubmit=e=>{
      e.preventDefault();
      const error=form.querySelector(".error");error.textContent="";
      try {
        const times=Array.from(form.querySelectorAll("[name=when]"),(field,i)=>{
          const [day,time]=field.value.split("T");
          return P.editedInstant(day,time,zone,opts.pair[i]).ms;
        });
        if(times[0]===times[1]) {error.textContent=tr("请选择两个不同的时刻。","Choose two different times.");return;}
        opts.pair=times;opts.aim=form.elements.aim.value;opts.compared=true;
        el("compare-times").innerHTML=comparison(s);
        bindComparison(s);
        el("comparison").scrollIntoView({block:"nearest"});
      } catch(errorValue) {error.textContent=AstroEditor.problem(errorValue);}
    };
  }

  function electionForm(s) {
    const opts=s.horary, c=s.report.chart;
    const condition=(k,zh,english,def=false)=>`<label class="check"><input type="checkbox" name="${k}" ${(opts[k]??def)?"checked":""}>${tr(zh,english)}</label>`;
    return block(tr("择时搜索","Election search"),root.AstroContext.tool(s,"election")+`<form id="election" class="stack">
      <div class="form-grid">
        <label>${tr("起始日","First date")}<input name="day" type="date" required value="${opts.day||P.local(c.ms,c.source.zone).date}"></label>
        <label>${tr("搜索天数","Days to scan")}<input name="days" type="number" min="1" max="31" required value="${opts.days||3}"></label>
        <label>${tr("每天从","Each day from")}<input name="start" type="time" required value="${opts.start||"08:00"}"></label>
        <label>${tr("到（不含）","Until (exclusive)")}<input name="end" type="time" required value="${opts.end||"19:00"}"></label>
        <label>${tr("步长 · 分钟","Interval · minutes")}<select name="step">${[15,30,60,120].map(n=>option(n,n,opts.step||60)).join("")}</select></label>
        <label>${tr("月相","Moon phase")}<select name="phase">${V.opts({any:["不限","Any"],wax:["盈月","Waxing"],wane:["亏月","Waning"]},opts.phase||"any")}</select></label>
        ${condition("avoidVoid","排除月亮空亡","Exclude void Moon",true)}${condition("avoidRetro","事项主星顺行","Subject ruler direct")}
        ${condition("avoidCombust","排除事项主星燃烧","Exclude combustion")}${condition("angular","事项主星在角宫","Subject ruler angular")}
      </div>
      <div class="between"><small>${esc(c.source.zone)} · ${tr("按当地钟表时间采样，回拨取第一次，跳过不存在的时刻。","Samples use local wall time. First fold only. Gaps are skipped.")}</small>
        <button class="primary" type="submit">${tr("查找时刻","Search")}</button></div>
    </form><div id="matches" aria-live="polite"></div>`);
  }

  function matchRows(s,max=30) {
    const {results,checked}=s.horary;
    const z=s.report.chart.source.zone;
    return `<div class="between"><h3>${tr("符合条件","Matching times")} · ${results.length} / ${checked}</h3>
      <small>${tr("点击查看该时刻的择时盘","Select a time to cast its electional chart")}</small></div>
      ${B.table([tr("当地时间","Local time"),tr("填入对照","Compare"),tr("事项主星","Ruler"),tr("月亮换座","Moon ingress"),tr("空亡","Void")],
      results.slice(0,max).map(row=>`<tr data-act="elect" data-value="${row.ms}"><td><button class="gold">${date(row.ms,z)}</button></td>
        <td>${["A","B"].map((k,i)=>button("time-slot",k,"pill",i+":"+row.ms)).join(" ")}</td><td>${name(row.id)} · ${house(row.house)}</td>
        <td>${date(row.exit,z,true)}</td><td>${yesNo(row.void)}</td></tr>`))}
      ${results.length>max?button("more-times",tr("显示更多","Show more"),"btn",max+60):""}`;
  }
  async function search(s,form) {
    const f=form.elements, opts=s.horary, c=s.report.chart;
    const parse=str=>+str.slice(0,2)*60+Number(str.slice(3));
    for(const key of ["start","end","day","phase"]) opts[key]=f[key].value;
    opts.days=+f.days.value; opts.step=+f.step.value;
    for(const key of ["avoidRetro","avoidVoid","angular","avoidCombust"]) opts[key]=f[key].checked;
    const start=parse(opts.start),end=parse(opts.end);
    const output=el("matches");
    if(end<=start){output.textContent=tr("结束时间必须晚于起始时间。","End must follow start.");return;}
    const settings=s.record.settings;
    const longitude=(id,ms)=>E.longitude(id,ms,settings);
    opts.results=[];opts.checked=0;
    const submit=form.querySelector("button");
    submit.disabled=true;
    let cancelled=false;
    output.innerHTML=`<div class="row"><progress max="${opts.days*Math.ceil((end-start)/opts.step)}" value="0"></progress><span></span>
      <button type="button" class="btn">${tr("停止","Stop")}</button></div>`;
    output.querySelector("button").onclick=()=>cancelled=true;
    let iteration=0;
    try {
      for(let i=0;i<opts.days&&!cancelled;i++) {
        const day=new Date(Date.parse(opts.day+"T00:00:00Z")+i*E.DAY).toISOString().slice(0,10);
        for(let minute=start;minute<end&&!cancelled;minute+=opts.step) {
          if(!output.isConnected)return;
          if(iteration++%6===0){
            output.querySelector("progress").value=iteration-1;
            output.querySelector("span").textContent=day+" · "+opts.results.length;
            await new Promise(resolve=>setTimeout(resolve,0));
          }
          let ms;
          try {ms=P.resolve({date:day,zone:c.source.zone,time:V.pad(Math.floor(minute/60))+":"+V.pad(minute%60)}).ms;}
          catch(error){if(error.code==="gap")continue;throw error;}
          opts.checked++;
          const test=E.chart(c.source,settings,ms,E.majors.slice(0,7));
          const waxing=E.wrap(test.bodies[1].lon-test.bodies[0].lon)<180;
          if((opts.phase==="wax"&&!waxing)||(opts.phase==="wane"&&waxing))continue;
          const a=H.election(test,longitude,{from:opts.from,house:opts.house,en:en()});
          const ruler=test.bodies.find(b=>b.id===a.quesited);
          if((opts.avoidVoid&&a.moon.void)||(opts.avoidRetro&&ruler.speed<=0)||
            (opts.angular&&![1,4,7,10].includes(ruler.house))||(opts.avoidCombust&&a.solar[ruler.id]==="combust"))continue;
          opts.results.push({ms,id:ruler.id,house:ruler.house,exit:a.moon.exitMs,void:a.moon.void});
        }
      }
      output.innerHTML=matchRows(s);
    } catch (error) {output.textContent=AstroEditor.problem(error);}
    finally {submit.disabled=false;}
  }

  function bind(s,app) {
    if(s.page==="tools"&&s.tools==="window")AstroWorkbooks.bind(s,app);
    const on=(id,fn)=>{if(el(id))el(id).onchange=e=>{fn(e.target.value);app.render();};};
    on("release-lot",v=>s.releaseLot=v);
    on("harmonic",v=>s.harmonic=Number(v));
    on("house-from",v=>{s.horary.from=Number(v);s.horary.results=null;});
    on("house-to",v=>{s.horary.house=Number(v);s.horary.results=null;});
    if(el("election")) {
      bindComparison(s);
      el("election").onsubmit=e=>{e.preventDefault();search(s,e.target);};
      if(s.horary.results)el("matches").innerHTML=matchRows(s);
    }
  }
  async function act(action,v,s,app) {
    switch(action) {
      case "technique": s.tools=v;app.render("tools");break;
      case "method-note":app.saveSheet(get(sections[s.tools]));break;
      case "question-note":app.saveSheet(tr("卜卦笔记","Horary notes"));break;
      case "set-horary":app.edit({type:"horary"});break;
      case "more-times":el("matches").innerHTML=matchRows(s,+v);break;
      case "time-slot": {
        const [i,ms]=v.split(":").map(Number);
        const form=el("compare-form");
        const t=P.local(ms,s.report.chart.source.zone);
        form.querySelectorAll("[name=when]")[i].value=t.date+"T"+t.time;
        s.horary.pair[i]=ms;
        form.oninput();
        app.toast((i?"B":"A")+" · "+date(ms,s.report.chart.source.zone));
        if(i===1)form.scrollIntoView({block:"center"});
        break;
      }
      case "compare-note": {
        const travel=s.horary.aim!=="open";
        app.saveSheet(travel?tr("出行时刻对照 · VII.71","Travel times · VII.71"):tr("择时对照","Election comparison"),
          compareReport(s,true),travel?{lesson:"horary-06"}:{});
        break;
      }
      case "look-time":case "elect":
        if(await app.canReplace())app.observe(Number(v),action==="elect"?"election":"event",s.report.chart.source);
        break;
      case "prof-update": {
        const age=el("prof-age");
        if(!age.value||!age.reportValidity())return;
        s.profectionAge=Number(age.value);app.render();break;
      }
    }
  }
  root.AstroMethods={render:s=>s.page==="horary"?horary(s):tools(s),bind,act,hitText,fields,travelFacts,candidateFacts,harmonicChart};
})(globalThis);
