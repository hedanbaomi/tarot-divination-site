(function(root) {
  "use strict";
  const V = root.AstroView, E = root.AstroEngine, M = root.AstroMeaning, T = root.AstroTradition;
  const { tr, en, get, name, icon, glyph, position, degrees, signGlyph, sign, house, button, esc } = V;
  const blank = () => '<p class="note">'+tr("出生时间未知，暂不推断宫位、四轴与昼夜。","No birth time. Houses, angles and sect are omitted.")+'</p>';
  const mark = id => `<span class="mark">${glyph(id,17)}</span>${name(id)}`;
  const bodyLabel = (b,motion=true) => mark(b.id) + (motion && b.speed<0 && b.id!=="node" && b.id!=="southNode"?
    `<span role="img" aria-label="${tr("逆行","Retrograde")}" title="${tr("逆行","Retrograde")}">${glyph("rx",13)}</span>`:"");
  function table(labels,rows) {
    return `<div class="table-wrap"><table class="astro-table"><thead><tr>${labels.map(s=>"<th>"+s+"</th>").join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`;
  }
  const head = (list,active,act="rail",cls="tabs") => `<div class="${cls}">${Object.entries(list).map(([k,title])=>
    `<button type="button" data-act="${act}" data-value="${k}" class="${k===active?"active":""}" aria-pressed="${k===active}">${get(title)}</button>`).join("")}</div>`;
  const degreeLabel = p=>`<span class="placement">${signGlyph(p.lon,14)}${sign(p.lon)}</span>`;
  function bodyTable(chart, layer="inner", section="all", detailed=false) {
    let list=chart.bodies.slice();
    if (section==="traditional") list=list.slice(0,7).concat(list.filter(b=>b.id==="node"||b.id==="southNode"));
    if (chart.houses) {
      const h=chart.houses;
      const points=["asc","mc","dsc","ic","vertex","east"].map(id=>({id,
        lon:id==="dsc"?E.wrap(h.asc+180):id==="ic"?E.wrap(h.mc+180):h[id]}));
      list.splice(section==="traditional"?7:10,0,...points);
    }
    const paired = layer==="outer" && chart.bodies.some(b=>b.natalHouse);
    const cols = [tr("星体","Body"),tr("星座","Sign"),tr("度数","Degree"),paired?tr("落入内盘","Inner house"):tr("宫位","House")];
    if(detailed&&paired)cols.push(tr("外盘宫位","Outer house"));
    if (detailed) cols.push(tr("日速","Daily motion"),tr("黄纬","Latitude"),tr("赤纬","Declination"));
    return table(cols,list.map(b=>{
      const h=paired?b.natalHouse:b.house;
      const motion = Number.isFinite(b.speed) && !chart.derived;
      const extras = detailed?`<td>${motion?b.speed.toFixed(3)+"°":"—"}</td><td>${b.lat==null?"—":degrees(b.lat)}</td><td>${chart.derived||b.dec==null?"—":degrees(b.dec)}</td>`:"";
      return `<tr data-body="${b.id}" data-layer="${layer}"><td><button>${bodyLabel(b,motion)}</button></td><td>${degreeLabel(b)}</td>
        <td>${degrees(b.lon%30)}</td><td class="tint">${h?tr(h+" 宫",String(h)):"—"}</td>
        ${detailed&&paired?`<td>${b.house?tr(b.house+" 宫",String(b.house)):"—"}</td>`:""}${extras}</tr>`;
    }));
  }
  function houseTable(chart,layer="inner") {
    if (!chart.houses) return blank();
    return table([tr("宫位","House"),tr("宫头","Cusp"),tr("守护星","Ruler")],chart.houses.cusps.map((lon,i)=>
      `<tr data-body="h${i+1}" data-layer="${layer}"><td><button>${house(i+1)}</button></td><td><span class="placement">${signGlyph(lon,14)}${position(lon)}</span></td>
      <td>${name(T.ruler(Math.floor(lon/30)))}</td></tr>`));
  }
  function aspectTable(list,mode="inner") {
    if (!list.length) return `<p class="note">${tr("在当前容许度内没有相位。","No aspects within the selected orbs.")}</p>`;
    return table([tr("星体","Bodies"),tr("相位","Aspect"),tr("偏差","Orb"),tr("状态","Phase")],list.map((a,i)=>
      `<tr data-act="aspect" data-value="${mode}:${i}"><td><button class="aspect-pair">${glyph(a.a,15)}${name(a.a)} · ${name(a.b)}</button></td>
      <td class="${[90,180,45,135].includes(a.angle)?"hard":"soft"}">${get(V.aspects[a.angle])}</td><td>${degrees(a.orb)}</td>
      <td class="muted">${a.applying==null?"—":a.applying?tr("入相","Applying"):tr("出相","Separating")}</td></tr>`));
  }
  function interpret(chart,layer="inner",traditional=false) {
    if(traditional)chart={...chart,bodies:chart.bodies.slice(0,7)};
    const patterns = root.AstroEvents.patterns(chart);
    const list = chart.aspects.filter(a=>E.majors.includes(a.a)&&E.majors.includes(a.b)).slice(0,3);
    const suns = chart.bodies.slice(0,2);
    const asc = chart.houses?.asc;
    return `<article class="article"><h3>${tr("全盘轮廓","At a glance")}</h3><p>${esc(M.summary(chart,en()))}</p>
      ${patterns.length ? `<h3>${tr("相位与分布","Patterns")}</h3>${patterns.map(x=>`<p><strong class="gold">${name(x.type)}</strong> · ${x.ids.map(name).join(" / ")}</p>`).join("")}`:""}
      <h3>${tr("日、月与上升","Sun, Moon & rising sign")}</h3>
      ${suns.map(b=>`<p><button data-body="${b.id}" data-layer="${layer}" class="subtle">${bodyLabel(b,!chart.derived)} · ${position(b.lon)}</button><br>${esc(M.placement(b,en()))}</p>`).join("")}
      ${asc==null?blank():`<p><strong class="gold">${name("asc")} · ${sign(asc)}</strong><br>${esc(M.sign(Math.floor(asc/30),en()))}</p>`}
      ${list.length?`<h3>${tr("紧密相位","Closest aspects")}</h3>`:""}
      ${list.map(a=>`<p><strong class="gold">${name(a.a)} · ${get(V.aspects[a.angle])} · ${name(a.b)}</strong><br>${esc(M.aspect(a.a,a.b,a.angle,en()))}</p>`).join("")}
      <p class="note">${tr("解读用于自我观察，不代表确定的事件或专业意见。","Use these prompts for reflection, without treating them as predictions or professional advice.")}</p></article>`;
  }

  function crossReading(r) {
    const pair=r.type==="synastry";
    const sides=pair?tr("甲方星体在前，乙方星体在后。","A’s body comes first, then B’s."):
      tr("外盘星体在前，本命落点在后。","The outer body comes first, then the natal point.");
    const picks=r.cross.map((a,i)=>({a,i})).filter(({a})=>{
      if(!E.majors.includes(a.a)||!E.majors.includes(a.b))return false;
      // The defining return or common direction is not an additional discovery.
      return !(a.a===a.b && (r.type==="arc"||a.angle===0&&
        (r.type==="solar"&&a.a==="sun"||r.type==="lunar"&&a.a==="moon")));
    }).slice(0,4);
    const overlays=(a,b,layer,title)=>!b.houses?"":`<h3>${title}</h3>${a.bodies.slice(0,2).map(p=>{
      const n=root.AstroHouses.houseOf(p.lon,b.houses.cusps);
      return `<p><button class="subtle" data-layer="${layer}" data-body="${p.id}">${bodyLabel(p,!a.derived)} · ${house(n)}</button>
        <br>${esc(M.house(n,en()))}</p>`;
    }).join("")}`;
    return `<article class="article"><h3>${V.typeName(r.type)} · ${tr("盘间相位","Cross aspects")}</h3>
      <p class="note">${sides}</p>
      ${picks.length?picks.map(({a,i})=>`<p>${button("aspect",name(a.a)+" · "+get(V.aspects[a.angle])+" · "+name(a.b)+"  "+degrees(a.orb),"subtle","cross:"+i)}
        <br>${esc(M.aspect(a.a,a.b,a.angle,en(),r.type))}</p>`).join(""):tr("当前容许度内未找到其他主要星体联系。","No other planetary contacts within the selected orbs.")}
      ${overlays(r.outer,r.chart,"outer",pair?tr("乙方日月落入甲方宫位","B’s lights in A’s houses"):tr("外盘日月落入本命宫位","Outer Sun and Moon in natal houses"))}
      ${pair?overlays(r.chart,r.outer,"inner",tr("甲方日月落入乙方宫位","A’s lights in B’s houses")):""}</article>`;
  }

  function moonIcon(angle,size=32) {
    const c=Math.cos(angle*E.RAD), waxing=angle<=180;
    return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="-17 -17 34 34"><circle r="15" fill="var(--deep)" stroke="var(--metal)" stroke-width=".8"/>
      <path d="M0 -15A15 15 0 0 ${waxing?1:0} 0 15A${Math.max(.001,Math.abs(15*c))} 15 0 0 ${(c<0)===waxing?1:0} 0 -15" fill="var(--gold)"/></svg>`;
  }
  function rail(s) {
    const r=s.report, secondary=s.layer==="outer"&&r.outer;
    const c=secondary?r.outer:r.chart, layer=secondary?"outer":"inner";
    const mode=s.rail;
    const compare = !!r.outer;
    const showCross=compare && (mode==="aspects"||mode==="reading");
    const choices = compare?`<div class="rail-choices">${head(showCross?
      {inner:["内盘","Inner"],outer:["外盘","Outer"],cross:["盘间","Cross"]}:
      {inner:["内盘","Inner"],outer:["外盘","Outer"]},s.layer,"layer","segmented")}</div>`:"";
    const key=showCross&&s.layer==="cross"?"cross":layer;
    let body;
    if (mode==="houses") body=houseTable(c,layer);
    else if (mode==="aspects") {
      body=aspectTable(key==="cross"?r.cross:c.aspects,key);
      if (key==="cross") body=`<p class="note">${r.type==="synastry"?tr("左为甲方，右为乙方。","Person A, then B."):tr("左为外盘，右为本命。","Outer body, then natal point.")}</p>`+body;
    }
    else if (mode==="reading") body=root.AstroContext.controls(s)+root.AstroContext.reading(s,{layer:key})+
      (key==="cross"?crossReading(r):interpret(c,layer,s.record.settings.traditional));
    else body=bodyTable(c,layer,s.record.settings.traditional?"traditional":"all");
    if(mode!=="reading")body=root.AstroContext.inline(s,mode,key)+body;
    return `<aside class="panel rail">${head({bodies:["星体","Bodies"],houses:["宫位","Houses"],aspects:["相位","Aspects"],reading:["解读","Reading"]},mode)}
      <div class="rail-content">${choices}${body}</div>
      <div class="rail-bottom"><button data-act="settings">${icon("settings",16)}${get(V.zodiacs[s.record.settings.zodiac])} · ${tr("星盘设置","Settings")}</button>
        ${button("full-data",tr("完整数据","All data"),"subtle")}</div></aside>`;
  }

  function aspectDetail(s,key) {
    const [layer,i]=key.split(":");
    const r=s.report, cross=layer==="cross";
    const a=(cross?r.cross:layer==="outer"?r.outer.aspects:r.chart.aspects)[Number(i)];
    const kind=cross?r.type:"natal";
    const title=name(a.a)+" · "+get(V.aspects[a.angle])+" · "+name(a.b);
    return { title, html:`<article class="article"><div class="read-pair">${glyph(a.a,25)}<span>${a.angle}°</span>${glyph(a.b,25)}
      <small>${tr("偏差","Orb")} ${degrees(a.orb)} · ${tr("容许度","Limit")} ${degrees(a.limit)}</small></div>
      <p>${esc(M.aspect(a.a,a.b,a.angle,en(),kind))}</p>
      ${root.AstroContext.reading(s,{layer,aspect:a})}</article>` };
  }

  function detail(s,id,layer="inner") {
    const c=layer==="outer" && s.report.outer?s.report.outer:s.report.chart;
    const cluster = list => `<div class="tags">${list.map(b=>`<button data-body="${b.id}" data-layer="${layer}" class="tag">${mark(b.id)}</button>`).join("")}</div>`;
    if (/^s\d+$/.test(id)) {
      const i=Number(id.slice(1));
      return { title:get(V.signs[i]),html:`<article class="article"><div class="read-pair">${glyph(id,32)}${tr("传统守护星","Traditional ruler")} · ${name(T.ruler(i))}</div>
        <p>${esc(M.sign(i,en()))}</p><h3>${tr("落入的星体","Occupants")}</h3>${cluster(c.bodies.filter(b=>Math.floor(b.lon/30)===i))||""}</article>` };
    }
    if (/^h\d+$/.test(id)) {
      if (!c.houses) return {title:tr("宫位","House"),html:blank()};
      const n=+id.slice(1), lon=c.houses.cusps[n-1], bodies=c.bodies.filter(b=>b.house===n);
      return { title:house(n),html:`<article class="article"><div class="read-pair">${signGlyph(lon,28)}${position(lon)} · ${name(T.ruler(Math.floor(lon/30)))}</div>
        <p>${esc(M.house(n,en()))}</p>${root.AstroContext.reading(s,{layer,n})}
        <h3>${tr("宫内星体","Occupants")}</h3>${bodies.length?cluster(bodies):tr("空宫，可继续观察宫主星。","Empty house. Follow its ruler for context.")}</article>` };
    }
    const body = c.bodies.find(b=>b.id===id);
    const lon = body?.lon ?? (id==="dsc"?E.wrap(c.houses.asc+180):id==="ic"?E.wrap(c.houses.mc+180):c.houses[id]);
    const extra = {
      vertex:["黄道与西侧卯酉圈的交点。","Intersection of the ecliptic with the western prime vertical."],
      east:["把当地恒星时放在赤道上得到的上升点。","Ascendant calculated at the equator for the same local sidereal time."],
      ic:["子午线与黄道的下交点，观察根基、家与私生活。","Lower meridian point, associated with origins, home and private life."],
      dsc:["与上升点对望的西方地平线，观察一对一关系。","The western horizon opposite the Ascendant, a lens on one-to-one encounters."]
    };
    const linked = c.aspects.map((a,i)=>({a,i})).filter(({a})=>[a.a,a.b].includes(id));
    const detailText = extra[id]?get(extra[id]):M.planet(id,en());
    return { title:name(id),html:`<article class="article">
      <div class="read-pair">${glyph(id,28)}${position(lon)}${body?.house?" · "+house(body.house):""}</div>
      ${body?.natalHouse?`<p class="note">${tr("落入内盘","In the inner wheel")} · ${esc(M.house(body.natalHouse,en()))}</p>`:""}
      <p>${esc(detailText)}</p>
      ${body && !extra[id]?`<h3>${tr("落点解读","Placement")}</h3><p>${esc(M.placement(body,en()))}</p>`:""}
      ${root.AstroContext.reading(s,{layer,id})}
      ${body&&!c.derived?`<p class="note">${tr("日速","Motion")} ${body.speed.toFixed(4)}° · ${tr("黄纬","Latitude")} ${degrees(body.lat)} · ${tr("赤纬","Declination")} ${degrees(body.dec)}</p>`:""}
      ${linked.length?`<h3>${tr("相关相位","Aspects")}</h3>${linked.map(({a,i})=>button("aspect",name(a.a===id?a.b:a.a)+" · "+get(V.aspects[a.angle])+"  "+degrees(a.orb),"item-row",layer+":"+i)).join("")}`:""}
    </article>` };
  }

  root.AstroTables={table,head,bodyTable,houseTable,aspectTable,interpret,crossReading,rail,detail,aspectDetail,moonIcon,mark,blank};
})(globalThis);
