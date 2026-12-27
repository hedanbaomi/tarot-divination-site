/* Resolve the opening sky separately from archives and telemetry. The IP
   estimate is ephemeral. Only the explicit Save action calls saveHome. */
(function(root) {
  "use strict";
  const P=root.AstroPlaces,V=root.AstroView;
  const {tr,en,esc,el}=V;
  const endpoint="https://telemetry.luotianyi.fun/v1/sky-location";
  const origins=["https://hedanbaomi.github.io","https://appassets.androidplatform.net"];
  const fallback=()=>P.search("北京",1)[0];
  const label=home=>en()?home.nameEn:home.name;
  function cityData({name,nameEn,zone,lat,lon}) {
    return {name,nameEn,zone,lat,lon};
  }
  function fromEstimate(value) {
    if(!value||typeof value!=="object")return null;
    const {city,zone,lat,lon}=value;
    if(typeof city!=="string"||!city.trim()||city.length>100||/[\x00-\x1f\x7f]/.test(city)||
        typeof zone!=="string"||zone.length>80||!/^[A-Za-z][\w+./-]*$/.test(zone)||
        !Number.isFinite(lat)||Math.abs(lat)>=90||!Number.isFinite(lon)||Math.abs(lon)>180)return null;
    try { P.local(Date.now(),zone); } catch (_) {return null;}
    // Only translate a city when both the name and geography agree. A shared
    // spelling cannot justify replacing the returned location with a namesake.
    const entries=P.search(city,20).filter(row=>row.zone===zone&&
      (row.nameEn.toLowerCase()===city.toLowerCase()||row.name===city)&&
      Math.abs(row.lat-lat)<.5&&Math.abs(row.lon-lon)<.5);
    const nearest=entries.sort((a,b)=>Math.hypot(a.lat-lat,a.lon-lon)-Math.hypot(b.lat-lat,b.lon-lon))[0];
    return nearest?cityData(nearest):{name:city.trim(),nameEn:city.trim(),lat,lon,zone};
  }
  async function estimate(signal) {
    const response=await root.fetch(endpoint,{method:"GET",credentials:"omit",cache:"no-store",
      redirect:"error",referrerPolicy:"no-referrer",signal});
    return response.status===200?fromEstimate(await response.json()):null;
  }
  function loadHome() {
    try { return root.AstroStore.loadHome(); }
    catch (_) { return undefined; }
  }
  function start() {
    const home=loadHome();
    if(home) {
      try {
        P.localInput(Date.now(),home.zone);
        return {home,status:"saved"};
      } catch (_) {
        return {home:fallback(),status:"unsupported"};
      }
    }
    if(home===undefined)return {home:fallback(),status:"unavailable"};
    const available=origins.includes(root.location.origin)&&root.navigator.onLine!==false&&
      typeof root.fetch==="function"&&typeof root.AbortController==="function";
    return {home:fallback(),status:available?"pending":"fallback"};
  }
  function caption(status) {
    return V.get({
      saved:["默认地点","Saved"],ip:["IP 估算","IP estimate"],pending:["定位中","Locating"],
      fallback:["备用参考地","Fallback"],manual:["参考地","Reference"],unavailable:["地点读取失败","Storage unavailable"],
      unsupported:["默认时区不可用，暂用","Unsupported time zone · using"]
    }[status]);
  }
  function choose(location,app,apply,reset) {
    const saved=loadHome();
    let selected=location.home;
    app.sheet(tr("天象盘参考地","Sky chart location"),`<div class="stack">
      <p class="note">${tr("参考地决定上升、宫位和当地时间。IP 估算可能有偏差，排个人星盘时请核对出生地。","This location sets the angles, houses and local time. IP estimates are approximate. Check the birthplace for a natal chart.")}</p>
      <label>${tr("更换城市","Change city")}<input id="reference-query" type="search" autocomplete="off" placeholder="${tr("输入城市、区县或拼音","Type a city or district")}"></label>
      <div class="reference-options" id="reference-options"></div>
      <div class="reference-choice" id="reference-choice" aria-live="polite"></div>
      <small>${location.status==="unsupported"&&saved?
        tr("当前设备不支持已保存的时区，请重新选择参考地。","The saved time zone is unavailable on this device. Select a different reference city.")+" "+esc(label(saved))+" · "+esc(saved.zone):
        saved===undefined?tr("无法读取默认地点，本次未请求 IP 估算。可重新保存或清除默认地点。","Could not read your saved city. No IP estimate was requested. Save a new default or clear the old one."):
        saved?tr("下次打开使用已保存的地点","Current default")+" · "+esc(label(saved)):
        tr("未保存默认地点，每次打开会重新按 IP 估算。","No saved default. Each visit will request a fresh IP estimate.")}</small>
      <div class="error" id="reference-error" role="alert"></div>
      <div class="reference-actions wrap">
        ${saved!==null?`<button class="subtle" type="button" id="reference-reset">${tr("清除默认，改用 IP","Clear default and use IP")}</button>`:""}
        <button type="button" id="reference-once" class="btn">${tr("仅本次使用","Use once")}</button>
        <button type="button" id="reference-save" class="primary">${tr("保存为默认地点","Save as default")}</button>
      </div></div>`);
    const input=el("reference-query"),list=el("reference-options");
    const showChoice=()=>{
      el("reference-choice").textContent=selected?[label(selected),selected.zone,
        selected.lat.toFixed(2)+"°, "+selected.lon.toFixed(2)+"°"].join(" · "):tr("请从上方选择城市。","Choose a city above.");
      el("reference-once").disabled=el("reference-save").disabled=!selected;
      el("reference-error").textContent="";
    };
    const fill=()=>{
      const query=input.value.trim();
      const cities=query?P.search(query,12):["北京","上海","香港","台北","London","New York"].flatMap(q=>P.search(q,1));
      list.replaceChildren();
      if(!cities.length)list.textContent=tr("未找到城市。可通过「跳转」手动设置经纬度和时区。","No match. Use Go to for manual coordinates and time zone.");
      for(const city of cities) {
        const b=document.createElement("button");
        b.type="button";b.setAttribute("aria-pressed",String(city.lat===selected?.lat&&city.lon===selected?.lon));
        b.innerHTML=`<span>${esc(label(city))} <small>${esc(city.zone)}</small></span><small>${city.lat.toFixed(2)}°, ${city.lon.toFixed(2)}°</small>`;
        b.onclick=()=>{
          selected=cityData(city);
          for(const row of list.children)row.setAttribute("aria-pressed",String(row===b));
          showChoice();
        };
        list.append(b);
      }
      list.scrollTop=0;
    };
    input.oninput=()=>{selected=null;fill();showChoice();};
    input.onkeydown=e=>{
      if(e.key==="ArrowDown")list.firstElementChild?.focus();
      if(e.key==="Enter"&&!e.isComposing&&list.childElementCount===1)list.firstElementChild.click();
    };
    const save=permanent=>{
      if(!selected)return;
      try {
        apply(cityData(selected),permanent);
        app.close();
      } catch (_) {
        el("reference-error").textContent=tr("无法应用地点。请检查本机存储，或选择仅本次使用。","Unable to apply this location. Check device storage or choose Use once.");
      }
    };
    el("reference-once").onclick=()=>save(false);
    el("reference-save").onclick=()=>save(true);
    if(saved!==null)el("reference-reset").onclick=()=>{
      try {root.AstroStore.clearHome();app.close();reset();}
      catch (_) { el("reference-error").textContent=tr("未能清除默认地点。","Could not clear the saved location."); }
    };
    fill();showChoice();
  }
  root.AstroSky={start,choose,caption,estimate,fromEstimate,cityData};
})(globalThis);
