// 登入 Google 後，把書櫃存在 Google 雲端硬碟的一個資料夾裡（可以分享給朋友一起用）。
// 沒登入時，還是可以用 local.js 存在這個瀏覽器裡。
(function(){
  const CLIENT_ID="473521627151-s7qimnulbfdsuva6u9aqsend1d2cvv9l.apps.googleusercontent.com";
  const SCOPE="https://www.googleapis.com/auth/drive";
  const FOLDER_NAME="劇本圖書館";
  const API="https://www.googleapis.com/drive/v3",UP="https://www.googleapis.com/upload/drive/v3";
  const FOLDER_MIME="application/vnd.google-apps.folder";

  const L={claude:window.claude,backup:window.libBackup,file:window.libFile}; // 本機版
  const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}};
  const $=id=>document.getElementById(id);
  const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const ready=new Promise(r=>document.readyState==="loading"?document.addEventListener("DOMContentLoaded",r):r());
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));

  /* ---------- 畫面：登入卡片 ---------- */
  const css=`
  .gv{position:fixed;inset:0;z-index:200;display:grid;place-items:center;padding:20px;background:rgb(20 12 8/.55);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
  .gv[hidden]{display:none}
  .gvc{width:min(420px,100%);max-height:calc(100dvh - 40px);overflow:auto;background:#f8f3ea;color:#2a221d;border-radius:18px;padding:26px 24px 22px;box-shadow:0 20px 60px rgb(0 0 0/.45);text-align:center}
  .gvc h2{margin:0 0 6px;font-size:22px;letter-spacing:.1em}
  .gvc p{margin:8px 0;line-height:1.7;font-size:15px;color:#5a4a3e}
  .gvc .gbtn{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:48px;margin-top:12px;border-radius:12px;border:1.5px solid rgb(160 110 60/.35);background:#fff;color:#3a2618;font-size:16px;font-weight:700;cursor:pointer}
  .gvc .gbtn.main{background:#6e4a32;border-color:#6e4a32;color:#fff8ec}
  .gvc .gbtn:disabled{opacity:.6;cursor:default}
  .gvc .glink{margin-top:14px;background:none;border:0;color:#7a5a40;text-decoration:underline;font-size:14px;cursor:pointer;min-height:40px}
  .gvc input{width:100%;min-height:44px;border-radius:10px;border:1.5px solid rgb(160 110 60/.3);padding:0 12px;font-size:15px;margin-top:8px}
  .gvc .gerr{color:#a8302a;font-size:14px}
  .gvc .glist{display:grid;gap:8px;margin-top:10px;text-align:left}
  .gvc .glist button{min-height:52px;border-radius:12px;border:1.5px solid rgb(160 110 60/.3);background:#fff;text-align:left;padding:8px 14px;cursor:pointer;font-size:15px;color:#3a2618}
  .gvc .glist small{display:block;color:#7a6a5c;font-size:12.5px}
  .gbar{position:fixed;left:50%;bottom:18px;translate:-50% 0;z-index:190;background:#2a221d;color:#f8f3ea;border-radius:999px;padding:8px 10px 8px 18px;display:flex;gap:10px;align-items:center;font-size:14px;box-shadow:0 8px 30px rgb(0 0 0/.4)}
  .gbar[hidden]{display:none}
  .gbar button{min-height:36px;border-radius:999px;border:0;padding:0 14px;background:#f0e4d0;color:#3a2618;font-weight:700;cursor:pointer}
  .gacc{display:grid;gap:8px}.gacc .who{font-size:13.5px;line-height:1.6;word-break:break-all}
  .gacc .ctl{display:grid;place-items:center;cursor:pointer;font-size:15px}
  `;
  const G='<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
  let ov,card,bar;
  async function ui(){await ready;if(ov)return;
    const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
    ov=document.createElement("div");ov.className="gv";ov.hidden=true;ov.innerHTML='<div class="gvc" role="dialog" aria-modal="true" aria-labelledby="gvT"></div>';
    card=ov.firstChild;document.body.appendChild(ov);
    bar=document.createElement("div");bar.className="gbar";bar.hidden=true;bar.innerHTML='<span>登入過期了</span><button type="button">重新登入</button>';document.body.appendChild(bar)}
  function show(html){ov.hidden=false;card.innerHTML=html;return card}
  function hide(){ov.hidden=true}

  /* ---------- Google 登入 ---------- */
  let token=null,tokenExp=0,tc=null,me=null;
  const saved=JSON.parse(ls.get("gdTok")||"null");
  if(saved&&saved.exp>Date.now()+60000){token=saved.t;tokenExp=saved.exp}
  async function gis(){for(let i=0;i<200&&!(window.google&&google.accounts&&google.accounts.oauth2);i++)await sleep(50);
    if(!(window.google&&google.accounts&&google.accounts.oauth2))throw new Error("gis");}
  let pend=null;
  function initTC(){if(tc)return;
    tc=google.accounts.oauth2.initTokenClient({client_id:CLIENT_ID,scope:SCOPE,
      callback:r=>{const p=pend;pend=null;if(!p)return;
        if(r.error){p.no(r);return}
        if(!google.accounts.oauth2.hasGrantedAllScopes(r,SCOPE)){p.no({error:"scope"});return}
        token=r.access_token;tokenExp=Date.now()+(Number(r.expires_in)||3600)*1000;ls.set("gdTok",JSON.stringify({t:token,exp:tokenExp}));p.ok()},
      error_callback:e=>{const p=pend;pend=null;if(p)p.no(e||{error:"popup"})}})}
  // 一定要在按鈕的 click 裡直接呼叫，瀏覽器才不會擋掉登入視窗
  function askToken(prompt){return new Promise((ok,no)=>{if(!tc)return no({code:"gis"});pend={ok,no};
    const hint=ls.get("gdEmail");tc.requestAccessToken(Object.assign({prompt:prompt??""},hint?{login_hint:hint}:{}))})}

  // 登入過期時：顯示提示，等使用者按一下再續
  let reauthP=null;
  function reauth(){if(reauthP)return reauthP;
    token=null;ls.set("gdTok",null);
    reauthP=new Promise(ok=>{bar.hidden=false;const b=bar.querySelector("button");
      b.onclick=async()=>{b.disabled=true;try{await askToken("");bar.hidden=true;reauthP=null;ok()}catch(e){}b.disabled=false}});
    return reauthP}

  /* ---------- 雲端硬碟 API ---------- */
  async function api(url,opt={},raw){
    for(let tries=0;;tries++){
      if(!token||Date.now()>tokenExp-30000)await reauth();
      const h=Object.assign({},opt.headers,{Authorization:"Bearer "+token});
      let r;try{r=await fetch(url,Object.assign({},opt,{headers:h}))}catch(e){if(tries<2){await sleep(800*(tries+1));continue}throw{code:"unavailable",message:String(e)}}
      if(r.status===401){await reauth();continue}
      if((r.status===429||r.status>=500)&&tries<4){await sleep(600*2**tries);continue}
      if(!r.ok){let m="";try{m=(await r.json()).error.message}catch(e){}
        throw{status:r.status,code:r.status===403&&/quota|storage/i.test(m)?"quota_exceeded":r.status===403?"permission_denied":r.status===404?"not_found":r.status===507?"quota_exceeded":"unavailable",message:m}}
      return raw?r:(r.status===204?null:r.json())}}
  const q=s=>"'"+String(s).replace(/\\/g,"\\\\").replace(/'/g,"\\'")+"'";
  async function listAll(query,fields){let out=[],pt="";
    do{const u=`${API}/files?q=${encodeURIComponent(query)}&pageSize=1000&supportsAllDrives=true&includeItemsFromAllDrives=true&fields=${encodeURIComponent("nextPageToken,files("+fields+")")}${pt?"&pageToken="+pt:""}`;
      const r=await api(u);out=out.concat(r.files||[]);pt=r.nextPageToken||""}while(pt);return out}
  function multipart(meta,body,type){const b="lib"+Math.random().toString(36).slice(2);
    return{headers:{"Content-Type":"multipart/related; boundary="+b},
      body:new Blob([`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: ${type}\r\n\r\n`,body,`\r\n--${b}--`])}}
  async function upload(meta,blob,id){ // 大檔用可續傳上傳
    const type=blob.type||"application/octet-stream";
    const s=await api(`${UP}/files${id?"/"+id:""}?uploadType=resumable&supportsAllDrives=true&fields=id`,{method:id?"PATCH":"POST",
      headers:{"Content-Type":"application/json; charset=UTF-8","X-Upload-Content-Type":type,"X-Upload-Content-Length":String(blob.size)},body:JSON.stringify(meta)},true);
    const loc=s.headers.get("Location");if(!loc)throw{code:"unavailable",message:"no upload url"};
    const r=await fetch(loc,{method:"PUT",headers:{"Content-Type":type},body:blob});
    if(!r.ok)throw{code:r.status===403?"quota_exceeded":"unavailable",message:"upload "+r.status};return r.json()}
  async function removeFile(id){
    try{await api(`${API}/files/${id}?supportsAllDrives=true`,{method:"DELETE"})}
    catch(e){if(e.status===404)return;
      if(e.status===403){ // 不是檔案主人：改成丟進垃圾桶，再不行就移出資料夾
        try{await api(`${API}/files/${id}?supportsAllDrives=true`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({trashed:true})});return}catch(x){}
        await api(`${API}/files/${id}?removeParents=${folder}&supportsAllDrives=true`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:"{}"});return}
      throw e}}

  /* ---------- 找書櫃資料夾 ---------- */
  let folder=null,canEdit=true,folderInfo=null;
  const FF="id,name,owners(displayName,emailAddress),ownedByMe,capabilities(canAddChildren,canEdit),modifiedTime,webViewLink";
  async function loadFolder(id){const f=await api(`${API}/files/${id}?supportsAllDrives=true&fields=${encodeURIComponent(FF+",mimeType,trashed")}`);
    if(f.mimeType!==FOLDER_MIME||f.trashed)throw{code:"not_found"};return f}
  function useFolder(f){folder=f.id;folderInfo=f;canEdit=!!(f.capabilities&&f.capabilities.canAddChildren);ls.set("gdFolder",f.id)}
  const linkId=s=>{s=String(s||"").trim();const m=s.match(/folders\/([\w-]{10,})/)||s.match(/[?&]id=([\w-]{10,})/)||s.match(/^([\w-]{20,})$/);return m?m[1]:null};
  const owner=f=>f.ownedByMe?"你自己的":((f.owners&&f.owners[0]&&(f.owners[0].displayName||f.owners[0].emailAddress))||"別人")+" 分享的";

  async function pickFolder(){
    const keep=ls.get("gdFolder");
    if(keep){try{useFolder(await loadFolder(keep));return}catch(e){ls.set("gdFolder",null)}}
    show(`<h2 id="gvT">找書櫃中…</h2><p>正在雲端硬碟裡找「${FOLDER_NAME}」資料夾。</p>`);
    let found=[];
    try{found=await listAll(`mimeType='${FOLDER_MIME}' and trashed=false and (appProperties has {key='trpgLibrary' and value='1'} or name=${q(FOLDER_NAME)})`,FF)}catch(e){}
    if(found.length===1){useFolder(found[0]);return}
    return new Promise(done=>{
      const draw=(err)=>{
        const c=show(`<h2 id="gvT">${found.length?"選一個書櫃":"還沒有書櫃"}</h2>
          ${found.length?`<p>找到好幾個「${FOLDER_NAME}」，要打開哪一個呢？</p><div class="glist">${found.map((f,i)=>`<button type="button" data-i="${i}">${esc(f.name)}<small>${esc(owner(f))}</small></button>`).join("")}</div>`
            :`<p>這個帳號還看不到任何書櫃。</p><p>如果你是<b>書櫃主人</b>，就建一個新的；如果是朋友分享給你的，請主人先把資料夾分享給這個帳號，或把資料夾的連結貼在下面。</p>`}
          ${found.length?"":`<button type="button" class="gbtn main" id="gvNew">建立新書櫃</button>`}
          <input id="gvLink" placeholder="貼上書櫃資料夾的連結" inputmode="url">
          <button type="button" class="gbtn" id="gvGo">用這個連結打開</button>
          ${err?`<p class="gerr">${esc(err)}</p>`:""}
          <button type="button" class="glink" id="gvOut">換一個 Google 帳號</button>`);
        c.querySelectorAll(".glist button").forEach(b=>b.onclick=()=>{useFolder(found[+b.dataset.i]);done()});
        const nb=c.querySelector("#gvNew");if(nb)nb.onclick=async()=>{nb.disabled=true;nb.textContent="建立中…";
          try{const f=await api(`${API}/files?supportsAllDrives=true&fields=${encodeURIComponent(FF)}`,{method:"POST",headers:{"Content-Type":"application/json"},
            body:JSON.stringify({name:FOLDER_NAME,mimeType:FOLDER_MIME,appProperties:{trpgLibrary:"1"},description:"TRPG 劇本圖書館的資料，請不要手動修改裡面的檔案。"})});useFolder(f);done()}
          catch(e){draw("建立失敗，請再試一次。")}};
        c.querySelector("#gvGo").onclick=async()=>{const id=linkId(c.querySelector("#gvLink").value);if(!id){draw("看不懂這個連結，請貼雲端硬碟資料夾的網址。");return}
          try{useFolder(await loadFolder(id));done()}catch(e){draw("打不開這個資料夾。請確認主人已經分享給這個帳號。")}};
        c.querySelector("#gvOut").onclick=()=>signOut(true)};
      draw()})}

  /* ---------- 資料：每一筆存成資料夾裡的一個 JSON 檔 ---------- */
  // 路徑 scripts/abc/text/0  →  檔名 scripts~abc~text~0.json
  const fname=p=>p.split("/").join("~")+".json";
  const pname=n=>n.replace(/\.json$/,"").split("~").join("/");
  let idx=new Map(); // 檔名 → {id,modifiedTime}
  let cache=new Map(); // 檔案 id → {mt,data}，另外也存一份在瀏覽器裡，下次打開比較快
  let cdbP=null;const cdb=()=>cdbP||(cdbP=new Promise(ok=>{try{const r=indexedDB.open("trpg-gdcache",1);r.onupgradeneeded=()=>r.result.createObjectStore("c");r.onsuccess=()=>ok(r.result);r.onerror=()=>ok(null)}catch(e){ok(null)}}));
  async function cget(id){const d=await cdb();if(!d)return null;return new Promise(ok=>{try{const r=d.transaction("c").objectStore("c").get(id);r.onsuccess=()=>ok(r.result||null);r.onerror=()=>ok(null)}catch(e){ok(null)}})}
  async function cput(id,v){const d=await cdb();if(!d)return;try{d.transaction("c","readwrite").objectStore("c").put(v,id)}catch(e){}}
  function saveCache(){}
  async function refreshIdx(){
    const files=await listAll(`${q(folder)} in parents and trashed=false and mimeType='application/json'`,"id,name,modifiedTime");
    const m=new Map();for(const f of files){const o=m.get(f.name);if(!o||o.modifiedTime<f.modifiedTime)m.set(f.name,f)}idx=m;return m}
  async function readFile(f,small){
    let c=cache.get(f.id);if(c&&c.mt===f.modifiedTime)return c.data;
    c=await cget(f.id);if(c&&c.mt===f.modifiedTime){cache.set(f.id,c);return c.data}
    const r=await api(`${API}/files/${f.id}?alt=media&supportsAllDrives=true`,{},true);const data=JSON.parse(await r.text());
    c={mt:f.modifiedTime,data};cache.set(f.id,c);cput(f.id,c);return data}
  async function pool(list,n,fn){const out=new Array(list.length);let i=0;
    await Promise.all(Array.from({length:Math.min(n,list.length)},async()=>{while(i<list.length){const k=i++;try{out[k]=await fn(list[k])}catch(e){out[k]=undefined}}}));return out}
  async function findDoc(path){const n=fname(path);if(idx.has(n))return idx.get(n);
    const r=await listAll(`${q(folder)} in parents and trashed=false and name=${q(n)}`,"id,name,modifiedTime");
    if(r[0]){idx.set(n,r[0]);return r[0]}return null}
  async function writeDoc(path,data){const n=fname(path),f=await findDoc(path);
    const mp=multipart(f?{}:{name:n,parents:[folder],mimeType:"application/json"},JSON.stringify(data),"application/json");
    const r=await api(`${UP}/files${f?"/"+f.id:""}?uploadType=multipart&supportsAllDrives=true&fields=id,name,modifiedTime`,{method:f?"PATCH":"POST",headers:mp.headers,body:mp.body});
    idx.set(n,r);const c={mt:r.modifiedTime,data};cache.set(r.id,c);cput(r.id,c)}
  const clone=d=>JSON.parse(JSON.stringify(d));
  const snap=(id,data)=>({id,exists:data!==undefined&&data!==null,data:()=>data??undefined,metadata:{fromCache:false,hasPendingWrites:false}});
  const subs=[];
  async function query(col,fresh){if(fresh)await refreshIdx();
    const pre=fname(col).replace(/\.json$/,"")+"~",list=[...idx.values()].filter(f=>f.name.startsWith(pre)&&!f.name.slice(pre.length).includes("~"));
    const datas=await pool(list,6,f=>readFile(f,true));saveCache();
    const docs=list.map((f,i)=>snap(pname(f.name).split("/").pop(),datas[i])).filter(d=>d.exists);
    return{docs,size:docs.length,empty:!docs.length,metadata:{fromCache:false,hasPendingWrites:false},docChanges:()=>[]}}
  function notify(path){const col=path.split("/").slice(0,-1).join("/");subs.filter(s=>s.col===col).forEach(s=>query(col).then(s.fn).catch(()=>{}))}
  function guard(){if(!canEdit)throw{code:"invalid_argument",message:"read only"}}
  const wrap=e=>{if(e&&e.code==="permission_denied")return{code:"invalid_argument",message:"read only"};return e};
  const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
  function docRef(path){const id=path.split("/").pop();return{id,path,
    get:async()=>{const f=await findDoc(path);return snap(id,f?await readFile(f,!/\/(text|trans)\//.test(path)):undefined)},
    set:async d=>{guard();try{await writeDoc(path,clone(d))}catch(e){throw wrap(e)}notify(path)},
    update:async d=>{guard();const f=await findDoc(path);if(!f)throw{code:"invalid_argument",message:"not found"};
      const cur=await readFile(f,true);try{await writeDoc(path,Object.assign({},cur,clone(d)))}catch(e){throw wrap(e)}notify(path)},
    delete:async()=>{guard();const n=fname(path),f=await findDoc(path);if(f){try{await removeFile(f.id)}catch(e){throw wrap(e)}cache.delete(f.id)}idx.delete(n);notify(path)},
    onSnapshot:n=>{docRef(path).get().then(n).catch(()=>{});return()=>{}},
    collection:c=>colRef(path+"/"+c)}}
  function colRef(col){return{path:col,doc:id=>docRef(col+"/"+(id||rid())),get:()=>query(col,true),
    add:async d=>{const r=docRef(col+"/"+rid());await r.set(d);return r},
    onSnapshot:(n,e)=>{const s={col,fn:n};subs.push(s);query(col,true).then(n).catch(x=>e&&e({code:"unavailable",message:String(x&&x.message||x)}));return()=>{const i=subs.indexOf(s);if(i>=0)subs.splice(i,1)}}}}
  const db={collection:c=>colRef(c),doc:p=>docRef(p)};
  Object.defineProperty(db,"readOnly",{get:()=>!canEdit});

  // 每隔一段時間、或切回這個分頁時，去看看有沒有人更新
  let lastPoll=0;
  async function poll(){if(document.hidden||!folder||Date.now()-lastPoll<20000||!token)return;lastPoll=Date.now();
    const before=JSON.stringify([...idx.values()].map(f=>f.id+f.modifiedTime).sort());
    try{await refreshIdx()}catch(e){return}
    if(JSON.stringify([...idx.values()].map(f=>f.id+f.modifiedTime).sort())!==before)subs.forEach(s=>query(s.col).then(s.fn).catch(()=>{}))}

  /* ---------- 檔案（PDF、Word、封面） ---------- */
  function shrink(file){return new Promise((ok,no)=>{const img=new Image(),url=URL.createObjectURL(file);
    img.onload=()=>{const k=Math.min(1,700/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
      c.getContext("2d").drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);ok(c.toDataURL("image/jpeg",.82))};
    img.onerror=()=>no({code:"unsupported_type",message:"這張圖片讀不出來"});img.src=url})}
  async function putFile(blob,name){guard();
    const r=await upload({name:"file~"+rid()+"~"+(name||"file"),parents:[folder]},blob).catch(e=>{throw wrap(e)});return"gd:"+r.id}
  const assets={
    upload:async f=>{if(/^image\//.test(f.type)&&!/\.(pdf|docx?)$/i.test(f.name||"")){const d=await shrink(f);return{id:d,url:d}}
      return{id:await putFile(f,f.name),url:""}},
    list:async()=>({assets:[],usage:0}),
    delete:async id=>{id=String(id);if(id.startsWith("gd:")){try{await removeFile(id.slice(3))}catch(e){}}}};
  async function getFile(id){id=String(id);
    if(id.startsWith("gd:")){const r=await api(`${API}/files/${id.slice(3)}?alt=media&supportsAllDrives=true`,{},true);
      return r.blob()}
    return L.file?L.file(id):null}

  /* ---------- 把這個瀏覽器裡的書搬上去 ---------- */
  async function migrate(msg){
    const data=await L.backup.export(),files=new Map((data.files||[]).map(f=>[f.id,f]));
    const recs=data.records||[];let done=0;
    const metas=recs.filter(r=>/^scripts\/[^/]+$/.test(r.path));
    for(const r of recs){const d=Object.assign({},r.data);
      if(/^scripts\/[^/]+$/.test(r.path)){const moved=new Map();
        const mv=async v=>{v=String(v||"");if(!v.startsWith("idb:"))return v;if(moved.has(v))return moved.get(v);const f=files.get(v.slice(4));let n="";
          if(f){const b=await (await fetch(f.data)).blob();n=await putFile(new Blob([b],{type:f.type||b.type}),f.name)}moved.set(v,n);return n};
        for(const k of ["fileId","transFileId"])d[k]=await mv(d[k]);
        for(const k of ["files","transFiles"])if(Array.isArray(d[k])){const out=[];for(const x of d[k]){const id=await mv(x&&x.id);if(id)out.push({id,name:x.name})}d[k]=out}}
      await writeDoc(r.path,d);done++;msg(`搬移中… ${done} / ${recs.length}`)}
    subs.forEach(s=>query(s.col).then(s.fn).catch(()=>{}));
    ls.set("gdMoved:"+folder,"1");return metas.length}

  /* ---------- 側欄：帳號區 ---------- */
  async function sidebar(mode){await ready;const box=document.querySelector(".bk-io");if(!box)return;
    if(mode==="local"){const old=box.innerHTML;const b=document.createElement("button");b.type="button";b.className="ctl gbtn-side";b.style.cssText="display:flex;align-items:center;justify-content:center;gap:8px;margin-top:8px;cursor:pointer";
      b.innerHTML=G+"改用 Google 雲端硬碟";b.onclick=()=>{ls.set("gdMode",null);location.reload()};box.appendChild(b);return}
    const moved=ls.get("gdMoved:"+folder);let localN=0;
    try{const d=await L.claude.use("db"),s=await d.collection("scripts").get();localN=s.size}catch(e){}
    box.innerHTML=`雲端書櫃<div class="gacc">
      <div class="who">${esc(me?me.displayName||me.emailAddress:"")}<br><small>${esc(me?me.emailAddress:"")}</small><br><small>${canEdit?"可以新增和修改":"只能看，不能修改"}・${esc(owner(folderInfo))}書櫃</small></div>
      ${folderInfo&&folderInfo.webViewLink?`<a class="ctl" href="${esc(folderInfo.webViewLink)}" target="_blank" rel="noopener">在雲端硬碟打開資料夾</a>`:""}
      ${localN&&!moved&&canEdit?`<button type="button" class="ctl" id="gdMove">把這個瀏覽器的 ${localN} 本書搬上來</button>`:""}
      <button type="button" class="ctl" id="gdSwitch">換帳號／換書櫃</button>
      <button type="button" class="ctl" id="gdLocal">不登入，改用這個瀏覽器</button>
      <p class="iohint" id="gdMsg">資料存在 Google 雲端硬碟，換電腦登入一樣看得到。</p></div>`;
    const mv=$("gdMove");if(mv)mv.onclick=async()=>{if(!confirm(`要把這個瀏覽器裡的 ${localN} 本書搬到雲端書櫃嗎？\n（瀏覽器裡的不會刪掉）`))return;
      mv.disabled=true;try{const n=await migrate(t=>$("gdMsg").textContent=t);$("gdMsg").textContent=`搬好了，共 ${n} 本 🎉`;mv.remove()}
      catch(e){$("gdMsg").textContent="搬移中斷了，可以再按一次繼續。";mv.disabled=false}};
    $("gdSwitch").onclick=()=>signOut(true);
    $("gdLocal").onclick=()=>{ls.set("gdMode","local");location.reload()}}

  function signOut(reload){try{if(token&&window.google)google.accounts.oauth2.revoke(token,()=>{})}catch(e){}
    ["gdTok","gdFolder","gdEmail"].forEach(k=>ls.set(k,null));try{indexedDB.deleteDatabase("trpg-gdcache")}catch(e){}ls.set("gdMode",null);if(reload)location.reload()}

  /* ---------- 開始 ---------- */
  async function startCloud(){
    show(`<h2 id="gvT">圖書館</h2><p>準備中…</p>`);
    try{await gis();initTC()}catch(e){
      await new Promise(()=>{const c=show(`<h2 id="gvT">連不上 Google</h2><p>Google 登入工具載入失敗，請檢查網路後重新整理。</p><button type="button" class="gbtn" id="gvR">重新整理</button><button type="button" class="glink" id="gvLoc">先用這個瀏覽器的資料</button>`);
        c.querySelector("#gvR").onclick=()=>location.reload();c.querySelector("#gvLoc").onclick=()=>{ls.set("gdMode","local");location.reload()}})}
    if(!token){await new Promise(done=>{
      const draw=err=>{const c=show(`<h2 id="gvT">圖書館</h2>
        <p>登入 Google，書櫃就會存在雲端硬碟裡，<br>換電腦、跟朋友都能看到同一座書櫃。</p>
        <button type="button" class="gbtn" id="gvIn">${G}用 Google 登入</button>
        ${err?`<p class="gerr">${err}</p>`:""}
        <button type="button" class="glink" id="gvLoc">先不登入，用這個瀏覽器的資料</button>`);
        c.querySelector("#gvIn").onclick=async e=>{const b=e.currentTarget;b.disabled=true;
          try{await askToken(ls.get("gdEmail")?"":"select_account");done()}
          catch(x){const m=x&&x.error==="scope"?"登入時要勾選「查看、編輯…雲端硬碟」的權限，書櫃才能運作喔。":x&&(x.type==="popup_closed"||x.error==="popup")?"登入視窗被關掉或擋住了，再按一次試試。":"登入沒有成功，再試一次看看。";draw(m)}};
        c.querySelector("#gvLoc").onclick=()=>{ls.set("gdMode","local");location.reload()}};
      draw()})}
    show(`<h2 id="gvT">打開書櫃中…</h2><p>正在連到雲端硬碟。</p>`);
    try{me=(await api(`${API}/about?fields=user(displayName,emailAddress)`)).user;if(me&&me.emailAddress)ls.set("gdEmail",me.emailAddress)}catch(e){}
    await pickFolder();
    hide();ls.set("gdMode","drive");
    window.libFile=getFile;
    setInterval(poll,90000);document.addEventListener("visibilitychange",poll);window.addEventListener("focus",poll);
    sidebar("drive");
    return{db,assets}}

  let started=null;
  function start(){if(started)return started;
    started=(async()=>{await ui();
      if(ls.get("gdMode")==="local"){sidebar("local");return{db:await L.claude.use("db"),assets:await L.claude.use("assets")}}
      return startCloud()})();return started}
  window.claude={use:async n=>{const s=await start();return n==="db"?s.db:n==="assets"?s.assets:null}};
})();
