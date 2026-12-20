
const CACHE='tss-assets-v1';
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(!/\/assets\/[^/]+\.(jpg|png|mp4)$/.test(url.pathname)) return;
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    let res=await cache.match(url.pathname);
    if(!res){
      const r=await fetch(url.pathname+'.b64');
      if(!r.ok) return r;
      const text=await r.text();
      const bin=atob(text.trim());
      const bytes=new Uint8Array(bin.length);
      for(let i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
      const type=url.pathname.endsWith('.mp4')?'video/mp4':url.pathname.endsWith('.png')?'image/png':'image/jpeg';
      res=new Response(bytes,{headers:{'Content-Type':type,'Cache-Control':'public, max-age=31536000, immutable','Accept-Ranges':'bytes'}});
      cache.put(url.pathname,res.clone());
    }
    const range=e.request.headers.get('range');
    if(range){
      const buf=await res.clone().arrayBuffer();
      const m=/bytes=(\d+)-(\d*)/.exec(range);
      if(m){const start=+m[1],end=m[2]?+m[2]:buf.byteLength-1;
        return new Response(buf.slice(start,end+1),{status:206,headers:{'Content-Type':res.headers.get('Content-Type'),'Content-Range':`bytes ${start}-${end}/${buf.byteLength}`,'Accept-Ranges':'bytes','Content-Length':String(end-start+1)}});}
    }
    return res;
  })());
});
