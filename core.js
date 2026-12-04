'use strict';
const CFG={url:'https://sqxhttkblxkwvxckniev.supabase.co',key:'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNxeGh0dGtibHhrd3Z4Y2tuaWV2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3MzQ3MDcsImV4cCI6MjExMTMxMDcwN30.mdCY56cK6M_eD9OGzvT7lCJOQj5jFrTyVR5M92DnBUw',admin:'mrbasem2781989@gmail.com',cloud:true};
const $=(s,r=document)=>r.querySelector(s);
const logoSrc=()=>((S.set&&S.set.logo)||'logo.svg');
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,9);
const p2=n=>String(n).padStart(2,'0');
const dstr=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const pd=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const addD=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return dstr(d)};
const today=()=>dstr(new Date());
const nowT=()=>{const d=new Date();return p2(d.getHours())+':'+p2(d.getMinutes())};
const diffD=(a,b)=>Math.round((pd(a)-pd(b))/864e5);
const MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const DAYS=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const fmtT=t=>{if(!t)return'';const[h,m]=t.split(':').map(Number);const ap=h>=12?'م':'ص';const hh=h%12||12;return hh+':'+p2(m)+' '+ap};
const fmtD=s=>{if(!s)return'';const d=pd(s);return DAYS[d.getDay()]+' '+d.getDate()+' '+MONTHS[d.getMonth()]+' '+d.getFullYear()};
const fmtDs=s=>{if(!s)return'';const d=pd(s);return d.getDate()+' '+MONTHS[d.getMonth()]};
const fmtTs=ms=>{if(!ms)return'';const d=new Date(ms);return dstr(d)+' '+fmtT(p2(d.getHours())+':'+p2(d.getMinutes()))};
const weekStart=s=>{const d=pd(s);const k=(d.getDay()+1)%7;return addD(s,-k)}; // Saturday start
const ST={new:'جديدة',doing:'قيد التنفيذ',paused:'متوقفة مؤقتًا',done:'مكتملة'};
const PR={normal:'عادي',important:'مهم',urgent:'عاجل'};
const DEFCATS=['خدمات إلكترونية','خدمات حكومية','تصميم وطباعة','خدمات تعليمية','إدارة المركز','مدرسة','شخصي'];

