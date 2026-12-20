'use strict';
const IC={
 home:'<path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
 today:'<path d="M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',
 cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
 clients:'<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M17 4a4 4 0 0 1 0 8M22 21c0-3-2-5-4-5.5"/>',
 log:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM9 14l2 2 4-4"/>',
 rep:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
 set:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
 debts:'<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M16 15h2"/>',
 shield:'<path d="M12 3l8 3v6c0 5-3.6 8-8 9-4.4-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
 exit:'<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 8l-4 4 4 4M6 12h9"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
 plus:'<path d="M12 5v14M5 12h14"/>'};
const ico=n=>'<svg class="i" viewBox="0 0 24 24">'+IC[n]+'</svg>';
const NAV=[['home','الرئيسية'],['today','مهامي اليوم'],['cal','التقويم'],['clients','العملاء'],['debts','الديون'],['log','سجل الإنجاز'],['rep','التقارير'],['admin','الإدارة'],['set','الإعدادات']];
const VT={home:'الرئيسية',today:'مهامي اليوم',cal:'التقويم والمواعيد',clients:'دفتر العملاء',debts:'ديون العملاء',log:'سجل الإنجاز',rep:'التقارير والإحصائيات',admin:'الإدارة والتحكم',set:'الإعدادات'};
function toast(m){const d=document.createElement('div');d.className='toast';d.textContent=m;document.body.appendChild(d);setTimeout(()=>d.remove(),2600)}
function sheet(html){closeSheet();const d=document.createElement('div');d.className='ov';d.id='ovl';d.innerHTML='<div class="sh">'+html+'</div>';d.addEventListener('mousedown',e=>{if(e.target===d)closeSheet()});document.body.appendChild(d);return d}
function closeSheet(){const o=$('#ovl');if(o)o.remove();if(S.dirtyRender){S.dirtyRender=false;render()}}
const hasSheet=()=>!!$('#ovl');
function onDataChanged(){if(hasSheet()){S.dirtyRender=true}else render()}

/* ---------- boot ---------- */
async function boot(){
 if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
 const sess=CFG.cloud?getSession():null;
 const withPin=(go)=>{if(localStorage.getItem('mbt_pin'))pinScreen('unlock',go);else go()};
 if(sess){S.mode='cloud';DB=await openDB('mbt-'+sess.user.id);
  const prof=await metaGet('profile')||{};
  S.user={...sess.user,role:sess.user.email===CFG.admin?'admin':(prof.role||'staff'),approved:sess.user.email===CFG.admin?true:!!prof.approved,name:prof.name||sess.user.name||'',username:prof.username||'',job:prof.job||''};
  await loadAll();
  if(!S.user.approved){showWait();checkProfile();return}
  const enter=()=>{startApp();checkProfile().then(sync);if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()};
  __enter=()=>withPin(enter);
  if(__fresh){__fresh=false;__enter()}else showLogin('',false,{resume:true})}
 else if(!CFG.cloud||localStorage.getItem('mbt_local')){S.mode='local';S.user={id:'local',email:'',name:'هذا الجهاز',role:'admin',approved:true};DB=await openDB('mbt-local');await loadAll();
  const enter=()=>{startApp();if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()};
  __enter=()=>withPin(enter);
  if(__fresh){__fresh=false;__enter()}else showLogin('',false,{resume:true})}
 else showLogin('')}
