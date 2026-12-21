async function photoProof(secret,url,nonce){
 const enc=new TextEncoder();
 const k=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const result=await crypto.subtle.sign("HMAC",k,enc.encode("KY-photo-connect-v1|"+url+"|"+nonce));
 return Array.from(new Uint8Array(result),b=>b.toString(16).padStart(2,"0")).join("");
}
const origin="https://89r2md7pkw-debug.github.io";
const backend="https://ixhdwijfaoyzluyyaczw.supabase.co/functions/v1/ky-office?op=relay";
const headers={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization,content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
const reply=(body,status=200)=>Response.json(body,{status,headers});
const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),n=>n.toString(16).padStart(2,"0")).join("");
async function transfer(url,opts={}){
 const u=new URL(url);
 if(u.protocol!=="https:"||![".sharepoint.com",".1drv.com",".onedrive.com",".sharepointonline.com"].some(d=>u.hostname.endsWith(d)))throw Error();
 const r=await fetch(u,{...opts,redirect:"error",signal:AbortSignal.timeout(30000)});
 if(!r.ok)throw Error();
 return r;
}
export default {
 async fetch(req,env){
  const route=new URL(req.url);
  if(route.pathname==="/ky-connect"&&req.method==="POST"){
    const nonce=req.headers.get("x-ky-challenge");
    if(!/^[a-f0-9-]{36}$/.test(nonce||"")||!(env.KY_PHOTO_SECRET?.length>=32))return reply({},403);
    return reply({proof:await photoProof(env.KY_PHOTO_SECRET,route.origin,nonce)});
  }
  if(req.method==="GET"&&route.pathname==="/")return new Response("KY 公務車照片服務已部署。請複製本頁網址，回到管理後台的「Cloudflare 照片設定」驗證連線。",{headers:{"content-type":"text/plain;charset=utf-8","cache-control":"no-store"}});
  if(req.headers.get("Origin")!==origin)return reply({},403);
  if(req.method==="OPTIONS")return new Response(null,{headers});
  const auth=req.headers.get("authorization");
  if(req.method!=="POST"||!auth?.startsWith("Bearer ")||!(env.KY_PHOTO_SECRET?.length>=32))return reply({},403);
  const u=new URL(req.url),op=u.searchParams.get("op"),path=u.searchParams.get("path");
  if(!["photo","upload"].includes(op)||!path||path.length>128)return reply({},400);
  const ask=async(step,data={})=>{
    const res=await fetch(backend,{method:"POST",redirect:"error",headers:{authorization:auth,"x-ky-photo":env.KY_PHOTO_SECRET,"Content-Type":"application/json"},body:JSON.stringify({step,path,...data})});
    if(res.status===404&&step==="read"&&(await res.json()).legacy)return {legacy:true};
    if(!res.ok)throw Error();
    return res.json();
  };
  try{
    if(op==="photo"){
      const item=await ask("read");
      if(item.legacy)return reply({legacy:true},404);
      const bytes=await (await transfer(item.url)).arrayBuffer();
      if(await hash(bytes)!==item.digest)throw Error();
      return new Response(bytes,{headers:{...headers,"Content-Type":"image/jpeg"}});
    }
    const size=Number(req.headers.get("content-length"));
    if(!Number.isInteger(size)||size<3||size>6000000)return reply({},413);
    const bytes=new Uint8Array(await req.arrayBuffer());
    if(bytes.length!==size||bytes[0]!==255||bytes[1]!==216)return reply({},400);
    const digest=await hash(bytes);
    const item=await ask("prepare",{digest});
    let id=item.id;
    if(!item.existing){
      const res=await transfer(item.url,{method:"PUT",headers:{"Content-Type":"application/octet-stream","Content-Range":"bytes 0-"+(size-1)+"/"+size},body:bytes});
      id=(await res.json()).id;
    }
    if(!id)throw Error();
    const verify=await ask("verify",{digest,id});
    if(!verify.tag||await hash(await (await transfer(verify.url)).arrayBuffer())!==digest)throw Error();
    const done=await ask("commit",{digest,id,tag:verify.tag});
    if(!done.ok)throw Error();
    return reply({ok:true});
  }catch{return reply({error:"OneDrive 照片傳輸或核對失敗，請稍後重試。"},502);}
 }
};