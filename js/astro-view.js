/* Shared presentation vocabulary. Keep unknown strings out of HTML and SVG. */
(function (root) {
  "use strict";
  const en = () => root.DivinationI18n.isEnglish();
  const tr = (zh,english) => en()?english:zh;
  const get = pair => pair[en()?1:0];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const pad = n => String(n).padStart(2,"0");
  const types = {
    event:["天象盘","Sky chart"],natal:["本命盘","Natal"],transit:["行运盘","Transits"],
    synastry:["比较盘","Synastry"],composite:["组合中点盘","Composite"],davison:["戴维森时空盘","Davison"],
    solar:["太阳返照","Solar return"],lunar:["月亮返照","Lunar return"],progression:["次限推运","Secondary progression"],
    arc:["太阳弧","Solar arc"],horary:["卜卦盘","Horary"],election:["择时盘","Electional"],
    relocation:["迁移盘","Relocation"],draconic:["龙首盘","Draconic"]
  };
  const planets = {
    sun:["太阳","Sun"],moon:["月亮","Moon"],mercury:["水星","Mercury"],venus:["金星","Venus"],
    mars:["火星","Mars"],jupiter:["木星","Jupiter"],saturn:["土星","Saturn"],uranus:["天王星","Uranus"],
    neptune:["海王星","Neptune"],pluto:["冥王星","Pluto"],chiron:["凯龙星","Chiron"],node:["北交点","North Node"],
    southNode:["南交点","South Node"],lilith:["莉莉丝","Black Moon"],ceres:["谷神星","Ceres"],juno:["婚神星","Juno"],
    pallas:["智神星","Pallas"],vesta:["灶神星","Vesta"],asc:["上升","Ascendant"],mc:["天顶","Midheaven"],
    dsc:["下降","Descendant"],ic:["天底","Imum Coeli"],vertex:["宿命点","Vertex"],east:["东升点","East Point"],
    fortune:["福点","Fortune"],spirit:["精神点","Spirit"],eros:["爱欲点","Eros"],necessity:["必然点","Necessity"],
    courage:["勇气点","Courage"],victory:["胜利点","Victory"],nemesis:["报应点","Nemesis"],
    domicile:["入庙","Domicile"],exaltation:["擢升","Exaltation"],triplicity:["三分","Triplicity"],
    term:["界","Term"],face:["面","Face"],detriment:["失势","Detriment"],fall:["落陷","Fall"],
    grandTrine:["大三角","Grand trine"],tSquare:["T 三角","T-square"],grandCross:["大十字","Grand cross"],
    yod:["上帝之指","Yod"],minorTrine:["小三角","Minor trine"],stellium:["群星","Stellium"]
  };
  const signs = [
    ["白羊座","Aries"],["金牛座","Taurus"],["双子座","Gemini"],["巨蟹座","Cancer"],
    ["狮子座","Leo"],["处女座","Virgo"],["天秤座","Libra"],["天蝎座","Scorpio"],
    ["射手座","Sagittarius"],["摩羯座","Capricorn"],["水瓶座","Aquarius"],["双鱼座","Pisces"]
  ];
  const houses = {
    P:["普拉西德","Placidus"], W:["整宫制","Whole sign"], E:["等宫制","Equal (ASC)"],
    R:["芮氏制","Regiomontanus"], K:["科赫","Koch"], C:["坎帕努斯","Campanus"],
    O:["波菲利","Porphyry"], B:["阿卡比特","Alcabitius"], T:["拓扑宫制","Topocentric"],
    M:["莫里努斯","Morinus"], X:["子午圈制","Meridian"], V:["吠洛等宫制","Vehlow"]
  };
  // The stored system is always the original single letter. Variant spellings
  // (including speech input) are only used to find a system, never to set it.
  const houseAliases = {
    P:["普拉西德斯","普拉西度","普氏制","Placidus de Titis"],
    W:["全宫制","整星座制","Whole sign houses"],
    E:["上升等宫制","等宫制（上升起点）","Equal house","A"],
    R:["芮氏分宫制","芮久蒙塔努司","雷吉奥蒙塔努斯","雷格蒙塔努斯","Regio"],
    K:["柯赫制","出生地宫制","Birthplace","GOH"],
    C:["坎帕纳斯","卯酉圈制","Campanus houses"],
    O:["波菲里","波菲力","Porphyrius"],
    B:["阿尔卡比特","阿卡比特斯","Alcabitus","Alchabitius"],
    T:["地形宫制","拓扑中心制","Polich–Page"],
    M:["莫林制","莫里努斯制","Morin"],
    X:["子午线制","轴旋转制","Axial rotation","Zariel"],
    V:["维洛等宫制","上升居中等宫制","Vehlow equal"]
  };
  const houseSounds=["瑞士","瑞氏","瑞式","芮式","瑞斯","rui shi"];
  const foldHouse = text => text.normalize("NFKC").toLowerCase()
    .replace(/[宮納奧爾羅軸轉線維]/g,c=>("宫纳奥尔罗轴转线维")["宮納奧爾羅軸轉線維".indexOf(c)])
    .replace(/[\s()·.,_–—/－-]/g,"").replace(/(分?宫)?制$/,"");
  function searchHouses(query) {
    const term=foldHouse(query);
    if(!term)return Object.keys(houses);
    if(/^[a-z]$/.test(term)) {
      const code=term==="a"?"E":term.toUpperCase();
      return houses[code]?[code]:[];
    }
    return Object.keys(houses).filter(code=>[...houses[code],...houseAliases[code],
      ...(code==="R"?houseSounds:[])].some(label=>foldHouse(label).includes(term)));
  }
  function houseLabel(code,withCode=true) {
    const [zh,english]=houses[code];
    return (en()?english+" · "+zh:zh+" · "+english)+(withCode?" ("+code+")":"");
  }
  const zodiacs = {
    tropical:["回归黄道","Tropical"],lahiri:["恒星 · 拉希里","Sidereal · Lahiri"],
    fagan:["恒星 · 法根","Sidereal · Fagan–Bradley"],raman:["恒星 · 拉曼","Sidereal · Raman"],
    krishnamurti:["恒星 · KP","Sidereal · Krishnamurti"]
  };
  const aspects = {
    0:["合相","Conjunction"],60:["六合","Sextile"],90:["刑相","Square"],120:["拱相","Trine"],180:["对冲","Opposition"],
    30:["十二分相","Semi-sextile"],45:["半刑","Semi-square"],72:["五分相","Quintile"],135:["补八分相","Sesquiquadrate"],
    144:["倍五分相","Biquintile"],150:["梅花相","Quincunx"]
  };
  const paths = {
    plus:"M12 4v16M4 12h16",close:"M5 5l14 14M19 5 5 19",left:"m15 5-7 7 7 7",right:"m9 5 7 7-7 7",
    back:"M20 12H4m7-7-7 7 7 7",down:"m6 9 6 6 6-6",save:"M6 3h12v18l-6-4-6 4z",
    export:"M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",expand:"M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5",
    pin:"M19 10a7 7 0 1 0-14 0c0 5 7 11 7 11s7-6 7-11zM14.3 10a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 0 1 4.6 0z",
    settings:"M4 7h6m5 0h5M4 17h9m5 0h2M14 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0m4 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0",
    edit:"M15 5l4 4M4 20l4-1L21 6l-3-3L5 16z",sun:"M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0",
    moon:"M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z",check:"m4 13 5 5L20 6",
    clock:"M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0M12 6v6l4 2",
    chart:"M21.5 12a9.5 9.5 0 1 0-19 0 9.5 9.5 0 1 0 19 0M12 2.5v19M2.5 12h19M6 5l13 13m0-13L6 18",
    book:"M3 5q4-2 9 1 5-3 9-1v14q-4-2-9 1-5-3-9-1zM12 6v14",
    folder:"M3 6V4h6l3 3h9v13H3zM3 10h18",search:"M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6",
    calendar:"M4 5h16v16H4zM8 3v4m8-4v4M4 10h16M9 14h1m4 0h1m-6 3h1",arrow:"M5 19 19 5M8 5h11v11",
    play:"M7 4l12 8-12 8z",pause:"M8 5v14m8-14v14",now:"M20 12a8 8 0 1 0-16 0 8 8 0 1 0 16 0M12 1v5m0 12v5M1 12h5m12 0h5",
    globe:"M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM3 12h18M12 3Q3 12 12 21 21 12 12 3Z",
    info:"M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 11v5M12 7.5v.5",
    more:"M4 12h2m5 0h2m5 0h2",trash:"M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"
  };
  const icon = (id,size=18) => '<svg class="ico" aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24"><path d="'+paths[id]+'"/></svg>';
  const glyph = (id,size=18) => {
    const path = root.AstroGlyphs[id];
    if (!path) return '<span class="letter-icon">'+esc(({vertex:"Vx",east:"EP"})[id]||id.toUpperCase())+'</span>';
    return '<svg aria-hidden="true" class="glyph '+id+'" width="'+size+'" height="'+size+'" viewBox="0 0 1000 1000"><path fill="currentColor" d="'+path+'"/></svg>';
  };
  const name = id => planets[id]?get(planets[id]):"—";
  const sign = lon => get(signs[Math.floor(root.AstroEngine.wrap(lon)/30)]);
  const house = n => n ? tr("第 "+n+" 宫","House "+n) : "—";
  const signGlyph = (lon,size) => glyph("s"+Math.floor(root.AstroEngine.wrap(lon)/30),size);
  function degrees(n) {
    const minutes = Math.floor((Math.abs(n)+1e-10)*60);
    return (n<0?"−":"")+pad(Math.floor(minutes/60))+"°"+pad(minutes%60)+"′";
  }
  function position(lon) { return sign(lon)+" "+degrees(root.AstroEngine.wrap(lon)%30); }
  function date(ms,zone,short=false) {
    const d = root.AstroPlaces.local(ms,zone || "UTC");
    return (short?d.date.slice(5):d.date)+" "+d.time.slice(0,5);
  }
  function offset(value) {
    const secs = Math.round(Math.abs(value)*60);
    return "UTC"+(value<0?"−":"+")+pad(Math.floor(secs/3600))+":"+pad(Math.floor(secs/60)%60)+(secs%60?":"+pad(secs%60):"");
  }
  const typeName = id => get(types[id]);
  const option = (value,text,active) => '<option value="'+esc(value)+'"'+(String(value)===String(active)?' selected':'')+'>'+esc(text)+'</option>';
  const opts = (obj,active) => Object.entries(obj).map(([id,pair])=>option(id,get(pair),active)).join("");
  const button = (act,label,cls="",val="",svg="") => '<button type="button" data-act="'+act+'" data-value="'+esc(val)+'" class="'+cls+'">'+(svg?icon(svg):"")+esc(label)+'</button>';
  const ib = (act,label,svg,val="") => '<button type="button" class="icon-btn" title="'+esc(label)+'" aria-label="'+esc(label)+'" data-act="'+act+'" data-value="'+esc(val)+'">'+icon(svg)+'</button>';
  const el = id => document.getElementById(id);
  const mode2 = id => !["natal","event","horary","election","draconic"].includes(id);
  const twoPeople = id => ["synastry","davison","composite"].includes(id);
  function direction(lon,asc) {
    const axis=tr(["左手 · 东","左下","脚下","右下","右手 · 西","右上","头顶","左上"],
      ["Left · E","Lower left","Below","Lower right","Right · W","Upper right","Above","Upper left"]);
    return axis[Math.round(root.AstroEngine.wrap(lon-asc)/45)%8];
  }
  root.AstroView = { en,tr,get,esc,pad,types,planets,signs,houses,zodiacs,aspects,icon,glyph,signGlyph,
    name, sign,house,degrees,position,date,offset,typeName,option,opts,button,ib,el,mode2,twoPeople,
    houseAliases,houseSounds,foldHouse,searchHouses,houseLabel,direction };
})(globalThis);