/* move data saved on this device (single-device mode) into the account on first sign-in */
async function migrateLocal(uidNew){
 try{if(indexedDB.databases){const l=await indexedDB.databases();if(!l.some(d=>d.name==='mbt-local'))return 0}
  const src=await openDB('mbt-local');const all=await new Promise((res,rej)=>{const r=src.transaction('recs').objectStore('recs').getAll();r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
  const dst=await openDB('mbt-'+uidNew);let n=0;
  for(const r of all){if(r.owner==='local')r.owner=uidNew;if(r.assignee==='local')r.assignee=uidNew;r.dirty=1;r.updated_at=Math.max(r.updated_at||0,Date.now());
   await new Promise((res,rej)=>{const t=dst.transaction('recs','readwrite').objectStore('recs');const g=t.get(r.id);g.onsuccess=()=>{if(g.result){res();return}const p=t.put(r);p.onsuccess=()=>{n++;res()};p.onerror=()=>rej(p.error)};g.onerror=()=>rej(g.error)})}
  src.close();dst.close();localStorage.setItem('mbt_migrated','1');return n}catch(e){console.warn('migrate',e);return 0}}
async function checkProfile(){
 try{const u=S.user;let pr=await api('/rest/v1/mbt_profiles?id=eq.'+u.id+'&select=*');let p=pr&&pr[0];
  if(!p){const isA=u.email===CFG.admin;p={id:u.id,email:u.email,name:u.name||u.username||(u.email||'').split('@')[0],role:isA?'admin':'staff',approved:isA};
   await api('/rest/v1/mbt_profiles',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify(p)})}
  const was=S.user.approved;
  S.user.role=p.role;S.user.approved=!!p.approved;S.user.name=p.name||S.user.name;S.user.username=p.username||S.user.username||'';S.user.job=p.job||'';await metaSet('profile',{role:p.role,approved:!!p.approved,name:p.name,username:p.username||'',job:p.job||''});
  if(!was&&p.approved){startApp();sync()}else if(!p.approved)showWait()}
 catch(e){console.warn('profile',e);if(!S.user.approved&&!$('.shell'))showWait(String(e.message).includes('PGRST')||/relation|404/.test(e.message)?'قاعدة البيانات لم تُجهَّز بعد (جداول المزامنة). تواصل مع المدير.':'تعذر الاتصال. جرّب لاحقًا.')}}
function showWait(msg){$('#app').innerHTML='<div class="login"><div class="box"><img src="'+logoSrc()+'" alt="" style="object-fit:contain"><h1>MB Tech Tasks</h1><p>'+E(msg||'حسابك في انتظار موافقة المدير. بعد الموافقة اضغط تحديث.')+'</p><button class="btn" style="width:100%" id="wRefresh">تحديث</button><button class="btn ghost" style="width:100%;margin-top:8px" data-act="logout">خروج</button></div></div>';$('#wRefresh').onclick=()=>checkProfile()}
async function resolveLogin(v){v=String(v||'').trim();if(!v||v.includes('@'))return v.toLowerCase();
 try{const r=await fetch(CFG.url+'/rest/v1/rpc/mbt_login_email',{method:'POST',headers:{apikey:CFG.key,'Content-Type':'application/json'},body:JSON.stringify({p_user:v})});if(!r.ok)return '';const j=await r.json();return typeof j==='string'?j.toLowerCase():''}catch(e){return ''}}
let __enter=null,__fresh=false;
const bioAvail=()=>{try{return !!(window.MBApp&&window.MBApp.bioAvailable&&window.MBApp.bioAvailable())}catch(e){return false}};
window.__bioResult=ok=>{if(ok){if(__enter)__enter();return}try{toast('لم يتم التحقق — اكتب كلمة المرور')}catch(e){}const b=$('#lBio');if(b)b.disabled=false;const e=$('#lBioErr');if(e)e.textContent='لم يتم التحقق — اكتب كلمة المرور، أو جرّب البصمة تاني'};
function showLogin(err,forceChooser,opts){
 const mode=(!forceChooser&&localStorage.getItem('mbt_login_mode'))||'';
 const admin=mode==='admin';
 $('#app').innerHTML=`<div class="login"><div class="box"><img src="${logoSrc()}" alt="" style="object-fit:contain"><h1>${E((S.set&&S.set.short)||'MB Tech Tasks')}</h1><p>نظام إدارة المهام والمواعيد والأعمال<br>${E((S.set&&S.set.name)||'مركز إم بي للخدمات الإلكترونية')}</p>
 ${mode?`<div class="lhead"><button class="btn ghost sm" id="lBack">تغيير</button><b>${admin?'دخول الإدارة':'دخول الموظف'}</b></div>
 <label class="f"><span>${admin?'اسم الدخول أو البريد الإلكتروني':'اسم الدخول'}</span><input type="text" id="lEmail" autocomplete="username" dir="ltr" placeholder="${admin?'you@example.com':'mb أو zad'}"></label>
 <label class="f"><span>كلمة المرور</span><input type="password" id="lPass" autocomplete="current-password" dir="ltr"></label>
 <div class="err" id="lErr">${E(err||'')}</div>
 <button class="btn" style="width:100%" id="lGo">دخول</button>`
 :`<div class="lgrid"><button class="lcard" id="lAdmin">${ico('shield')}<b>دخول الإدارة</b><span>باسم الدخول أو البريد</span></button><button class="lcard" id="lStaff">${ico('user')}<b>دخول الموظف</b><span>باسم الدخول</span></button></div>`}
 ${opts&&opts.resume&&bioAvail()?`<button class="btn" style="width:100%;margin-top:10px" id="lBio">افتح بالبصمة أو الوجه</button><div class="err" id="lBioErr"></div>`:''}
 ${opts&&opts.resume&&__enter?`<button class="btn ghost" style="width:100%;margin-top:8px" id="lResume">متابعة إلى التطبيق${S.user&&(S.user.name||S.user.username)?' — '+E(S.user.name||S.user.username):''}</button><div class="sm muted" style="text-align:center;margin-top:4px">بياناتك محفوظة على الجهاز، وتشتغل من غير إنترنت</div>`:''}
 <button class="btn ghost" style="width:100%;margin-top:8px" id="lLocal">متابعة على هذا الجهاز فقط (بدون حساب)</button>
 <p class="sm muted" style="margin-top:12px">بياناتك خاصة: لا يقرؤها إلا أصحاب الحسابات المصرّح لهم. إذا كان لديك مهام محفوظة على هذا الجهاز فسيتم نقلها لحسابك عند أول دخول.</p></div></div>`;
 if($('#lResume'))$('#lResume').onclick=()=>__enter();
 if($('#lBio')){$('#lBio').onclick=()=>{try{window.MBApp.bioUnlock()}catch(e){}};setTimeout(()=>{try{window.MBApp.bioUnlock()}catch(e){}},350)}
 $('#lLocal').onclick=()=>{localStorage.setItem('mbt_local','1');__fresh=true;boot()};
 if(!mode){
  $('#lAdmin').onclick=()=>{localStorage.setItem('mbt_login_mode','admin');showLogin('')};
  $('#lStaff').onclick=()=>{localStorage.setItem('mbt_login_mode','staff');showLogin('')};
  return}
 $('#lBack').onclick=()=>{localStorage.removeItem('mbt_login_mode');showLogin('',true)};
 $('#lGo').onclick=async()=>{const em=$('#lEmail').value.trim(),pw=$('#lPass').value;const er=$('#lErr');er.textContent='';
  if(!em||!pw){er.textContent=(admin?'اكتب البريد':'اكتب اسم الدخول')+' وكلمة المرور';return}
  $('#lGo').disabled=true;
  try{const rl=await resolveLogin(em);if(!rl){er.textContent=admin?'البريد غير صحيح':'اسم الدخول غير موجود';$('#lGo').disabled=false;return}
   const j=await authCall('token?grant_type=password',{email:rl,password:pw});
   const sn=mkSession(j);setSession(sn);localStorage.removeItem('mbt_local');
   await migrateLocal(sn.user.id);
   S.__land='home';
   __fresh=true;boot()}
  catch(e){er.textContent=/Invalid login/i.test(e.message)?'البيانات غير صحيحة':(navigator.onLine?e.message:'لا يوجد اتصال بالإنترنت');$('#lGo').disabled=false}};
 $('#lEmail').focus()}
function logout(){
 if(!confirm('تسجيل الخروج؟ ستبقى البيانات المحفوظة على الجهاز.'))return;
 try{setSession(null)}catch(e){}
 try{localStorage.removeItem('mbt_local');localStorage.removeItem('mbt_login_mode')}catch(e){}
 try{closeSheet()}catch(e){}
 try{if(syncT)clearTimeout(syncT)}catch(e){}
 S.mode='guest';S.user={id:'guest',email:'',name:'',role:'guest',approved:false};
 S.tasks.clear();S.clients.clear();S.debts.clear();S.services.clear();S.set={};S.profiles=[];S.sync='idle';S.syncErr=null;S.__land=null;S.view='home';
 __enter=null;__fresh=false;DB=null;
 document.body.classList.remove('no-fab');
 showLogin('',true);
 try{window.scrollTo(0,0)}catch(e){}
}

/* ---------- shell ---------- */
function startApp(){
 $('#app').innerHTML=`<div class="shell"><aside class="side"><div class="brand"><img src="${logoSrc()}" alt="" style="object-fit:contain">${E((S.set&&S.set.short)||'MB Tech Tasks')}</div><button class="addb" data-act="add">${ico('plus')} إضافة مهمة</button><div id="sideNav"></div><div style="flex:1"></div><div class="sm" style="color:#9fb4e6;padding:8px" id="sideUser"></div></aside>
 <div class="main"><nav class="nav" id="bnav"></nav><header class="top"><img class="logo" src="${logoSrc()}" alt="" style="object-fit:contain"><div class="who"><b id="whoName"></b><span id="ttl"></span></div><div id="filt"></div><div class="syncb" id="syncb" data-act="sync"></div><button class="lgout" data-act="logout" aria-label="تسجيل الخروج" title="تسجيل الخروج">${ico('exit')}</button></header><div class="page" id="page"></div></div>
 <button class="fab" data-act="add" aria-label="إضافة مهمة">${ico('plus')}</button></div>`;
 render();paintSync();tick();if(S.__land){S.view=S.__land;S.__land=null;render()}
 setTimeout(()=>{try{maybeAutoBackup()}catch(e){}},5000)
 if(typeof mbtPushInit==='function')try{mbtPushInit()}catch(e){}
 try{const qs=new URLSearchParams(location.search);const tid=qs.get('t');if(tid&&S.tasks.has(tid)){const k=qs.get('k')||'_';setTimeout(()=>{try{openTask(tid,k)}catch(e){}},500);history.replaceState(null,'',location.pathname)}}catch(e){}
 if(S.mode==='cloud'&&!S.__t){}}
const PINNED=['home','today','debts'];
const navItems=()=>NAV.filter(([k])=>k!=='admin'||S.user.role==='admin').filter(([k])=>k!=='debts'||S.user.role==='admin'||(S.set&&S.set.debtsStaff!==false));
function navHtml(){const it=navItems(),g=(arr,cls)=>`<div class="${cls}">`+arr.map(([k,l])=>`<button class="${S.view===k?'on':''}" data-act="nav" data-v="${k}">${ico(k)}<span>${l}</span></button>`).join('')+`</div>`;
 return g(it.filter(([k])=>PINNED.includes(k)),'side-grp')+`<div class="side-sep"></div>`+g(it.filter(([k])=>!PINNED.includes(k)),'side-grp')}
function render(){
 if(!$('#page'))return;
 $('#sideNav').innerHTML=navHtml();{const it=navItems(),bt=([k,l])=>`<button class="${S.view===k?'on':''}" data-act="nav" data-v="${k}">${ico(k)}<span>${l.replace('مهامي ','').replace('سجل ','')}</span></button>`;const nb=$('#bnav');nb.innerHTML=`<div class="navp">${it.filter(([k])=>PINNED.includes(k)).map(bt).join('')}</div><div class="navr">${it.filter(([k])=>!PINNED.includes(k)).map(bt).join('')}</div>`;try{document.documentElement.style.setProperty('--navh',nb.offsetHeight+'px')}catch(e){}}
 document.body.classList.toggle('no-fab',S.view==='debts'||S.view==='admin');
 $('#ttl').textContent=VT[S.view];{const wn=$('#whoName');if(wn){const un=S.user.username||'';wn.textContent=(S.user.name||un||'')+(un&&un!==(S.user.name||'')?' ('+un+')':'')+(S.user.role==='admin'?' · مدير':'');}}document.title=(S.set&&S.set.short)||'MB Tech Tasks';try{const lk=document.querySelector('link[rel="icon"]');if(lk)lk.href=(S.set&&S.set.logo)?S.set.logo:'icon-192.png';const hi=document.querySelector('header .logo');if(hi)hi.src=logoSrc();const bi=document.querySelector('.side .brand img');if(bi)bi.src=logoSrc()}catch(e){}$('#sideUser').textContent=(S.user.name||S.user.username||'')+(S.user.job?' · '+S.user.job:'')+(S.user.role==='admin'?' · مدير':' · موظف');
 const f=$('#filt');if(S.view!=='debts'&&S.view!=='admin'&&S.user.role==='admin'&&S.profiles.filter(p=>p.approved&&p.id!==S.user.id).length){f.innerHTML='<select id="fsel"><option value="all">الكل</option><option value="me">مهامي</option>'+S.profiles.filter(p=>p.approved&&p.id!==S.user.id).map(p=>`<option value="${p.id}">${E(p.name||p.username||'')}</option>`).join('')+'</select>';$('#fsel').value=S.filter;$('#fsel').onchange=e=>{S.filter=e.target.value;render()}}else f.innerHTML='';
 const V={home:vHome,today:vToday,cal:vCal,clients:vClients,debts:vDebts,log:vLog,rep:vRep,admin:vAdmin,set:vSet}[S.view];$('#page').innerHTML=V();paintSync();
 if(S.view==='rep')bindRep()}
function assTag(r){if(S.user.role!=='admin'||!S.profiles.length)return'';const a=r.assignee||r.owner;return a&&a!==S.user.id?' · 👤 '+E(staffName(a)):''}
function trow(o,showDate){const t=o.t,late=isLate(o),st=stOf(o);
 return `<div class="trow ${late?'late':''}" data-act="open" data-id="${o.rec.id}" data-key="${E(o.key)}"><div class="tm">${o.time?fmtT(o.time):'طوال اليوم'}${showDate?'<small>'+fmtDs(o.date)+'</small>':''}</div><div class="tt"><b>${E(t.title)}</b><span>${E(t.type||'')}${t.clientName?' · '+E(t.clientName):''}${assTag(o.rec)}${t.rec&&t.rec.freq?' · متكررة':''}</span></div>${t.priority&&t.priority!=='normal'?`<span class="badge p-${t.priority}">${PR[t.priority]}</span>`:''}<span class="badge ${late?'b-late':'b-'+st}">${late?'متأخرة':ST[st]}</span></div>`}
function lateOccs(){const lim=addD(today(),-3);return occs(addD(today(),-90),today()).filter(o=>isLate(o)&&(o.key==='_'||o.date>=lim))}
function upcomingAlerts(){const n=Date.now();const out=[];for(const o of occs(today(),addD(today(),2)))for(const a of alertsFor(o))if(+a.at>n&&+a.at<n+48*36e5)out.push({o,a});return out.sort((x,y)=>x.a.at-y.a.at).slice(0,6)}

/* ---------- views ---------- */
function vHome(){
 const td=today(),to=occs(td,td),done=to.filter(o=>stOf(o)==='done').length,doing=occs(addD(td,-60),addD(td,60)).filter(o=>stOf(o)==='doing').length,late=lateOccs().length;
 const n=new Date();const nxt=occs(td,addD(td,30)).find(o=>stOf(o)!=='done'&&new Date(o.date+'T'+(o.time||'00:00')+':00')>=n);
 const ua=upcomingAlerts();
 return `<div class="stats"><div class="stat s1" data-act="tf" data-f="today"><b>${to.length}</b><span>مهام اليوم</span><small>المطلوب تنفيذه اليوم</small></div><div class="stat s2" data-act="tf" data-f="done"><b>${done}</b><span>تم الإنجاز</span><small>مهام تم الانتهاء منها</small></div><div class="stat s3" data-act="tf" data-f="doing"><b>${doing}</b><span>قيد التنفيذ</span><small>مهام لم تكتمل</small></div><div class="stat s4" data-act="tf" data-f="late"><b>${late}</b><span>مهام متأخرة</span><small>تحتاج إلى متابعة</small></div></div>
 <div class="grid2"><div><div class="card"><h3>جدول اليوم · ${fmtD(td)}</h3>${to.length?`<div class="tblw"><table class="tbl"><tr><th>الساعة</th><th>المهمة</th><th>الحالة</th></tr>${to.map(o=>{const l=isLate(o),st=stOf(o);return `<tr data-act="open" data-id="${o.rec.id}" data-key="${E(o.key)}" style="cursor:pointer"><td>${o.time?fmtT(o.time):'طوال اليوم'}</td><td>${E(o.t.title)}${o.t.clientName?'<br><small class="muted">'+E(o.t.clientName)+'</small>':''}</td><td><span class="badge ${l?'b-late':'b-'+st}">${l?'متأخرة':ST[st]}</span></td></tr>`}).join('')}</table></div>`:'<div class="empty">لا توجد مهام اليوم. اضغط + لإضافة مهمة.</div>'}</div></div>
 <div>${debtsHomeCard()}<div class="card"><h3>أقرب موعد</h3>${nxt?trow(nxt,true):'<div class="empty">لا توجد مواعيد قادمة</div>'}</div>
 <div class="card"><h3>التنبيهات القادمة</h3>${ua.length?ua.map(x=>`<div class="trow" data-act="open" data-id="${x.o.rec.id}" data-key="${E(x.o.key)}"><div class="tm">${fmtT(p2(x.a.at.getHours())+':'+p2(x.a.at.getMinutes()))}<small>${fmtDs(dstr(x.a.at))}</small></div><div class="tt"><b>${E(x.o.t.title)}</b><span>${E(x.a.tx)}</span></div></div>`).join(''):'<div class="empty">لا توجد تنبيهات خلال 48 ساعة</div>'}${pushEnabled()?'<p class="sm muted" style="margin:8px 0 0">🔔 إشعارات الموبايل مفعّلة</p>':'<button class="btn sm" data-act="push_on" style="margin-top:8px">🔔 فعّل إشعارات الموبايل</button>'}</div></div></div>`}
function vToday(){const f=S.tf||'today';const td=today();let list=[];
 if(f==='today')list=occs(td,td);else if(f==='done')list=occs(td,td).filter(o=>stOf(o)==='done');else if(f==='doing')list=occs(addD(td,-60),addD(td,60)).filter(o=>stOf(o)==='doing');else if(f==='late')list=lateOccs();else if(f==='next')list=occs(addD(td,1),addD(td,7)).filter(o=>stOf(o)!=='done');
 const q=(S.taskQ||'').trim();if(q)list=occs(addD(td,-365),addD(td,365)).filter(o=>(o.t.title+' '+(o.t.clientName||'')+' '+(o.t.phone||'')+' '+(o.t.desc||'')).includes(q));
 const tabs=[['today','اليوم'],['late','متأخرة'],['doing','قيد التنفيذ'],['next','القادمة'],['done','المنجزة اليوم']];
 return `<input type="search" id="tq" placeholder="بحث في كل المهام: عنوان، عميل، رقم هاتف…" value="${E(q)}" style="margin-bottom:10px"><div class="seg" style="margin-bottom:12px;overflow-x:auto">${tabs.map(([k,l])=>`<button class="${f===k&&!q?'on':''}" data-act="tf" data-f="${k}" style="white-space:nowrap">${l}</button>`).join('')}</div>${list.length?list.map(o=>trow(o,f!=='today'||!!q)).join(''):'<div class="empty">لا توجد مهام هنا</div>'}`}
function chip(o,drag){const t=o.t;return `<div class="chip p-${t.priority||'normal'} s-${stOf(o)}" ${drag?'draggable="true"':''} data-act="open" data-id="${o.rec.id}" data-key="${E(o.key)}" data-drag="${o.rec.id}|${E(o.key)}" title="${E(t.title)}">${o.time&&!S.compact?fmtT(o.time)+' ':''}${E(t.title)}</div>`}
function dueChips(from,to){const out=[];for(const r of myTasks()){const t=r.data;if(t.due&&!(t.rec&&t.rec.freq)&&t.due>=from&&t.due<=to&&t.due!==t.startDate&&((t.occ&&t.occ._&&t.occ._.status)!=='done'))out.push({date:t.due,html:`<div class="chip due" data-act="open" data-id="${r.id}" data-key="_">تسليم: ${E(t.title)}</div>`})}return out}
function vCal(){const m=S.calMode,d=S.calDate;let body='',title='';
 if(m==='month'){S.compact=1;const dd=pd(d);const first=dstr(new Date(dd.getFullYear(),dd.getMonth(),1));const gs=weekStart(first);const last=dstr(new Date(dd.getFullYear(),dd.getMonth()+1,0));const ge=addD(weekStart(last),6);
  title=MONTHS[dd.getMonth()]+' '+dd.getFullYear();const os=occs(gs,ge),dc=dueChips(gs,ge);
  let cells='';for(let x=gs;x<=ge;x=addD(x,1)){const xs=os.filter(o=>o.date===x),xd=dc.filter(c=>c.date===x);const shown=xs.slice(0,3);
   cells+=`<div class="cell ${x===today()?'today':''} ${pd(x).getMonth()!==dd.getMonth()?'o':''}" data-act="gotoday" data-d="${x}" data-drop="${x}"><div class="n">${pd(x).getDate()}</div>${shown.map(o=>chip(o,true)).join('')}${xd.slice(0,1).map(c=>c.html).join('')}${xs.length>3?'<div class="more">+'+(xs.length-3)+'</div>':''}</div>`}
  body='<div class="month">'+['سبت','أحد','اثنين','ثلاثاء','أربعاء','خميس','جمعة'].map(x=>`<div class="dn">${x}</div>`).join('')+cells+'</div>'}
 else if(m==='week'){S.compact=0;const ws=weekStart(d),we=addD(ws,6);title=fmtDs(ws)+' - '+fmtDs(we);const os=occs(ws,we),dc=dueChips(ws,we);
  let cols='';for(let i=0;i<7;i++){const x=addD(ws,i),xs=os.filter(o=>o.date===x);cols+=`<div class="wcol ${x===today()?'today':''}" data-drop="${x}"><h4><span data-act="gotoday" data-d="${x}" style="cursor:pointer">${DAYS[pd(x).getDay()]} ${pd(x).getDate()}</span><span class="badge">${xs.length}</span></h4>${xs.map(o=>chip(o,true)).join('')}${dc.filter(c=>c.date===x).map(c=>c.html).join('')}</div>`}
  body='<div class="week">'+cols+'</div>'}
 else{S.compact=0;title=fmtD(d);const os=occs(d,d),dc=dueChips(d,d);const nt=os.filter(o=>!o.time);
  let rows=`<div class="hr"><div class="hl">طوال اليوم</div><div class="hc" data-drop="${d}|">${nt.map(o=>chip(o,true)).join('')}${dc.map(c=>c.html).join('')}</div></div>`;
  for(let h=0;h<24;h++){const hh=p2(h)+':00';const xs=os.filter(o=>o.time&&+o.time.slice(0,2)===h);if(h<6&&!xs.length)continue;rows+=`<div class="hr"><div class="hl">${fmtT(hh)}</div><div class="hc" data-drop="${d}|${hh}" data-act="addat" data-d="${d}" data-t="${hh}">${xs.map(o=>chip(o,true)).join('')}</div></div>`}
  body='<div class="card" style="padding:0;overflow:hidden">'+rows+'</div>'}
 return `<div class="cal-head"><div class="seg" style="flex:1">${[['day','يومي'],['week','أسبوعي'],['month','شهري']].map(([k,l])=>`<button class="${m===k?'on':''}" data-act="cm" data-m="${k}">${l}</button>`).join('')}</div><button class="btn sm" data-act="ctoday">اليوم</button></div><div class="row sp" style="margin-bottom:10px"><button class="btn sec sm" data-act="cnav" data-n="-1">▶ السابق</button><h3 style="margin:0;color:var(--b2);font-size:17px;text-align:center">${title}</h3><button class="btn sec sm" data-act="cnav" data-n="1">التالي ◀</button></div>${body}<p class="sm muted">اسحب المهمة إلى يوم أو ساعة أخرى لتغيير موعدها (على الكمبيوتر). على الموبايل افتح المهمة واضغط «تأجيل».</p>`}
function clientStats(c){const ts=tasksOfClient(c);let done=0,open=0;for(const r of ts){const s=(r.data.occ&&r.data.occ._&&r.data.occ._.status)||'new';s==='done'?done++:open++}return{n:ts.length,done,open,ts}}
function vClients(){const q=(S.clientQ||'').trim();let list=[...S.clients.values()];
 if(q)list=list.filter(c=>(c.data.name+' '+(c.data.phone||'')).includes(q)||normPh(c.data.phone).includes(normPh(q))&&normPh(q).length>3);
 list.sort((a,b)=>b.updated_at-a.updated_at);
 return `<div class="row" style="margin-bottom:12px"><input type="search" id="cq" placeholder="بحث بالاسم أو رقم الهاتف" value="${E(q)}"><button class="btn" data-act="addclient">+ عميل</button></div>${list.length?list.map(c=>{const s=clientStats(c);return `<div class="trow" data-act="client" data-id="${c.id}"><div class="tt"><b>${E(c.data.name)}</b><span dir="ltr" style="unicode-bidi:plaintext">${E(c.data.phone||'بدون رقم')}</span></div><span class="badge">${s.n} خدمة</span>${s.open?`<span class="badge b-doing">${s.open} مفتوحة</span>`:''}</div>`}).join(''):'<div class="empty">لا يوجد عملاء بعد. العميل يُضاف تلقائيًا عند كتابة اسمه في مهمة.</div>'}`}
function logsAll(){const out=[];for(const r of myTasks()){const t=r.data;for(const k in (t.occ||{})){const o=t.occ[k];for(const l of (o.logs||[]))out.push({rec:r,t,key:k,l,date:k==='_'?t.startDate:k})}}return out.sort((a,b)=>b.l.t-a.l.t)}
function vLog(){const q=(S.logQ||'').trim();let L=logsAll();if(q)L=L.filter(x=>(x.t.title+' '+(x.t.clientName||'')+' '+(x.l.done||'')+' '+(x.l.notes||'')).includes(q));
 return `<input type="search" id="lq" placeholder="بحث في سجل الإنجاز" value="${E(q)}" style="margin-bottom:12px">${L.length?L.map(x=>`<div class="card" data-act="open" data-id="${x.rec.id}" data-key="${E(x.key)}" style="cursor:pointer"><div class="row sp"><b>${E(x.t.title)}</b><span class="badge ${x.l.full?'b-done':'b-doing'}">${x.l.full?'اكتملت':'جزئي'}</span></div><div class="sm muted">${x.t.clientName?E(x.t.clientName)+' · ':''}${fmtTs(x.l.t)}${assTag(x.rec)}</div><ul style="margin:8px 0 0;padding-right:20px">${x.l.done?'<li>تم: '+E(x.l.done)+'</li>':''}${x.l.remaining?'<li>المتبقي: '+E(x.l.remaining)+'</li>':''}${x.l.endTime?'<li>انتهت الساعة '+fmtT(x.l.endTime)+'</li>':''}${x.l.delivered?'<li>تم تسليم الخدمة للعميل</li>':''}${x.l.notes?'<li>ملاحظات: '+E(x.l.notes)+'</li>':''}</ul></div>`).join(''):'<div class="empty">لا يوجد سجل إنجاز بعد. عند الضغط على «تم التنفيذ» في أي مهمة يُسجَّل هنا.</div>'}`}
