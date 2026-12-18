self.addEventListener('push',event=>{
 const data=event.data?.json()||{},at=Number(data.at);
 const mins=Math.max(0,Math.ceil((at-Date.now())/60000));
 const due=new Date(at).toLocaleString('zh-TW',{timeZone:'Asia/Taipei',hour12:false,month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
 event.waitUntil(self.registration.showNotification('KY 公務車 · 準備還車',{body:'RGA-1223 預定 '+due+' 還車，剩餘 '+mins+' 分鐘。',tag:'ky-return',icon:'./ky-car.svg'}));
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