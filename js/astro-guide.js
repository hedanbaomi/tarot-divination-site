/* Method selection and the optional, user-initiated exercises in Study.
   On-chart interpretation belongs in astro-context.js. */
(function(root) {
  "use strict";
  const E=AstroEngine,V=AstroView,T=AstroTradition,H=AstroHorary,M=AstroMedical;
  const {tr,en,get,name,position,date,sign,house,degrees}=V;
  const methods={auto:["自动","Automatic"],modern:["现代占星","Modern"],classical:["古典占星","Classical"],
    ancient:["古籍法则","Early sources"],horary:["卜卦占星","Horary"],election:["择时占星","Electional"],
    sports:["体育占星","Sports astrology"],medical:["古典医学占星","Medical astrology"],pet:["猫咪占星","Cat astrology"],
    quareia:["Quareia · M1 L8","Quareia · M1 L8"]};
  const paths={
    sky:["classical-02","classical-01","classical-03","classical-04"],
    modern:["modern-02","modern-01","modern-06","modern-04","modern-03","modern-05"],
    classical:["classical-03","classical-04","classical-01","classical-02","classical-05","ancient-07"],
    ancient:["ancient-02","ancient-01","ancient-06","ancient-07","ancient-04","ancient-05","ancient-08","ancient-03"],
    horary:["horary-04","ancient-04","ancient-05","ancient-08","horary-02","horary-05","horary-07","horary-01"],
    election:["horary-06","ancient-03","ancient-04"],sports:["horary-03","horary-01"],medical:["medical-01"],
    pet:["modern-05","modern-01"],quareia:["m1-new","m1-old"]
  };
  const stars=chart=>Object.fromEntries(chart.bodies.map(p=>[p.id,p]));
  const idx=p=>Math.floor(p.lon/30);
  const origin=record=>record.settings.method||"auto";
  function method(record) {
    if(origin(record)!=="auto")return origin(record);
    if(record.type==="horary"||record.type==="election")return record.type;
    if(record.settings.traditional)return "classical";
    return record.type==="event"?"sky":"modern";
  }
  function recommendations(s) {
    const key=method(s.record), r=s.record.type;
    const list=paths[key].slice();
    const prefer=(...ids)=>ids.concat(list.filter(other=>!ids.includes(other)));
    if(key==="sports"&&r==="horary")return prefer("horary-01");
    if(key==="horary"){
      const h=s.horary?.house||7;
      if(h===10)return prefer("horary-05","ancient-08");
      if(h===6)return prefer("horary-02");
      if(h===2)return prefer("horary-07");
      if(h!==7)return prefer("ancient-05","ancient-04");
    }
    if(key==="modern") {
      if(["transit","solar","lunar","arc","progression"].includes(r))return prefer("modern-03","modern-06");
      if(r==="draconic")return prefer("modern-04");
      if(r==="relocation")return prefer("modern-01");
      if(V.twoPeople(r))return prefer("modern-06","modern-01");
    }
    if(key==="ancient"&&r==="horary")return prefer("ancient-08","ancient-05");
    if(key==="ancient"&&r==="election")return prefer("ancient-03");
    if(key==="classical"&&r==="relocation")return prefer("classical-03","classical-04","ancient-07");
    return list;
  }
  function rulers(c,n) {
    if(!c.houses)return null;
    const lon=c.houses.cusps[n-1], id=T.ruler(Math.floor(lon/30));
    return c.bodies.find(b=>b.id===id);
  }
  const desc = b=>b?name(b.id)+" · "+position(b.lon)+(b.house?" · "+house(b.house):""):"—";
  const noHouses = ()=>tr("需要准确的时间与宫位。","A timed chart with houses is needed.");
  const delta=(a,b)=>Math.abs(E.delta(a.lon-b.lon));
  function pair(a,b) {
    if(!a||!b)return noHouses();
    if(a.id===b.id&&a===b)return name(a.id)+" · "+tr("两宫同主","Same ruler");
    const dist=delta(a,b);
    const near=[0,60,90,120,180].sort((x,y)=>Math.abs(dist-x)-Math.abs(dist-y))[0];
    return name(a.id)+" / "+name(b.id)+"  "+degrees(dist)+" · "+tr("距","from")+" "+near+"° "+degrees(Math.abs(dist-near));
  }

  function evidence(s,book,i) {
    const c=s.report.chart, h=c.houses, p=stars(c), step=book.steps[i];
    const ruler=n=>rulers(c,n);
    const L1=ruler(1), L6=ruler(6), L9=ruler(9);
    const lord=id=>p[T.ruler(idx(p[id]))];
    const join=xs=>xs.filter(Boolean).join("\n");
    const d=c.sect===null?null:c.sect==="day";
    const motion=b=>b.speed<0?tr("逆行","Retrograde"):tr("顺行","Direct");
    const mode=lon=>tr(["基本","固定","变动"],["Cardinal","Fixed","Mutable"])[Math.floor(lon/30)%3];
    const condition=b=>{
      if(!b||!c.sect)return noHouses();
      const r=T.dignity(b.id,b.lon,c.sect);
      return desc(b)+" · "+(r.dignities.concat(r.debilities).map(name).join(" / ")||tr("游走","Peregrine"));
    };
    const members=n=>c.bodies.slice(0,7).filter(b=>b.house===n).map(b=>name(b.id)).join(" · ")||"—";
    function cusp(n) {
      return h?house(n)+" · "+position(h.cusps[n-1])+"\n"+tr("宫主","Ruler")+"  "+desc(ruler(n))+
        "\n"+tr("宫内七曜","Traditional occupants")+"  "+members(n):noHouses();
    }
    const actual=h && c.sect && !c.derived;
    function horary(n) {
      if(!actual)return null;
      return H.analyze(c,(id,ms)=>E.longitude(id,ms,s.record.settings),{house:n,en:en()});
    }
    const hit=a=>AstroMethods.hitText(a,c.source.zone);
    const byHouse = n=>h?["angular","succedent","cadent"][(n-1)%3]:"";
    const matchHouse = n=>tr({angular:"角宫",succedent:"续宫",cadent:"果宫"}[byHouse(n)],byHouse(n));
    const major = c.aspects.find(a=>E.majors.includes(a.a)&&E.majors.includes(a.b));
    const angleText=a=>a?name(a.a)+" · "+get(V.aspects[a.angle])+" · "+name(a.b)+" / "+tr("偏差 ","orb ")+degrees(a.orb):tr("未找到相位","No contact");
    const lights=E.wrap(p.moon.lon-p.sun.lon);
    const rulerDistance=(x,y)=>degrees(Math.abs(E.delta(x-y)));
    switch(book.id) {
      case "modern-01": return cusp([1,7,10][i]);
      case "modern-02": return [desc(p.sun),desc(p.moon),h?name("asc")+" · "+position(h.asc):noHouses(),
        join([pair(p.sun,p.moon),h?pair(p.sun,{lon:h.asc,id:"asc"}):""])][i];
      case "modern-03": {
        const other=s.report.outer||E.chart(c.source,s.record.settings,Date.now());
        const id=i===0?"moon":i===1?"saturn":"jupiter", moving=stars(other)[id];
        const cross=E.aspects(other.bodies.slice(0,10),c.bodies.slice(0,10),s.record.settings,true);
        const a=cross.find(a=>i===0?a.b==="moon":a.a===id);
        return join([tr("内盘","Inner")+"  "+desc(p[id]),tr("外盘","Outer")+"  "+desc(moving),angleText(a),
          i===1?tr("日速","Daily speed")+"  "+degrees(moving.speed)+" · "+name("moon")+" "+degrees(other.bodies[1].speed):""]);
      }
      case "modern-04": {
        const nearest=c.bodies.slice(0,10).sort((a,b)=>delta(a,p.southNode)-delta(b,p.southNode))[0];
        return join([desc(p.node),desc(p.southNode),i===2?pair(p.southNode,nearest):""]);
      }
      case "modern-05":return i===0?desc(p.sun):i===1?h?name("asc")+" · "+position(h.asc):noHouses():desc(p.moon);
      case "modern-06": {
        const cross=s.report.cross.find(a=>E.majors.includes(a.a)&&E.majors.includes(a.b));
        if(cross&&s.record.type==="synastry")return join([tr("甲方","A")+"  "+desc(p[cross.a]),tr("乙方","B")+"  "+desc(stars(s.report.outer)[cross.b]),angleText(cross)]);
        if(!major)return angleText();
        return join([pair(p[major.a],p[major.b]),i===1?(major.orb<=2?tr("在 2° 内","Within 2°"):tr("超出 2°","Beyond 2°")):angleText(major)]);
      }
      case "classical-01": return i===0?condition(p.mercury):i===1?desc(p.mercury)+" · "+motion(p.mercury):h?pair(p.mercury,{lon:h.asc,id:"asc"}):noHouses();
      case "classical-02":return i===0?c.source.unknown?noHouses():date(c.ms,c.source.zone):degrees(lights)+" · "+tr("月相第 ","Phase ")+(1+Math.floor(lights/45))+tr(" 段"," of 8");
      case "classical-03": {
        if(!h)return noHouses();
        const whole=Math.floor(h.asc/30)*30;
        const label=x=>{const num=1+Math.floor(E.wrap(p.moon.lon-x)/30);return position(x)+" → "+house(num)+" · "+matchHouse(num);};
        return get(V.houses.W)+"  "+label(whole)+"\n"+get(V.houses.E)+"  "+label(h.asc);
      }
      case "classical-04":{
        const {anti,contra}=E.antiscia(p.venus.lon,c.offset);
        return [desc(p.venus)+" · "+degrees(p.venus.lon),tr("映点","Antiscion")+"  "+position(anti),tr("反映点","Contra-antiscion")+"  "+position(contra)][i];
      }
      case "classical-05":case "ancient-06": {
        const a=book.id==="classical-05"?p.mars:p.jupiter;
        const diff=(idx(p.moon)-idx(a)+12)%12;
        return join([tr("跨越星座数","Sign distance")+"  "+Math.min(diff,12-diff),pair(a,p.moon),
          tr("不照见的星座","Signs in aversion")+"  "+[1,5,7,11].map(n=>sign(a.lon+n*30)).join(" · ")]);
      }
      case "ancient-01":return [name("jupiter")+" → "+name("sun")+" "+degrees(E.wrap(p.sun.lon-p.jupiter.lon)),
        degrees(lights)+" · "+(lights<=180?tr("盈月","Waxing"):tr("亏月","Waning")),
        name("jupiter")+" / "+name("sun")+" "+degrees(delta(p.sun,p.jupiter))][i];
      case "ancient-02": {
        if(!actual)return noHouses();
        const lots=T.lots(c), f=lots.fortune, r=p[f.ruler];
        const near=c.bodies.slice(0,7).filter(b=>idx(b)===f.sign).sort((a,b)=>delta(a,f)-delta(b,f));
        return join([name("fortune")+" · "+position(f.lon)+" · "+house(f.house),
          tr("福点主","Ruler")+" · "+desc(r),
          i===0?tr("同座七曜","Same sign")+" · "+(near.map(b=>name(b.id)).join(" / ")||"—"):"",
          i===2?name("spirit")+" · "+position(lots.spirit.lon)+" · "+name(lots.spirit.ruler):"",
          i===3?tr("福点起第十一","11th from Fortune")+" · "+sign(f.lon+300):""]);
      }
      case "ancient-03":{
        if(!actual)return noHouses();
        const n=Math.floor(h.asc/30);
        return join([desc(p.moon),name("asc")+" · "+position(h.asc),
          (n>=3&&n<=8)!==(c.source.lat<0)?tr("长升星座","Long ascension"):tr("短升星座","Short ascension"),
          d?tr("昼盘","Day chart"):tr("夜盘","Night chart")]);
      }
      case "ancient-04": {
        if(!actual)return noHouses();
        const rulers=["sun","venus","saturn","mars"],night=["jupiter","moon","mercury","mars"];
        return join([condition(L1),i===1?tr("昼 / 夜三分主","Day / night triplicity")+" · "+name(rulers[idx(L1)%4])+" / "+name(night[idx(L1)%4]):"",
          i===2?matchHouse(L1.house)+" · "+motion(L1):""]);
      }
      case "ancient-05":{
        if(!actual)return noHouses();
        const a=horary(7);
        return i===0?join(["ASC · "+position(h.asc)+" / DSC · "+position(h.asc+180),"MC · "+position(h.mc)+" / IC · "+position(h.mc+180)]):
          i===1?join([hit(a.moon.previous),hit(a.moon.next)]):cusp(3);
      }
      case "ancient-07":return i===0?cusp(9):i===1?pair(L1,L9):pair(p.moon,lord("moon"));
      case "ancient-08":case "horary-04":case "horary-05": {
        const n=book.id==="horary-05"?10:7, a=horary(n);
        if(!a)return noHouses();
        const translation=a.translations[0],collection=a.collections[0];
        return join([house(1)+" · "+desc(L1),house(n)+" · "+desc(ruler(n)),pair(L1,ruler(n)),
          a.direct?hit(a.direct):tr("换座前 30 天内未找到直接成相","No direct contact before ingress in 30 days"),
          translation?tr("传递","Translation")+" · "+name(translation.via)+" · "+hit(translation.next):"",
          collection?tr("聚集","Collection")+" · "+name(collection.via)+" · "+hit(collection.second):""]);
      }
      case "horary-01":case "horary-03": {
        if(!h)return noHouses();
        const four=[1,10,7,4];
        return join(four.map(n=>{
          const r=ruler(n);
          const closest=four.map(k=>({k,dist:E.delta(r.lon-h.cusps[k-1])})).sort((a,b)=>Math.abs(a.dist)-Math.abs(b.dist))[0];
          return house(n)+" · "+condition(r)+(Math.abs(closest.dist)<=3?" / "+house(closest.k)+" "+degrees(closest.dist):"");
        }));
      }
      case "horary-02":return !actual?noHouses():join([cusp(6),condition(L6),pair(L6,L1),hit(horary(6).moon.next)]);
      case "horary-06":{
        if(!actual)return noHouses();
        const a=horary(9);
        return join([name("asc")+" · "+position(h.asc)+" · "+mode(h.asc),
          i===2?hit(a.moon.previous)+"\n"+hit(a.moon.next):"",
          i===3?[p.jupiter,p.venus].map(x=>name(x.id)+" / ASC "+rulerDistance(x.lon,h.asc)+" / MC "+rulerDistance(x.lon,h.mc)).join("\n"):""]);
      }
      case "horary-07":return !actual?noHouses():join([cusp(11),tr("本人二宫主","Own second ruler")+" · "+desc(ruler(2)),
        tr("月亮距换座","Moon to ingress")+" "+degrees(30-p.moon.lon%30)]);
      case "medical-01": {
        if(method(s.record)!=="medical")return tr("请先选择医学占星的起盘时刻。","Choose a medical chart and time first.");
        const data=M.analyze(c,s.record.type,s.record.settings);
        if(!data)return noHouses();
        const intro=M.intro(s,data);
        if(i===1)return join([intro[1],intro[3]]);
        if(i===2)return join([intro[2],data.self?tr("主星自守","In its own domicile"):"",
          tr("月亮前次成相","Last lunar contact")+" · "+hit(data.moon.previous),
          tr("月亮下次成相","Next lunar contact")+" · "+hit(data.moon.next)]);
        if(i===3)return s.record.type==="event"?M.intervals(c,s.record.settings)
          .filter(v=>v.advance%90===0).map(v=>v.advance+"° · "+date(v.ms,c.source.zone)).join("\n"):
          tr("此步请用已知卧床时刻另起疾运盘。","Use the known time of taking to bed for this step.");
        if(i===4)return s.record.type==="natal"?cusp(6):tr("此步使用出生时刻与地点。","This step uses the time and place of birth.");
        return intro.join("\n");
      }
      default:return desc(p[step.focus]);
    }
  }

  function select(record,where="guide") {
    const id=where==="editor"?"analysis-method":"guide-method";
    return `<label class="method-field">${tr("随盘辅助","Reading lens")}
      <select name="method" id="${id}">${V.opts(methods,origin(record))}</select></label>`;
  }
  function openMedical(s,app,type="horary") {
    app.edit({method:"medical",type,medical:true});
  }
  function act(action,v,s,app) {
    switch(action) {
      case "medical-kind":return openMedical(s,app,v);
      case "medical-observe": {
        const data=M.analyze(s.report.base,s.record.type,s.record.settings);
        const c=s.report.base;
        const title=get(M.types[s.record.type])+" · "+date(c.ms,c.source.zone);
        const facts=M.intro(s,data).join("\n");
        return app.saveSheet(title,facts+"\n\n",{lesson:"medical-record-"+s.record.type,observation:""});
      }
    }
  }
  root.AstroGuide={methods,method,recommendations,select,act,openMedical,evidence};
})(globalThis);
