(function(root) {
  "use strict";
  const V=root.AstroView, E=root.AstroEngine, P=root.AstroPlaces;
  const { en,tr,el,esc,option,opts,mode2,twoPeople,button }=V;
  const zones = ["Asia/Shanghai","Asia/Hong_Kong","Asia/Taipei","Asia/Tokyo","Asia/Singapore","Asia/Urumqi","Asia/Seoul","Asia/Kolkata","Asia/Bangkok","Asia/Dubai","Asia/Kathmandu","Pacific/Auckland","Australia/Sydney","Europe/London","Europe/Paris","Europe/Berlin","America/New_York","America/Los_Angeles","America/Chicago","America/Toronto","America/Sao_Paulo","Africa/Cairo","UTC"];
  function problem(error) {
    const msg = {
      gap:["这个地点的时钟跳过了所填时间，请核对夏令时或换一个时刻。","This local time was skipped by a clock change. Check the time."],
      zone:["无法识别时区。请用城市搜索，或填写如 +08:00 的时差。","Unknown zone. Choose a city or enter a fixed UTC offset such as +08:00."],
      invalid:["请检查公历日期和时间，年份应为 1000 至 2500。","Check the Gregorian date and time. Years 1000 to 2500 are supported."],
      coordinates:["经度应在 ±180° 内，纬度须介于南北两极之间。","Longitude must be within ±180°. Latitude must be strictly between the poles."],
      antipodes:["两个地点正好相对，无法唯一确定地理中点。","Antipodal locations have no unique geographic midpoint."],
      place:["请从候选中选择地点，或展开坐标栏确认手动输入的经纬度与时区。","Select a result or open the coordinates panel and confirm your coordinates and zone."],
      offset:["请使用有效的时差，例如 +08:00 或 −05:00，最大 ±14:00。","Enter an offset such as +08:00 or -05:00, at most ±14:00."]
    }[error.code || error.message];
    return msg?V.get(msg):tr("无法为这组参数排盘，请检查日期、地点及宫制。","Unable to calculate. Check the date, location and house system.");
  }

  function locationFields(source) {
    return `<div class="span editor-place"><label>${tr("地点","Location")}
      <input type="search" name="place" autocomplete="off" maxlength="130" value="${esc(source.place)}" placeholder="${tr("输入城市、区县或拼音","Search a city or district")}" aria-autocomplete="list"></label>
      <div class="place-list"></div></div>
      <details class="span coords"><summary>${tr("经纬度与时区","Coordinates & time zone")}</summary>
        <div class="form-grid">
          <label>${tr("纬度 · 北为正","Latitude · N positive")}<input type="number" name="lat" step="any" min="-89.999999" max="89.999999" value="${source.lat}" required></label>
          <label>${tr("经度 · 东为正","Longitude · E positive")}<input type="number" name="lon" step="any" min="-180" max="180" value="${source.lon}" required></label>
          <label class="span">${tr("IANA 时区或固定时差","IANA zone or fixed UTC offset")}<input name="zone" list="astro-zones" required autocomplete="off" value="${esc(source.zone)}" placeholder="Asia/Shanghai · +08:00"></label>
          <label class="check span" hidden><input type="checkbox" name="manual">${tr("确认使用上述坐标与时区","Use these coordinates and zone")}</label>
        </div>
      </details><div class="span editor-summary"></div>`;
  }
  function fields(side,src,role,people,onlyPlace,profiles) {
    const inputTime=!people&&!onlyPlace&&src.unknown?"":src.time;
    return `<div class="editor-block" data-side="${side}" ${src.pending?'data-pending="1"':""}><h3>${role}</h3><div class="form-grid">
      ${profiles.length?`<label class="span">${tr("从档案带入","Load saved data")}<select name="profile"><option value="">${tr("选择档案…","Choose a chart…")}</option>${profiles.map((p,i)=>option(i,p.title+" · "+p.source.date,"")).join("")}</select></label>`:""}
      <label class="span" ${people?"":"hidden"}>${tr("称呼（选填）","Name (optional)")}<input name="name" maxlength="80" autocomplete="off" value="${esc(src.name)}"></label>
      <label ${onlyPlace?"hidden":""}>${tr("公历日期","Date")}<input type="date" name="date" value="${esc(src.date)}" min="1000-01-01" max="2500-12-31" required></label>
      <label ${onlyPlace?"hidden":""}>${tr("当地时间","Local time")}<input type="time" step="1" name="time" value="${esc(inputTime)}" required></label>
      <div class="span between" ${onlyPlace?"hidden":""}>
        <label class="check" ${people?"":"hidden"}><input type="checkbox" name="unknown" ${src.unknown&&people?"checked":""}>${tr("时间未知","Time unknown")}</label>
        <button type="button" class="subtle" data-local="now">${tr("填入此刻","Use now")}</button>
      </div>
      <label class="span" hidden>${tr("这个时间在当日出现两次","This time occurs twice")}<select name="fold">${option(0,tr("第一次","First occurrence"),src.fold)}${option(1,tr("第二次","Second occurrence"),src.fold)}</select></label>
      ${locationFields(src)}
      </div></div>`;
  }
  function read(block) {
    const src={};
    for(const key of ["name","date","time","zone","place","lat","lon","fold","unknown"]) {
      const input=block.querySelector('[name="'+key+'"]');
      src[key]=key==="unknown"?input.checked:["lat","lon","fold"].includes(key)?Number(input.value):input.value.trim();
    }
    if(src.unknown) {src.time="12:00:00";src.fold=0;}
    return src;
  }
  // Method changes rebuild the form. Preserve unfinished coordinate edits and
  // never silently pair a new city name with the previous city's coordinates.
  function draft(block) {
    const src=read(block);
    if(block.dataset.pending && !block.querySelector("[name=manual]").checked)src.pending=true;
    for(const k of ["lat","lon"]) if(!block.querySelector('[name="'+k+'"]').value) src[k]="";
    return src;
  }
  function validate(block,origin) {
    const src=read(block);
    if(block.dataset.pending && !block.querySelector("[name=manual]").checked) throw new Error("place");
    if(!Number.isFinite(src.lat)||Math.abs(src.lat)>=90||!Number.isFinite(src.lon)||Math.abs(src.lon)>180||
      !block.querySelector("[name=lat]").value||!block.querySelector("[name=lon]").value) throw new Error("coordinates");
    if(/^[+-]/.test(src.zone) && !/^[+-](?:(?:0\d|1[0-3]):[0-5]\d|14:00)$/.test(src.zone)) throw new Error("offset");
    if(origin) Object.assign(src,P.localInput(E.instant(origin).ms,src.zone),{unknown:origin.unknown});
    if(block.querySelector("[name=name]").closest("[hidden]"))src.name="";
    E.instant(src);
    return src;
  }
  function bindBlock(block,profiles) {
    const field=k=>block.querySelector('[name="'+k+'"]');
    const list=block.querySelector(".place-list"), summary=block.querySelector(".editor-summary");
    const fold=field("fold"), unknown=field("unknown"), manual=field("manual");
    if(block.dataset.pending) manual.parentElement.hidden=false;
    function refresh() {
      field("time").disabled=unknown.checked;
      const src=read(block);
      let hint="";
      try {
        const {ambiguous,offset}=E.instant(src);
        fold.parentElement.hidden=!ambiguous;
        hint=V.offset(offset);
      } catch (e) {
        fold.parentElement.hidden=true;
        if(src.date && (src.time||src.unknown)) hint=problem(e);
      }
      if(unknown.checked) hint=tr("以当地正午估算，不显示宫位和四轴。","Estimated for local noon. Houses and angles are omitted.");
      summary.textContent=block.dataset.pending&&!manual.checked?tr("请选择匹配的地点或确认手填坐标。","Select a matching city or confirm manual coordinates."):
        [src.lat.toFixed(4)+"°, "+src.lon.toFixed(4)+"°",src.zone,hint].filter(Boolean).join(" · ");
    }
    function set(values) {
      for (const [key,value] of Object.entries(values)) {
        const target=field(key);
        if(!target) continue;
        if(key==="unknown") target.checked=!!value&&!target.closest("[hidden]");
        else target.value=value;
      }
      if (values.unknown && !unknown.checked && !field("time").closest("[hidden]")) field("time").value="";
      if(values.zone) {
        list.replaceChildren();
        delete block.dataset.pending;
        manual.checked=false;
        manual.parentElement.hidden=true;
      }
      refresh();
    }
    block.querySelector("[data-local=now]").onclick=()=>{
      try { set({...P.localInput(Date.now(),field("zone").value),unknown:false}); }
      catch(e) { summary.textContent=problem(e); }
    };
    if(field("profile")) field("profile").onchange=()=>{
      const p=profiles[field("profile").value];
      if(p) set(p.source);
    };
    block.addEventListener("input",ev=>{
      if(ev.target===field("place")) {
        block.dataset.pending="1";manual.checked=false;manual.parentElement.hidden=false;
        const q=ev.target.value.trim(); list.replaceChildren();
        for (const place of q?P.search(q,15):[]) {
          const b=document.createElement("button");b.type="button";
          const label=en()?place.nameEn:place.name;
          b.textContent=label;
          const detail=document.createElement("small");
          detail.textContent=(en()?place.zone:place.country+" · "+place.zone)+" · "+place.lat.toFixed(2)+"°, "+place.lon.toFixed(2)+"°";
          b.append(detail);
          b.onclick=()=>{set({place:label,zone:place.zone,lat:place.lat,lon:place.lon});field("place").focus();};
          list.append(b);
        }
        if(q&&!list.children.length) {
          const b=document.createElement("button");b.type="button";
          b.textContent=tr("手动输入经纬度与时区","Enter coordinates and time zone manually");
          b.onclick=()=>{list.replaceChildren();block.querySelector(".coords").open=true;field("lat").focus();};
          list.append(b);
        }
      }
      refresh();
    });
    field("place").addEventListener("keydown",e=>{
      if(e.key==="ArrowDown"&&list.firstChild){e.preventDefault();list.firstChild.focus();}
      if(e.key==="Enter"&&list.firstChild){e.preventDefault();list.firstChild.click();}
      if(e.key==="Escape"&&list.firstChild){e.preventDefault();list.replaceChildren();}
    });
    refresh();
  }

  function houseChooser() {
    return `<label class="house-query">${tr("查找宫制","Find a house system")}
      <input id="house-search" type="search" autocomplete="off" placeholder="${tr("中文、别名、英文或代码，如 芮氏 / Regio / R","Name, alias or code, e.g. Regio / R")}"></label>
      <div class="note" id="house-message" role="status"></div>
      <div id="house-results" class="house-results"></div>`;
  }
  function bindHouseChooser(current,choose) {
    const query=el("house-search"),items=el("house-results");
    function filter() {
      const keys=V.searchHouses(query.value);
      const spoken=V.houseSounds.some(q=>V.foldHouse(q)===V.foldHouse(query.value));
      el("house-message").textContent=!keys.length?tr("未找到这个宫制，请尝试英文名或字母代码。","No match. Try a different name or letter code."):
        spoken?tr("按读音匹配到芮氏制（R）。","Phonetic match for Regiomontanus (R)."):"";
      items.innerHTML=keys.map(code=>`<button type="button" data-house="${code}" aria-pressed="${code===current()}">
        <b>${code}</b><span>${esc(V.houseLabel(code,false))}
          <small>${esc(V.houseAliases[code].join(" · "))}</small></span>
        ${code===current()?V.icon("check",16):""}</button>`).join("");
      items.scrollTop=0;
    }
    items.onclick=event=>{
      const row=event.target.closest("[data-house]");
      if(row)choose(row.dataset.house);
    };
    query.oninput=filter;
    query.onkeydown=event=>{
      if(event.key==="Enter"&&!event.isComposing) {
        event.preventDefault();
        if(items.childElementCount===1)items.firstElementChild.click();
        else items.firstElementChild?.focus();
      }
    };
    filter();
    return ()=>{query.value="";filter();query.focus();};
  }
  function pickHouse(code,choose,app) {
    app.sheet(tr("切换宫制","Choose a house system"),houseChooser());
    bindHouseChooser(()=>code,choose);
  }
  function houseField(code) {
    return `<div class="house-field">
      <div class="between"><label for="chart-house">${tr("宫制","House system")}</label>
      <button type="button" id="house-aliases" class="subtle" aria-controls="house-lookup" aria-expanded="false">${V.icon("search",14)}${tr("查别名","Find alias")}</button></div>
      <select name="house" id="chart-house">${Object.keys(V.houses).map(k=>option(k,V.houseLabel(k),code)).join("")}</select>
    </div>`;
  }
  function bindHouseField(form) {
    const toggle=el("house-aliases"),lookup=el("house-lookup"),select=form.elements.house;
    const show=bindHouseChooser(()=>select.value,key=>{
      select.value=key;
      select.dispatchEvent(new Event("change",{bubbles:true}));
      select.focus();
    });
    function hide() {
      lookup.hidden=true;toggle.setAttribute("aria-expanded","false");
    }
    toggle.onclick=()=>{
      if(!lookup.hidden)return hide();
      lookup.hidden=false;toggle.setAttribute("aria-expanded","true");show();
    };
    lookup.addEventListener("keydown",event=>{
      if(event.key==="Escape"&&!event.isComposing) {event.preventDefault();hide();toggle.focus();}
    });
    select.onchange=hide;
  }
  function settingsForm(s) {
    const controls=(values)=>Object.entries(values).map(([key,value])=>
      `<label>${V.get(V.aspects[key])} · ${key}°<input type="number" data-orb="${key}" min="0" max="15" step="any" required value="${s.orbs?.[key]??value}"></label>`).join("");
    return `<div class="form-grid">
      <label>${tr("黄道","Zodiac")}<select name="zodiac">${opts(V.zodiacs,s.zodiac)}</select></label>
      <label>${tr("容许度倍率","Orb multiplier")}<input type="number" name="orb" min="0.1" max="3" step="0.1" required value="${s.orb}"></label>
      <label>${tr("月交点","Lunar node")}<select name="trueNode">${option("true",tr("真交点","True node"),s.trueNode)}${option("false",tr("平交点","Mean node"),s.trueNode)}</select></label>
      <label class="check"><input type="checkbox" name="minor" ${s.minor?"checked":""}>${tr("包含次要相位","Minor aspects")}</label>
      <label class="check"><input type="checkbox" name="traditional" ${s.traditional?"checked":""}>${tr("古典七曜视图","Classical planets")}</label>
      <details class="disclosure span" id="point-selection"><summary>${tr("盘面星体与辅助点","Wheel bodies and points")}</summary>
        <p class="note">${tr("选中的点参与现代盘的连线与相位表。古典视图的相位仅使用七曜、上升与天顶。","Selected points appear on the modern wheel and in its aspects. Classical aspects use only the seven planets, ASC and MC.")}</p>
        <div class="form-grid">${E.optionalPoints.map(id=>`<label class="check"><input type="checkbox" name="points" value="${id}"
          ${(s.points??E.defaultPoints).includes(id)?"checked":""}>${V.glyph(id,16)} ${V.name(id)}</label>`).join("")}</div>
      </details>
      <details class="disclosure span" id="orb-settings"><summary>${tr("逐项调整相位容许度","Individual aspect orbs")}</summary>
        <p class="note">${tr("各项 0–15°，填 0 可单独关闭。日月参与主要相位加 1°，再乘上方倍率。次要相位需开启总开关，不影响星历精确搜索。","Use 0–15°. Zero switches an aspect off. Major orbs involving a luminary gain 1° before multiplication. The minor-aspects switch still applies. Exact calendar searches are independent.")}</p>
        <div class="form-grid">${controls(E.orbs)}${controls(E.extraOrbs)}</div>
        <button type="button" class="subtle" id="reset-orbs">${tr("恢复默认容许度","Reset orbs")}</button>
      </details>
    </div>`;
  }
  function readSettings(form) {
    const f=form.elements;
    const settings={house:f.house.value,zodiac:f.zodiac.value,orb:Number(f.orb.value),trueNode:f.trueNode.value==="true",
      minor:f.minor.checked,traditional:f.traditional.checked};
    const points=Array.from(form.querySelectorAll("[name=points]:checked"),node=>node.value);
    if(points.join(",")!==E.defaultPoints.join(","))settings.points=points;
    const orbs={};
    for(const input of form.querySelectorAll("[data-orb]")) {
      const k=input.dataset.orb, value=Number(input.value);
      if(value!==(E.orbs[k]??E.extraOrbs[k]))orbs[k]=value;
    }
    if(Object.keys(orbs).length)settings.orbs=orbs;
    return settings;
  }
  function edit(s,{fresh=false,type,origin,second,mapHint,settingsOnly=false,method,repair,repairIssue,afterRepair,afterApply}={},app) {
    if(repair) s={...s,record:repair};
    let source={...(origin||s.record.source)}, comparison={...(second||s.record.second)};
    const settings={...s.record.settings};
    let style=method||(fresh?"auto":settings.method||"auto");
    if(type&&type!==s.record.type&&!method&&!limitTypes()[type])style="auto";
    let profiles=[];
    try { profiles=root.AstroStore.list(); } catch (_) { /* Calculations do not require storage. */ }
    if(fresh) {
      source=app.currentSource();
      comparison={...source};
      if(!["event","election","horary"].includes(type)) {
        source.date="";
        source.time="";
      }
    }
    let kind=type||s.record.type;
    function medical() { return style==="medical"; }
    function limitTypes() {
      if(medical())return AstroMedical.types;
      if(style==="sports")return AstroWorkbooks.sportTypes;
      const selected={horary:"horary",election:"election",pet:"natal"}[style];
      return selected?{[selected]:V.types[selected]}:V.types;
    }
    if(!limitTypes()[kind])kind=Object.keys(limitTypes())[0];
    const role=k=>twoPeople(k)?"partner":k==="relocation"?"destination":mode2(k)?"target":null;
    const comparisons=new Map();
    if(role(s.record.type)&&!fresh)comparisons.set(role(s.record.type),s.record.second);
    function otherFor(k) {
      if(comparisons.has(role(k)))return comparisons.get(role(k));
      const other={...source,name:"",unknown:false,fold:0};
      if(twoPeople(k))return {...other,date:"",time:""};
      if(k==="relocation")return other;
      try { return {...other,...P.localInput(Date.now(),other.zone)}; }
      catch (_) {return {...other,date:"",time:""};}
    }
    if(!second&&mode2(kind))comparison=otherFor(kind);
    const roleOf=m=>["medical","sports","pet"].includes(m)?m:"common";
    function newEntry() {
      return fresh || kind!==s.record.type || roleOf(style)!==roleOf(s.record.settings.method);
    }
    // Natal techniques can share birth data. A question, a kickoff or a
    // decumbiture has its own time and must never replace that birth draft.
    function basis(k,m) {
      if(roleOf(m)!=="common")return m+":"+k;
      if(origin&&k==="relocation"&&s.record.type==="davison")return "midpoint";
      return ["event","election","horary"].includes(k)?k:"birth";
    }
    const drafts=new Map();
    if(!fresh)drafts.set(basis(s.record.type,s.record.settings.method),{...s.record.source});
    let existingTitle=s.record.title,otherTitle="";
    function changeBasis() {
      source={...source,name:"",date:"",time:"",fold:0,unknown:false};
      if(kind==="horary") {
        try {Object.assign(source,P.localInput(Date.now(),source.zone));}
        catch (_) { /* The user can repair an unfinished time zone below. */ }
      }
    }
    if(style==="sports"&&newEntry())changeBasis();
    else if(medical() && newEntry() && (kind!=="natal"||!["natal","transit","progression","arc","solar","lunar"].includes(s.record.type))) changeBasis();
    else if(newEntry()&&kind==="horary")changeBasis();
    const title=settingsOnly?tr("星盘设置","Chart settings"):fresh?tr("新建星盘","New chart"):tr("编辑星盘","Edit chart");
    app.sheet(title,`<form id="chart-form" class="stack" novalidate>
      <datalist id="astro-zones">${zones.map(zone=>option(zone,zone,"")).join("")}</datalist>
      <div class="chart-setup ${settingsOnly?"system-only":""}">
        ${settingsOnly?"":`<label>${tr("盘型","Chart type")}<select name="type" id="chart-type">${opts(limitTypes(),kind)}</select></label>`}
        ${houseField(settings.house)}
        <div id="house-lookup" class="span" hidden>${houseChooser()}</div>
      </div>
      ${settingsOnly?"":`<div class="form-grid chart-extras">
        <label>${tr("星盘标题（选填）","Chart title (optional)")}<input name="title" maxlength="130" autocomplete="off" value="${newEntry()?"":esc(s.record.title)}"></label>
        ${AstroGuide.select({settings:{method:style}},"editor")}
        <div id="method-help" class="span"></div>
        <small class="span" id="separate-record"></small>
      </div><div id="editor-fields"></div>`}
      ${settingsOnly ? settingsForm(settings):`<details class="disclosure"><summary>${tr("黄道、星体和相位设置","Zodiac, bodies and aspects")}</summary>${settingsForm(settings)}</details>`}
      <p class="note">${settingsOnly ? tr("基础容许度为合冲 8°、刑拱 6°、六合 4°，日月参与主要相位加 1°。倍率作用于所有角度。古典视图只使用七曜和四轴中的上升与天顶计算相位。","Base orbs are 8° for conjunction and opposition, 6° for square and trine, 4° for sextile. Major aspects to a luminary gain 1°. The multiplier applies to all orbs. Classical mode uses seven planets, ASC and MC for aspects."):
        tr("排盘在本机完成。只有点击保存，才会把资料写入本机星盘档案。历史时区依据设备时间库，古代或时区边界地点请手动核对。","Calculations stay on this device. Charts enter the archive only when saved. Check historical or border time zones against a local source.")}</p>
      <div class="error" id="form-error" role="alert"></div>
      <div class="modal-actions">${button("close",tr("取消","Cancel"),"btn")}<button type="submit" class="primary" id="chart-submit">${tr("绘制星盘","Calculate chart")}</button></div>
    </form>`,!settingsOnly);
    const form=el("chart-form");
    bindHouseField(form);
    el("reset-orbs").onclick=()=>{
      form.elements.orb.value="1";
      for(const input of form.querySelectorAll("[data-orb]")) {
        const k=input.dataset.orb;
        input.value=E.orbs[k]??E.extraOrbs[k];
      }
    };
    function previewMethod() {
      const record={type:kind,settings:{...settings,method:style,traditional:form.elements.traditional.checked,house:form.elements.house.value}};
      el("method-help").innerHTML=root.AstroContext.preview(record)+
        (medical()?'<p class="note">'+V.get(AstroMedical.safety)+'</p>':"");
    }
    function rebuild() {
      const roles=twoPeople(kind);
      const needsOther=mode2(kind);
      const person=!["horary","event","election"].includes(kind);
      const first=medical()?V.get(AstroMedical.slots[kind]):style==="sports"&&kind==="event"?tr("实际开赛时间与场地","Actual kickoff and venue"):
        roles?tr("甲方资料","Person A"):person?tr("出生资料","Birth data"):
        kind==="horary"?tr("问题被理解的时刻","Moment the question was understood"):tr("事件资料","Event time and place");
      const other=roles?tr("乙方资料","Person B"):kind==="relocation"?tr("迁移地点","New location"):
        ["solar","lunar"].includes(kind)?tr("查找最接近此日的返照","Return closest to this date"):tr("对照时刻","Target date and time");
      const holder=el("editor-fields");
      el("separate-record").textContent=s.record.id&&newEntry()?tr("新盘会另存，原档案和日志保持不变。","This creates a separate chart. The original and its notes will be kept."):"";
      el("separate-record").hidden=!el("separate-record").textContent;
      previewMethod();
      holder.className="editor-fields"+(needsOther?"":" single");
      holder.innerHTML=fields("source",source,first,person,false,profiles)+
        (needsOther?fields("second",comparison,other,roles,kind==="relocation",profiles):"");
      holder.querySelectorAll(".editor-block").forEach(block=>bindBlock(block,profiles));
      if(mapHint && kind==="relocation") {
        const destination=holder.querySelector('[data-side="second"]');
        destination.querySelector("h3").insertAdjacentHTML("afterend",`<p class="note">${esc(mapHint)}</p>`);
        destination.querySelector(".coords").open=true;
      }
    }
    if(!settingsOnly) {
      el("method-help").onclick=event=>{
        const target=event.target.closest("[data-use-house]");
        if(!target)return;
        form.elements.house.value=target.dataset.useHouse;
        form.elements.house.dispatchEvent(new Event("change",{bubbles:true}));
        form.elements.house.focus();
      };
      rebuild();
      if(repair) {
        el("form-error").textContent=problem(repairIssue||{code:"zone"});
        form.querySelectorAll(".coords").forEach(details=>details.open=true);
        form.querySelector(".editor-block")?.scrollIntoView({block:"center"});
      }
      function changeKind(e) {
        const wasNew=newEntry();
        source=draft(form.querySelector('[data-side="source"]'));
        drafts.set(basis(kind,style),source);
        const o=form.querySelector('[data-side="second"]');if(o) comparisons.set(role(kind),draft(o));
        const previous=kind;
        style=form.elements.method.value;
        const choices=limitTypes();
        kind=form.elements.type.value;
        if(e.target===form.elements.method) {
          if(!choices[kind])kind=Object.keys(choices)[0];
          form.elements.type.innerHTML=opts(choices,kind);
        }
        const saved=drafts.get(basis(kind,style));
        if(saved)source={...saved};
        else if(medical()||style==="sports"||(kind==="horary"&&kind!==previous))changeBasis();
        else if(!source.date&&["event","horary","election"].includes(kind)) {
          try {source={...source,...P.localInput(Date.now(),source.zone),unknown:false};}
          catch (_) { /* Keep the entered zone visible for correction. */ }
        }
        if(mode2(kind))comparison=otherFor(kind);
        if(!wasNew&&newEntry()) {
          existingTitle=form.elements.title.value;form.elements.title.value=otherTitle;
        } else if(wasNew&&!newEntry()) {
          otherTitle=form.elements.title.value;form.elements.title.value=existingTitle;
        }
        el("form-error").textContent="";rebuild();
      }
      el("chart-type").onchange=changeKind;
      el("analysis-method").onchange=changeKind;
      form.elements.traditional.onchange=previewMethod;
      form.elements.house.addEventListener("change",previewMethod);
    }
    form.onsubmit=event=>{
      event.preventDefault();
      try {
        if(!settingsOnly) {
          source=validate(form.querySelector('[data-side="source"]'));
          comparison=mode2(kind)?validate(form.querySelector('[data-side="second"]'),kind==="relocation"?source:null):{...source};
        }
        const nextSettings=readSettings(form);
        nextSettings.method=style;
        const invalid=Array.from(form.querySelectorAll("[data-orb]")).find(input=>!input.checkValidity());
        if(invalid) {
          for(const d of form.querySelectorAll("details"))if(d.contains(invalid))d.open=true;
          el("form-error").textContent=tr("单项容许度请填 0 至 15 度。","Use an orb from 0 to 15 degrees.");
          invalid.focus();return;
        }
        if(!form.elements.orb.checkValidity()) {
          el("form-error").textContent=tr("容许度倍率须在 0.1 至 3 之间，以 0.1 递增。","Orb multiplier must be 0.1–3 in steps of 0.1."); return;
        }
        const next={...(newEntry()?{notes:"",journal:[]}:s.record),source,second:comparison,type:kind,settings:nextSettings,
          title:settingsOnly?s.record.title:form.elements.title.value.trim()};
        if(medical()&&source.unknown) {el("form-error").textContent=tr("医学占星需要可靠的起盘时刻。","Medical astrology requires a known chart time.");return;}
        app.apply(next,true,medical()||style==="sports"?"horary":"chart");
        app.close();
        afterApply?.(next);
        if(repair&&!newEntry())afterRepair?.();
      } catch(error) { el("form-error").textContent=problem(error); }
    };
  }
  root.AstroEditor={edit,problem,pickHouse};
})(globalThis);
