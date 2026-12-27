/* Original exercises. References use the PDF page order of the two course editions. */
(function(root) {
  "use strict";
  const V=AstroView, B=AstroTables, E=AstroEngine, W=AstroWheel, T=AstroTradition, P=AstroPlaces;
  const {tr,en,esc,get,el,button,ib,name,icon,glyph,position,house,sign,date,degrees}=V;
  const tools={
    bodies:["星体表","Positions"],houses:["宫位表","Houses"],chart:["星盘","Wheel"],aspects:["相位表","Aspects"],
    dignity:["尊贵","Dignities"],receptions:["接纳","Receptions"],lots:["希腊点","Lots"],timing:["时间主星","Time lords"],
    transits:["行运搜索","Transits"],horary:["卜卦","Horary"],election:["择时","Elections"],lunar:["月亮历","Lunar calendar"],
    journal:["记录","Notes"],medical:["进入医学占星","Medical astrology"]
  };
  const categories={all:["全部","All"],classical:["古典本命占星","Classical natal"],medical:["古典医学占星","Medical astrology"],ancient:["古籍","Early texts"],
    modern:["现代本命","Modern natal"],horary:["卜卦与择时","Horary & electional"]};
  const courses={
    recent:[
      ["定位本命盘","Read the natal pattern","8.1 · 8.6 · PDF 2, 8","orientation"],
      ["魔法宫位","Houses in practice","8.4 · PDF 3–5","houses"],
      ["魔法行星","Planetary qualities","8.5 · PDF 5–8","planets"],
      ["行运与回看","Transit observation","8.2 · 8.6 · PDF 3, 8–9","transits"],
      ["方位与叠盘","Orient the pentagram","8.7 · PDF 9–10","plot"],
      ["个人五芒星","Personal pentagram","8.8 · PDF 10–11","colors"]
    ],
    original:[
      ["半球与四象限","Hemispheres & quadrants","PDF 19–22","orientation"],
      ["星座与三种模式","Signs & modalities","PDF 22–26","zodiac"],
      ["十二宫对照","Twelve houses","PDF 6–8, 26–28","houses"],
      ["行星与表达","Planets in practice","PDF 8–11, 28–29","planets"],
      ["相位辨认","Recognize aspects","PDF 29–30","aspects"],
      ["月亮行运观察","Transiting Moon","PDF 30–33","moon"],
      ["本命与行运","Compare two skies","PDF 12–13","transits"],
      ["仪式方位与色彩","Placement & colour","PDF 13–16","colors"]
    ]
  };
  const lenses=[
    ["留意第一次进入一个空间时，你的身体姿势与别人对你的印象。","Compare the way you enter a space with what others notice about you."],
    ["练习要用到哪些时间、物品与资源？记录维持它们的日常工作。","List the time and resources that support a practice and how you maintain them."],
    ["从今天的一次交谈入手，区分听见的内容与你自己的推论。","In a conversation, separate the words you heard from the meaning you supplied."],
    ["找一处熟悉的空间，记录家族记忆与当下生活在此怎样相遇。","Choose a familiar place. How does family memory meet daily life there?"],
    ["追踪一件亲手完成的作品，从最初有兴趣到把它交给别人。","Trace something you made, from the first spark to handing it to someone."],
    ["哪一种日常服务在没人看见时仍需完成？它影响了谁？","What small act of service continues out of view? Who relies on it?"],
    ["观察一项真实的约定。双方各自答应了什么，界限在哪里？","Consider a real agreement. What did each participant offer, and where are the limits?"],
    ["记录一次涉及共享资源或权力交接的改变。哪些因素来自外部？","Reflect on a change in shared resources or authority. Which forces came from outside?"],
    ["哪次远行、进修或跨文化接触让你改写了原有的世界观？","What did a journey, course or encounter across cultures change in your assumptions?"],
    ["对照公众角色与实际职责，记下一次不得不为选择负责的经历。","Compare your public role with a moment when you took responsibility for a decision."],
    ["在你主动加入的群体里，区分自己的目标和共同目标。","In a community you chose, distinguish your goals from the group's aims."],
    ["回看一段独处期。哪些原先没有注意到的习惯在安静时变得明显？","Look back at a time alone. What habit became visible in the quiet?"]
  ];
  const practice={
    pluto:["经历一次彻底的结束后，有什么得以重组？","What could be rebuilt after an ending?"],
    saturn:["用一条明确限制来检验你能否长期维持一项练习。","Test how a clear limit affects a long practice."],
    uranus:["计划意外中断时，记录你找到的第二种办法。","When a plan was disrupted, what alternative appeared?"],
    neptune:["把想象、梦境与事后可验证的细节分栏记录。","Keep images, dreams and verifiable details in separate columns."],
    jupiter:["扩张带来了哪些新机会？有什么开始过量？","Where did growth create opportunity, and where did it lead to excess?"],
    mars:["联系左手的剑，观察何时需要主动给予、行动或守界。","With the sword at the left hand, notice when to act, give or defend a boundary."],
    venus:["联系右手的杯，记录一次有意识地接收帮助或创作的经历。","With the cup at the right hand, note a moment of receiving help or making art."],
    mercury:["挑一条信息，追踪它怎样从文字或声音变成理解。","Follow a message from words or sound to understanding."],
    sun:["把向外展示的形象与真正投入心力的事情放在一起比较。","Compare your public face with the work that gets your full attention."],
    moon:["在相近月相记录作息、记忆或梦境，留意重复也留意反例。","Compare routines, memories and dreams at similar phases, including exceptions."],
    chiron:["曾经受限的地方，让你学会了怎样帮助别人？写下具体方法。","What skill for helping others grew from a limit you encountered?"]
  };
  const directions=[["上方 · 六芒星","Above · hexagram"],["左手 · 东 · 剑","Left · east · sword"],
    ["左脚","Left foot"],["右脚","Right foot"],["右手 · 西 · 杯","Right · west · cup"]];
  const picks=c=>c.bodies.filter(b=>practice[b.id]);
  const metric=(a,b)=>`<div class="stat"><small>${a}</small><strong>${b}</strong></div>`;
  const note=t=>`<p class="note">${t}</p>`;
  const entry=(s,id)=>s.record.journal.find(n=>n.lesson===id);
  const titleLine=(s,id,t,sub)=>`<div class="between"><div><h2>${esc(t)}</h2><small>${esc(sub)}</small></div>
    ${entry(s,id)?'<span class="tag">'+icon("check",14)+tr("已记录","Logged")+"</span>":""}</div>`;
  const prompt=(s,id)=>`<div class="between">${button("study-write",tr("写入研习日志","Write a study note"),"primary",id,"book")}
    ${entry(s,id)?button("study-read",tr("查看上次记录","Last entry"),"btn",id):""}</div>`;
  function moment(s) {
    const data=s.study, r=s.record;
    if(!data.diagram) {
      const last=r.journal.find(j=>j.diagram)?.diagram;
      data.diagram=last?{...last,planets:last.planets.slice(),colors:last.colors.slice()}:
        {ms:r.type==="transit"?E.instant(r.second).ms:Date.now(),houses:true,colors:["#d2b477","#80c5b4","#bc956c","#b87367","#819ccc"],planets:["pluto","saturn"]};
    }
    return data.diagram;
  }
  function targetChart(s) {
    const c=s.report.base, diagram=moment(s);
    return E.chart(c.source,s.record.settings,diagram.ms);
  }
  function timeControls(s) {
    const d=moment(s), z=s.report.base.source.zone, local=P.local(d.ms,z);
    return `<div class="study-time wrap">
      <label>${tr("行运日期","Transit date")}<input type="date" id="study-date" min="1000-01-02" max="2499-12-31" value="${local.date}"></label>
      <label>${tr("当地时间","Local time")}<input type="time" id="study-time" value="${local.time.slice(0,5)}"></label>
      <div class="row">${ib("study-day",tr("前一天","Previous day"),"left",-1)}${button("study-day",tr("此刻","Now"),"subtle",0)}${ib("study-day",tr("后一天","Next day"),"right",1)}</div>
      <small>${esc(z)}</small></div>`;
  }

  function orientation(c) {
    const planets=c.bodies.filter(b=>E.majors.includes(b.id));
    const numbers=[0,0,0,0], counts=[0,0,0,0], modes=[0,0,0];
    for(const p of planets) {
      if(p.house)numbers[Math.floor((p.house-1)/3)]++;
      counts[Math.floor(p.lon/30)%4]++;
      modes[Math.floor(p.lon/30)%3]++;
    }
    const regions=tr(["第一象限","第二象限","第三象限","第四象限"],["Quadrant I","Quadrant II","Quadrant III","Quadrant IV"]);
    const above=planets.filter(b=>E.wrap(b.lon-c.houses?.asc)>=180).length;
    const areas=regions.map((r,i)=>metric(r+" · "+(3*i+1)+"–"+(3*i+3),numbers[i])).join("");
    return `<p>${tr("先不读单颗星的解释。圈出十颗主要星体最密集的区域，写下你最先看到的形状。观察哪些宫位留白，再寻找对宫或定位星。","Start with the ten main bodies. Trace the densest part of the wheel and sketch the shape you see. For an empty house, follow its opposite or its ruler.")}</p>
      ${c.houses?`<div class="stat-grid">${areas}</div><p class="muted">${tr("地平线上方","Above horizon")} ${above} · ${tr("地平线下方","Below horizon")} ${10-above} · ${tr("按每三宫分组统计象限。","Quadrants group consecutive sets of three houses.")}</p>`:B.blank()}
      <div class="tags">${counts.map((n,i)=>`<span class="tag">${tr(["火","土","风","水"],["Fire","Earth","Air","Water"])[i]} · ${n}</span>`).join("")}
      ${modes.map((n,i)=>`<span class="tag">${tr(["基本","固定","变动"],["Cardinal","Fixed","Mutable"])[i]} · ${n}</span>`).join("")}</div>
      <div class="lesson-wheel">${W.draw({chart:c},{paper:document.documentElement.dataset.skin==="paper",ids:E.majors})}</div>`;
  }
  function bodyExercises(c) {
    return `<p>${tr("从最有感触的一颗星开始。记下它所在的宫位、对宫和一个真实经历，再尝试解释。","Begin with a planet that draws your attention. Write down its house, its opposite house and a lived example before interpreting.")}</p>
      <div>${picks(c).map(b=>`<details class="period"><summary><strong class="row">${glyph(b.id,19)}${name(b.id)}</strong>
      <span>${position(b.lon)} · ${house(b.house)}</span></summary><p>${get(practice[b.id])}</p>${note(esc(AstroMeaning.placement(b,en())))}</details>`).join("")}</div>`;
  }
  function houseExercises(c) {
    if(!c.houses)return B.blank();
    return `<p>${tr("把宫位当作事件发生的场景。找出每宫的宫头、宫内主星体和宫主星，再用具体经历回答下方的问题。","Take each house as a setting. Identify its cusp, occupants and ruler. Answer the prompts with particular experiences.")}</p>
      <div>${c.houses.cusps.map((lon,i)=>{
        const list=picks(c).filter(b=>b.house===i+1);
        return `<details class="period"><summary><strong>${house(i+1)} · ${sign(lon)}</strong><span>${list.map(b=>name(b.id)).join(" · ")||tr("空宫","Empty")}</span></summary>
          <p>${get(lenses[i])}</p>${note(position(lon)+" · "+tr("宫主","Ruler")+" "+name(T.ruler(Math.floor(lon/30))))}</details>`;
      }).join("")}</div>`;
  }
  function historicalAspects(c) {
    const list=c.aspects.filter(a=>[0,90,120,180,60].includes(a.angle)&&(a.angle!==0||a.orb<=5));
    return `<p>${tr("先在盘上估计两颗星相隔多少度，再用下表核对。按旧版入门练习，合相只示范偏差不超过 5° 的组合，其他角度沿用当前设置。","Estimate the angle between two bodies, then check your estimate. In this introductory exercise conjunctions are capped at 5°. Other orbs follow your settings.")}</p>
      <div>${list.map(a=>`<details class="period"><summary>${name(a.a)} × ${name(a.b)}<span>${get(V.aspects[a.angle])} ${a.angle}° · ${degrees(a.orb)}</span></summary>
      <p>${esc(AstroMeaning.aspect(a.a,a.b,a.angle,en()))}</p></details>`).join("")}</div>`;
  }
  function transitRows(s,moon=false) {
    const natal=s.report.base, outer=targetChart(s);
    const selected=picks(outer).filter(b=>!moon||b.id==="moon");
    const list=E.aspects(selected,picks(natal),s.record.settings,true).filter(a=>!moon||[0,90,120,180].includes(a.angle));
    const content=`<div>${list.slice(0,10).map(a=>{
      const moving=outer.bodies.find(b=>b.id===a.a), n=natal.houses?AstroHouses.houseOf(moving.lon,natal.houses.cusps):null;
      return `<details class="period"><summary><strong>${name(a.a)} · ${get(V.aspects[a.angle])} · ${name(a.b)}</strong>
        <span>${house(n)} · ${degrees(a.orb)}</span></summary>
        <p>${esc(AstroMeaning.aspect(a.a,a.b,a.angle,en(),"transit"))}</p></details>`;
    }).join("")}</div>`;
    return `<p>${tr("先写下当天发生的事，再看外圈行运怎样触及本命星。表中左侧是行运星，右侧是本命星，宫位按本命盘计算。","Record the day first. Then check the moving planet on the left against the natal body on the right. Houses belong to the natal wheel.")}</p>
      ${timeControls(s)}${list.length?content:note(tr("当前容许度内没有这些相位，试着调整一天。","No matching aspects within the current orbs. Try another day."))}
      ${button("study-transit",tr("叠加今日所选行运","Open selected transit wheel"),"btn","","chart")}`;
  }
  function lesson(s) {
    const data=s.study, edition=data.edition||"recent", course=courses[edition];
    const index=data.index||0, item=course[index], id="m1-"+edition+"-"+index;
    const c=s.report.base, at=item[3], book=tr(edition==="recent"?"新编版":"旧版",edition==="recent"?"Revised":"Original");
    const sections={
      orientation:()=>orientation(c),houses:()=>houseExercises(c),planets:()=>bodyExercises(c),aspects:()=>historicalAspects(c),
      zodiac:()=>`<div>${V.signs.map((pair,i)=>`<details class="period"><summary><strong class="row">${glyph("s"+i)} ${get(pair)}</strong>
        <span>${tr("传统守护","Ruler")} · ${name(T.ruler(i))}</span></summary><p>${esc(AstroMeaning.sign(i,en()))}</p>
        ${note(picks(c).filter(b=>Math.floor(b.lon/30)===i).map(b=>name(b.id)).join(" · ")||tr("没有主要星体落在本座。","No main bodies here."))}</details>`).join("")}</div>`,
      transits:()=>transitRows(s),moon:()=>transitRows(s,true),
      plot:()=>`<p>${tr("设想自己面向南方，左手指向东方的上升点。先找冥王星，再选择一至三颗星，比较本命和行运在身体周围的位置。","Face south with the Ascendant on your left, in the east. Locate Pluto, then choose up to three planets and compare their natal and moving directions.")}</p>${button("study-tab",tr("打开叠盘练习","Open the overlay"),"btn","pentagram")}`,
      colors:()=>`<p>${tr("回到第六课的颜色记录，给五个方位分别着色。选两颗本命星，比较它们的方位、色彩与行运，分别写下印象与可核对的观察。","Revisit the colours from lesson six. Colour the five points and follow two natal planets. Keep impressions and observations that you can check in separate notes.")}</p>
      ${button("study-tab",tr("绘制个人五芒星","Create my pentagram"),"btn","pentagram")}`
    };
    data.topic="M1 L8 · "+book+" · "+get(item);
    return `<div class="cols"><aside class="stack">
      <div class="segment-wrap">${B.head({recent:["新编版","Revised"],original:["旧版 · 含基础","Original + basics"]},edition,"edition","segmented")}</div>
      <div class="panel side-list">${course.map((row,i)=>`<button data-act="lesson" data-value="${i}" class="${index===i?"active":""}"><span>${V.pad(i+1)}　${get(row)}</span>${icon(entry(s,"m1-"+edition+"-"+i)?"check":"right",14)}</button>`).join("")}</div>
      </aside><section class="surface stack">
      ${titleLine(s,id,get(item),"Quareia · M1 L8 · "+book+" · "+item[2])}
      ${s.record.type!=="natal"&&s.record.type!=="transit"?`<div class="notice">${tr("目前使用内盘作示范。练习个人星盘时，请先输入出生资料。","The inner wheel is an example. Use birth data for the personal exercises.")} ${button("use-natal",tr("输入出生资料","Set birth data"),"subtle")}</div>`:""}
      ${sections[at]()}${prompt(s,id)}
      <div class="between">${index>0?button("lesson",tr("上一步","Previous"),"btn",index-1,"left"):"<span></span>"}
        ${index+1<course.length?button("lesson",tr("下一步","Next"),"btn",index+1,"right"):button("study-tab",tr("个人五芒星","Pentagram"),"btn","pentagram")}</div>
      <small>Josephine McCarthy · Quareia, The Apprentice, Module 1 Lesson 8 · ${tr("配套练习，页码按 PDF 页序。","Companion exercises. References use PDF pages.")}</small>
      </section></div>`;
  }

  function diagram(s) {
    const c=s.report.base;
    if(!c.houses)return `<div class="surface">${B.blank()}${button("use-natal",tr("输入出生资料","Set birth data"),"btn")}</div>`;
    const target=targetChart(s), d=moment(s);
    const p=s.paper?W.paper:W.dark, asc=c.houses.asc;
    const points=[[0,-207],[-204,0],[-126,194],[126,194],[204,0]];
    let drawing=W.circle(342,p.rim,1.5,p.field)+W.circle(301,p.edge)+W.circle(264,p.rim)+W.circle(244,p.edge);
    if(d.houses)for(const [index,lon] of c.houses.cusps.entries()) {
      const a=lon-asc,b=c.houses.cusps[(index+1)%12]-asc;
      drawing+=W.path(W.line(a,30,264),p.line,1,.5,'stroke-dasharray="2 6"');
      drawing+=W.text(W.coord(a+E.delta(b-a)/2,253),index+1,15,p.ink);
    }
    for(let i=0;i<72;i++)drawing+=W.path(W.line(5*i,335,i%3?341:348),p.rim,1);
    drawing+=W.path("M0 -230V236 M-235 0H235",p.rim,1,.65);
    const route=[0,2,4,1,3,0];
    const outline=route.map((n,i)=>(i?"L":"M")+points[n].join(" ")).join("");
    drawing+=W.path(outline,p.gold,2.3,.95,'class="pentagram-line"');
    for(let i=0;i<5;i++) {
      const j=route[i],a=points[j],b=points[route[i+1]];
      const poly="M"+a.join(" ")+"L"+b.join(" ")+"L0 0Z";
      drawing+=`<path d="${poly}" fill="${d.colors[j]}" opacity=".115"/>`;
      drawing+=W.group(a,W.circle(14,d.colors[j],1.5,p.field)+W.circle(8,d.colors[j],1,d.colors[j]));
    }
    const a=tr("左 · 东","Left · E"), b=tr("右 · 西","Right · W");
    drawing+=W.text([-153,-20],a,16,p.ink)+W.text([153,-20],b,16,p.ink);
    drawing+=W.text([0,-153],tr("上","Above"),17,p.gold)+W.text([0,182],tr("大地","Earth"),17,p.gold);
    drawing+=W.circle(12,p.gold,1,p.field)+W.circle(4,p.gold,1,p.gold);
    for(const [wheel,r,isOuter] of [[c,282,false],[target,320,true]]) {
      const list=picks(wheel).filter(body=>!isOuter||d.planets.includes(body.id));
      const labels=W.arrange(list,9);
      for(const body of list) {
        const id=body.id, actual=body.lon-asc, angle=labels[id]-asc;
        const selected=d.planets.includes(id), color=!selected?p.faint:isOuter?p.gold:p.green;
        const origin=W.point(actual,r-18);
        drawing+=W.path("M"+origin+"L"+W.point(angle,r),color,1.2);
        const content=W.circle(16,color,selected?2:1,p.field)+W.symbol(id,[0,0],20,color);
        const title=(isOuter?tr("行运","Transit"):tr("本命","Natal"))+" · "+name(id)+" · "+position(body.lon);
        drawing+=W.group(W.coord(angle,r),"<title>"+esc(title)+"</title>"+content,
          `class="sky-hit" role="button" tabindex="0" aria-label="${esc(title)}" data-act="pentagon-pick" data-value="${id}"`);
      }
    }
    const arrow=lon=>V.direction(lon,asc);
    const lines=d.planets.map(id=>{
      const birth=c.bodies.find(b=>b.id===id), now=target.bodies.find(b=>b.id===id);
      if(!birth||!now)return "";
      return `<div class="pent-info"><b class="row">${glyph(id,20)}${name(id)}</b>
      <p class="teal">${tr("本命","Natal")} · ${position(birth.lon)} · ${arrow(birth.lon)} · ${house(birth.house)}</p>
      <p class="gold">${tr("行运","Transit")} · ${position(now.lon)} · ${arrow(now.lon)} · ${house(AstroHouses.houseOf(now.lon,c.houses.cusps))}</p>
      <p class="muted">${get(practice[id])}</p></div>`;
    }).join("");
    return `<div class="pent-view">
      <section class="surface stack">
        ${titleLine(s,"pentagram",tr("个人五芒星","Personal pentagram"),tr("新编版 8.7–8.8 · 旧版 PDF 13–16","Revised 8.7–8.8 · Original PDF 13–16"))}
        <svg class="pentagram" viewBox="-358 -358 716 716" role="group" aria-label="${tr("本命与行运叠图","Natal and transit overlay")}">${drawing}</svg>
        <div class="color-key"><span class="teal">${tr("内环 · 本命","Inner · natal")}</span><span class="gold">${tr("外环 · 行运","Outer · transit")}</span>
        <label class="check"><input type="checkbox" id="show-houses" ${d.houses?"checked":""}>${tr("宫位","Houses")}</label></div>
        ${note(tr("面南而立，左手向东。以本命上升点为左臂，下降点为右臂。方位文字按最近的八个方向提示，实际角度见图。","Face south, east at your left. Place the natal Ascendant at the left arm and Descendant at the right. The labels approximate eight directions. The graphic retains exact angles."))}
      </section>
      <section class="surface stack">
        <h3>${tr("选择一至三颗星","Choose one to three planets")}</h3>
        <div class="tags">${picks(c).map(b=>`<button type="button" class="pill ${d.planets.includes(b.id)?"active":""}" aria-pressed="${d.planets.includes(b.id)}" data-act="pentagon-pick" data-value="${b.id}">${glyph(b.id,16)}${name(b.id)}</button>`).join("")}</div>
        ${timeControls(s)}
        <div>${lines}</div>
        <h3>${tr("第六课的色彩记录","Colours from Lesson 6")}</h3>
        <div class="pigments">${d.colors.map((color,i)=>`<label><input type="color" data-color="${i}" value="${color}">${get(directions[i])}</label>`).join("")}</div>
        ${note(tr("初始配色仅作示范。填入自己记录的颜色，再比较星体与身体方位。不要用图形诊断健康状况。","Initial colours are examples. Enter the colours from your own notes and compare positions. Do not use the diagram for medical interpretation."))}
        ${prompt(s,"pentagram")}
      </section></div>`;
  }

  function matchingBooks(s) {
    const data=s.study;
    return root.AstroBooks.filter(b=>(!data.category||data.category==="all"||b.category===data.category)&&
      (b.title.join(" ")+b.author+" "+b.intro.join(" ")+" "+b.steps.map(step=>step.title.join(" ")).join(" ")).toLowerCase().includes((data.q||"").toLowerCase().trim()));
  }
  function bookList(s) {
    const a=matchingBooks(s);
    return a.map(b=>{
      const n=b.steps.filter((_,i)=>entry(s,b.id+"-"+i)).length;
      return `<button data-act="study-book" data-value="${b.id}" class="${b.id===s.study.book?"active":""}">
        <span>${esc(get(b.title))}<small>${esc(b.author)} · ${n}/${b.steps.length}</small></span>${icon("right",14)}</button>`;
    }).join("") || note(tr("没有匹配的书目。","No matches."));
  }
  function bookContent(s) {
    const data=s.study,book=root.AstroBooks.find(b=>b.id===data.book);
    if(!book)return note(tr("可换个词搜索，或选择其他分类。","Try a different search or shelf."));
    return `<div class="stack">
      <div class="between"><div><p class="small gold">${get(categories[book.category])}</p><h2>${esc(get(book.title))}</h2>
      <span class="muted">${esc(book.author)}</span></div>${button("book-type",book.category==="medical"?get(categories.medical):V.typeName(book.mode),"btn",book.mode,"edit")}</div>
      <p>${esc(get(book.intro))}</p>
      ${book.steps.map((step,i)=>{
        const id=book.id+"-"+i,facts=AstroGuide.evidence(s,book,i);
        return `<article class="book-step">
          <div class="between"><h3>${V.pad(i+1)}　${esc(get(step.title))}</h3>
            <small>${entry(s,id)?icon("check",15):""} ${esc(step.ref)}</small></div>
          <p>${esc(get(step.text))}</p>
          ${facts?`<p class="live-facts pre">${esc(facts)}</p>`:""}
          <div class="between">${step.tool!=="journal"?button("book-tool",get(tools[step.tool]),"subtle",i,"arrow"):"<span></span>"}
          <div class="wrap">${entry(s,id)?button("study-read",tr("上次记录","Last entry"),"subtle",id):""}
          ${button("study-write",tr("写笔记","Take notes"),"subtle",id,"edit")}</div></div>
        </article>`;
      }).join("")}
      <small>${tr("练习按所列版本的页序或章节定位。书目用于对照阅读，本站未附原书。","Use the indicated PDF pages or chapter titles to read along in your own edition. The texts are not included.")}</small></div>`;
  }
  function books(s) {
    const d=s.study;
    if(!d.book)d.book=matchingBooks(s)[0]?.id;
    return `<div class="book-library">
      <div class="surface stack"><input type="search" id="book-query" placeholder="${tr("书名、作者或主题","Title, author or topic")}" aria-label="${tr("搜索参考书","Find a book")}" value="${esc(d.q||"")}">
      <select id="book-category" aria-label="${tr("书目分组","Shelf")}">${V.opts(categories,d.category||"all")}</select>
      <div class="book-list" id="book-list">${bookList(s)}</div></div>
      <section id="book-content" class="surface">${bookContent(s)}</section></div>`;
  }
  function render(s) {
    const tab=s.study.tab||"course";
    return `<div class="stack">
      ${B.head({course:["Quareia · M1 L8","Quareia · M1 L8"],pentagram:["个人五芒星","Pentagram"],books:["参考书架 · 27","Library · 27"]},tab,"study-tab")}
      ${tab==="course"?lesson(s):tab==="pentagram"?diagram(s):books(s)}</div>`;
  }
  function bind(s,app) {
    const data=s.study;
    function updateBooks(){
      data.book=matchingBooks(s)[0]?.id;
      el("book-list").innerHTML=bookList(s);el("book-content").innerHTML=bookContent(s);
    }
    if(el("book-query"))el("book-query").oninput=e=>{data.q=e.target.value;updateBooks();};
    if(el("book-category"))el("book-category").onchange=e=>{data.category=e.target.value;updateBooks();};
    if(el("show-houses"))el("show-houses").onchange=e=>{moment(s).houses=e.target.checked;app.render();};
    document.querySelectorAll("[data-color]").forEach(input=>input.onchange=()=>{
      moment(s).colors[+input.dataset.color]=input.value;app.render();
    });
    if(el("study-date")) {
      const updateDate=()=>{
        try {moment(s).ms=P.editedInstant(el("study-date").value,el("study-time").value,s.report.base.source.zone,moment(s).ms).ms;app.render();}
        catch(error) {app.toast(AstroEditor.problem(error));}
      };
      el("study-date").onchange=el("study-time").onchange=updateDate;
    }
  }
  function act(action,v,s,app) {
    const data=s.study, book=root.AstroBooks.find(b=>b.id===data.book);
    switch(action) {
      case "study-tab":data.tab=v;break;
      case "edition":data.edition=v;data.index=0;break;
      case "lesson":data.index=Number(v);break;
      case "use-natal":return app.edit({type:"natal"});
      case "book-type":return app.edit({type:v,method:book.id==="modern-05"?"pet":book.id==="horary-01"?"sports":
        book.category==="horary"?(v==="event"?"sports":v):book.category});
      case "study-book":{
        data.book=v;
        const list=el("book-list"), top=list.scrollTop;
        list.innerHTML=bookList(s);list.scrollTop=top;
        el("book-content").innerHTML=bookContent(s);
        if(window.innerWidth<790)el("book-content").scrollIntoView({block:"start"});
        return;
      }
      case "book-tool":{
        const step=book.steps[+v], k=step.tool;
        if(k==="medical"){
          const kind=+v===3?"event":+v===4?"natal":s.record.settings.method==="medical"?s.record.type:"horary";
          if(s.record.settings.method==="medical"&&s.record.type===kind) return app.render("horary");
          return AstroGuide.openMedical(s,app,kind);
        }
        if(["dignity","receptions","lots","timing"].includes(k)) {
          s.tools=["dignity","receptions"].includes(k)?"classical":k;app.render("tools");
          if(k==="receptions")document.querySelector("#stage article:nth-of-type(2)")?.scrollIntoView();
        } else if(["election","horary"].includes(k)) {
          const open=()=>{
            app.render("horary");
            if(k==="election")el(book.id==="horary-06"?"compare-times":"election")?.scrollIntoView();
          };
          if(["medical","sports"].includes(s.record.settings.method)||!s.report.chart.houses||s.report.chart.derived) {
            return app.edit({method:k,type:k,afterApply:next=>{
              if(next.type===k&&next.settings.method===k)open();
            }});
          }
          open();
        } else if(["lunar","transits"].includes(k)) {
          s.cal.mode=k==="lunar"?"month":"transit";app.render("calendar");
        } else {
          s.rail=k==="chart"?"bodies":k;s.layer="inner";app.render("chart");
          if(step.focus&&(s.report.chart.houses||E.objects.includes(step.focus)))app.showBody(step.focus,"inner");
        }
        return;
      }
      case "pentagon-pick":{
        const d=moment(s);
        if(d.planets.includes(v)) {
          if(d.planets.length===1)return app.toast(tr("至少选择一颗星。","Select at least one planet."));
          d.planets=d.planets.filter(k=>k!==v);
        } else if(d.planets.length===3) return app.toast(tr("最多选三颗，请先取消一颗。","Choose up to three. Deselect one first."));
        else d.planets.push(v);
        break;
      }
      case "study-day":{
        const result=+v===0?Date.now():moment(s).ms+Number(v)*E.DAY;
        if(result<Date.UTC(1000,0)||result>=Date.UTC(2501,0))return;
        moment(s).ms=result;break;
      }
      case "study-transit":return app.canReplace().then(ok=>{if(ok)app.observe(moment(s).ms,"transit",s.record.source);});
      case "study-read":{
        const n=entry(s,v);if(n)app.sheet(n.topic,`<article class="article pre">${esc(n.text)}</article>`);return;
      }
      case "study-write":{
        let title=data.topic, facts="", extra={lesson:v};
        if(v==="pentagram") {
          const d=moment(s);
          title=tr("M1 L8 · 个人五芒星","M1 L8 · Personal pentagram");
          extra.diagram={...d,planets:d.planets.slice(),colors:d.colors.slice()};
          facts=date(d.ms,s.report.base.source.zone)+"\n"+Array.from(document.querySelectorAll(".pent-info")).map(n=>n.innerText.split("\n").slice(0,3).join(" · ")).join("\n");
        } else if(v.startsWith("m1-")){
          facts=el("study-date")?date(moment(s).ms,s.report.base.source.zone)+" · "+s.report.base.source.zone:"";
        } else {
          const step=book.steps[+v.split("-").at(-1)];
          title=get(book.title)+" · "+get(step.title);
          facts=step.ref+"\n"+AstroGuide.evidence(s,book,book.steps.indexOf(step));
        }
        app.saveSheet(title,facts?facts+"\n\n":"",extra);return;
      }
      default:return;
    }
    app.render();
  }
  root.AstroStudy={render,bind,act};
})(globalThis);
