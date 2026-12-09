// Home layout audit: no stretched controls, no sideways scroll, no clipped text, phone and laptop. Needs CR_LIBRARY (unlocked library).
// usage: node harness.mjs <name> <w> <h> [js to eval after open]  -> /home/claude/audit/r-<name>.png
import { cpSync, mkdtempSync, readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import { createServer } from "node:http"; import { tmpdir } from "node:os"; import { join, extname } from "node:path"; import { createRequire } from "node:module";
import { fileURLToPath } from "node:url"; const root=join(fileURLToPath(new URL("..",import.meta.url))); const req=createRequire(root+"/");
const {chromium}=req("playwright");
const tmp=mkdtempSync(join(tmpdir(),"cr-h-"));
cpSync(root,tmp,{recursive:true,filter:s=>!/[\\/]\.git([\\/]|$)|[\\/]tests/.test(s)});
writeFileSync(join(tmp,"data/library.enc.json"),readFileSync(process.env.CR_LIBRARY||root+"/data/library.json"));
const MIME={".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".png":"image/png",".mp3":"audio/mpeg"};
const server=createServer((q,r)=>{let p=decodeURIComponent(q.url.split("?")[0]);if(p.endsWith("/"))p+="index.html";const f=join(tmp,p);if(!existsSync(f)||statSync(f).isDirectory()){r.writeHead(404);return r.end("nf")}r.writeHead(200,{"content-type":MIME[extname(f)]||"application/octet-stream"});r.end(readFileSync(f))});
await new Promise(ok=>server.listen(0,ok));
const URL_="http://localhost:"+server.address().port+"/";
const seed=readFileSync(join(tmp,"data/seed-gandork.json"),"utf8");


const SIZES=[[360,740],[390,844],[430,932],[760,900],[1000,800],[1435,840]];
let fails=0;
for(const [w,h] of SIZES){
  const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined});
  const ctx=await b.newContext({viewport:{width:+w,height:+h}});
  await ctx.addInitScript(()=>{try{localStorage.setItem("dnd-install-intro-v1","1");localStorage.setItem("dnd-storage-intro-v1","1");localStorage.setItem("dnd-install-dismissed","1")}catch(e){}});
  await ctx.addInitScript(s=>{Object.defineProperty(navigator,"webdriver",{get:()=>false});try{if(!localStorage.getItem("dnd-roster-v1")){const base=JSON.parse(s);const r={};for(let i=0;i<7;i++){r["c"+i]=Object.assign({},base,{id:"c"+i,name:"Hero Number "+i,physAsked:true});}r.c3.dead={cause:"Fell",at:Date.now()};r.c3.hp=Object.assign({},r.c3.hp,{cur:0});localStorage.setItem("dnd-roster-v1",JSON.stringify(r))}}catch(e){}},seed);
  const pg=await ctx.newPage();
  await pg.goto(URL_+"index.html");await pg.waitForTimeout(1500);
  await pg.evaluate(()=>{APP.prefs.hints=false;APP.modal=null;});
  const audit=()=>pg.evaluate(()=>{
    const bad=[];const vh=innerHeight;
    const q=(sel)=>[...document.querySelectorAll(sel)];
    // 1 controls taller than 120px or segmented controls over 64px
    q(".seg, .hm-nav button, .hm-ni, .hm-tabs button, .hm-row, .btn, button.hm-new, .hm-mode button, .hm-tb").forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&r.height>(e.classList.contains("hm-row")?110:70))bad.push("tall "+(e.className||e.tagName)+" "+Math.round(r.height)+"px")});
    // 2 horizontal overflow
    if(document.documentElement.scrollWidth>innerWidth+1)bad.push("page sideways scroll "+document.documentElement.scrollWidth);
    q(".home *").forEach(e=>{const r=e.getBoundingClientRect();if(!r.width)return;const cs=getComputedStyle(e);if(cs.position==="fixed")return;if(r.right>innerWidth+1&&!e.closest(".hscroll"))bad.push("past right edge "+(e.className||e.tagName)+" "+Math.round(r.right))});
    // 3 text clipped
    q(".home button, .home h2, .home .hm-ht, .home .hc-nm, .home .hcard *").forEach(e=>{if(e.children.length>2)return;const cs=getComputedStyle(e);if(e.scrollWidth>e.clientWidth+2&&cs.overflow!=="visible"&&cs.textOverflow!=="ellipsis")bad.push("clipped "+(e.className||e.tagName)+" "+(e.textContent||"").trim().slice(0,24))});
    // 4 overlaps of siblings in key containers
    for(const sel of [".hm-top",".hm-stats",".hm-lh",".hm-tabs",".hm-hero"]){const c=document.querySelector(sel);if(!c)continue;const k=[...c.children].map(x=>x.getBoundingClientRect()).filter(r=>r.width&&r.height);for(let i=0;i<k.length;i++)for(let j=i+1;j<k.length;j++){const a=k[i],b2=k[j];if(a.left<b2.right-2&&b2.left<a.right-2&&a.top<b2.bottom-2&&b2.top<a.bottom-2)bad.push("overlap in "+sel+" "+i+"/"+j)}}
    // 5 flex:1 stretch on column containers: children much taller than content
    q(".hm-list > *, .hm-side > *, .hm-main > *, .hm-low > *").forEach(e=>{const r=e.getBoundingClientRect();const kids=[...e.children].reduce((a,c)=>a+c.getBoundingClientRect().height,0);if(r.height>200&&e.children.length&&kids<r.height*0.5&&!/hgrid|hm-card|hm-rows/.test(e.className))bad.push("stretched "+e.className+" "+Math.round(r.height)+" vs content "+Math.round(kids))});
    return bad;
  });
  const syn=(a,d={})=>pg.evaluate(([a,d])=>{const x=document.createElement("button");x.dataset.a=a;Object.assign(x.dataset,d);document.body.appendChild(x);x.click();x.remove()},[a,d]);
  const shot=async()=>0;
  const out=[];
  out.push("player: "+JSON.stringify(await audit()));await shot("player");
  await pg.click("[data-a=homeLife][data-v=dead]");await pg.waitForTimeout(300);
  out.push("fallen tab: "+JSON.stringify(await audit()));await shot("fallen");
  await pg.click("[data-a=homeLife][data-v=living]").catch(()=>{});
  if(+w>=900)for(const t of ["plan","manage"]){await pg.click("[data-a=hmTab][data-v="+t+"]");await pg.waitForTimeout(200);out.push(t+": "+JSON.stringify(await audit()));}
  if(+w<900){await pg.click("[data-a=homeMenu]:visible");await pg.waitForTimeout(300);out.push("menu: "+JSON.stringify(await audit()));await shot("menu");await syn("closeModal");await pg.waitForTimeout(200);
    for(const v of ["rules","notes","home"]){await pg.click('.libbar button[data-v="'+v+'"]');await pg.waitForTimeout(400);const r=await pg.evaluate(()=>{const e=document.querySelector("#lib-root .libbar");const b=e&&e.getBoundingClientRect();return{bar:!!e&&getComputedStyle(document.querySelector("#lib-root")).display!=="none"&&b.bottom>=innerHeight-24,on:(document.querySelector('.libbar button[aria-current="page"]')||{}).textContent||"",screen:APP.screen,side:document.documentElement.scrollWidth>innerWidth+1}});const want={rules:"glossary",notes:"notes",home:"characters"}[v];out.push("bar on "+v+": "+JSON.stringify(r.bar&&r.on.trim().toLowerCase()===want&&!r.side?[]:["bar missing or wrong tab ("+JSON.stringify(r)+")"]))}
    }
    if(+w<900){await pg.click('.libbar button[data-v="more"]');await pg.waitForTimeout(400);
    {const r=await pg.evaluate(()=>{const m=document.querySelector(".modal.bsm");const b=m&&m.getBoundingClientRect();return{open:!!m,bottom:b?(innerWidth>=700||b.bottom>=innerHeight-1):false,rows:document.querySelectorAll(".modal.bsm .bsr").length,side:document.documentElement.scrollWidth>innerWidth+1}});out.push("more sheet: "+JSON.stringify(r.open&&r.bottom&&r.rows>=3&&!r.side?[]:["More sheet wrong "+JSON.stringify(r)]));await syn("closeModal");await pg.waitForTimeout(300);}}
  await shot("manage");
  await pg.click("[data-a=homeMode][data-v=dm]").catch(async()=>{await pg.evaluate(()=>{const x=[...document.querySelectorAll("[data-a=homeMode]")].find(e=>/dungeon/i.test(e.textContent));x&&x.click()})});
  await pg.waitForTimeout(400);
  out.push("dm: "+JSON.stringify(await audit()));await shot("dm");
  const bad=out.filter(l=>!/: \[\]$/.test(l));if(bad.length){fails++;console.log(w+"x"+h+" FAIL\n"+bad.join("\n"))}else console.log(w+"x"+h+" ok");await b.close();
}
server.close();
if(fails){console.log("homelayout: "+fails+" size(s) failed");process.exit(1)}
console.log("homelayout: all sizes ok");
