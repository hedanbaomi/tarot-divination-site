(function(root) {
  "use strict";
  const { tr, esc, name, position, house, signs, get } = root.AstroView;
  const { majors, wrap, delta, RAD } = root.AstroEngine;
  const dark = { ink:"#ede4d1", faint:"#9facb1", gold:"#dfbf84", soft:"#90744c", rim:"#c0a16b",
    field:"#0a1922", band:"#162d36", circle:"#17323c",edge:"#37525d", line:"#66818a", axis:"#ddc294",
    red:"#e78273",blue:"#75b6c1",green:"#82c9ad", violet:"#b9acd8",
    elements:["#eca178","#bfcc9d","#93cad9","#a9b9e9"] };
  const paper = { ink:"#322d27", faint:"#70675b", gold:"#825526", soft:"#baa078", rim:"#997241",
    field:"#fbf6e9", band:"#ede3cb", circle:"#f6eddb", edge:"#b7aa94",line:"#938976",axis:"#916336",
    red:"#b34235", blue:"#306c8b",green:"#207460",violet:"#7958a0",
    elements:["#ac4f26","#61733e","#276d80","#525f96"] };
  const f = value => Math.round(value*100)/100;
  const coord = (angle,r) => [-Math.cos(angle*RAD)*r,Math.sin(angle*RAD)*r].map(f);
  const point = (angle,r) => coord(angle,r).join(" ");
  const line = (angle,r1,r2) => "M"+point(angle,r1)+"L"+point(angle,r2);
  const circle = (r,stroke,width=1,fill="none",opacity=1) => '<circle r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'" opacity="'+opacity+'"/>';
  const path = (d,color,w=1,opacity=1,attrs="") => '<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+w+'" opacity="'+opacity+'" '+attrs+'/>';
  const text = (xy,label,size,fill,extra="")=>'<text x="'+xy[0]+'" y="'+xy[1]+'" text-anchor="middle" dy=".34em" fill="'+fill+'" font-size="'+size+'" '+extra+'>'+esc(label)+'</text>';
  const group = (xy,inside,attrs="") => '<g transform="translate('+xy.join(" ")+')" '+attrs+'>'+inside+'</g>';
  function symbol(id,xy,size,color) {
    const shape = root.AstroGlyphs[id];
    return group(xy,'<path transform="translate('+(-size/2)+' '+(-size/2)+') scale('+(size/1000)+')" d="'+shape+'" fill="'+color+'"/>');
  }
  const sector = (start,end,inner,outer) => "M"+point(start,inner)+"L"+point(start,outer)+"A"+outer+" "+outer+" 0 0 0 "+point(end,outer)+
    "L"+point(end,inner)+"A"+inner+" "+inner+" 0 0 1 "+point(start,inner)+"Z";
  const hues = (p,id) => {
    if (id==="sun" || id==="jupiter") return p.gold;
    if (id==="moon") return p.ink;
    if (id==="venus" || id==="mercury") return p.green;
    if (id==="mars" || id==="pluto") return p.red;
    if (id==="neptune" || id==="uranus") return p.blue;
    if (id==="saturn") return p.elements[0];
    return p.violet;
  };

  // Move only labels. Tick marks, leader origins, aspects and cusps retain astronomical longitudes.
  function arrange(list,gap) {
    const sorted = list.map(b=>({id:b.id,lon:b.lon})).sort((a,b)=>a.lon-b.lon);
    if (!sorted.length) return {};
    let cut = 0, largest = 0;
    for (let i=0;i<sorted.length;i++) {
      const d = wrap(sorted[i].lon-sorted[(i+sorted.length-1)%sorted.length].lon);
      if (d>largest) { largest = d; cut=i; }
    }
    const points = sorted.slice(cut).concat(sorted.slice(0,cut));
    const blocks = [];
    for (const [i,b] of points.entries()) {
      blocks.push({start:i,end:i,sum:b.lon+(b.lon<points[0].lon?360:0)-gap*i,count:1});
      while (blocks.length>1) {
        const left = blocks[blocks.length-2], right = blocks[blocks.length-1];
        if (left.sum/left.count<=right.sum/right.count) break;
        left.end = right.end; left.sum += right.sum; left.count += right.count;
        blocks.pop();
      }
    }
    const labels = {};
    for (const block of blocks) for (let i=block.start;i<=block.end;i++)
      labels[points[i].id] = wrap(block.sum/block.count+i*gap);
    return labels;
  }

  function button(id,label,inside,extra="") {
    return '<g tabindex="0" role="button" class="sky-hit" aria-label="'+esc(label)+'" data-body="'+id+'" '+extra+'><title>'+esc(label)+'</title>'+inside+'</g>';
  }

  function ring(p,asc) {
    let s = circle(335,p.rim,1.35) + circle(330,p.soft,.7) + circle(322,p.rim,1.35,p.band)+
      circle(269,p.rim,1,p.field)+circle(264,p.soft,.7);
    let marks = "", short = "";
    for (let n=0;n<360;n++) {
      if (n%5) short += line(n-asc,323,326);
      else marks += line(n-asc,322,n%10===0?334:330);
    }
    s += path(short,p.rim,.75,.7)+path(marks,p.gold,1.15,.88);
    for (let i=0;i<12;i++) {
      const a = i*30-asc, c=p.elements[i%4];
      const shape = '<path d="'+sector(a,a+30,270,321)+'" fill="'+c+'" opacity=".06"/>';
      const [x,y]=coord(a+15,296);
      const label = symbol("s"+i,[x,y],29,c);
      s += button("s"+i,get(signs[i]),shape+label)+path(line(a,269,322),p.soft,1.05);
      s += group(coord(a,332),'<path d="M0 -4 4 0 0 4 -4 0Z" fill="'+p.gold+'"/>');
    }
    return '<g class="zodiac-ring" data-origin="'+asc+'">'+s+'</g>';
  }

  function division(chart,p,asc,inner) {
    let parts = "";
    const h = chart.houses;
    if (!h) return parts;
    const order = wrap(h.cusps[1]-h.cusps[0])>180?-1:1;
    for (let i=0;i<12;i++) {
      const a = h.cusps[i]-asc, next = h.cusps[(i+1)%12]-asc;
      const mid = a+order*wrap(order*(next-a))/2;
      parts += path(line(a,inner,269),p.line,1,.54);
      parts += group(coord(mid,inner+13),text([0,0],i+1,15,p.ink));
    }
    parts += circle(inner+25,p.line,.8,"none",.64);
    return parts;
  }

  function axes(h,p) {
    if (!h) return "";
    let s = "";
    for (const [id,l,txt] of [["asc",h.asc,"ASC"],["dsc",h.asc+180,"DSC"],["mc",h.mc,"MC"],["ic",h.mc+180,"IC"]]) {
      const a=l-h.asc;
      s += path(line(a,153,269),p.axis,1.6,.92);
      s += '<path d="M'+point(a-1,257)+"L"+point(a,269)+"L"+point(a+1,257)+'Z" fill="'+p.gold+'"/>';
      if ((id==="mc"||id==="ic") && Math.abs(Math.sin(a*RAD))<.115) continue;
      const at = coord(a,353);
      s += button(id,name(id)+" · "+position(l),group(at,
        '<rect x="-22" y="-11" width="44" height="22" rx="6" fill="'+p.field+'" stroke="'+p.soft+'" stroke-width=".75"/>'+
        text([0,0],txt,13,p.gold,'font-family="Georgia,serif" letter-spacing="1.5"')));
    }
    return s;
  }

  function planetMarks(chart,options,p,asc,r,isOuter) {
    const gap = options.dual?9.2:10;
    const shown = chart.bodies.filter(b=>options.ids.includes(b.id));
    const labels = arrange(shown,gap);
    let lines = "", marks = "";
    const radius = options.dual?14.6:17.9;
    for (const body of shown) {
      const id = body.id, actual=body.lon-asc, label=labels[id]-asc;
      const color = isOuter?p.gold:hues(p,id);
      const trueR = isOuter||!options.dual?263:222;
      const key=(isOuter?"outer-":"inner-")+id;
      lines += '<g data-leader="'+key+'">'+path("M"+point(actual,trueR)+"L"+point(label,r),color,1.15,.72);
      lines += group(coord(actual,trueR),circle(2.55,color,1,color));
      if (!isOuter) {
        lines += path("M"+point(actual,153)+"L"+point(label,r-radius),color,.7,.36);
      }
      lines+="</g>";
      const active = options.focus === id;
      let mark = circle(radius,active?p.gold:color,active?2:1,p.field);
      if (active) mark+=circle(radius+4,p.gold,1.4,"none",.64);
      mark += symbol(id,[0,0],radius*1.12,color);
      const retro=!chart.derived && body.speed<-.0001 && !["node","southNode"].includes(id);
      if (retro)mark+=group([f(radius*.68),f(radius*.69)],circle(radius*.38,p.field,.8,p.field)+symbol("rx",[0,0],radius*.61,p.red));
      const title = (isOuter?tr("外圈","Outer")+" · ":"")+name(id)+" · "+position(body.lon)+(body.house?" · "+house(body.house):"")+
        (retro?tr(" · 逆行"," · Retrograde"):"");
      marks += button(id,title,group(coord(label,r),mark,'class="moving-mark"'),
        `data-layer="${isOuter?"outer":"inner"}" data-orbit="${key}" data-actual="${actual}" data-label="${label}" data-radius="${r}" data-tick="${trueR}" data-dot="${radius}"`);
    }
    return lines+marks;
  }

  function chords(report,options,p,asc) {
    const c=report.chart, other=options.dual?report.outer:c;
    const points = chart=>Object.fromEntries(chart.bodies.concat(root.AstroEngine.angles(chart.houses)).map(b=>[b.id,b.lon]));
    const inside = points(c), outside = points(other);
    const swapped = options.dual && report.type!=="synastry";
    const left=swapped?outside:inside, right=swapped?inside:outside;
    const aspects = options.dual?report.cross:c.aspects;
    let out="";
    for (const a of aspects) {
      if (![a.a,a.b].every(id=>options.ids.includes(id) || id==="asc" || id==="mc")) continue;
      if (options.focus && a.a!==options.focus && a.b!==options.focus) continue;
      if (!options.focus && a.orb>(options.dual?2.8:5.5)) continue;
      const c = [0,180,90,45,135].includes(a.angle)?p.red:[60,120].includes(a.angle)?p.blue:p.violet;
      const x=point(left[a.a]-asc,152), y=point(right[a.b]-asc,152);
      const opacity = .39 + .44*(1-a.orb/a.limit);
      const from=(swapped?"outer-":"inner-")+a.a;
      const to=(options.dual&&!swapped?"outer-":"inner-")+a.b;
      out += path("M"+x+"L"+y,c,a.orb<1?1.9:1.2,opacity,
        `data-from="${from}" data-to="${to}" ${a.angle===60||a.angle===150?'stroke-dasharray="5 4"':""}`);
    }
    for (const id of options.ids.concat("asc","mc")) {
      if (inside[id]!==undefined) out+=group(coord(inside[id]-asc,152),circle(2,p.gold,.8,p.field),
        `data-point="inner-${id}" data-angle="${inside[id]-asc}"`);
      if (options.dual && outside[id]!==undefined) out+=group(coord(outside[id]-asc,152),circle(2,p.blue,.7,p.blue),
        `data-point="outer-${id}" data-angle="${outside[id]-asc}"`);
    }
    return '<g class="aspects">'+out+'</g>';
  }

  // Interpolate angular coordinates across the 0° seam. Moving labels and
  // exact ticks use different angles, so leaders must follow both endpoints.
  function transition(old,svg) {
    if(!old||!svg)return;
    const channel=(selector,key)=>new Map(Array.from(old.querySelectorAll(selector),e=>[e.dataset[key],e.dataset]));
    const prev=channel("[data-orbit]","orbit"),points=channel("[data-point]","point");
    const ring=svg.querySelector(".zodiac-ring");
    const origin=delta(Number(old.querySelector(".zodiac-ring").dataset.origin)-Number(ring.dataset.origin));
    const move=(g,xy)=>g.setAttribute("transform","translate("+xy+")");
    const angle=(a,b)=>{const end=Number(b),offset=delta(Number(a??b)-end);return left=>end+left*offset;};
    const marks=Array.from(svg.querySelectorAll("[data-orbit]"),node=>{
      const d=node.dataset,o=prev.get(d.orbit);
      const [lead,pin,stem]=svg.querySelector('[data-leader="'+d.orbit+'"]').children;
      const mark=node.querySelector(".moving-mark");
      const actual=angle(o?.actual,d.actual),label=angle(o?.label,d.label);
      return left=>{
        const a=actual(left),l=label(left),tick=point(a,d.tick),center=point(l,d.radius);
        move(mark,center);move(pin,tick);
        lead.setAttribute("d","M"+tick+"L"+center);
        if(stem)stem.setAttribute("d","M"+point(a,153)+"L"+point(l,d.radius-d.dot));
      };
    });
    const coords=new Map();
    for(const node of svg.querySelectorAll("[data-point]")) {
      const {point:key,angle:end}=node.dataset,at=angle(points.get(key)?.angle,end);
      marks.push(left=>{
        const position=point(at(left),152);
        coords.set(key,position);move(node,position);
      });
    }
    const lines=Array.from(svg.querySelectorAll("[data-from]"),line=>{
      const {from,to}=line.dataset;
      return ()=>line.setAttribute("d","M"+coords.get(from)+"L"+coords.get(to));
    });
    const start=performance.now();
    function frame(t) {
      if(!svg.isConnected)return;
      const left=Math.max(0,1-(t-start)/440)**3;
      ring.setAttribute("transform","rotate("+(origin*left)+")");
      for(const update of marks)update(left);
      for(const update of lines)update();
      if(left)requestAnimationFrame(frame);
      else ring.removeAttribute("transform");
    }
    frame(start);
  }

  function draw(report,opts={}) {
    const p = opts.paper?paper:dark;
    const chart=report.chart, asc=chart.houses?.asc || 0;
    const options = { ids:majors.concat("node","chiron"),...opts,dual:!!report.outer };
    const label = tr("黄道星盘","Zodiac wheel");
    const inner = 153;
    let body = circle(335,p.edge,1,p.field)+ring(p,asc)+division(chart,p,asc,inner);
    body += circle(inner,p.rim,1,p.field)+circle(inner-5,p.soft,.55,"none",.68);
    body += path("M-146 0H146M0 -146V146",p.line,.7,.5,'stroke-dasharray="2 6"');
    for (let i=0;i<12;i++) body+=path(line(i*30,142,148),p.soft,.85);
    body += circle(37,p.soft,.65,"none",.38)+circle(31,p.soft,.75,"none",.3);
    body += '<path d="M0 -27 Q2 -1 23 0 Q2 1 0 27 Q-2 1 -23 0 Q-2 -1 0 -27Z" fill="'+p.rim+'" opacity=".55"/>';
    body += '<path d="M-12 -12L12 12M-12 12 12 -12" stroke="'+p.gold+'" stroke-width="1.5" opacity=".65"/>';
    if (options.lines!==false) body += chords(report,options,p,asc);
    body += axes(chart.houses,p);
    body += planetMarks(chart,options,p,asc,options.dual?198:221,false);
    if (options.dual) body+=planetMarks(report.outer,options,p,asc,241,true);
    return '<svg xmlns="http://www.w3.org/2000/svg" class="astro-wheel" viewBox="-380 -380 760 760" width="760" height="760" role="group" aria-label="'+label+'" font-family="Georgia,serif">'+body+'</svg>';
  }
  root.AstroWheel = {draw,arrange,transition,coord,group,path,point,line,symbol,text,circle,paper,dark,hues};
})(globalThis);
