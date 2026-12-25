/* 没有网络时，用上次看过的版本。有网络时永远先拿最新的，不会卡在旧版。
   只存网页本身；进度和 Google Sheet 的请求不经过这里，大文件（PDF、PPT、Excel）不存。 */
const NAME="sanda-1",CORE=["./","index.html","progress.html","data.json","logo.jpg","favicon.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(NAME).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith("sanda-")&&n!==NAME).map(n=>caches.delete(n)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);
  if(e.request.method!=="GET"||u.origin!==location.origin||/\.(pdf|pptx|xlsx)$/.test(u.pathname))return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(NAME).then(x=>x.put(e.request,c));}return r;})
    .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||Response.error())));});