/* ---------- storage ---------- */
let DB=null;
const S={user:null,mode:'local',tasks:new Map(),clients:new Map(),debts:new Map(),services:new Map(),backups:new Map(),set:{},cfg:{cats:DEFCATS,sound:'bell',repeat:true,beforeDef:30,afterDef:30},profiles:[],view:'home',filter:'all',sync:'idle',lastSync:0,calMode:'month',calDate:today(),repSet:null,clientQ:'',logQ:'',taskQ:''};
function openDB(name){return new Promise((res,rej)=>{const r=indexedDB.open(name,1);r.onupgradeneeded=()=>{const d=r.result;const s=d.createObjectStore('recs',{keyPath:'id'});s.createIndex('kind','kind');d.createObjectStore('meta',{keyPath:'k'})};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
const tx=(st,mode='readonly')=>DB.transaction(st,mode).objectStore(st);
const prom=r=>new Promise((res,rej)=>{r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const dbPut=rec=>prom(tx('recs','readwrite').put(rec));
const dbGet=id=>prom(tx('recs').get(id));
const dbKind=k=>prom(tx('recs').index('kind').getAll(k));
const metaGet=async k=>{const r=await prom(tx('meta').get(k));return r?r.v:undefined};
const metaSet=(k,v)=>prom(tx('meta','readwrite').put({k,v}));
async function loadAll(){S.tasks.clear();S.clients.clear();S.debts.clear();S.services.clear();
 for(const r of await dbKind('debt'))if(!r.deleted)S.debts.set(r.id,r);
 for(const r of await dbKind('service'))if(!r.deleted)S.services.set(r.id,r);
 for(const r of await dbKind('backup'))if(!r.deleted)S.backups.set(r.id,r);
 {const st=await dbGet('appset');S.set=(st&&!st.deleted)?(st.data||{}):{}}
 for(const r of await dbKind('task'))if(!r.deleted)S.tasks.set(r.id,r);
 for(const r of await dbKind('client'))if(!r.deleted)S.clients.set(r.id,r);
 const c=await dbGet('cfg');if(c&&c.data)Object.assign(S.cfg,c.data);
 S.profiles=(await metaGet('profiles'))||[];S.lastSync=(await metaGet('lastSync'))||0;S.last=(await metaGet('last'))||0}

/* ---------- records ---------- */
async function saveRec(kind,id,data,extra={}){
 const old=(kind==='task'?S.tasks:kind==='client'?S.clients:kind==='debt'?S.debts:null)?.get(id)||await dbGet(id);
 const rec={id,kind,owner:old?old.owner:S.user.id,assignee:extra.assignee!==undefined?extra.assignee:(old?old.assignee:null),data,updated_at:Math.max(Date.now(),(old?old.updated_at:0)+1),deleted:!!extra.deleted,dirty:1};
 await dbPut(rec);
 if(kind==='task'){rec.deleted?S.tasks.delete(id):S.tasks.set(id,rec)}
 if(kind==='client'){rec.deleted?S.clients.delete(id):S.clients.set(id,rec)}
 if(kind==='debt'){rec.deleted?S.debts.delete(id):S.debts.set(id,rec)}
 if(kind==='service'){rec.deleted?S.services.delete(id):S.services.set(id,rec)}
 if(kind==='backup'){rec.deleted?S.backups.delete(id):S.backups.set(id,rec)}
 if(kind==='setting'){S.set=rec.deleted?{}:data}
 scheduleSync();return rec}
const saveTask=(t,assignee)=>saveRec('task',t.id,t,{assignee:assignee!==undefined?assignee:undefined});
async function delRec(rec){await saveRec(rec.kind,rec.id,rec.data,{deleted:true,assignee:rec.assignee})}

/* ---------- auth + sync ---------- */
function getSession(){try{return JSON.parse(localStorage.getItem('mbt_session'))}catch(e){return null}}
function setSession(s){s?localStorage.setItem('mbt_session',JSON.stringify(s)):localStorage.removeItem('mbt_session')}
async function authCall(path,body){const r=await fetch(CFG.url+'/auth/v1/'+path,{method:'POST',headers:{apikey:CFG.key,'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error_description||j.msg||j.message||('خطأ '+r.status));return j}
function mkSession(j){return{access:j.access_token,refresh:j.refresh_token,exp:Date.now()+(j.expires_in||3600)*1000,user:{id:j.user.id,email:(j.user.email||'').toLowerCase(),name:(j.user.user_metadata&&j.user.user_metadata.name)||''}}}
async function token(){const s=getSession();if(!s)throw new Error('no session');
 if(s.exp-Date.now()<90000&&navigator.onLine){try{const j=await authCall('token?grant_type=refresh_token',{refresh_token:s.refresh});const n=mkSession(j);setSession(n);return n.access}catch(e){if(/Invalid|expired|revoked|not found/i.test(e.message)){S.authLost=true}throw e}}
 return s.access}
async function api(path,opt={}){const t=await token();const r=await fetch(CFG.url+path,{...opt,headers:{apikey:CFG.key,Authorization:'Bearer '+t,'Content-Type':'application/json',...(opt.headers||{})}});
 if(!r.ok){const tx=await r.text();throw new Error(r.status+' '+tx.slice(0,200))}
 const tt=await r.text();return tt?JSON.parse(tt):null}
let syncT=null,syncing=false;
function scheduleSync(){if(S.mode!=='cloud')return;clearTimeout(syncT);syncT=setTimeout(sync,700)}
async function sync(){
 if(S.mode!=='cloud'||syncing)return;
 if(!navigator.onLine){S.sync='off';paintSync();return}
 syncing=true;S.sync='busy';paintSync();
 try{
  let dirty=(await prom(tx('recs').getAll())).filter(r=>r.dirty);
  let conflict=false;
  if(dirty.length){
   const ids=dirty.map(r=>r.id);
   const srv=await api('/rest/v1/mbt_records?select=id,updated_at&id=in.('+ids.map(encodeURIComponent).join(',')+')');
   const sm=new Map((srv||[]).map(r=>[r.id,r.updated_at]));
   const newer=ids.filter(id=>sm.has(id)&&sm.get(id)>((dirty.find(r=>r.id===id)||{}).updated_at||0));
   if(newer.length){const rows=await api('/rest/v1/mbt_records?select=*&id=in.('+newer.map(encodeURIComponent).join(',')+')');
    for(const r of rows||[])await dbPut({...r,dirty:0});conflict=true}
   dirty=dirty.filter(r=>!newer.includes(r.id))}
  for(let i=0;i<dirty.length;i+=20){const b=dirty.slice(i,i+20);
   await api('/rest/v1/mbt_records?on_conflict=id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(b.map(r=>({id:r.id,kind:r.kind,owner:r.owner,assignee:r.assignee||null,data:r.data,updated_at:r.updated_at,deleted:!!r.deleted})))});
   for(const r of b){const cur=await dbGet(r.id);if(cur&&cur.updated_at===r.updated_at){cur.dirty=0;await dbPut(cur)}}}
  let last=S.last||0,changed=false;
  for(let n=0;n<40;n++){
   const rows=await api('/rest/v1/mbt_records?updated_at=gte.'+last+'&order=updated_at.asc&limit=300');
   if(!rows||!rows.length)break;
   for(const r of rows){const loc=await dbGet(r.id);
    if(loc&&loc.dirty&&loc.updated_at>r.updated_at)continue;
    if(loc&&!loc.dirty&&loc.updated_at===r.updated_at)continue;
    await dbPut({...r,dirty:0});changed=true}
   const mx=rows[rows.length-1].updated_at;if(mx<=last&&rows.length<300)break;if(mx<=last)break;last=mx;if(rows.length<300)break}
  S.last=last;await metaSet('last',last);
  try{const pr=await api('/rest/v1/mbt_profiles?select=*');S.profiles=pr||[];await metaSet('profiles',S.profiles)}catch(e){}
  if(changed||conflict)await loadAll();
  S.sync='ok';S.lastSync=Date.now();await metaSet('lastSync',S.lastSync);
  if(changed&&typeof onDataChanged==='function')onDataChanged();
 }catch(e){console.warn('sync',e);S.sync=navigator.onLine?'err':'off';S.syncErr=String(e.message||e)}
 syncing=false;paintSync()}
function paintSync(){const el=$('#syncb');if(!el)return;const m={ok:['ok','متزامن'],busy:['off','جارٍ المزامنة…'],off:['off','بدون إنترنت'],err:['err','تعذرت المزامنة'],idle:['off','—']}[S.sync]||['off','—'];
 if(S.mode!=='cloud'){el.innerHTML='<span class="dot off"></span>على هذا الجهاز';return}
 const dirty=S.pending||0;el.innerHTML='<span class="dot '+m[0]+'"></span>'+m[1]}
window.addEventListener('online',()=>{sync()});window.addEventListener('offline',()=>{S.sync='off';paintSync()});
setInterval(()=>{if(S.mode==='cloud')sync()},30000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')sync()});

/* ---------- task model ---------- */
const cats=()=>S.cfg.cats&&S.cfg.cats.length?S.cfg.cats:DEFCATS;
function myTasks(){const out=[];for(const r of S.tasks.values()){
  if(S.user.role!=='admin'&&r.assignee!==S.user.id&&r.owner!==S.user.id)continue;
  if(S.user.role==='admin'){const f=S.filter;if(f==='me'&&!(r.assignee===S.user.id||(!r.assignee&&r.owner===S.user.id)))continue;if(f!=='all'&&f!=='me'&&r.assignee!==f&&!(!r.assignee&&r.owner===f))continue}
  out.push(r)}return out}
function recKeys(t,a,b){const st=t.startDate;if(!st)return[];const r=t.rec;const from=a>st?a:st;let to=r.until&&r.until<b?r.until:b;const keys=[];if(from>to)return keys;
 const sd=pd(st);const days=r.days&&r.days.length?r.days:[sd.getDay()];
 for(let d=from;d<=to;d=addD(d,1)){const dd=pd(d);let ok=false;
  if(r.freq==='daily')ok=diffD(d,st)%(r.every||1)===0;
  else if(r.freq==='weekly')ok=days.includes(dd.getDay());
  else if(r.freq==='monthly'){const len=new Date(dd.getFullYear(),dd.getMonth()+1,0).getDate();ok=dd.getDate()===Math.min(sd.getDate(),len)}
  else if(r.freq==='yearly')ok=dd.getDate()===sd.getDate()&&dd.getMonth()===sd.getMonth();
  if(ok)keys.push(d)}
 return keys}
function occsOf(rec,from,to){const t=rec.data;const out=[];if(!t.startDate)return out;
 if(t.rec&&t.rec.freq){for(const k of recKeys(t,addD(from,-60),addD(to,60))){const o=t.occ&&t.occ[k];const mv=o&&o.moved;const date=mv?mv.date:k;const time=mv?mv.time:t.startTime;if(date>=from&&date<=to)out.push({rec,t,key:k,date,time,o:o||{}})}}
 else{if(t.startDate>=from&&t.startDate<=to)out.push({rec,t,key:'_',date:t.startDate,time:t.startTime,o:(t.occ&&t.occ._)||{}})}
 return out}
function occs(from,to){const out=[];for(const r of myTasks())out.push(...occsOf(r,from,to));
 out.sort((a,b)=>(a.date+(a.time||'99:99')).localeCompare(b.date+(b.time||'99:99')));return out}
const stOf=o=>o.o.status||'new';
function isLate(o){if(stOf(o)==='done')return false;const n=new Date();const dt=new Date(o.date+'T'+(o.time||'23:59')+':00');if(dt<n)return true;if(o.key==='_'&&o.t.due&&o.t.due<today())return true;return false}
function getOcc(t,key){t.occ=t.occ||{};t.occ[key]=t.occ[key]||{};return t.occ[key]}
function hist(t,key,tx_){const o=getOcc(t,key);o.hist=o.hist||[];o.hist.push({t:Date.now(),tx:tx_})}
function clientOf(t){if(t.clientId&&S.clients.has(t.clientId))return S.clients.get(t.clientId);return null}
const normPh=p=>String(p||'').replace(/[^\d]/g,'').replace(/^0020/,'').replace(/^20/,'').replace(/^0/,'');
function findClient(name,phone){const np=normPh(phone);for(const c of S.clients.values()){if(np&&normPh(c.data.phone)===np)return c}
 if(name){for(const c of S.clients.values())if(c.data.name.trim()===name.trim()&&(!np||!c.data.phone))return c}return null}
function tasksOfClient(c){const out=[];for(const r of S.tasks.values()){const t=r.data;if(t.clientId===c.id||(!t.clientId&&((t.phone&&normPh(t.phone)===normPh(c.data.phone))||(t.clientName&&t.clientName.trim()===c.data.name.trim()))))out.push(r)}return out}
function staffName(id){if(!id)return'';if(id===S.user.id)return S.user.name||'أنا';const p=S.profiles.find(x=>x.id===id);return p?(p.name||p.email):'موظف'}

/* ---------- alerts ---------- */
function alertsFor(o){const t=o.t,out=[];const rm=t.remind;if(!rm||!rm.on)return out;if(stOf(o)==='done')return out;
 const base=new Date(o.date+'T'+(o.time||'09:00')+':00');
 if(rm.before)out.push({at:new Date(base-rm.before*6e4),kind:'before',tx:'استعد للمهمة، موعدها بعد '+(rm.before>=60?(rm.before/60)+' ساعة':rm.before+' دقيقة')});
 if(rm.at)out.push({at:base,kind:'at',tx:'حان موعد تنفيذ المهمة'});
 if(rm.after)out.push({at:new Date(+base+rm.after*6e4),kind:'after',tx:'هل تم تنفيذ المهمة؟ سجّل الإنجاز أو أجّلها'});
 if(o.key==='_'&&t.due){out.push({at:new Date(t.due+'T09:00:00'),kind:'due',tx:'اليوم موعد التسليم النهائي'});out.push({at:new Date(addD(t.due,-1)+'T09:00:00'),kind:'due1',tx:'غدًا موعد التسليم النهائي'})}
 return out}
