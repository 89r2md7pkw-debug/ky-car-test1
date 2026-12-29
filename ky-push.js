self.addEventListener("install",event=>event.waitUntil(self.skipWaiting()));
self.addEventListener("activate",event=>event.waitUntil(self.clients.claim()));
self.addEventListener("push",event=>{
 const data=event.data?.json()||{},at=Number(data.at);
 const mins=Math.max(0,Math.ceil((at-Date.now())/60000));
 const due=new Date(at).toLocaleString("zh-TW",{timeZone:"Asia/Taipei",hour12:false,month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"});
 const stage=data.kind==="pickup30"?"取車":"還車";
 event.waitUntil(self.registration.showNotification("KY 公務車 · "+stage+"提醒",{
 body:"RGA-1223 預定 "+due+" "+stage+"，"+(mins>0?"剩餘 "+mins+" 分鐘。":"已到預定時間。"),
 tag:"ky-"+(data.booking||"vehicle")+"-"+(data.kind||"return60"),icon:"./ky-car.svg",requireInteraction:true
 }));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil((async()=>{
 const all=await clients.matchAll({type:'window',includeUncontrolled:true});
 const url=new URL('./',self.location);
 const open=all.find(c=>new URL(c.url).pathname===url.pathname);
 if(open)return open.focus();
 return clients.openWindow(new URL('#rental',url).href);
 })());
});