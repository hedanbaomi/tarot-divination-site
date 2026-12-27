/* Guided comparisons that require more than a single position or aspect. */
(function(root) {
  "use strict";
  const E=root.AstroEngine, V=root.AstroView, B=root.AstroTables, P=root.AstroPlaces, T=root.AstroTradition;
  const {tr,get,el,esc,button,position,house,degrees,date,name}=V;
  const sportTypes={event:["实际开赛盘","Kickoff chart"],horary:["球迷提问盘","Supporter’s question"]};
  const angularHouses=[1,10,7,4];
  const roles={1:"asc",10:"mc",7:"dsc",4:"ic"};
  const book=id=>root.AstroBooks.find(b=>b.id===id);

  // The kickoff exercise checks cusps. The horary case compares actual axes,
  // which may be different from whole-sign or equal-house boundaries.
  function teamFacts(c,kickoff) {
    if(!c.houses||!c.sect)return [];
    const h=c.houses;
    const axes={1:h.asc,10:h.mc,7:E.wrap(h.asc+180),4:E.wrap(h.mc+180)};
    return (kickoff?angularHouses:[1,7]).map(n=>{
      const cusp=h.cusps[n-1], id=T.ruler(Math.floor(cusp/30));
      const b=c.bodies.find(x=>x.id===id),d=T.dignity(id,b.lon,c.sect);
      const nearest=angularHouses.map(k=>{
        const lon=kickoff?h.cusps[k-1]:axes[k];
        return {k,lon,arc:E.delta(b.lon-lon)};
      }).sort((a,b)=>Math.abs(a.arc)-Math.abs(b.arc))[0];
      return {n,cusp,b,d,nearest,side:n===1||n===10?0:1};
    });
  }

  function matchReport(s,note=false) {
    const c=s.report.chart, kickoff=s.record.type==="event", m=s.work.match;
    if(!m.side)return `<p class="notice">${kickoff?
      tr("双方赛前没有明确的强弱之分，先不分配宫位。","Leave the houses unassigned if neither team was favoured."):
      tr("没有支持的一方时，本例的取宫条件不成立。","This case needs a supporter with a clear allegiance.")}</p>`;
    const sides=m.side==="a"?[m.a,m.b]:[m.b,m.a];
    const entries=teamFacts(c,kickoff);
    const team=(teamName,side)=>{
      const rows=entries.filter(row=>row.side===side).map(({n,cusp,b,d,nearest})=>{
        const {k,arc}=nearest;
        const title=house(n)+" · "+position(cusp);
        const detail=name(b.id)+" · "+position(b.lon)+" · "+house(b.house);
        const essentials=d.dignities.concat(d.debilities).map(name).join(" / ")||tr("游走","Peregrine");
        const target=kickoff?house(k):roles[k].toUpperCase();
        const direction=Math.abs(arc)<1/60?tr("相距不足 1′","Within 1′"):
          (arc<0?tr("之前","before"):tr("之后","after"))+" "+degrees(Math.abs(arc));
        const gap=kickoff?Math.abs(arc)<=3?target+" · "+direction:tr("距四个宫头均超过 3°","Over 3° from all four cusps"):
          tr("最近的轴点","Closest angle")+" · "+target+" · "+degrees(Math.abs(arc));
        return note?[title,detail,essentials,gap].join("\n"):`<div><small>${title}</small><p class="gold">${detail}</p>
          <p>${essentials}</p><p>${gap}</p></div>`;
      });
      const heading=teamName+" · "+(side?tr("对方","Opponent"):kickoff?tr("赛前较被看好","Pre-match favourite"):tr("支持方","Supported team"));
      return note?[heading,...rows].join("\n"):`<section class="travel-comparison stack"><h3>${esc(heading)}</h3>${rows.join("")}</section>`;
    };
    const teams=sides.map(team);
    if(note)return [date(c.ms,c.source.zone)+" · "+c.source.zone+" · "+get(V.houses[c.houses.system]),
      ...teams,tr("赛场表现及依据","Performance and evidence")+"　",tr("结果与事后核对","Outcome and review")+"　"].join("\n\n");
    return `<div class="duo">${teams.join("")}</div><p class="note">${kickoff?
      tr("以黄经递增方向分辨宫头前后。临近宫头的联系与尊贵分别记下，交换两队再看哪些观察会改变。","Read before and after in increasing longitude. Separate cusp proximity from dignity, then try swapping the teams."):
      tr("以本质尊贵讨论场上发挥，另记离四轴的角距。先分别写下判断，再查比赛记录与比分。","Keep essential dignity and distance to angles in separate columns. Write both observations before checking the replay and score.")}</p>
      <div class="wrap">${button("work-swap",tr("交换两队复核","Swap teams"),"btn")}
      ${button("work-match-note",tr("写入复盘日志","Log the comparison"),"btn","","book")}</div>`;
  }
  function sports(s) {
    const k=s.record.type, kickoff=k==="event", c=s.report.chart;
    const source=book(kickoff?"horary-03":"horary-01");
    const m=s.work.match||{a:"A",b:"B",side:""};
    const method=kickoff?tr("按实际开赛时间与场地起盘，再用赛前信息分配一、十、七、四宫。","Use the actual time and place of kickoff. Assign houses 1, 10, 7 and 4 using pre-match information."):
      tr("以理解球迷问题的时间和地点起盘。把球迷支持的一队交给一宫，另一队交给七宫。","Use the time and place the supporter’s question was understood. House 1 represents their team, house 7 its opponent.");
    const switches=Object.entries(sportTypes).map(([id,label])=>button("work-match-kind",get(label),id===k?"primary":"btn",id)).join("");
    const heading=`<section class="surface stack"><div class="between"><h2>${tr("赛事复盘","Match study")}</h2>
      ${button("page",tr("查看星盘","View chart"),"subtle","chart","arrow")}</div>
      <div class="wrap">${switches}</div>
      <p>${method}</p>
      <small>${esc(get(source.title))} · ${kickoff?"PDF 92–98":"PDF 7–8"}</small></section>`;
    if(!c.houses||!c.sect)return heading+`<p class="notice">${tr("请先核对比赛或提问的时刻。","Verify the time of the match or question first.")}</p>`;
    const pick=kickoff?tr("赛前较被看好的一方","Pre-match favourite"):tr("支持的一方","Supported team");
    return `<div class="stack">${heading}<section class="surface stack">
      <h3>${date(c.ms,c.source.zone)} · ${esc(c.source.place||c.source.zone)} · ASC ${position(c.houses.asc)} · ${get(V.houses[c.houses.system])}</h3>
      ${kickoff&&c.houses.system!=="P"?`<p class="notice">${tr("书例采用普拉西德制，当前宫头可能不同。","The cited example uses Placidus. These cusps may differ.")}</p>`:""}
      <form id="match-form" class="form-grid">
      <label>${tr("甲队","Team A")}<input name="a" maxlength="55" required value="${esc(m.a)}"></label>
      <label>${tr("乙队","Team B")}<input name="b" maxlength="55" required value="${esc(m.b)}"></label>
      <label>${pick}<select name="side">${V.opts({"":kickoff?["势均力敌","Evenly matched"]:["中立","Neutral"],a:["甲队","Team A"],b:["乙队","Team B"]},m.side)}</select></label>
      <div class="actions"><button type="submit" class="primary">${tr("核对宫主","Compare rulers")}</button></div>
      </form>
      <div class="stack" id="match-result" aria-live="polite">${s.work.match?matchReport(s):""}</div>
      </section></div>`;
  }

  function intervalRows(s,lo,hi) {
    const settings=s.record.settings;
    const ids=E.majors.slice(0,settings.traditional?7:10);
    const events=root.AstroEvents.skyEvents(lo,hi+1,settings).filter(a=>a.type==="ingress"&&a.ms>lo&&a.ms<=hi);
    return ids.map(id=>({id,first:E.longitude(id,lo,settings),last:E.longitude(id,hi,settings),
      entries:events.filter(a=>a.id===id)}));
  }
  function windowReport(s,note=false) {
    const m=s.work.range, z=s.report.base.source.zone;
    const rows=m.rows, changed=rows.filter(r=>r.entries.length).map(r=>name(r.id));
    const title=date(m.lo,z)+" — "+date(m.hi,z)+" · "+z;
    const subtitle=changed.length?tr("期间换座","Ingresses")+" · "+changed.join(" / "):
      tr("所列星体在这段时间内没有换座。","None of the listed bodies changes sign in this interval.");
    const switches=r=>r.entries.map(a=>date(a.ms,z)+" → "+V.sign(a.sign*30)).join("\n")||"—";
    if(note)return [title,subtitle,...rows.map(r=>[name(r.id),position(r.first),position(r.last),switches(r)].join(" · "))].join("\n");
    return `<p class="gold">${subtitle}</p><small>${title}</small>${B.table(
      [tr("星体","Body"),tr("起点","From"),tr("终点","Until"),tr("期间换座","Sign changes")],
      rows.map(r=>`<tr><td>${B.mark(r.id)}</td><td>${position(r.first)}</td><td>${position(r.last)}</td>
        <td class="pre">${esc(switches(r))}</td></tr>`))}
      <div>${button("work-range-note",tr("保存范围观察","Log this interval"),"btn","","book")}</div>`;
  }
  function uncertain(s) {
    const src=s.record.source, r=s.work.range, pet=s.record.settings.method==="pet";
    const ref=book(pet?"modern-05":"classical-02");
    const fields=([["lo","00:00",tr("最早可能时刻","Earliest time")],["hi","23:59",tr("最晚可能时刻","Latest time")]]).map(([k,t,label])=>{
      const v=r?.[k]!=null?P.local(r[k],src.zone):{date:src.date,time:t};
      return `<label>${label}<input required type="datetime-local" step="1" name="${k}" value="${v.date}T${v.time}"></label>`;
    });
    return `<section class="surface stack"><h2>${tr("出生时间范围","Birth time window")}</h2>
      <small>${esc(get(ref.title))} · ${esc(ref.steps[0].ref)}</small>
      <p>${tr("出生时间不确定时，输入可能的范围，比较星位并找出期间每一次换座。范围内不推断宫位或上升，也不据此反推出生时刻。","Compare positions and every sign change across a possible birth interval. The exercise leaves houses and angles open and does not infer a birth time.")}</p>
      <form id="range-form" class="stack"><div class="form-grid">${fields.join("")}</div>
        <div class="between"><small>${esc(src.place)} · ${esc(src.zone)} · ${tr("最长 31 天，遇到重复时刻按第一次计算。","Up to 31 days. Repeated local times use the first occurrence.")}</small>
          <button type="submit" class="primary">${tr("比较范围","Compare window")}</button></div>
        <div class="error" role="alert"></div></form>
      <div id="range-result" class="stack" aria-live="polite">${r?windowReport(s):""}</div></section>`;
  }

  function bind(s,app) {
    const match=el("match-form");
    if(match) {
      match.oninput=()=>el("match-result").replaceChildren();
      match.onsubmit=event=>{
        event.preventDefault();
        const f=match.elements;
        const a=f.a.value.trim(), b=f.b.value.trim();
        if(!a||!b||a===b)return app.toast(tr("请给两队填写不同的称呼。","Use two different team names."));
        s.work.match={a,b,side:f.side.value};
        el("match-result").innerHTML=matchReport(s);
      };
    }
    const range=el("range-form");
    if(range) {
      const error=range.querySelector(".error");
      range.oninput=()=>{el("range-result").replaceChildren();error.textContent="";};
      range.onsubmit=event=>{
        event.preventDefault();error.textContent="";
        try {
          const [lo,hi]=["lo","hi"].map(k=>{
            const [date,time]=range.elements[k].value.split("T");
            return P.resolve({date,time,zone:s.record.source.zone}).ms;
          });
          if(hi<=lo||hi-lo>31*E.DAY){
            error.textContent=tr("终点应晚于起点，间隔不超过 31 天。","Choose a positive interval of at most 31 days.");return;
          }
          s.work.range={lo,hi,rows:intervalRows(s,lo,hi)};
          el("range-result").innerHTML=windowReport(s);
        } catch(e) {error.textContent=AstroEditor.problem(e);}
      };
    }
  }
  function act(action,v,s,app) {
    switch(action) {
      case "work-match-kind":return app.edit({method:"sports",type:v});
      case "work-match-note":return app.saveSheet(get(sportTypes[s.record.type]),matchReport(s,true),
        {lesson:s.record.type==="event"?"horary-03":"horary-01"});
      case "work-swap":{
        const m=s.work.match;
        m.side=m.side==="a"?"b":"a";
        el("match-form").elements.side.value=m.side;
        el("match-result").innerHTML=matchReport(s);return;
      }
      case "work-range-note":return app.saveSheet(tr("出生时间范围","Birth time window"),windowReport(s,true),
        {lesson:s.record.settings.method==="pet"?"modern-05-0":"classical-02-0"});
    }
  }
  root.AstroWorkbooks={sportTypes,sports,uncertain,intervalRows,teamFacts,bind,act};
})(globalThis);
