// 讓網站把資料存在「這個瀏覽器」裡（IndexedDB），不需要任何伺服器。
(function(){
  const DBN="trpg-library",ST="docs";
  let idb=null,mem=null;
  function open(){
    if(idb||mem)return Promise.resolve();
    return new Promise(ok=>{
      try{const r=indexedDB.open(DBN,1);
        r.onupgradeneeded=()=>r.result.createObjectStore(ST,{keyPath:"path"});
        r.onsuccess=()=>{idb=r.result;ok()};
        r.onerror=()=>{mem=new Map();ok()}}
      catch(e){mem=new Map();ok()}})}
  function tx(mode,fn){return new Promise((ok,no)=>{
    if(mem){try{ok(fn(null))}catch(e){no(e)}return}
    const t=idb.transaction(ST,mode),s=t.objectStore(ST);let out;
    Promise.resolve(fn(s)).then(v=>out=v);
    t.oncomplete=()=>ok(out);t.onerror=()=>no({code:t.error&&t.error.name==="QuotaExceededError"?"quota_exceeded":"unavailable",message:String(t.error)})})}
  const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
  const get=p=>mem?Promise.resolve(mem.get(p)):tx("readonly",s=>req(s.get(p)));
  const put=(p,d)=>mem?(mem.set(p,{path:p,data:d}),Promise.resolve()):tx("readwrite",s=>req(s.put({path:p,data:d})));
  const del=p=>mem?(mem.delete(p),Promise.resolve()):tx("readwrite",s=>req(s.delete(p)));
  const all=()=>mem?Promise.resolve([...mem.values()]):tx("readonly",s=>req(s.getAll()));
  const clone=d=>JSON.parse(JSON.stringify(d));
  const snap=(id,rec)=>({id,exists:!!rec,data:()=>rec?rec.data:undefined,metadata:{fromCache:false,hasPendingWrites:false}});
  const subs=[];
  async function query(col){const pre=col+"/",rows=(await all()).filter(r=>r.path.startsWith(pre)&&!r.path.slice(pre.length).includes("/"));
    const docs=rows.map(r=>snap(r.path.slice(pre.length),r));return{docs,size:docs.length,empty:!docs.length,metadata:{fromCache:false,hasPendingWrites:false},docChanges:()=>[]}}
  function notify(path){const col=path.split("/").slice(0,-1).join("/");subs.filter(s=>s.col===col).forEach(s=>query(col).then(s.fn))}
  const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
  function docRef(path){const id=path.split("/").pop();return{id,path,
    get:async()=>{await open();return snap(id,await get(path))},
    set:async d=>{await open();await put(path,clone(d));notify(path)},
    update:async d=>{await open();const r=await get(path);if(!r)throw{code:"invalid_argument",message:"not found"};await put(path,Object.assign({},r.data,clone(d)));notify(path)},
    delete:async()=>{await open();await del(path);notify(path)},
    onSnapshot:(n)=>{open().then(()=>get(path)).then(r=>n(snap(id,r)));return()=>{}},
    collection:c=>colRef(path+"/"+c)}}
  function colRef(col){return{path:col,doc:id=>docRef(col+"/"+(id||rid())),get:async()=>{await open();return query(col)},
    add:async d=>{const r=docRef(col+"/"+rid());await r.set(d);return r},
    onSnapshot:(n,e)=>{const s={col,fn:n};subs.push(s);open().then(()=>query(col)).then(n).catch(x=>e&&e({code:"unavailable",message:String(x)}));return()=>{const i=subs.indexOf(s);if(i>=0)subs.splice(i,1)}}}}
  // 封面圖片：壓小後直接存起來
  function shrink(file){return new Promise((ok,no)=>{
    const img=new Image(),url=URL.createObjectURL(file);
    img.onload=()=>{const k=Math.min(1,700/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
      c.getContext("2d").drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);ok(c.toDataURL("image/jpeg",.82))};
    img.onerror=()=>no({code:"unsupported_type",message:"這張圖片讀不出來"});img.src=url})}
  const assets={upload:async f=>{if(!/^image\//.test(f.type))throw{code:"unsupported_type",message:"這個版本不保存檔案本身"};const d=await shrink(f);return{id:d,url:d}},list:async()=>({assets:[],usage:0}),delete:async()=>{}};
  const db={collection:c=>colRef(c),doc:p=>docRef(p)};
  window.claude={use:async n=>n==="db"?db:n==="assets"?assets:null};
  // 備份
  window.libBackup={
    export:async()=>{await open();return{app:"trpg-library",version:1,time:new Date().toISOString(),records:await all()}},
    import:async obj=>{if(!obj||obj.app!=="trpg-library"||!Array.isArray(obj.records))throw new Error("format");await open();
      for(const r of obj.records)if(r&&typeof r.path==="string"&&r.data&&typeof r.data==="object")await put(r.path,r.data);
      subs.forEach(s=>query(s.col).then(s.fn));return obj.records.length}};
})();
