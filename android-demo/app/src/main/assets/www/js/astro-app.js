(function (root) {
  "use strict";
  const V=AstroView, E=AstroEngine, P=AstroPlaces, B=AstroTables;
  const { en,tr,get,esc,el,icon,ib,button,mode2,typeName,date }=V;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const tabs={chart:["星盘","Chart"],tools:["技法","Techniques"],calendar:["星历","Calendar"],
    horary:["卜卦与择时","Horary"],map:["星图","Map"],study:["研习室","Study"],archive:["档案","Archive"]};
  const units={minute:["1 分钟","1 minute"],quarter:["15 分钟","15 min"],hour:["1 小时","1 hour"],day:["1 天","1 day"],
    week:["1 周","1 week"],month:["1 个月","1 month"],year:["1 年","1 year"]};
  const s={page:"chart",paper:document.documentElement.dataset.skin==="paper",rail:"bodies",layer:"inner",
    step:"day",lines:true,focus:null,play:false,dirty:false,tools:"classical",cal:{},study:{},work:{},query:"",horary:{},history:[]};
  let cleanup,playTimer,toastTimer,lastFocus,mainUrl="index.html";
  try { if(localStorage.getItem("quareia-page-version")==="classic") mainUrl="classic.html"; } catch (_) {}
  const kindLabel=record=>record.settings.method==="medical"?get(AstroMedical.types[record.type]):
    record.settings.method==="sports"?get(AstroWorkbooks.sportTypes[record.type]):typeName(record.type);
  const recordName=record=>record.title || record.source.name || kindLabel(record);
  const Sky=root.AstroSky;
  let reference=Sky.start(),pending;
  function currentSource(ms=Date.now(),home=reference.home) {
    return {name:"",...P.localInput(ms,home.zone),zone:home.zone,place:en()?home.nameEn:home.name,
      lat:home.lat,lon:home.lon,unknown:false};
  }
  function liveRecord(settings={...E.defaults},home=reference.home) {
    const source=currentSource(Date.now(),home);
    return {type:"event",source,second:{...source},settings,title:"",notes:"",journal:[]};
  }
  function showLiveSky(next,report=E.compose(next),step="day") {
    Object.assign(s,{record:next,report,isCurrent:true,dirty:false,focus:null,rail:"bodies",layer:"inner",
      cal:{},horary:{},work:{},study:{},extended:false,step,lines:true});
    delete s.profectionAge;
    render("chart",true);
  }
  function cancelEstimate() {
    if(!pending)return;
    pending.abort();pending=null;
    reference.status="fallback";
    if(s.isCurrent)headline();
  }
  function startSky(settings={...E.defaults}) {
    const record=liveRecord(settings);
    showLiveSky(record);
    if(reference.status!=="pending")return;
    const controller=pending=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),3500);
    Sky.estimate(controller.signal).then(home=>{
      if(!home||controller.signal.aborted||s.record!==record||s.page!=="chart")return;
      const next=liveRecord(settings,home),report=E.compose(next);
      reference={home,status:"ip"};
      pending=null;
      showLiveSky(next,report,s.step);
    }).catch(()=>{}).finally(()=>{
      clearTimeout(timeout);
      if(pending===controller)cancelEstimate();
    });
  }
  function referenceCity() {
    Sky.choose(reference,app,(home,permanent)=>{
      const next=liveRecord(s.record.settings,home),report=E.compose(next);
      if(permanent)AstroStore.saveHome(home);
      reference={home,status:permanent?"saved":"manual"};
      showLiveSky(next,report);
    },()=>{
      reference=Sky.start();
      startSky(s.record.settings);
    });
  }
  function sourceAt(source,ms) {
    return {...source,...P.localInput(ms,source.zone),unknown:false};
  }
  function titleOf(record) {
    if(record.title) return record.title;
    if(["medical","sports"].includes(record.settings.method))return kindLabel(record);
    const kind=typeName(record.type);
    if(V.twoPeople(record.type)&&record.source.name&&record.second.name)
      return record.source.name+" × "+record.second.name;
    if(record.source.name) return record.source.name+" · "+kind;
    return s.isCurrent?tr("此刻天象","Current sky"):kind;
  }
  function logo() {
    return `<svg aria-hidden="true" class="brand-logo" viewBox="-25 -25 50 50" fill="none" stroke="currentColor">
      <circle r="18"/><circle r="15" stroke-dasharray="1 3" opacity=".8"/><ellipse rx="8" ry="22" transform="rotate(43)"/>
      <path d="M-23 0H23M0 -23V23" stroke-width=".7"/><path d="M0-17 3-3 14 0 3 3 0 17 -3 3 -14 0 -3-3Z" fill="currentColor" stroke-width=".5"/>
      <circle cx="14.7" cy="-11" r="2.8" fill="var(--deep)"/><circle r="2.3" fill="var(--deep)"/></svg>`;
  }
  function alignNavigation() {
    const mast=el("mast"),nav=mast.querySelector("nav");
    if(!nav)return;
    const visible=nav.getBoundingClientRect(),top=mast.getBoundingClientRect().top;
    const css=document.documentElement.style;
    css.setProperty("--nav-shift",Math.min(0,top-visible.top)+"px");
    css.setProperty("--nav-height",Math.ceil(visible.height)+"px");
  }
  function mast() {
    tabs.horary=s.record.settings.method==="medical"?["医学占星","Medical"]:
      s.record.settings.method==="sports"?["赛事复盘","Sports"]:["卜卦与择时","Horary"];
    const mini={tools:"Tools",calendar:"Dates",archive:"Saved"};
    const header=el("mast"), x=header.querySelector("nav")?.scrollLeft || 0;
    header.innerHTML=`<button class="brand" data-act="page" data-value="chart">${logo()}
      <span><strong>${tr("星象仪","Astrolabe")}</strong><span>QUAREIA</span></span></button>
      <nav aria-label="${tr("占星工具","Astrology")}">${Object.entries(tabs).map(([key,label])=>
        `<button type="button" class="${key===s.page?"active":""}" data-act="page" data-value="${key}" ${key===s.page?'aria-current="page"':""}>${en()&&mini[key]?'<span class="long-label">'+get(label)+'</span><span class="mini-label">'+mini[key]+'</span>':get(label)}</button>`).join("")}</nav>
      <div class="mast-actions"><a href="${mainUrl}">${icon("back",16)}${tr("主站","Main site")}</a>
      ${ib("skin",tr("切换明暗主题","Switch colour scheme"),s.paper?"moon":"sun")}
      ${button("lang",en()?"中文":"EN","locale")}</div>`;
    const nav=header.querySelector("nav"), active=nav.querySelector(".active");
    alignNavigation();
    nav.scrollLeft=x;
    if(active.offsetLeft+active.offsetWidth>nav.scrollLeft+nav.clientWidth+nav.offsetLeft||active.offsetLeft<nav.offsetLeft+nav.scrollLeft)
      nav.scrollLeft=active.offsetLeft-nav.offsetLeft-nav.clientWidth/2+active.offsetWidth/2;
    document.title=get(tabs[s.page])+" · "+tr("星象仪","Astrolabe")+" · Quareia";
    document.querySelector('meta[name="theme-color"]').content=s.paper?"#f2ecdc":"#08151e";
    document.querySelector('meta[name="description"]').content=tr("星盘、行运、星历、择时及 Quareia 占星研习。","Chart calculation, transits, ephemerides and Quareia astrology studies.");
    el("footer").innerHTML=`<div class="wrap"><span>QUAREIA · ${tr("星象仪","Astrolabe")}</span>
      ${button("about",tr("算法与来源","Methods & credits"))}${button("privacy",tr("隐私与统计","Privacy & usage"))}</div>
      <div class="wrap"><span>${tr("地名数据","City data")} <a href="https://www.geonames.org/" target="_blank" rel="noopener">GeoNames</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a> ${tr("（筛选与中文整理）","(selected and localized)")}</span>
      <a data-backup href="${mainUrl}#full-backup">${tr("全量备份与恢复","Full backup & restore")} ${icon("arrow",13)}</a></div>
      <small id="astro-disclaimer">${tr("免责声明　占星内容仅供学习与自我观察，不能替代医疗、心理、法律或财务等专业意见。请勿依据星盘自行诊断、调整治疗或推迟就医。","Disclaimer · Astrology is offered for study and reflection. It cannot replace professional medical, psychological, legal or financial advice. Do not use a chart to diagnose yourself, change treatment or delay care.")}</small>`;
  }

  function tools() {
    const tool=(act,label,id)=>`<button type="button" data-act="${act}" class="btn" title="${label}" aria-label="${label}">${icon(id,17)}<span class="tool-text">${label}</span></button>`;
    return `<div class="tools">${tool("save",tr("保存","Save"),s.record.id&&!s.dirty?"check":"save")}${tool("export",tr("导出","Export"),"export")}
      <button type="button" data-act="new" class="primary" aria-label="${tr("新建星盘","New chart")}">${icon("plus",17)}
        <span class="long-label">${tr("新建星盘","New chart")}</span><span class="mini-label">${tr("新建","New")}</span></button></div>`;
  }
  const timeSource=()=>mode2(s.record.type)&&s.record.type!=="relocation"?s.record.second:s.record.source;
  function headline() {
    const r=s.record, c=s.report.chart, src=timeSource(), main=s.page==="chart";
    const loc = r.type==="relocation"?r.second:src;
    const at = r.type==="relocation"?P.local(c.ms,loc.zone):src;
    const when = at.date.replaceAll("-",".")+"  "+(src.unknown?tr("时间未知","Unknown time"):at.time.slice(0,5));
    const label=main?titleOf(r):get(tabs[s.page]);
    const place=(loc.place || loc.lat.toFixed(2)+"°, "+loc.lon.toFixed(2)+"°");
    const offset=V.offset(P.local(r.type==="relocation"?c.ms:E.instant(src).ms,loc.zone).offset);
    el("headline").innerHTML=`<div class="hero-text"><div class="hero-line"><h1 title="${esc(label)}">${esc(label)}</h1>
      ${ib("edit",tr("编辑盘型与资料","Edit type and details"),"edit")}</div>
      <div class="meta"><button type="button" data-act="edit">${icon("calendar",15)}${esc(when)}</button>
      <button type="button" data-act="${s.isCurrent?"reference":"edit"}">${icon("pin",15)}${s.isCurrent?Sky.caption(reference.status)+" · ":""}${esc(place)}${s.isCurrent?icon("down",12):""}</button>
      <span class="number">${offset}</span>${!main||s.record.title?button("edit",kindLabel(r),"subtle"):""}
      ${main&&!s.isCurrent?button("live-sky",tr("此刻天象","Current sky"),"subtle"):""}</div></div>${tools()}`;
  }

  function toast(message) {
    const node=el("toast");
    node.textContent=message;node.hidden=false;
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>node.hidden=true,3300);
  }
  function sheet(title,html,wide=false) {
    stop();
    const d=el("sheet");
    if(!d.open) lastFocus=document.activeElement;
    d.className=wide===true?"wide":wide||"";
    el("sheet-body").innerHTML=`<div class="sheet-top"><h2 id="sheet-title">${esc(title)}</h2>${ib("close",tr("关闭","Close"),"close")}</div>${html}`;
    if(!d.open) d.showModal();
    d.scrollTop=0;
    d.querySelector(".sheet-top button").focus({preventScroll:true});
  }
  function close() { el("sheet").close(); }
  function ask(title,msg,go) {
    const d=el("ask");
    d.innerHTML=`<h2 id="ask-title">${esc(title)}</h2><p class="note">${esc(msg)}</p>
      <form method="dialog" class="actions"><button class="btn" value="cancel">${tr("取消","Cancel")}</button><button class="primary" value="go">${esc(go)}</button></form>`;
    d.returnValue="cancel";
    return new Promise(resolve=>{
      d.addEventListener("close",()=>resolve(d.returnValue==="go"),{once:true});
      d.showModal();
    });
  }
  async function canReplace() {
    return !s.dirty || await ask(tr("离开当前星盘？","Leave this chart?"),tr("本次编辑尚未保存。继续将放弃未保存的修改。","Unsaved changes to this chart will be discarded."),tr("继续","Continue"));
  }
  function track(type) {
    try {
      const receiver=root.DivinationPlatform.readingTelemetry();
      if(receiver?.isEnabled()) receiver.logAstrologyChart?.(type);
    } catch (_) { /* Statistics are optional. */ }
  }

  function ids() {
    const settings=s.record.settings;
    return settings.traditional?E.majors.slice(0,7).concat("node"):
      E.majors.concat(s.extended?E.optionalPoints:settings.points??E.defaultPoints);
  }
  function wheel(print=false) {
    return AstroWheel.draw(s.report,{paper:print||s.paper,focus:s.focus,ids:ids(),lines:s.lines});
  }
  function timeline() {
    return `<div class="timeline" aria-label="${tr("调整盘面时间","Change chart time")}">
      ${ib("now",tr("此刻","Now"),"now")}
      ${ib("step",tr("向前回溯","Earlier"),"left","-1")}
      <select aria-label="${tr("时间步长","Time step")}" id="step">${V.opts(units,s.step)}</select>
      ${ib("step",tr("向后推进","Later"),"right","1")}
      <button class="jump" data-act="edit">${tr("跳转","Go to")}</button>
      <button class="icon-btn play" data-act="play" aria-label="${s.play?tr("暂停","Pause"):tr("播放时间推演","Play time")}">${icon(s.play?"pause":"play",16)}</button></div>`;
  }
  function infoLines(print=false) {
    const r=s.report, c=r.chart, out=r.outer, rec=s.record, zone=rec.second.zone;
    const lines=[];
    if(c.source.unknown||out?.source.unknown) lines.push(tr("未知时间按当地正午估算。相位与月亮位置可能改变。","Unknown times use local noon. The Moon and aspects may change."));
    if(c.houses?.fallback||out?.houses?.fallback) lines.push(tr("此纬度下所选宫制不适用，已改用波菲利宫制。","The selected system is unavailable here. Porphyry is used for the affected wheel."));
    if(["solar","lunar"].includes(r.type)) lines.push(tr("最近返照时刻","Nearest return")+" · "+date(out.ms,zone)+" · "+zone);
    if(r.type==="arc") lines.push(tr("太阳弧","Solar arc")+" · "+V.degrees(out.shift));
    if(r.type==="progression") lines.push(tr("次限对应日","Progressed date")+" · "+date(out.ms,rec.source.zone));
    if(r.type==="relocation") lines.push(tr("迁移地当地时刻","Local time at destination")+" · "+date(c.ms,zone));
    if(r.type==="davison") lines.push(date(c.ms,"UTC")+" UTC · "+c.source.lat.toFixed(3)+"°, "+c.source.lon.toFixed(3)+"°");
    if(r.type==="composite") lines.push(tr("采用短弧中点与中点恒星时。这是一张计算图，没有单一观测时刻。","Short-arc midpoints and midpoint sidereal time. This chart has no single observation time."));
    if(out) lines.push(tr("内圈","Inner")+" · "+date(r.base.ms,rec.source.zone)+"  /  "+tr("外圈","Outer")+" · "+(r.type==="arc"?date(E.instant(rec.second).ms,zone):date(out.ms,out.source.zone)));
    if(!c.bodies.find(b=>b.id==="chiron")) lines.push(tr("当前日期不在小行星星历范围内，已省略凯龙星等。","Minor bodies are outside their ephemeris interval and have been omitted."));
    const compare=!print&&rec.source.unknown?"<br>"+button("technique",tr("比较可能的出生时段","Compare the possible birth window"),"subtle","window","arrow"):"";
    return lines.length?`<div class="note center">${lines.map(esc).join("<br>")}${compare}</div>`:"";
  }
  function chartControls() {
    const key=s.record.settings.house, chart=s.report.chart, second=s.report.outer;
    const requested=get(V.houses[key])+" · "+key;
    const actual=c=>c.houses?get(V.houses[c.houses.system]):tr("无宫位","No houses");
    const different=second&&second.houses?.system!==chart.houses?.system;
    const detail=different?
      tr("内 / 外","In / out")+" · "+actual(chart)+" / "+actual(second):
      chart.houses?.fallback?tr("实际采用 ","Using ")+actual(chart):
      !chart.houses?tr("时间未知，未分宫","Untimed · no houses"):V.houses[key][en()?0:1];
    return `<div class="chart-controls">
      <label for="quick-type"><small>${tr("盘型","Chart type")}</small>
        <span aria-hidden="true">${typeName(s.record.type)}</span>
        <select id="quick-type">${V.opts(V.types,s.record.type)}</select>${icon("down",16)}</label>
      <button type="button" id="quick-house" data-act="pick-house" aria-haspopup="dialog">
        <small>${tr("宫制","House system")}</small>
        <span>${requested} <em class="${different||!chart.houses||chart.houses.fallback?"effective-system":""}">${detail}</em></span>${icon("down",16)}</button></div>`;
  }
  function chartView() {
    return chartControls()+`<div class="instrument">
      <div class="plate">
      <div id="wheel">${wheel()}</div>
      <div class="expand">${ib("settings",tr("星盘设置","Chart settings"),"settings")}${ib("expand",tr("放大星盘","Enlarge chart"),"expand")}</div></div>
      <div class="color-key">${s.report.outer?`<span><i class="outer"></i>${tr("外盘","Outer")}</span>`:""}
      <span><i class="soft"></i>${tr("和谐相位","Flowing")}</span><span><i class="hard"></i>${tr("紧张相位","Dynamic")}</span>
      <button data-act="lines">${s.lines?tr("隐藏连线","Hide lines"):tr("显示连线","Show lines")}</button></div>
      ${timeline()}${infoLines()}</div>
      <div class="inspector">${B.rail(s)}</div>`;
  }
  function mountWheel(animate=false) {
    const holder=el("wheel");
    if(!holder)return;
    const old=holder.firstElementChild;
    el("stage").classList.remove("arriving");
    holder.innerHTML=wheel();
    if(animate&&!reduced.matches)AstroWheel.transition(old,holder.firstElementChild);
  }
  function refreshRail() {
    const rail=el("stage").querySelector(".rail");
    if(rail) rail.outerHTML=B.rail(s);
  }
  function stop() {
    clearInterval(playTimer);s.play=false;
    const btn=document.querySelector(".timeline .play");
    if(btn) {btn.innerHTML=icon("play",16);btn.setAttribute("aria-label",tr("播放时间推演","Play time"));}
  }
  function changeTime(ms,manual=false,live=false) {
    const rec=s.record, key=timeSource()===rec.second?"second":"source";
    const changed=sourceAt(rec[key],ms);
    if(rec[key].unknown && !manual) changed.unknown=true;
    const next={...rec,[key]:changed};
    if(!mode2(rec.type))next.second={...next.source};
    else if(rec.type==="relocation")next.second={...sourceAt(rec.second,ms),unknown:next.source.unknown};
    const updated=E.compose(next);
    s.record=next;s.report=updated;s.isCurrent=live;
    s.cal={};s.horary={};s.work={};
    s.dirty=s.dirty||!!rec.id;
    headline();mountWheel(true);refreshRail();
    const instrument=el("stage").querySelector(".instrument");
    instrument?.querySelector(".note.center")?.remove();
    if(instrument) instrument.insertAdjacentHTML("beforeend",infoLines());
  }
  function refreshSkyTime() {
    if(pending||!s.isCurrent||s.page!=="chart"||document.hidden||s.play||s.dirty||
        el("sheet").open||el("ask").open||el("stage").querySelector("details[open],select:focus"))return;
    const now=Date.now();
    if(Math.floor(now/60000)!==Math.floor(s.report.chart.ms/60000))changeTime(now,true,true);
  }
  function tick(direction) {
    const src=timeSource(), ms=E.instant(src).ms;
    const seconds={minute:60,quarter:900,hour:3600}[s.step];
    if(seconds && src.unknown) {
      stop();
      return toast(tr("时间未知，请先补充时刻或使用按日步长。","Enter a time first or choose a day or longer."));
    }
    if(seconds) return changeTime(ms+seconds*1000*direction);
    const day=new Date(src.date+"T00:00:00Z");
    if(["month","year"].includes(s.step)) {
      const original=day.getUTCDate();
      day.setUTCDate(1);day.setUTCMonth(day.getUTCMonth()+direction*(s.step==="month"?1:12));
      day.setUTCDate(Math.min(original,new Date(Date.UTC(day.getUTCFullYear(),day.getUTCMonth()+1,0)).getUTCDate()));
    } else day.setUTCDate(day.getUTCDate()+direction*(s.step==="week"?7:1));
    return changeTime(E.instant({...src,date:day.toISOString().slice(0,10)}).ms);
  }
  function play() {
    if(s.play) return stop();
    s.play=true;
    const b=document.querySelector(".timeline .play");b.innerHTML=icon("pause",16);b.setAttribute("aria-label",tr("暂停","Pause"));
    playTimer=setInterval(()=>{try {tick(1);} catch(e) {stop();toast(AstroEditor.problem(e));}},reduced.matches?1500:900);
  }
  function detailContext() {
    if(s.page==="tools"&&s.tools==="harmonic")return {report:{chart:AstroMethods.harmonicChart(s,s.report.chart)}};
    if(s.page==="study")return {report:{chart:s.report.base}};
    return s;
  }
  function showBody(id,layer) {
    if(s.page==="chart") { s.focus=id;mountWheel(); }
    const detail=B.detail(detailContext(),id,layer);
    if(s.page==="tools"&&s.tools==="harmonic")detail.title="H"+(s.harmonic||5)+" · "+detail.title;
    sheet(detail.title,detail.html);
  }
  function expanded() {
    sheet(titleOf(s.record),`<div class="zoom-box" id="zoom-box">${wheel()}</div>
      <div class="zoom-range row"><label for="zoom-range">${tr("缩放","Zoom")}</label>
      <input id="zoom-range" type="range" min="1" max="3" step=".1" value="1"><output id="zoom-percent"></output></div>`,"full");
    const box=el("zoom-box"), svg=box.querySelector("svg"), slider=el("zoom-range");
    function resize(initial) {
      const old=svg.getBoundingClientRect();
      const cx=initial?.5:(box.scrollLeft+box.clientWidth/2)/Math.max(1,old.width);
      const cy=initial?.5:(box.scrollTop+box.clientHeight/2)/Math.max(1,old.height);
      const size=Math.round(box.clientWidth*Number(slider.value));
      svg.style.width=size+"px";svg.style.height=size+"px";
      box.scrollLeft=Math.max(0,cx*size-box.clientWidth/2);
      box.scrollTop=Math.max(0,cy*size-box.clientHeight/2);
      el("zoom-percent").textContent=Math.round(slider.value*100)+"%";
    }
    slider.value=innerWidth<=650?"1.7":"1";
    slider.oninput=()=>resize(false);
    resize(true);
  }
  function changeHouse(house) {
    if(house===s.record.settings.house)return close();
    const next={...s.record,settings:{...s.record.settings,house}};
    const report=E.compose(next);
    s.record=next;s.report=report;s.dirty=!s.isCurrent;
    // Discard cached search hits, but keep the subject, comparison times,
    // teams, study notes and other inputs when changing only the cusps.
    s.horary.results=null;
    close();render("chart");
    el("quick-house").focus({preventScroll:true});
  }
  function apply(next,userRequested=false,go="chart") {
    const prepared=E.compose(next);
    s.record=next;s.report=prepared;s.isCurrent=false;s.dirty=userRequested;
    s.rail=prepared.outer?"aspects":"bodies";
    s.layer=prepared.outer?"cross":"inner";s.focus=null;
    delete s.profectionAge;s.extended=false;
    s.cal={};s.horary={};s.study={};s.work={};s.tools="classical";
    render(go,true);
    if(userRequested) track(next.type);
  }
  function observe(ms,kind="transit",place=null) {
    const rec=s.record;
    const when=sourceAt({name:"",place:"",...(place||rec.second)},ms);
    when.name="";
    const next={...rec,type:kind,settings:{...rec.settings,method:"auto"}};
    if(mode2(kind)) next.second=when;
    else {next.source=when;next.second={...when};}
    // A derived chart is a new archive entry, never an overwrite of the birth chart.
    delete next.id;delete next.createdAt;delete next.updatedAt;
    next.title="";next.notes="";next.journal=[];
    apply(next,true);
  }

  function save(record) {
    try {
      s.record=AstroStore.save(record,{existing:!!record.id});
      s.dirty=false;s.isCurrent=false;
      headline();toast(tr("已保存到本机档案","Saved on this device"));
      return true;
    } catch (err) {
      const text=err.code==="chart-changed"?tr("其他页面已修改或删除原档案。请另存为副本以保留本次输入。","Another view changed or deleted this chart. Save a copy to keep your edits."):
        tr("无法写入本机档案。请检查存储权限和可用空间。","Could not write the archive. Check browser storage and free space.");
      if(el("sheet").open) {
        const error=document.getElementById("save-error");
        if(error) error.textContent=text;
        else el("sheet-body").insertAdjacentHTML("beforeend",`<div role="alert" id="save-error" class="error">${text}</div>`);
        el("save-error").scrollIntoView({block:"nearest"});
      } else toast(text);
      return false;
    }
  }
  function saveSheet(topic="",prefill="",entry={},backupUrl="") {
    const r=s.record;
    const logging=!!topic;
    const baseTitle=r.title || (r.source.name?r.source.name+" · ":"")+kindLabel(r)+" "+timeSource().date;
    sheet(backupUrl?tr("备份前保存当前星盘","Save this chart before backup"):logging?tr("添加研习记录","Add a study note"):tr("保存星盘","Save chart"),
      `<form class="stack" id="save-form">
        <label>${tr("档案名称","Chart title")}<input required maxlength="150" name="title" value="${esc(baseTitle)}"></label>
        ${logging?`<label>${tr("记录主题","Topic")}<input name="topic" maxlength="150" value="${esc(topic)}" required></label>`:""}
        ${entry.observation!==undefined?`<label>${tr("实际观察（选填，保存在本机）","Observation (optional, stored locally)")}<textarea name="observation" rows="3"></textarea></label>`:""}
        <label>${entry.observation!==undefined?tr("盘面与象征记录","Chart and symbolic notes"):logging?tr("观察与反思","Reflection"):tr("备注","Notes")}<textarea name="notes" rows="5" ${logging?"required":""}>${esc(logging?prefill:r.notes)}</textarea></label>
        <p class="note">${tr("档案仅存于当前设备。主站的全量备份可一并导出出生资料、备注和研习日志。","Charts stay on this device. Full backup on the main site includes birth details, notes and the study log.")}</p>
        <div class="modal-actions">${button("close",tr("取消","Cancel"),"btn")}
          ${r.id?'<button type="submit" value="copy" class="btn">'+tr("另存为","Save a copy")+'</button>':""}
          <button class="primary" type="submit">${backupUrl?tr("保存并前往备份","Save and continue"):r.id?tr("保存更改","Save changes"):tr("保存","Save")}</button></div>
      </form>`);
    el("save-form").onsubmit=e=>{
      e.preventDefault();
      const f=e.target.elements, next={...r,title:f.title.value.trim()||baseTitle};
      if(f.observation)entry.observation=f.observation.value.trim();
      if(logging) next.journal=[{time:Date.now(),topic:f.topic.value.trim(),text:f.notes.value.trim(),...entry},...r.journal];
      else next.notes=f.notes.value.trim();
      if(e.submitter?.value==="copy") { delete next.id;delete next.createdAt;delete next.updatedAt; }
      if(save(next)) {
        close();
        if(backupUrl)location.assign(backupUrl);
        else if(s.page!=="chart")render(s.page);
      }
    };
  }
  function archiveCards() {
    const q=s.query.trim().toLowerCase();
    const list=s.history.filter(r=>[r.title,r.source.name,r.source.place,r.source.date,r.notes,r.second.name,r.second.place,
      typeName(r.type),kindLabel(r),...r.journal.map(e=>[e.topic,e.text,e.observation].join(" "))].join(" ").toLowerCase().includes(q));
    if(!list.length) return `<section class="surface empty-panel">${icon(q?"search":"folder",42)}
      <h2>${q?tr("没有匹配的档案","No matching charts"):tr("还没有保存的星盘","No saved charts yet")}</h2>
      <p class="muted">${tr("保存星盘后，可以在这里继续推演和研习。","Save a chart to revisit its timing and study notes here.")}</p>
      ${button("save",tr("保存当前星盘","Save current chart"),"btn","","save")}</section>`;
    return `<div class="archive-grid">${list.map(r=>{
      const i=s.history.indexOf(r);
      return `<article class="surface stack">
        <div class="between"><span class="tag">${kindLabel(r)}</span><small>${date(r.updatedAt,Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC")}</small></div>
        <div><h3>${esc(recordName(r))}</h3><p class="note">${esc(r.source.place)} · ${r.source.date} ${r.source.unknown?tr("时间未知","Time unknown"):r.source.time.slice(0,5)}</p></div>
        ${r.notes?`<p class="muted pre">${esc(r.notes.slice(0,100))}${r.notes.length>100?"…":""}</p>`:""}
        <div class="actions spread">${button("load",tr("打开星盘","Open chart"),"subtle",i,"arrow")}
          ${button("journal",tr("日志","Notes")+" "+r.journal.length,"subtle",i,"book")}${ib("remove",tr("删除档案","Delete chart"),"trash",i)}</div>
      </article>`;
    }).join("")}</div>`;
  }
  function archive() {
    try { s.history=AstroStore.list(); }
    catch (_) { return `<div class="notice">${tr("无法读取本机存储。原始数据已保留，请检查存储权限。","Archive unavailable. Check browser permissions. Existing data was left in place.")}</div>`; }
    return `<div class="stack"><div class="between">
      <div class="row">${icon("search")}<input type="search" id="archive-search" aria-label="${tr("搜索","Search")}" placeholder="${tr("搜索档案、地点、笔记…","Search charts and notes…")}" value="${esc(s.query)}"></div>
      <a class="btn" data-backup href="${mainUrl}#full-backup">${icon("export")}${tr("全量备份与恢复","Full backup & restore")}</a>
      </div><p class="muted">${tr("共 "+s.history.length+" 份本机档案。备份文件含个人资料，请妥善保管。",s.history.length+" charts on this device. Backup files contain personal information.")}</p>
      <div id="archive-list">${archiveCards()}</div></div>`;
  }
  function journal(record) {
    sheet(recordName(record),`<article class="stack">
      <p class="pre">${esc(record.notes)}</p>
      ${record.journal.length?record.journal.map((n,j)=>`<section class="journal-entry"><strong>${esc(n.topic)}</strong>
      <p class="small muted">${date(n.time,Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC")}</p>
      ${n.observation?`<p class="pre">${tr("实际观察","Observation")} · ${esc(n.observation)}</p>`:""}<p class="pre">${esc(n.text)}</p>
      ${n.diagram?button("replay-diagram",tr("回到这次五芒星练习","Reopen this pentagram"),"subtle",s.history.indexOf(record)+":"+j,"arrow"):""}</section>`).join(""):
      `<p class="muted">${tr("还没有研习日志。","No study entries yet.")}</p>`}
      <div class="actions">${button("append-log",tr("写日志","Add note"),"btn",s.history.indexOf(record),"plus")}</div></article>`);
  }

  // A backup may have been made with different IANA data. Every entry point
  // into a saved chart needs the same repair path, including journal playback.
  function openSaved(record,after) {
    try { apply(record); }
    catch(error) {
      if(!["gap","zone"].includes(error.code))throw error;
      return app.edit({repair:record,repairIssue:error,afterRepair:after});
    }
    after?.();
  }

  function download(content,fileName,mime) {
    if(root.androidHistoryExport) {
      const png=mime==="image/png";
      const send=data=>{
        const started=root.DivinationNativeFileExport[png?"savePng":"save"](data,fileName,res=>{
          toast(res?.ok?tr("已导出","Exported"):tr("未导出文件","No file exported"));
        });
        if(!started) toast(tr("请先完成上次导出","Finish the previous export first"));
      };
      if(png) {
        const reader=new FileReader();reader.onload=()=>send(reader.result.split(",")[1]);reader.readAsDataURL(content);
      } else send(content);
      return;
    }
    const url=URL.createObjectURL(content instanceof Blob?content:new Blob([content],{type:mime}));
    const a=document.createElement("a");a.href=url;a.download=fileName;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  function png() {
    const rec=s.record,r=s.report,chart=r.chart,title=titleOf(rec);
    const when=c=>c.source.unknown?
      (c.source.date||date(c.ms,c.source.zone).slice(0,10))+" · "+tr("时间未知","Time unknown"):
      date(c.ms,c.source.zone)+" · "+c.source.zone;
    const heading=r.type==="composite"?when(r.base)+" × "+when({source:rec.second,ms:E.instant(rec.second).ms}):when(chart);
    const outerTime=r.type==="arc"?date(E.instant(rec.second).ms,rec.second.zone)+" · "+rec.second.zone:
      r.outer?when(r.outer):"";
    const detail=[outerTime,kindLabel(rec),get(V.zodiacs[rec.settings.zodiac]),
      chart.houses?get(V.houses[chart.houses.system]):"","QUAREIA"].filter(Boolean).join("  /  ");
    const svg=wheel(true).replace('width="760" height="760"','width="2128" height="2128"');
    const url=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml;charset=utf-8"}));
    const img=new Image();
    img.onload=()=>{
      URL.revokeObjectURL(url);
      const canvas=document.createElement("canvas");canvas.width=2160;canvas.height=2410;
      const ctx=canvas.getContext("2d");
      ctx.fillStyle="#fbf6e9";ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.fillStyle="#302b21";ctx.font="58px Georgia, serif";ctx.textAlign="center";
      ctx.fillText(title,1080,114,2040);
      ctx.font="36px Georgia, serif";
      ctx.fillText(heading,1080,183,2040);
      ctx.drawImage(img,16,192,2128,2128);
      ctx.fillText(detail,1080,2340,2040);
      canvas.toBlob(blob=>{
        if(blob) download(blob,"Quareia-"+rec.type+"-"+rec.source.date+".png","image/png");
        else toast(tr("图片生成失败","Image export failed"));
      },"image/png");
    };
    img.onerror=()=>{URL.revokeObjectURL(url);toast(tr("图片生成失败","Image export failed"));};
    img.src=url;
  }
  function print() {
    close();
    const r=s.report,rec=s.record,people=V.twoPeople(r.type);
    const sourceLine=(src,ms,role)=>{
      const local=P.local(ms,src.zone);
      const clock=src.unknown?src.date+" · "+tr("时间未知","Time unknown"):local.date+" "+local.time+" "+V.offset(local.offset);
      const parts=[role,src.name,src.place,clock,src.zone,src.lat.toFixed(4)+"°, "+src.lon.toFixed(4)+"°"];
      return `<p>${esc(parts.filter(Boolean).join(" · "))}</p>`;
    };
    const left=people?tr("甲方","Person A"):tr("起盘资料","Source");
    const right=people?tr("乙方","Person B"):r.type==="relocation"?tr("迁移地","Destination"):tr("指定时刻","Target");
    const positions=(c,label,layer)=>`<section><h2>${label}</h2>${B.bodyTable(c,layer)}
       ${c.houses?B.houseTable(c,layer):""}</section>`;
    const settings=[kindLabel(rec),get(V.zodiacs[rec.settings.zodiac]),get(V.houses[rec.settings.house]),
      rec.settings.trueNode?tr("真交点","True node"):tr("平交点","Mean node"),tr("容许度","Orbs")+" × "+rec.settings.orb];
    const list=r.outer?r.cross:r.chart.aspects,half=Math.ceil(list.length/2);
    const aspects=list.length>35?`<div class="paired">${B.aspectTable(list.slice(0,half))}${B.aspectTable(list.slice(half))}</div>`:
        B.aspectTable(list);
    el("print-area").innerHTML=`<section class="print-intro">
      <small>QUAREIA　/　${tr("星象仪","Astrolabe")}</small><h1>${esc(titleOf(rec))}</h1>
      <p>${settings.join(" · ")}</p>
      ${sourceLine(rec.source,r.base.ms,left)}
      ${mode2(r.type)?sourceLine(rec.second,r.type==="relocation"?r.base.ms:E.instant(rec.second).ms,right):""}
      ${wheel(true)}${infoLines(true)}</section>
      <div class="print-positions ${r.outer?"paired":""}">
        ${positions(r.chart,r.outer?tr("内盘","Inner wheel"):tr("星位与宫头","Positions and cusps"),"inner")}
        ${r.outer?positions(r.outer,tr("外盘","Outer wheel"),"outer"):""}</div>
      <section><h2>${r.outer?tr("盘间相位","Cross aspects"):tr("相位","Aspects")}</h2>
        ${aspects}</section>
      ${root.AstroContext.reading(s,{layer:r.outer?"cross":"inner",print:true})}
      ${r.outer?B.crossReading(r):B.interpret(r.chart,"inner",rec.settings.traditional)}
      ${rec.notes?`<p class="pre">${esc(rec.notes)}</p>`:""}
      ${s.record.journal.map(j=>`<p class="journal-entry pre"><b>${esc(j.topic)}</b><br>${j.observation?tr("实际观察","Observation")+" · "+esc(j.observation)+"<br>":""}${esc(j.text)}</p>`).join("")}
      <small>${esc(el("astro-disclaimer").textContent)}</small>`;
    root.print();
  }
  function exportSheet() {
    sheet(tr("导出与备份","Export & backup"),`<div class="stack">
      <p class="muted">${tr("单张图可用于练习。迁移或恢复所有资料，请使用主站的全量备份。","Use a chart image for study. Full backup on the main site transfers your whole archive.")}</p>
      ${button("png",tr("保存高清星盘图 · PNG","Save chart image · PNG"),"btn","","export")}
      ${root.androidHistoryExport?"":button("print",tr("打印星盘与解读 · PDF","Print chart & reading · PDF"),"btn")}
      <a class="btn" data-backup href="${mainUrl}#full-backup">${icon("folder")}${tr("全量备份与恢复","Full backup & restore")}</a>
      <small>${tr("全量备份包含已保存的星盘、研习日志和默认参考地。文件和图片可能含姓名、出生资料和个人观察。","Backups include saved charts, journals and the saved sky location. Files and images may include names, birth details and personal observations.")}</small></div>`);
  }
  function about() {
    sheet(tr("算法与来源","Methods & credits"),`<article class="article">
      <h3>${tr("位置与时间","Positions and time")}</h3>
      <p>${tr("按公历与当地时间换算。地心视位置采用 Astronomy Engine 2.1.19，宫制采用当地视恒星时与真黄赤交角。地名来自 GeoNames，坐标为地点参考点，历史时区取决于设备。","Gregorian civil time. Geocentric apparent positions use Astronomy Engine 2.1.19. Houses use apparent sidereal time and true obliquity. GeoNames locations are reference points. Historical time zones depend on the device.")}</p>
      <p>${tr("凯龙、谷神、智神、婚神、灶神星使用 NASA/JPL Horizons 的日心矢量插值，约覆盖 1600 至 2499 年。远离现代的历史星位尤其是小行星，误差可能增大。恒星采用耶鲁亮星表选星。","Chiron, Ceres, Pallas, Juno and Vesta use interpolated NASA/JPL Horizons heliocentric vectors, covering roughly 1600–2499. Uncertainty increases far from modern dates, especially for minor bodies. Selected fixed stars use the Yale Bright Star Catalogue.")}</p>
      <h3>${tr("计算口径","Conventions")}</h3>
      <p>${tr("次限为一日抵一回归年。太阳弧以次限太阳的黄经差推移全盘。返照查找距指定日期最近的一次精确合相。组合盘取短弧中点、中点恒星时与地理中点。戴维森盘取时间和地理中点。恒星黄道使用 J2000 基准岁差近似。","Progressions use one day per tropical year. Solar arc shifts all longitudes by the progressed Sun’s arc. Returns select the closest exact contact. Composite charts use short arcs, midpoint sidereal time and a geographic midpoint. Davison charts use time and geographic midpoints. Sidereal offsets use precession from J2000.")}</p>
      <p>${tr("星盘连线为方便阅读，只显示偏差不超过 5.5°（双盘 2.8°）的选中星体相位，完整清单见相位表。占星解读为传统象征练习，不作为医疗、财务或重大决策依据。","For clarity, the wheel draws selected aspects up to 5.5° (2.8° between wheels). The table has the full list. Readings are symbolic exercises. Do not base medical, financial or other major decisions on them.")}</p>
      <p>Natural Earth · Noto Sans Symbols (SIL OFL 1.1) · <a class="link" href="https://github.com/cosinekitty/astronomy" target="_blank" rel="noopener">Astronomy Engine</a></p>
      <p>${tr("Quareia M1 L8 研习参考 Josephine McCarthy 的新旧两版课程，配套练习与图形为本站原创。","Quareia M1 L8 studies refer to both editions by Josephine McCarthy. Exercises and diagrams are original to this site.")}</p></article>`);
  }

  function privacy() {
    const receiver=root.DivinationPlatform.readingTelemetry();
    const toggle=receiver && typeof receiver.setEnabled==="function";
    sheet(tr("隐私与统计","Privacy and usage"),`<article class="article">
      <p>${tr("出生资料、地点搜索、星历计算、档案和研习日志都在设备上处理。下载的备份为明文文件。清除网站或应用数据会删除本机档案。","Birth details, city searches, calculations and study notes stay on this device. Backups are plain text. Clearing site or app data removes local charts.")}</p>
      <p>${tr("没有保存默认参考地时，网站和 Android 版会向本站服务请求一次 IP 所在城市估算。无需设备定位权限，查询不带星盘资料和统计标识，结果不自动保存。可在天象盘地点菜单保存或清除默认地点。","Without a saved reference city, the website and Android app request a city-level IP estimate from our service. No device location permission, chart data or analytics identifier is used. Estimates are temporary. Save or clear a default in the sky location menu.")}</p>
      <p>${tr("启用匿名统计时，主动排盘会发送盘型，用于汇总使用次数。不会发送姓名、出生日期、时间、坐标、星位或笔记。此设置与主站共用。","With usage statistics enabled, a calculation reports the chart type for aggregate counts. No names, birth dates, times, coordinates, positions or notes are included. This preference is shared with the main site.")}</p>
      <hr class="sep-line">${toggle?`<label class="check"><input type="checkbox" id="astro-telemetry" ${receiver.isEnabled()?"checked":""}>${tr("允许匿名使用统计","Allow anonymous usage counts")}</label>`:
        `<p>${tr("当前环境未启用遥测。","Telemetry is inactive in this environment.")}</p>`}</article>`);
    if(toggle) el("astro-telemetry").onchange=e=>receiver.setEnabled(e.target.checked);
  }

  function render(page=s.page,animate=false) {
    stop();
    if(cleanup) {cleanup();cleanup=null;}
    const different=s.page!==page;
    s.page=page;
    mast();headline();
    const rootNode=el("stage");
    rootNode.className=(page==="chart"?"bench":"")+((animate||different)?" arriving":"");
    if(page==="chart") rootNode.innerHTML=chartView();
    else if(page==="archive") rootNode.innerHTML=archive();
    else if(page==="horary"&&s.record.settings.method==="medical")rootNode.innerHTML=AstroMedical.render(s);
    else if(page==="horary"&&s.record.settings.method==="sports") {
      rootNode.innerHTML=AstroWorkbooks.sports(s);AstroWorkbooks.bind(s,app);
    }
    else if(page==="map") {
      rootNode.innerHTML='<section class="surface" id="map"></section>';
      const c=s.report.chart;
      if(c.source.unknown||c.derived) {
        el("map").innerHTML=`<p class="notice">${tr("星体角线需要有明确时刻的实际天象，请切换到已知时间的本命盘或事件盘。","Angular lines need an actual moment. Use a timed natal or event chart.")}</p>${button("edit",tr("编辑星盘","Edit chart"),"btn")}`;
      } else {
        cleanup=AstroMap.mount(el("map"),c,{en:en(),onLocation:(lat,lon)=>{
          if(Math.abs(lat)>=90)return toast(AstroEditor.problem({code:"coordinates"}));
          const nearby=P.nearest(lat,lon), place=tr("地图选点","Map pin");
          const distance=Math.round(nearby.km);
          const zone=distance<=150?nearby.zone:"UTC";
          const hint=distance<=150?
            tr("时区参考最近的"+nearby.name+"（约 "+distance+" 公里）。请核对选点时区。",
               "Zone suggested by "+nearby.nameEn+" (about "+distance+" km). Verify it for the pin."):
            tr("附近没有离线地名。暂用 UTC，请核对选点时区。","No nearby city in the atlas. UTC is shown. Verify the zone.");
          const second=sourceAt({lat,lon,place,zone,name:""},c.ms);
          // The Davison chart represents the midpoint in time, not person A.
          const origin=s.record.type==="davison"?
            sourceAt({...c.source,name:"",place:typeName("davison")},c.ms):s.record.source;
          AstroEditor.edit(s,{type:"relocation",origin,second,mapHint:hint},app);
        }});
      }
    } else {
      const module=page==="calendar"?root.AstroCalendar:page==="study"?root.AstroStudy:root.AstroMethods;
      rootNode.innerHTML=module.render(s,app);
      module.bind?.(s,app);
    }
    for(const strip of rootNode.querySelectorAll(".side-list,.tabs,.segmented")) {
      const item=strip.querySelector(".active");
      if(!item||strip.scrollWidth<=strip.clientWidth)continue;
      const a=strip.getBoundingClientRect(),b=item.getBoundingClientRect();
      if(b.right>a.right||b.left<a.left)strip.scrollLeft+=b.left-a.left-(a.width-b.width)/2;
    }
    if(different||animate) window.scrollTo({top:0,behavior:"instant"});
  }

  const app={sheet,close,ask,toast,apply,canReplace,observe,render,currentSource,sourceAt,download,saveSheet,showBody,refreshRail,
    timeSource,recordName,edit:options=>AstroEditor.edit(s,options,app)};
  function handleClick(event) {
    const backup=event.target.closest("a[data-backup]");
    if(backup && s.dirty) {
      event.preventDefault();
      return saveSheet("","",{},backup.href);
    }
    const target=event.target.closest("[data-act],[data-body]");
    if(!target || target.disabled) return;
    // Never move a chart under an editor, selected point or saved record.
    if(pending)cancelEstimate();
    if(target.hasAttribute("data-body")) return showBody(target.dataset.body,target.dataset.layer);
    const action=target.dataset.act, v=target.dataset.value;
    if(action.startsWith("work-"))return AstroWorkbooks.act(action,v,s,app);
    if(action.startsWith("medical-"))return AstroGuide.act(action,v,s,app);
    const row=s.history[Number(v)];
    switch(action) {
      case "page":
        if(v===s.page)return root.scrollTo({top:0,behavior:reduced.matches?"instant":"smooth"});
        return render(v);
      case "new": return canReplace().then(ok=>{if(ok) app.edit({fresh:true,type:"natal"});});
      case "edit": return app.edit();
      case "reference": return referenceCity();
      case "live-sky": return canReplace().then(ok=>{if(ok)showLiveSky(liveRecord());});
      case "pick-house": return AstroEditor.pickHouse(s.record.settings.house,changeHouse,app);
      case "settings": return app.edit({settingsOnly:true});
      case "save": return saveSheet();
      case "export": return exportSheet();
      case "print": return print();
      case "png": close();return png();
      case "close": return close();
      case "privacy": return privacy();
      case "about": return about();
      case "lang": return DivinationI18n.toggleLocale();
      case "skin":
        s.paper=!s.paper;document.documentElement.dataset.skin=s.paper?"paper":"night";
        try {localStorage.setItem("quareia-astro-skin",s.paper?"paper":"night");} catch (_) {}
        sky();return render(s.page);
      case "rail":
        if(s.report.outer && ["aspects","reading"].includes(v)) {
          if(!["aspects","reading"].includes(s.rail))s.layer="cross";
        } else if(s.layer==="cross")s.layer="inner";
        s.rail=v;return refreshRail();
      case "layer": s.layer=v;return refreshRail();
      case "lines": s.lines=!s.lines;return render("chart");
      case "more-bodies": s.extended=!s.extended;close();return render("chart");
      case "expand": return expanded();
      case "full-data": {
        const layer=s.report.outer&&(v||s.layer)==="outer"?"outer":"inner";
        const c=layer==="outer"?s.report.outer:s.report.chart;
        const tabs=s.report.outer?B.head({inner:["内盘","Inner"],outer:["外盘","Outer"]},layer,"full-data","segmented"):"";
        return sheet(tr("完整星位","Position details"),
          `<div class="stack">${tabs}${B.bodyTable(c,layer,"all",true)}
          <p class="note">${V.glyph("rx",14)} ${tr("表示逆行。日速以度为单位。莉莉丝采用月球平远地点，交点依照星盘设置。","marks retrograde motion. Daily motion is in degrees. Black Moon is the mean lunar apogee. Node type follows chart settings.")}</p>
          ${!s.record.settings.traditional?button("more-bodies",s.extended?tr("精简盘面星体","Show fewer points"):tr("在盘面显示全部星体","Plot every point on the wheel"),"btn"):""}</div>`,true);
      }
      case "aspect": { const a=B.aspectDetail(detailContext(),v);return sheet(a.title,a.html); }
      case "step": stop();return tick(Number(v));
      case "play": return play();
      case "now": stop();return changeTime(Date.now(),true,s.record.type==="event"&&!s.dirty&&!s.record.id&&s.record.settings.method!=="medical"&&s.record.settings.method!=="sports");
      case "load": return canReplace().then(ok=>{if(ok)openSaved(row);});
      case "journal": return journal(row);
      case "replay-diagram": {
        const [i,j]=v.split(":").map(Number), item=s.history[i];
        return canReplace().then(ok=>{
          if(!ok)return;
          close();
          openSaved(item,()=>{
            s.study={tab:"pentagram",diagram:structuredClone(item.journal[j].diagram)};
            render("study");
          });
        });
      }
      case "append-log":
        return canReplace().then(ok=>{if(ok){
          close();
          openSaved(row,()=>{render("archive");saveSheet(tr("星盘笔记","Chart notes"));});
        }});
      case "remove":return ask(tr("删除这份档案？","Delete chart?"),recordName(row),tr("删除","Delete")).then(ok=>{
        if(!ok)return;
        try {AstroStore.remove(row.id,row.updatedAt);}
        catch(error) {
          if(error.code!=="chart-changed")throw error;
          toast(tr("其他页面已更新此档案。请核对后再删除。","This chart changed in another view. Review it before deleting."));
          return render("archive");
        }
        if(s.record.id===row.id){delete s.record.id;delete s.record.createdAt;delete s.record.updatedAt;}
        render("archive");
      });
      default: {
        const module=s.page==="calendar"?root.AstroCalendar:s.page==="study"?root.AstroStudy:root.AstroMethods;
        return module?.act?.(action,v,s,app,target);
      }
    }
  }
  // Deterministic star positions; slow, low-contrast scintillation is the only idle movement.
  const canvas=el("sky");
  let frame, lastSkyWidth=0, lastSkyHeight=0;
  function sky() {
    cancelAnimationFrame(frame);
    const ctx=canvas.getContext("2d");
    const ratio=Math.min(root.devicePixelRatio||1,2);
    const w=lastSkyWidth=canvas.clientWidth, h=lastSkyHeight=canvas.clientHeight;
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    let seed=4881;
    const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    const stars=Array.from({length:Math.round(w*h/1950)},()=>[random()*w,random()*h,.3+random()**4*1.05,random()*6]);
    let last=-1000;
    function draw(t) {
      if(!reduced.matches&&!s.paper&&!document.hidden) frame=requestAnimationFrame(draw);
      if(t-last<90) return;
      last=t;
      ctx.clearRect(0,0,w,h);
      ctx.fillStyle=s.paper?"#554324":"#cfdfdc";
      for(const [x,y,r,p] of stars) {
        ctx.globalAlpha=s.paper?.14:.24+.18*Math.sin(t*.001+p)+r*.16;
        ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
        if(r>1.31&&p>4){ctx.fillRect(x-.32,y-4,.64,8);ctx.fillRect(x-4,y-.32,8,.64);}
      }
      ctx.globalAlpha=.1;ctx.strokeStyle=s.paper?"#8c7352":"#89bdbc";
      ctx.lineWidth=.75;
      for (const [x0,y0,r] of [[-.14*w,.43*h,w*.34],[w*.92,h*1.51,w*.53]]) {
        ctx.beginPath();ctx.arc(x0,y0,r,0,Math.PI*2);ctx.stroke();
      }
    }
    draw(0);
  }
  const reportError=e=>{stop();toast(AstroEditor.problem(e));console.error(e);};
  document.addEventListener("click",event=>{
    try { Promise.resolve(handleClick(event)).catch(reportError); }
    catch(error) { reportError(error); }
  });
  document.addEventListener("change",e=>{
    if(e.target.id==="step") s.step=e.target.value;
    if(e.target.id==="quick-type") {
      cancelEstimate();
      const type=e.target.value;
      e.target.value=s.record.type;
      if(type!==s.record.type)app.edit({type});
    }
    if(e.target.id==="guide-method") {
      cancelEstimate();
      const method=e.target.value;
      if(["medical","horary","election","sports","pet"].includes(method)||
        ["medical","sports","pet"].includes(s.record.settings.method)) {
        e.target.value=s.record.settings.method||"auto";
        app.edit({method,type:({medical:"horary",horary:"horary",election:"election",sports:"event",pet:"natal"})[method]||s.record.type});
      } else {
        const settings={...s.record.settings,method};
        s.record={...s.record,settings};
        s.dirty=!s.isCurrent;
        headline();refreshRail();
        el("guide-method")?.focus({preventScroll:true});
      }
    }
  });
  document.addEventListener("input",e=>{
    if(e.target.id==="archive-search"){s.query=e.target.value;el("archive-list").innerHTML=archiveCards();}
  });
  document.addEventListener("keydown",e=>{
    if(e.target.matches("g.sky-hit")&&(e.key==="Enter"||e.key===" ")) {
      e.preventDefault();handleClick(e);
    }
  });
  el("sheet").addEventListener("click",e=>{if(e.target===el("sheet")) close();});
  el("sheet").addEventListener("close",()=>{
    if(el("sheet").open)return;
    if(s.focus) {s.focus=null;mountWheel();}
    if(lastFocus?.isConnected) lastFocus.focus({preventScroll:true});
    el("sheet-body").replaceChildren();
  });
  root.addEventListener("resize",()=>{
    alignNavigation();
    if(canvas.clientWidth!==lastSkyWidth||canvas.clientHeight!==lastSkyHeight)sky();
  });
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();else refreshSkyTime();sky();});
  reduced.addEventListener?.("change",sky);
  root.addEventListener("quareia:languagechange",()=>{
    if(el("sheet").open)close();
    el("toast").hidden=true;
    if(s.isCurrent) {
      const home=currentSource(s.report.base.ms),src=s.record.source;
      if(src.lat===home.lat&&src.lon===home.lon)src.place=s.record.second.place=home.place;
    }
    render(s.page);
  });
  root.addEventListener("afterprint",()=>el("print-area").replaceChildren());
  root.addEventListener("pageshow",e=>{if(e.persisted){sky();if(s.page==="archive")render(s.page);}});
  root.addEventListener("beforeunload",e=>{if(s.dirty){e.preventDefault();e.returnValue="";}});
  root.DivinationUiBack={handleBack(){
    for (const id of ["ask","sheet"]) if(el(id).open){el(id).close();return true;}
    if(s.page!=="chart"){render("chart");return true;}
    if(s.dirty){canReplace().then(ok=>{if(ok){s.dirty=false;location.replace(mainUrl);}});return true;}
    return false;
  }};
  sky();
  startSky();
  setInterval(refreshSkyTime,15000);
})(globalThis);
