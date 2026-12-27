(function(root) {
  "use strict";
  const V=AstroView,E=AstroEngine,P=AstroPlaces,F=AstroEvents,B=AstroTables;
  const {el,tr,esc,get,option,button,ib,icon,date,name,sign,position,glyph}=V;
  const quarters=[["新月","New moon"],["上弦","First quarter"],["满月","Full moon"],["下弦","Last quarter"]];
  const modes={month:["天象月历","Calendar"],list:["事件","Events"],transit:["行运搜索","Transit search"],hours:["行星时","Planetary hours"],ephemeris:["星历表","Ephemeris"]};
  const angles=[0,60,90,120,180];
  const kind={total:["全食","Total"],partial:["偏食","Partial"],penumbral:["半影食","Penumbral"],annular:["环食","Annular"]};
  const titles={solarEclipse:["日食","Solar eclipse"],lunarEclipse:["月食","Lunar eclipse"],phase:["月相","Phases"],ingress:["换座","Ingresses"],station:["留与逆行","Stations"]};
  const utcDate=ms=>new Date(ms).toISOString().slice(0,10);
  function format(a) {
    switch(a.type) {
      case "solarEclipse": case "lunarEclipse":return get(titles[a.type])+" · "+(kind[a.kind]?get(kind[a.kind]):a.kind);
      case "phase":return get(quarters[a.quarter]);
      case "ingress":return name(a.id)+(a.retro?" Rx":"")+" → "+sign(a.sign*30);
      case "station":return name(a.id)+" · "+(a.retro?tr("开始逆行","Stations retrograde"):tr("恢复顺行","Stations direct"));
      case "contact":return name(a.id)+" · "+get(V.aspects[a.angle])+" · "+(a.other==="degree"?position(a.target):name(a.other));
    }
  }
  function eventList(rows,zone) {
    if(!rows.length) return `<p class="note">${tr("此范围内没有符合条件的天象。","No matching events in this interval.")}</p>`;
    return `<div class="event-list">${rows.map(a=>`<button class="item-row" data-act="event-at" data-value="${Math.round(a.ms)}">
      <span class="row">${a.id?glyph(a.id,19):a.type==="phase"?B.moonIcon(a.quarter*90,22):icon("sun",20)}${format(a)}</span>
      <small>${date(a.ms,zone,true)} ${icon("arrow",14)}</small></button>`).join("")}</div>`;
  }
  function daySky(dateKey,zone) {
    try {return P.resolve({date:dateKey,time:"12:00",zone}).ms;}
    catch(_) {return null;}
  }

  function monthly(s,m) {
    const weekday=tr(["一","二","三","四","五","六","日"],["Mo","Tu","We","Th","Fr","Sa","Su"]);
    const first=(new Date(m.dates[0]+"T12:00Z").getUTCDay()+6)%7;
    const zone=m.zone;
    const parts=weekday.map(d=>`<b>${d}</b>`).join("")+"<span></span>".repeat(first);
    const cells=m.dates.map(d=>{
      const ms=daySky(d,zone), rows=m.events.filter(a=>P.local(a.ms,zone).date===d);
      if(ms==null) return "<span>—</span>";
      const phase=Astronomy.MoonPhase(new Date(ms));
      const title=d+" · "+rows.map(format).join(" / ");
      const item=rows.find(r=>r.type!=="ingress"||r.id!=="moon")||rows[0];
      return `<button class="cal-day ${d===m.date?"selected":""}" data-act="day" data-value="${d}" aria-label="${esc(title)}" aria-pressed="${d===m.date}">
        <span class="between"><b>${+d.slice(8)}</b>${B.moonIcon(phase,20)}</span>
        ${item?`<span class="cal-event ${item.type}">${format(item)}</span><i class="cal-dot ${item.type}"></i>`:""}</button>`;
    }).join("");
    const ms=daySky(m.date,zone);
    if(ms==null)return '<div class="notice">'+tr("这一天在当地不存在。","This date was skipped locally.")+'</div>';
    const moon=F.moon(ms);
    const lunar=E.longitude("moon",ms,s.record.settings);
    const events=m.events.filter(e=>P.local(e.ms,zone).date===m.date);
    return `<div class="cal-month"><div class="month-grid">${parts}${cells}</div>
      <div class="day-card stack"><div class="between"><h2>${m.date}</h2>${B.moonIcon(moon.angle,50)}</div>
        <div><h3>${position(lunar)}</h3><p class="note">${tr("月亮 · 当地正午","Moon at local noon")} · ${Math.round(moon.fraction*100)}% ${tr("亮面","lit")}</p></div>
        <div><small>${tr("下一月相","Next phase")}</small><p>${get(quarters[moon.quarter])} · ${date(moon.next,zone,true)}</p></div>
        ${eventList(events,zone)}
        <div class="wrap">${button("event-at",tr("查看正午行运","Noon transits"),"btn",ms,"arrow")}
          ${button("cal-mode",tr("行星时","Hours"),"btn","hours","clock")}</div>
        <small>${tr("点击天象查看该时刻的行运。日月食采用全球食甚时刻，不代表当地可见。","Select an event for its transits. Eclipse times are global maxima, not local visibility.")}</small>
      </div></div>`;
  }
  function hours(m) {
    const midday=daySky(m.date,m.zone);
    const data=midday==null?null:F.hours(midday,m.source);
    if(!data)return '<p class="notice">'+tr("当日没有完整的日出和日落，无法划分行星时。","No complete sunrise-to-sunrise interval is available.")+'</p>';
    const rows = list=>B.table([tr("时序","Hour"),tr("主星","Ruler"),tr("起始","Start"),tr("结束","End")],
      list.map((r,i)=>`<tr data-act="event-at" data-value="${Math.round(r.start)}" class="${Date.now()>=r.start&&Date.now()<r.end?"hot":""}">
        <td>${i+1}</td><td><button>${B.mark(r.id)}</button></td><td>${date(r.start,m.zone,true)}</td><td>${date(r.end,m.zone,true)}</td></tr>`));
    return `<div class="stack"><div class="between"><h2>${m.date} · ${name(data.ruler)} ${tr("日","day")}</h2>
      <div class="row">${button("date-shift",tr("前一天","Previous"),"btn",-1)}${button("date-shift",tr("后一天","Next"),"btn",1)}</div></div>
      <p class="note">${tr("从日出到日落、日落到次日日出各分十二等份，依迦勒底次序轮值。","Day and night are each divided into twelve unequal hours, ruled in Chaldean order.")}</p>
      <div class="duo"><div><h3>${tr("昼时","Daylight")}</h3>${rows(data.rows.slice(0,12))}</div><div><h3>${tr("夜时","Night")}</h3>${rows(data.rows.slice(12))}</div></div></div>`;
  }
  function search(s,m) {
    const ids=E.majors.concat("node","chiron","ceres","pallas","juno","vesta");
    const targets=s.report.base.bodies.concat(E.angles(s.report.base.houses));
    const idsOpts=(a,k)=>a.map(id=>option(id,name(id),k)).join("");
    return `<form id="contact-form" class="form-grid">
      <label>${tr("行运星体","Moving body")}<select name="body">${idsOpts(ids,m.body||"mars")}</select></label>
      <label>${tr("本命目标","Natal target")}<select name="target">
        ${option("all",tr("全部本命点","All natal points"),m.target)}${option("degree",tr("指定黄经","Fixed longitude"),m.target)}
        ${idsOpts(targets.map(p=>p.id),m.target)}</select></label>
      <label id="degree-field" hidden>${tr("黄经 0–360°","Longitude 0–360°")}<input type="number" step="any" name="degree" min="0" max="360" value="${m.degree||0}"></label>
      <label>${tr("相位","Aspect")}<select name="angle">${option("all",tr("五种主要相位","Five major aspects"),m.angle)}
      ${Object.keys(V.aspects).map(k=>option(k,get(V.aspects[k])+" "+k+"°",m.angle)).join("")}</select></label>
      <label>${tr("从当前月首起算","From the first of this month")}<select name="span">
        ${[1,3,6,12].map(v=>option(v,tr(v+" 个月",v+" month"+(v>1?"s":"")),m.span)).join("")}</select></label>
      <div class="wrap span"><button class="primary" type="submit">${tr("查找精确成相","Find exact contacts")}</button>
        <small>${tr("如要查找回归，请选择同一颗星和合相。","Select a conjunction to the same planet for returns.")}</small></div>
      </form><div id="contact-list">${m.results?eventList(m.results,m.zone):""}</div>`;
  }
  function ephemeris(s,m) {
    const bodies=E.majors.slice(0,s.record.settings.traditional?7:10).concat("node","chiron");
    const dates=m.dates.map(d=>daySky(d,m.zone)).filter(ms=>ms!=null);
    return `<h2>${tr("每日正午星历","Daily positions at local noon")}</h2><div class="table-wrap ephemeris">
      <table class="astro-table"><thead><tr><th>${tr("日期","Day")}</th>${bodies.map(id=>"<th>"+name(id)+"</th>").join("")}</tr></thead><tbody>
      ${dates.map(ms=>`<tr><td><button class="gold" data-act="event-at" data-value="${ms}">${date(ms,m.zone,true).slice(0,5)}</button></td>
        ${bodies.map(id=>{
          const a=E.longitude(id,ms,s.record.settings);
          if(!Number.isFinite(a))return "<td>—</td>";
          const retro=E.delta(E.longitude(id,ms+1800000,s.record.settings)-a)<0;
          return `<td title="${position(a)}" class="${retro?"caution":""}">${V.signGlyph(a,14)} ${V.degrees(a%30)}</td>`;
        }).join("")}</tr>`).join("")}</tbody></table></div>
      <p class="note">${tr("红色度数表示逆行。点击日期查看该日行运。","Red degrees indicate retrograde motion. Choose a date to see its transits.")}</p>`;
  }

  function prepare(s,app) {
    const m=s.cal;
    if(!m.mode)m.mode="month";
    if(!m.date) {
      m.source=app.timeSource();m.zone=m.source.zone;
      m.date=P.local(Date.now(),m.zone).date;
      if(s.record.type==="event"||s.record.type==="election"||s.record.type==="transit")m.date=m.source.date;
    }
    const month=m.date.slice(0,7);
    if(m.month!==month) {
      const range=F.monthRange(month,m.zone);
      Object.assign(m,range,{month,events:F.skyEvents(range.start,range.end,s.record.settings),results:null});
    }
    return m;
  }
  function visible(m) {
    if(m.mode==="transit")return m.results||[];
    return m.filter?m.events.filter(a=>a.type===m.filter):m.events;
  }
  function render(s,app) {
    const m=prepare(s,app);
    const main=m.mode==="month"?monthly(s,m):m.mode==="hours"?hours(m):m.mode==="transit"?search(s,m):
      m.mode==="ephemeris"?ephemeris(s,m):
      `<div class="row"><select id="calendar-filter" aria-label="${tr("筛选事件","Event filter")}">${option("",tr("全部天象","All events"),m.filter)}${V.opts(titles,m.filter)}</select>
      <small>${tr("日月食为全球食甚时刻。","Eclipses use global maxima.")}</small></div>${eventList(visible(m),m.zone)}`;
    return `<div class="surface stack"><div class="between">
      <div class="row">${ib("month-shift",tr("上月","Previous month"),"left",-1)}
        <input aria-label="${tr("月份","Month")}" type="month" id="cal-month" min="1000-01" max="2500-12" value="${m.month}">
        ${ib("month-shift",tr("下月","Next month"),"right",1)}${button("cal-today",tr("今天","Today"),"subtle")}</div>
      <div class="wrap"><small>${esc(m.source.place)} · ${esc(m.zone)}</small>
       ${!root.androidHistoryExport && ["list","transit","month"].includes(m.mode)?button("ics",tr("导出日历","iCal"),"btn","","export"):""}</div>
      </div>${B.head(modes,m.mode,"cal-mode")}${main}${m.mode==="transit"?root.AstroContext.tool(s,"calendar"):""}</div>`;
  }

  function bind(s,app) {
    const m=s.cal;
    el("cal-month").onchange=e=>{
      const field=e.target;
      if(!field.value||!field.reportValidity())return;
      m.date=field.value+"-01";app.render();
    };
    if(el("calendar-filter"))el("calendar-filter").onchange=e=>{m.filter=e.target.value;app.render();};
    const form=el("contact-form");
    if(!form)return;
    const f=form.elements;
    const sync=()=>{el("degree-field").hidden=f.target.value!=="degree";};
    f.target.onchange=sync;sync();
    form.onsubmit=e=>{
      e.preventDefault();
      for(const k of ["body","target","angle","span","degree"])m[k]=f[k].value;
      const endDate=new Date(m.month+"-01T00:00Z");
      endDate.setUTCMonth(endDate.getUTCMonth()+Number(m.span));
      if(+endDate>Date.UTC(2501,0,1)) {el("contact-list").textContent=tr("请缩小日期范围。","Shorten the date range.");return;}
      const end=F.civilStart(utcDate(+endDate),m.zone);
      const targets=m.target==="degree"?[{id:"degree",lon:+m.degree}]:
        s.report.base.bodies.concat(E.angles(s.report.base.houses)).filter(b=>m.target==="all"||m.target===b.id);
      try {
        m.results=F.contacts(m.body,targets,m.start,end,m.angle==="all"?angles:[+m.angle],s.record.settings).map(e=>({...e,target:+m.degree}));
      } catch (error) {
        if(error.message!=="unavailable-ephemeris")throw error;
        m.results=null;
        el("contact-list").textContent=tr("这段日期超出了该星体的星历范围。请改用 1601 至 2498 年之间的时段。","The ephemeris for this body does not span these dates. Choose a range in 1601–2498.");
        return;
      }
      el("contact-list").innerHTML=eventList(m.results,m.zone);
    };
  }
  function exportIcs(m,app) {
    const events=visible(m);
    if(!events.length)return app.toast(tr("请先选择或搜索事件。","Select or find events first."));
    const iso=ms=>new Date(ms).toISOString().replace(/[-:]|\.\d+/g,"");
    const stamp=iso(Date.now());
    const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Quareia//Astrolabe//EN","CALSCALE:GREGORIAN"];
    for (const a of events) {
      const label=format(a).replace(/([\\;,])/g,"\\$1");
      lines.push("BEGIN:VEVENT","UID:"+[Math.round(a.ms),a.type,a.id||"",a.other||"",a.angle||0].join("-")+"@quareia.local",
        "DTSTAMP:"+stamp,"DTSTART:"+iso(a.ms),"DTEND:"+iso(a.ms+60000),"SUMMARY:"+label,"END:VEVENT");
    }
    app.download(lines.concat("END:VCALENDAR","").join("\r\n"),"Astrolabe-"+m.month+".ics","text/calendar;charset=utf-8");
  }
  async function act(action,v,s,app) {
    const m=s.cal;
    switch(action) {
      case "day":m.date=v;break;
      case "cal-today":m.date=P.local(Date.now(),m.zone).date;break;
      case "cal-mode":m.mode=v;break;
      case "date-shift":case "month-shift": {
        const d=new Date(m.date+"T00:00Z");
        if(action==="month-shift"){d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+(+v));}
        else d.setUTCDate(d.getUTCDate()+(+v));
        if(d.getUTCFullYear()<1000||d.getUTCFullYear()>2500)return;
        m.date=utcDate(+d);break;
      }
      case "event-at":if(await app.canReplace()) app.observe(+v,"transit",m.source);return;
      case "ics":return exportIcs(m,app);
      default:return;
    }
    app.render();
  }
  root.AstroCalendar={render,bind,act,format};
})(globalThis);
