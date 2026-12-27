/* Apply reading methods to the active chart. Only the Study library plays
   through worked examples. Neither book selection nor reading text is stored. */
(function(root) {
  "use strict";
  const V=root.AstroView,E=root.AstroEngine,T=root.AstroTradition,M=root.AstroMeaning,G=root.AstroGuide;
  const {tr,get,en,esc,name,house,sign,position,degrees,date}=V;
  const classics=E.majors.slice(0,7);
  const index=body=>Math.floor(E.wrap(body.lon)/30);
  const bodyOf=(c,id)=>c.bodies.find(p=>p.id===id);
  const lord=(c,n)=>c.houses&&bodyOf(c,T.ruler(Math.floor(c.houses.cusps[n-1]/30)));
  const dispositor=(c,b)=>bodyOf(c,T.ruler(index(b)));
  const topic=n=>M.houseTopic(n,en());
  const what=p=>M.vocabulary(p,en());
  const describe=p=>name(p.id)+" · "+position(p.lon)+(p.house?" · "+house(p.house):"");
  const join=xs=>xs.filter(Boolean).join(tr("、",", "));
  const kind=n=>get([["始宫（角宫）","angular"],["续宫","succedent"],["果宫","cadent"]][(n-1)%3]);
  const lit=ax=>V.get(V.aspects[ax.angle]);
  const visible=(c,id)=>bodyOf(c,id)||(Number.isFinite(c.houses?.[id])?{id,lon:c.houses[id]}:null);
  const books=new Map(root.AstroBooks.map(b=>[b.id,b]));
  const course={
    "m1-old":["Quareia 学徒 M1 L8（旧版）","Quareia Apprentice M1 L8 (original)"],
    "m1-new":["Quareia 学徒 M1 L8（新编版）","Quareia Apprentice M1 L8 (revised)"]
  };
  // Page numbers refer to the local PDF sequence, not the printed folio.
  function ref(id,pages) {
    const book=books.get(id);
    return {id,title:get(book?.title||course[id]),pages:typeof pages==="number"?book.steps[pages].ref:pages};
  }
  function references(refs,print=false,label=tr("方法出处","Sources")) {
    if(!refs.length)return "";
    const entries=refs.map(r=>`<li data-source="${esc(r.id)}">${esc(r.title)} <span>${esc(r.pages)}</span></li>`).join("");
    return print?`<ul class="source-list">${entries}</ul>`:
      `<details class="method-sources"><summary>${esc(label)}</summary><ul class="source-list">${entries}</ul></details>`;
  }
  function preview(record) {
    const mode=G.method(record),type=record.type;
    const horary=type==="horary"&&["horary","sports","medical","ancient"].includes(mode);
    const pair=type==="synastry";
    const timing=["transit","solar","lunar","progression","arc"].includes(type);
    const descriptions={
      sky:[tr("按所选时刻显示日月、月相与行星运动。","Show the lights, lunar phase and planetary motion for the chosen moment."),ref("classical-02","PDF 362–363"),ref("classical-01","PDF 54–55")],
      classical:[tr("合读《占星学》上下册，串联宫主、落座、落宫和相位。","Both volumes of Astrology connect rulership, sign, house and aspect."),
        ref("classical-03","PDF 70–72, 120–121, 150–157"),ref("classical-04","PDF 11–14, 32–85, 87–94"),ref("classical-01","PDF 54–56")],
      ancient:[tr("比较整星座关系、实际角距和福点落宫。","Compare whole-sign relationships, actual separation and Fortune."),
        ref("ancient-06",0),ref("ancient-02","PDF 119, 148–153")],
      modern:pair?[tr("比较双方落宫，复核最紧密的盘间相位。","Compare the two house overlays and closest contacts."),ref("modern-06","PDF 64, 102–104"),ref("modern-01","PDF 45, 79")]:
        timing?[tr("区分本命落点与外盘触发，核对容许度。","Distinguish natal points from outer contacts and check their orbs."),ref("modern-03","PDF 74, 82"),ref("modern-06",1)]:
        type==="draconic"?[tr("沿交点轴观察熟悉的反应和新的选择。","Trace habits and choices along the nodal axis."),ref("modern-04","PDF 77–83")]:
        [tr("对照日月、上升和宫主所在的生活领域。","Relate the lights and Ascendant to the houses of their rulers."),ref("modern-02","PDF 261–264"),ref("modern-01","PDF 45, 79, 96")],
      quareia:[tr("结合 M1 L8 两版，先看分布，再定位行星与落宫。","Use both editions of M1 L8 to read distribution, orientation and placements."),
        ref("m1-old","PDF 19–26, 29–33"),ref("m1-new","8.6–8.8 · PDF 8–11")],
      horary:[tr("按所问事项取宫，再看征象星和月亮的下一次接触。","Identify the subject ruler and the Moon’s next contact."),
        ref("horary-04","PDF 117–124"),ref("ancient-05","PDF 98–100")],
      election:[tr("对比候选时刻的上升、事项宫主与月亮换座。","Compare the Ascendant, topic ruler and lunar ingress at candidate times."),
        ref("horary-06","PDF 388–389")],
      sports:type==="event"?[tr("按实际开赛时刻核对四个角宫及其宫主。","Check the four angular cusps and rulers at kickoff."),ref("horary-03","PDF 92–98")]:
        [tr("按球迷提问的时刻比较一宫与七宫。","Compare houses 1 and 7 at the time of the supporter’s question."),ref("horary-01","PDF 7–8")],
      medical:[get(root.AstroMedical.slots[type]||V.types[type]),ref("medical-01",type==="event"?3:type==="natal"?4:0)],
      pet:[tr("核对出生时间范围，再看月亮和上升的稳定性。","Check how the Moon and Ascendant vary across the birth window."),ref("modern-05","PDF 10, 122, 144")]
    };
    const [text,...sources]=descriptions[mode];
    if(horary)sources.push(ref("horary-02","PDF 39"));
    const suggest=horary&&record.settings.house!=="R"?
      `<button type="button" class="subtle" data-use-house="R">${tr("卜卦常用芮氏制 · 改用 R","Use Regiomontanus (R) for horary")}</button>`:"";
    return `<div class="method-preview"><span>${esc(text)}</span>${suggest}${references(sources)}</div>`;
  }

  function focus(c,options) {
    const {id,n,aspect}=options;
    if(n)return lord(c,n);
    if(id)return visible(c,id);
    if(aspect)return visible(c,aspect.a);
    return lord(c,1)||bodyOf(c,"sun");
  }
  function nearest(c,p,allowed=E.majors) {
    return c.aspects.find(a=>(a.a===p.id&&allowed.includes(a.b))||(a.b===p.id&&allowed.includes(a.a)));
  }
  function phase(a,c) {
    if(!a||c.source.unknown||c.derived)return "";
    if(a.orb<1e-5)return tr("精确成相","exact");
    return a.applying==null?"":a.applying?tr("入相","applying"):tr("离相","separating");
  }
  function contact(a,c) {
    return [name(a.a)+" "+lit(a)+" "+name(a.b),tr("偏差 ","orb ")+degrees(a.orb),phase(a,c)].filter(Boolean).join(" · ");
  }
  function chain(c,p) {
    const ids=[p.id];
    for(let b=dispositor(c,p);b;b=dispositor(c,b)) {
      const seen=ids.indexOf(b.id);
      if(ids.at(-1)===b.id)return ids.map(name).join(" → ")+tr("（自守）"," (in domicile)");
      ids.push(b.id);
      if(seen>=0)return ids.map(name).join(" → ")+tr("（循环）"," (loop)");
    }
    return ids.map(name).join(" → ");
  }
  function route(c,p,n) {
    const ruled=c.houses?.cusps.flatMap((lon,i)=>T.ruler(Math.floor(lon/30))===p.id?[i+1]:[])||[];
    if(n)ruled.splice(0,ruled.length,n);
    if(!p.house)return "";
    const home=house(p.house),dest=topic(p.house);
    if(!ruled.length)return tr(`${name(p.id)}落在${home}（${dest}），属于${kind(p.house)}。`,
      `${name(p.id)} is in ${home} (${dest}), a${kind(p.house)==="angular"?"n":""} ${kind(p.house)} house.`);
    const from=join(ruled.map(house)),subjects=join(ruled.map(topic));
    if(ruled.length===1&&ruled[0]===p.house)
      return tr(`${name(p.id)}守护${home}又落在本宫，${dest}是这条线索的起点和落点。`,
        `${name(p.id)} rules and occupies ${home}. Both point to ${dest}.`);
    return tr(`${name(p.id)}守护${from}，落在${home}。可从“${dest}”观察“${subjects}”怎样展开。`,
      `${name(p.id)} rules ${from} and sits in ${home}. Look for ways ${subjects} arise through ${dest}.`);
  }

  function classical(c,p,o) {
    const a=o.aspect||nearest(c,p,classics);
    const h=p.house;
    const info=what(p);
    const lines=[route(c,p,o.n)];
    const refs=[];
    const state=[sign(p.lon),info.element,h&&kind(h)];
    if(!c.derived&&c.sect&&classics.includes(p.id)) {
      const d=T.dignity(p.id,p.lon,c.sect);
      state.push(c.sect==="day"?tr("昼盘","day chart"):tr("夜盘","night chart"));
      state.push(join([...d.dignities,...d.debilities].map(name))||tr("游走","peregrine"));
    }
    if(!c.derived&&Number.isFinite(p.speed))state.push(p.speed<0?tr("逆行","retrograde"):tr("顺行","direct"));
    lines.push([name(p.id),...state].filter(Boolean).join(" · "));
    if(a) {
      const other=visible(c,a.a===p.id?a.b:a.a);
      lines.push(contact(a,c)+(other?.house?tr(`。沿${name(other.id)}再看${house(other.house)}的${topic(other.house)}。`,
        `. Follow ${name(other.id)} to ${house(other.house)} for ${topic(other.house)}.`):""));
    }
    lines.push(tr("定位星","Dispositors")+" · "+chain(c,p));
    const lower=[tr("第八章","Ch. 8")];
    if(h)lower.push("PDF "+(73+h));
    if(a)lower.push("PDF 94");
    if(o.id||o.aspect) {
      const {anti,contra}=E.antiscia(p.lon,c.offset);
      const b=a&&visible(c,a.a===p.id?a.b:a.a);
      const midpoint=o.aspect&&b?tr("短弧中点 ","Midpoint ")+position(E.midpoint(p.lon,b.lon))+" · ":"";
      lines.push(midpoint+name(p.id)+tr("映点 "," antiscion ")+position(anti)+" · "+tr("反映点 ","contra-antiscion ")+position(contra));
      lower.push("PDF 11–14");
    }
    refs.push(ref("classical-03",h?"PDF 120–121, 150–157":"PDF 157"),ref("classical-04",lower.join(" · ")));
    if(!c.derived&&Number.isFinite(p.speed))refs.push(ref("classical-01","PDF 54–55"));
    return {lines,refs};
  }

  function angles(c,a) {
    const x=visible(c,a.a),y=visible(c,a.b);
    if(!x||!y)return "";
    const delta=Math.abs(E.delta(x.lon-y.lon)),d=Math.abs(index(x)-index(y));
    const gap=Math.min(d,12-d);
    const rel=[tr("同座","same sign"),tr("不照见","aversion"),tr("六合","sextile"),
      tr("刑","square"),tr("拱","trine"),tr("不照见","aversion"),tr("对冲","opposition")][gap];
    return tr(`${name(x.id)}与${name(y.id)}按星座看为${rel}，按度数相距 ${degrees(delta)}。`,
      `${name(x.id)} and ${name(y.id)} by whole sign — ${rel}. Their separation is ${degrees(delta)}.`);
  }
  function ancient(c,p,o) {
    const a=o.aspect||nearest(c,p,classics)||{a:p.id,b:p.id==="sun"?"moon":"sun"};
    const lines=[angles(c,a)];
    const refs=[ref("ancient-06",tr("第一书 13、16、24 章","Book I, chapters 13, 16, 24"))];
    if(p.house) {
      const whole=(index(p)-Math.floor(c.houses.asc/30)+12)%12+1;
      lines.unshift(tr(`从上升星座起算，${name(p.id)}在${house(whole)}。按${get(V.houses[c.houses.system])}分宫，落在${house(p.house)}。`,
        `Counting signs from the rising sign places ${name(p.id)} in ${house(whole)}. ${get(V.houses[c.houses.system])} places it in ${house(p.house)}.`));
      refs.push(ref("classical-03","PDF 70–72"));
    }
    if(c.houses&&c.sect&&!c.derived) {
      const {fortune,spirit}=T.lots(c);
      lines.push(tr(`福点在${position(fortune.lon)}（${house(fortune.house)}），福点主为${name(fortune.ruler)}。精神点在${position(spirit.lon)}（${house(spirit.house)}）。`,
        `Fortune falls at ${position(fortune.lon)} (${house(fortune.house)}), ruled by ${name(fortune.ruler)}. Spirit falls at ${position(spirit.lon)} (${house(spirit.house)}).`));
      refs.push(ref("ancient-02","PDF 119, 148–151"));
    }
    return {lines,refs};
  }
  function orbCheck(a) {
    return tr(`${name(a.a)}与${name(a.b)}的${lit(a)}偏差 ${degrees(a.orb)}。若把容许度收至 2°，这组相位${a.orb<=2?"仍在范围内":"会被筛掉"}。`,
      `${name(a.a)} and ${name(a.b)} form a ${lit(a).toLowerCase()} with an orb of ${degrees(a.orb)}. A 2° limit would ${a.orb<=2?"retain":"exclude"} this contact.`);
  }
  function modern(s,c,p,o) {
    const lines=[],refs=[],a=o.aspect||nearest(c,p);
    const sun=bodyOf(c,"sun"),moon=bodyOf(c,"moon");
    if(o.n) {
      lines.push(route(c,p,o.n));
      refs.push(ref("modern-01","PDF 45, 79, 96"));
    } else if(o.aspect) {
      const other=visible(c,a.b);
      if(p.house&&other?.house)
        lines.push(tr(`把${topic(p.house)}与${topic(other.house)}放在同一件事里，分别从${name(p.id)}和${name(other.id)}看，注意力会移到哪里？`,
          `Consider ${topic(p.house)} alongside ${topic(other.house)}. What shifts when you take the perspective of ${name(p.id)} and then ${name(other.id)}?`));
    } else if(s.record.type==="draconic") {
      const node=bodyOf(c,"southNode"),target=dispositor(c,node);
      lines.push(tr(`龙首盘以北交点为零度。沿南交点所在的${sign(node.lon)}，找到守护星${describe(target)}，观察你最熟悉的应对方式。`,
        `The North Node sets zero in this chart. Trace the South Node in ${sign(node.lon)} to its ruler, ${describe(target)}, to explore a familiar response.`));
      refs.push(ref("modern-04","PDF 77–83"));
    } else if(!o.id&&!c.derived&&s.record.type==="relocation") {
      const old=bodyOf(s.report.base,p.id);
      if(old?.house&&p.house)lines.push(tr(`${name(p.id)}的星座不变。原居地为${house(old.house)}，迁移后为${house(p.house)}，可比较两地的${topic(p.house)}。`,
        `${name(p.id)} keeps the same sign. Compare ${house(old.house)} at birth with ${house(p.house)} after relocation, especially ${topic(p.house)}.`));
      refs.push(ref("modern-01","PDF 45, 79"));
    } else if(!o.id) {
      const asc=c.houses?what({id:"asc",lon:c.houses.asc}):null;
      lines.push(tr(`太阳在${sign(sun.lon)}，表达自己时倾向于${what(sun).action}。月亮在${sign(moon.lon)}，要找回安稳感，往往需要${what(moon).action}。`,
        `With the Sun in ${sign(sun.lon)}, you may ${what(sun).action} to express yourself. With the Moon in ${sign(moon.lon)}, try to ${what(moon).action} to feel settled.`));
      if(asc)lines.push(tr(`上升${sign(c.houses.asc)}。初到陌生场合，别人先看到的可能是你怎样${asc.action}。`,
        `${sign(c.houses.asc)} rises. At a first meeting, people may notice how you ${asc.action}.`));
      refs.push(ref("modern-02","PDF 261–264"));
    }
    if(o.id||!lines.length) {
      if(p.house) {
        const l=lord(c,p.house);
        lines.push(tr(`从${name(p.id)}所在的${house(p.house)}看，宫主${name(l.id)}落在${house(l.house)}。“${topic(p.house)}”和“${topic(l.house)}”在你的经历里有怎样的联系？`,
          `${name(p.id)} occupies ${house(p.house)}. Its ruler ${name(l.id)} is in ${house(l.house)}. How do ${topic(p.house)} and ${topic(l.house)} connect in your experience?`));
        refs.push(ref("modern-01","PDF 45, 79"));
      } else if(!a) {
        lines.push(M.sign(index(p),en()));
        refs.push(ref("modern-02","PDF 261–264"));
      }
    }
    if(a) {
      lines.push(orbCheck(a));
      refs.push(ref("modern-06","PDF 64, 102–104"));
    }
    return {lines,refs};
  }

  function sky(c,p,o) {
    const lines=[],refs=[];
    if(o.aspect) {
      const second=visible(c,o.aspect.b);
      lines.push(contact(o.aspect,c));
      if(second)lines.push(tr("实际角距 ","Separation ")+degrees(Math.abs(E.delta(p.lon-second.lon)))+" · "+
        tr("短弧中点 ","Midpoint ")+position(E.midpoint(p.lon,second.lon)));
      refs.push(ref("classical-04","PDF 11–14, 94"));
    } else if(o.n) {
      const n=o.n,point=c.houses.cusps[n-1];
      lines.push(`${house(n)} · ${kind(n)} · ${position(point)}`,
        tr("宫主 ","Ruler ")+describe(p)+" · "+tr("定位星 ","dispositor ")+name(dispositor(c,p).id));
      refs.push(ref("classical-03","PDF 120–121, 157"),ref("classical-04","PDF "+(73+p.house)));
    } else if(o.id) {
      const a=nearest(c,p);
      lines.push(describe(p)+" · "+chain(c,p));
      if(a)lines.push(contact(a,c));
      refs.push(ref("classical-03","PDF 157"),ref("classical-04",a?"PDF 94":tr("第八章","Ch. 8")));
    } else {
      const moon=root.AstroEvents.moon(c.ms);
      const quarter=get([["新月","New moon"],["上弦","First quarter"],["满月","Full moon"],["下弦","Last quarter"]][moon.quarter]);
      const phase=1+Math.floor(moon.angle/45);
      lines.push(tr(`日月角距 ${degrees(moon.angle)}，月相第 ${phase} 段（共八段）。`,
        `The Moon is ${degrees(moon.angle)} ahead of the Sun, phase ${phase} of eight.`),
        tr("下一月相","Next quarter")+" · "+quarter+" · "+date(moon.next,c.source.zone)+" "+c.source.zone);
      const rx=c.bodies.filter(b=>E.majors.includes(b.id)&&b.speed<0);
      lines.push(rx.length?tr("逆行星体","Retrograde")+" · "+join(rx.map(b=>name(b.id))):tr("十颗主要星体均顺行。","All ten main bodies are direct."));
      refs.push(ref("classical-02","PDF 362–363"),ref("classical-01","PDF 54–55"));
    }
    return {lines,refs};
  }
  function quareia(c,p,o) {
    const points=c.bodies.filter(b=>E.majors.includes(b.id));
    const selected=o.id||o.n||o.aspect||o.compact?p:bodyOf(c,"pluto");
    const element=what(selected).element;
    const group=points.filter(b=>what(b).element===element);
    const lines=[tr(`十颗星中有 ${group.length} 颗落在${element}星座，分别是${join(group.map(b=>name(b.id)))}。`,
      `${group.length} of the ten planets are in ${element.toLowerCase()} signs — ${join(group.map(b=>name(b.id)))}.`)];
    const refs=[ref("m1-old","PDF 19–26")];
    if(c.houses) {
      const placement=V.direction(selected.lon,c.houses.asc);
      const n=selected.house,occupants=points.filter(b=>b.house===o.n);
      if(o.n)lines.unshift(tr(`${house(o.n)}的宫主为${describe(selected)}。${occupants.length?"宫内有"+join(occupants.map(b=>name(b.id)))+"。":"本宫没有十星落入。"}`,
        `${house(o.n)} is ruled by ${describe(selected)}. ${occupants.length?join(occupants.map(b=>name(b.id)))+" in this house.":"None of the ten planets occupy this house."}`));
      lines.unshift(tr(`以上升为左手东方，${name(selected.id)}位于“${placement}”${n?"，落在"+house(n):""}。`,
        `With the rising degree at your left (east), locate ${name(selected.id)} at “${placement}”${n?", "+house(n):""}.`));
      refs.push(ref("m1-new","8.7–8.8 · PDF 9–11"));
    }
    if(o.aspect)lines.push(contact(o.aspect,c));
    return {lines,refs};
  }
  function pet(c,p,o) {
    const moon=bodyOf(c,"moon");
    const lines=[tr(`月亮在${sign(moon.lon)}，记录猫主动休息的地方，再和受惊时躲藏的地方比较。`,
      `The Moon is in ${sign(moon.lon)}. Compare the cat’s chosen resting place with its hiding place when startled.`)];
    if(c.houses)lines.push(tr(`上升${sign(c.houses.asc)}。有访客时，观察猫最先靠近谁，或会退到哪里。`,
      `${sign(c.houses.asc)} rises. When a visitor arrives, observe whom the cat approaches or where it retreats.`));
    else lines.unshift(tr("出生时刻不详，先核对可能的月亮星座范围。","Birth time is unknown. Check the Moon’s possible signs over the birth window first."));
    if(o.id||o.n||o.aspect)lines.unshift(o.aspect?contact(o.aspect,c):describe(p));
    return {lines,refs:[ref("modern-05",c.houses?"PDF 10, 122, 144":"PDF 10, 144")]};
  }
  function sports(s,c,p,o) {
    const kickoff=s.record.type==="event";
    const entries=root.AstroWorkbooks.teamFacts(c,kickoff);
    const chosen=entries.find(row=>row.n===o.n)||entries.find(row=>row.b.id===o.id);
    const lines=[entries.map(row=>tr(`${row.n}宫主${name(row.b.id)}`,`H${row.n} · ${name(row.b.id)}`)).join(" / ")];
    if(entries.length) {
      const row=chosen||entries.slice().sort((a,b)=>Math.abs(a.nearest.arc)-Math.abs(b.nearest.arc))[0];
      const {k,arc}=row.nearest;
      const point=kickoff?house(k)+tr("宫头"," cusp"):name(({1:"asc",4:"ic",7:"dsc",10:"mc"})[k]);
      lines.push(tr(`${name(row.b.id)}距${point} ${degrees(Math.abs(arc))}。`,`${name(row.b.id)} lies ${degrees(Math.abs(arc))} from the ${point}.`));
    }
    lines.push(kickoff?tr("按开赛前的强弱信息分配一、十宫与七、四宫。没有明确优势时先留空。","Assign houses 1 and 10 versus 7 and 4 using pre-match information. Leave the sides open without a favourite."):
      tr("一宫对应球迷支持的一方，七宫对应对手。先确认球迷的立场。","House 1 belongs to the side supported by the querent, House 7 to its opponent. Confirm allegiance first."));
    if(o.id&&!chosen)lines.unshift(describe(p));
    if(o.aspect)lines.unshift(contact(o.aspect,c));
    return {lines,refs:[kickoff?ref("horary-03","PDF 92–98"):ref("horary-01","PDF 7–8")]};
  }
  function medical(s,c,p,o) {
    const type=s.record.type, A=root.AstroMedical;
    const primary=lord(c,type==="horary"?1:6);
    const refs=[ref("medical-01",type==="natal"?"PDF 208–210":type==="horary"?"PDF 66, 80–82":"PDF 82–87")];
    if(!primary||!c.sect||c.derived)return {lines:[get(A.safety)],refs};
    const label=type==="horary"?tr("一宫主","First ruler"):tr("六宫主","Sixth ruler");
    const lines=[get(A.types[type])+" · "+label+" "+describe(primary)];
    if(o.compact)return {lines,refs};
    if(o.id||o.n||o.aspect) {
      lines.push(o.aspect?contact(o.aspect,c):describe(p));
      lines.push(tr("定位星","Dispositors")+" · "+chain(c,p));
    } else {
      const data=A.analyze(c,type,s.record.settings);
      lines.push(...A.intro(s,data).slice(2));
    }
    lines.push(get(A.safety));
    return {lines,refs};
  }
  const horaryCache=new WeakMap();
  function question(s,c,o,election) {
    const from=s.horary?.from||1,houseNo=s.horary?.house||7;
    const refs=[election?ref("horary-06","PDF 388–389"):ref("horary-04","PDF 117–124")];
    if(!c.houses||!c.sect||c.derived)return {lines:[tr("需要准确的起盘时刻和地点。","A known time and location are required.")],refs};
    const key=[from,houseNo,en(),election].join("-");
    const cache=horaryCache.get(c);
    const calc=election?root.AstroHorary.election:root.AstroHorary.analyze;
    const result=cache?.key===key?cache.result:
      calc(c,(id,ms)=>E.longitude(id,ms,s.record.settings),{from,house:houseNo,en:en()});
    if(result!==cache?.result)horaryCache.set(c,{key,result});
    const {querent,quesited,house:n,moon,direct}=result;
    const z=c.source.zone;
    const lines=[tr(`一宫主为${name(querent)}，所取的${house(n)}由${name(quesited)}守护。`,
      `${name(querent)} rules House 1. ${name(quesited)} rules the selected ${house(n)}.`)];
    if(from!==1)lines.unshift(tr(`从${house(from)}起数${house(houseNo)}，对应原盘${house(n)}。`,
      `House ${houseNo} counted from ${house(from)} is radical ${house(n)}.`));
    if(o.n&&o.n!==n)lines.unshift(house(o.n)+" · "+describe(lord(c,o.n)));
    if(o.id)lines.unshift(describe(visible(c,o.id))+" · "+tr("定位星 ","dispositor ")+name(dispositor(c,visible(c,o.id)).id));
    if(o.aspect)lines.unshift(contact(o.aspect,c));
    if(!election) {
      if(querent===quesited)lines.push(tr("双方共用宫主，改看月亮与该星的联系。","The rulers coincide. Compare the Moon’s contacts with that ruler."));
      else lines.push(direct?tr("两主直接成相","Direct contact")+" · "+root.AstroMethods.hitText(direct,z):
        tr("未来 30 天内，两主在任一方换座前未检出直接成相。","No direct contact in the next 30 days before either ruler changes sign."));
      if(result.translations.length||result.collections.length) {
        const via=join([...new Set([...result.translations,...result.collections].map(r=>name(r.via)))]);
        lines.push(tr(`传递或收集光线的候选星为${via}。请核实成相顺序。`,`Check the order of contacts for possible translation or collection by ${via}.`));
        refs.push(ref("ancient-08","PDF 89–91"));
      }
      refs.push(ref("ancient-05","PDF 98–100"));
    }
    const lunar=moon.void?tr("月亮在换座前不再与其他六曜形成主要相位。","No further major lunar contact with a classical planet before ingress."):
      tr("月亮下一次成相","Next lunar contact")+" · "+root.AstroMethods.hitText(moon.hits[0],z);
    lines.push(lunar+" "+tr("换座 ","Ingress ")+date(moon.exitMs,z));
    return {lines,refs};
  }

  function cross(s,mode,o) {
    const r=s.report, pair=r.type==="synastry";
    const a=o.aspect||r.cross.find(x=>E.majors.includes(x.a)&&E.majors.includes(x.b)&&
      !(x.a===x.b&&(r.type==="arc"||x.angle===0&&
        (r.type==="solar"&&x.a==="sun"||r.type==="lunar"&&x.a==="moon"))));
    const left=pair?r.chart:r.outer, right=pair?r.outer:r.chart;
    const x=a?visible(left,a.a):bodyOf(left,"moon"),y=a?visible(right,a.b):bodyOf(right,"sun");
    const otherHouse=right.houses&&root.AstroHouses.houseOf(x.lon,right.houses.cusps);
    const labelA=pair?tr("甲方","A"):tr("外盘","Outer");
    const labelB=pair?tr("乙方","B"):tr("本命","Natal");
    const lines=[],refs=[];
    if(otherHouse)lines.push(tr(`${labelA}${name(x.id)}落入${labelB}${house(otherHouse)}。从“${topic(otherHouse)}”观察这个落点。`,
      `${labelA} ${name(x.id)} falls in ${labelB} ${house(otherHouse)}. Look at ${topic(otherHouse)} for context.`));
    if(a)lines.push([labelA+" "+name(x.id),lit(a),labelB+" "+name(y.id),degrees(a.orb),
      !pair&&!right.source.unknown&&phase(a,left)].filter(Boolean).join(" · "));
    else lines.push(tr("当前容许度内没有其他主要星体的盘间相位。","No further cross contacts between the main planets within the selected orbs."));
    if(mode==="classical") {
      lines.push(labelA+" · "+chain(left,x));
      if(a)lines.push(labelB+" · "+chain(right,y));
      if(otherHouse)lines.push(house(otherHouse)+" · "+route(right,lord(right,otherHouse),otherHouse));
      refs.push(ref("classical-03","PDF 120–121, 157"),ref("classical-04",otherHouse?"PDF "+(73+otherHouse)+", 94":tr("第八章","Ch. 8")));
    } else if(mode==="quareia") {
      if(right.houses)lines.push(tr("以上升为左手东方","With the Ascendant at your left")+" · "+name(x.id)+" "+V.direction(x.lon,right.houses.asc));
      if(r.type==="transit") {
        const hit=r.cross.find(z=>z.a==="moon"&&E.majors.includes(z.b));
        lines.push(hit?tr("行运月亮","Transiting Moon")+" · "+lit(hit)+" · "+name(hit.b)+" · "+degrees(hit.orb):
          tr("此刻行运月亮与本命十星未在所设范围内成相。","The transiting Moon is outside the selected orbs of the ten natal planets."));
      }
      refs.push(ref("m1-old",r.type==="transit"?"PDF 29–33":"PDF 19–26"),ref("m1-new","8.6–8.8 · PDF 8–11"));
    } else if(mode==="ancient") {
      const signs=(index(x)-index(y)+12)%12;
      const relation=[1,5,7,11].includes(signs)?tr("不照见","aversion"):tr("同座或照见","same sign or in aspect");
      if(a)lines.push(tr("按整星座看","Whole-sign relationship")+" · "+relation+" · "+tr("实际角距 ","separation ")+degrees(Math.abs(E.delta(x.lon-y.lon))));
      refs.push(ref("ancient-06",tr("第一书 13、16 章","Book I, chapters 13, 16")));
    } else {
      if(pair) {
        if(a&&left.houses) {
          const n=root.AstroHouses.houseOf(y.lon,left.houses.cusps);
          lines.push(tr(`反过来看，乙方${name(y.id)}落在甲方${house(n)}，对应${topic(n)}。`,
            `In the reverse overlay, B’s ${name(y.id)} occupies A’s ${house(n)}, associated with ${topic(n)}.`));
        }
        refs.push(ref("modern-01","PDF 45, 79"));
      } else {
        if(r.type==="transit"&&Number.isFinite(x.speed))lines.push(tr(`行运${name(x.id)}此刻日速 ${x.speed.toFixed(3)}°。向前后各推一天，核对接触是在收紧还是放宽。`,
          `Transiting ${name(x.id)} moves ${x.speed.toFixed(3)}° per day here. Step a day in either direction and compare the separation.`));
        refs.push(ref("modern-03","PDF 74, 82"));
      }
      if(a) {lines.push(orbCheck(a));refs.push(ref("modern-06","PDF 64, 102–104"));}
    }
    if(left.source.unknown||right.source.unknown)lines.push(uncertain());
    return {lines,refs};
  }

  const uncertain=()=>tr("未知时刻采用当地正午估算，月亮和相位须按可能时段复核。","Local noon stands in for the missing time. Check the Moon and contacts across the possible window.");
  function explain(s,o={}) {
    if(!s.record)return null;
    const mode=G.method(s.record);
    if(o.layer==="cross"&&s.report.outer)return {mode,...cross(s,mode,o)};
    const c=o.layer==="outer"&&s.report.outer||s.report.chart;
    const p=focus(c,o);
    if(!p)return null;
    const result=({
      sky:()=>sky(c,p,o),
      classical:()=>classical(c,p,o),ancient:()=>ancient(c,p,o),modern:()=>modern(s,c,p,o),
      quareia:()=>quareia(c,p,o),pet:()=>pet(c,p,o),sports:()=>sports(s,c,p,o),medical:()=>medical(s,c,p,o),
      horary:()=>question(s,c,o,false),election:()=>question(s,c,o,true)
    })[mode]();
    if(c.source.unknown)result.lines.push(uncertain());
    return {mode,lines:result.lines.filter(Boolean),refs:result.refs};
  }

  function reading(s,o={}) {
    const data=explain(s,o);
    if(!data)return "";
    const {mode,lines,refs}=data;
    return `<section class="chart-insight" data-lens="${mode}">
      ${o.print?`<h3>${mode==="sky"?tr("天象概览","Sky overview"):get(G.methods[mode])}</h3>`:""}
      ${lines.map((line,i)=>`<p${i===0?"":' class="detail-line"'}>${esc(line)}</p>`).join("")}
      ${references(refs,o.print)}</section>`;
  }
  function controls(s) {
    const mode=G.method(s.record);
    const actions={
      medical:V.button("page",tr("医学占星工作页","Medical workspace"),"subtle","horary","arrow"),
      sports:V.button("page",tr("赛事复盘","Match study"),"subtle","horary","arrow"),
      horary:V.button("page",tr("取宫与转宫","Select houses"),"subtle","horary","arrow"),
      election:V.button("page",tr("比较时刻","Compare times"),"subtle","horary","arrow"),
      pet:V.button("technique",tr("比较出生时段","Compare birth window"),"subtle","window","arrow")
    };
    return `<div class="reading-controls">${G.select(s.record)}${actions[mode]||""}</div>`;
  }

  // Keep the tables scannable. One observation is enough here; selecting a
  // row opens its complete reading, including the source references.
  function inline(s,panel,layer) {
    const c=layer==="outer"?s.report.outer:s.report.chart;
    const a=(layer==="cross"?s.report.cross:c.aspects)[0];
    if(panel==="houses"&&!c.houses||panel==="aspects"&&!a)return "";
    const mode=G.method(s.record),n=panel==="houses"?1:null;
    const o={layer,n,aspect:panel==="aspects"?a:null,compact:true};
    let line;
    if(o.aspect&&layer!=="cross") {
      if(mode==="ancient")line=angles(c,a);
      else if(mode==="modern")line=orbCheck(a);
      else line=contact(a,c);
    } else if(n) {
      const l=lord(c,n);
      const point=get(V.houses[c.houses.system]);
      line=tr(`${point}的一宫宫头在${position(c.houses.cusps[0])}，一宫主${name(l.id)}落在${house(l.house)}。`,
        `${point} starts House 1 at ${position(c.houses.cusps[0])}. Its ruler ${name(l.id)} is in ${house(l.house)}.`);
    } else if(mode==="sky") {
      const sun=bodyOf(c,"sun"),moon=bodyOf(c,"moon");
      const phase=root.AstroEvents.moon(c.ms);
      const waxing=phase.angle<180?tr("盈月","Waxing"):tr("亏月","Waning");
      return `<div class="chart-observation sky-summary" data-lens="sky">${root.AstroTables.moonIcon(phase.angle,23)}
        <span>${name("sun")} ${sign(sun.lon)}</span><span>${name("moon")} ${sign(moon.lon)}</span>
        <span>${waxing} · ${(phase.fraction*100).toFixed(1)}%</span></div>`;
    } else line=explain(s,o)?.lines[0];
    return line?`<p class="chart-observation" data-lens="${mode}">${esc(line)}</p>`:"";
  }
  function tool(s,context) {
    const c=s.report.chart,p=lord(c,1)||bodyOf(c,"sun");
    const source=G.recommendations({...s,record:{...s.record,settings:{...s.record.settings,method:"horary"}}})[0];
    const from=s.horary?.from||1,target=s.horary?.house||7,n=(from+target-2)%12+1;
    const hints={
      horary:()=>[tr(`从${house(from)}起数第 ${target} 宫，对应原盘${house(n)}。`,
        `Counting ${target} houses from ${house(from)} gives radical ${house(n)}.`),
        ref("ancient-05","PDF 98–100"),ref(source,source==="horary-07"?1:0)],
      election:()=>[tr("先比较换座前的月亮接触，再核对事项宫主。","Compare the Moon’s contacts before ingress, then check the subject ruler."),ref("horary-06","PDF 388–389")],
      classical:()=>[tr("从盘中这颗星沿守护关系追踪定位星","Follow dispositors through sign rulership")+" · "+chain(c,p),
        ref("classical-03","PDF 150–157"),ref("classical-04",tr("第八章","Ch. 8"))],
      lots:()=>[tr("福点和精神点都以上升起算，昼夜会改变日月的计算方向。","Both lots start at the Ascendant. Sect sets the direction of the arc between the lights."),ref("ancient-02","PDF 119, 148–151")],
      timing:()=>[tr("先核对昼夜，再对照年主星的本命落宫与所守宫位。","Check sect and compare the annual ruler’s natal house with the houses it rules."),ref("classical-04","PDF 73")],
      midpoints:()=>[tr("中点取短弧的一半。映点以至日轴作镜像，反映点在映点对面。","Use the shorter arc for midpoints. Reflect about the solstice axis for antiscia and take the opposite point for contra-antiscia."),ref("classical-04","PDF 11–14")],
      matrix:()=>[c.aspects.length?orbCheck(c.aspects[0]):tr("目前没有落入容许度内的相位。","No aspects within the current orbs."),ref("modern-06","PDF 64, 102")],
      calendar:()=>[tr("比较同一组星体的多次接触，留意逆行前后的停留时间。","Compare repeat contacts of the same bodies and the time spent near a station."),ref("modern-03","PDF 74, 82")]
    };
    if(!hints[context]||(!c.houses&&["horary","lots","timing","classical"].includes(context)))return "";
    const [text,...refs]=hints[context]();
    return `<div class="tool-observation"><span>${esc(text)}</span>${references(refs)}</div>`;
  }
  root.AstroContext={preview,explain,reading,inline,controls,tool};
})(globalThis);
