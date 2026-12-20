'use strict';
/* ---------- إشعارات الموبايل (Web Push) ---------- */
const PUSH_VAPID='BMzXm4f2_Yaht7T_8j9jDQ1JRRKKohIEhXIn05ty0CJjF4xWmafSn2e28zL-hy0Ov2B4qmVBPpV--rcV-SfETh0';
const pushFnUrl=()=>CFG.url+'/functions/v1/push-cron';
const pushUserKey=()=>'mbt_push_'+((S.user&&S.user.id)||'x');
const pushEnabled=()=>{try{return localStorage.getItem(pushUserKey())==='1'}catch(e){return false}};
const pushSetEnabled=v=>{try{v?localStorage.setItem(pushUserKey(),'1'):localStorage.removeItem(pushUserKey())}catch(e){}};
const pushSupported=()=>('serviceWorker' in navigator)&&('PushManager' in window)&&('Notification' in window);
const pushInApk=()=>!!window.MBApp;
const pushPerm=()=>{try{return Notification.permission}catch(e){return 'denied'}};
const pushStandalone=()=>{try{return (window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true}catch(e){return false}};
function pushB64u(s){s=String(s).replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const b=atob(s);const o=new Uint8Array(b.length);for(let i=0;i<b.length;i++)o[i]=b.charCodeAt(i);return o}
async function pushSha(s){const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return [...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function pushReg(){try{await navigator.serviceWorker.register('sw.js');return await navigator.serviceWorker.ready}catch(e){return null}}

async function pushEnable(){
 if(pushInApk()){toast('نسخة الأندرويد مش بتدعم الإشعارات. افتح الموقع من كروم وثبّته على الشاشة');return}
 if(!pushSupported()){toast('المتصفح ده مش بيدعم الإشعارات — استخدم كروم على أندرويد');return}
 if(S.mode!=='cloud'){toast('سجّل الدخول الأول بحسابك');return}
 try{
  const reg=await pushReg();if(!reg){toast('تعذر تشغيل خدمة الإشعارات');return}
  let perm=pushPerm();
  if(perm!=='granted')perm=await Notification.requestPermission().catch(()=>'denied');
  if(perm!=='granted'){toast('لازم تضغط «السماح» في الرسالة اللي ظهرت');render();return}
  let sub=await reg.pushManager.getSubscription();
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:pushB64u(PUSH_VAPID)});
  const j=sub.toJSON();
  const id=await pushSha(j.endpoint);
  await api('/rest/v1/mbt_push?on_conflict=id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify([{id,user_id:S.user.id,endpoint:j.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth,ua:(navigator.userAgent||'').slice(0,180),enabled:true}])});
  pushSetEnabled(true);await pushQueue(true);
  toast('تم تفعيل الإشعارات على الجهاز ده');render();
 }catch(e){console.warn('pushEnable',e);toast('تعذر تفعيل الإشعارات: '+(e.message||e))}
}
async function pushDisable(){
 try{
  const reg=await pushReg();const sub=reg&&await reg.pushManager.getSubscription();
  if(sub){const id=await pushSha(sub.toJSON().endpoint);try{await api('/rest/v1/mbt_push?id=eq.'+id,{method:'DELETE'})}catch(e){}try{await sub.unsubscribe()}catch(e){}}
  try{await api('/rest/v1/mbt_remind?user_id=eq.'+S.user.id+'&sent=eq.false',{method:'DELETE'})}catch(e){}
  pushSetEnabled(false);toast('تم إيقاف الإشعارات على الجهاز ده');render();
 }catch(e){toast('تعذر الإيقاف')}
}
async function pushTest(){
 try{
  const t=await token();
  const r=await fetch(pushFnUrl(),{method:'POST',headers:{Authorization:'Bearer '+t,'Content-Type':'application/json'},body:JSON.stringify({test:true})});
  const j=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(j.error||('خطأ '+r.status));
  if(j.sent>0)toast('تم إرسال إشعار تجريبي — استنى ثانية');
  else toast('مفيش اشتراك محفوظ للجهاز ده. اضغط «فعّل الإشعارات» الأول');
 }catch(e){toast('تعذر الإرسال: '+(e.message||e))}
}

/* ---- بناء جدول التذكيرات ---- */
const pushLeadMin=()=>{const v=+((S.cfg||{}).pushLead);return v>0?v:30};
const pushHide=()=>!!(S.cfg&&S.cfg.pushHide);
function pushLeadDays(){const v=+((S.cfg||{}).pushLeadDays);return v>=0&&v<=30?v:3}
function pushRows(){
 const out=[],now=Date.now(),u=S.user.id;
 const add=(ms,kind,title,body,item,key)=>{
  if(!(ms>now-3600e3)||ms>now+41*864e5)return;
  let t2=title,b2=body;
  if(pushHide()){t2='تذكير — MB Tasks';b2=(kind==='digest')?'عندك متأخرات أو مواعيد مستنياك — افتح التطبيق':'عندك تذكير في ميعاد — افتح التطبيق'}
  out.push({id:kind+':'+item+':'+key+':'+Math.floor(ms/60000),user_id:u,at:new Date(ms).toISOString(),
   title:String(t2||'').slice(0,120),body:String(b2||'').slice(0,240),item_id:item,occ_key:key,kind});};
 const lead=pushLeadMin(),LD=pushLeadDays(),late=[],tdy=[],ahead=[];
 for(const o of occs(addD(today(),-30),addD(today(),14))){
  const t=o.t,rm=t.remind||{},done=stOf(o)==='done';
  const base=new Date(o.date+'T'+(o.time||'09:00')+':00');
  const dd=diffD(o.date,today());
  if(!done){
   if(dd<0)late.push((o.time?'موعد: ':'مهمة: ')+t.title);
   else if(dd===0)tdy.push(t.title);
   else if(dd<=LD)ahead.push(t.title+' (بعد '+dd+(dd===1?' يوم':' أيام')+')');
  }
  if(done||rm.on===false)continue;
  const cl=t.clientName?' · '+t.clientName:'';
  if(o.time){
   const bf=(rm.before!=null&&rm.before>0)?rm.before:lead;
   if(bf>0)add(+base-bf*6e4,'before',t.title,'بعد '+(bf>=60?(bf/60)+' ساعة':bf+' دقيقة')+' · '+fmtT(o.time)+cl,o.rec.id,o.key);
   add(+base,'at',t.title,'حان الموعد · '+fmtT(o.time)+cl,o.rec.id,o.key);
   if(rm.after)add(+base+rm.after*6e4,'after',t.title,'تم التنفيذ؟ سجّل الإنجاز أو أجّلها'+cl,o.rec.id,o.key);
  }
  if(o.key==='_'&&t.due){
   add(+new Date(t.due+'T09:00:00'),'due',t.title,'اليوم موعد التسليم النهائي'+cl,o.rec.id,'_');
   add(+new Date(addD(t.due,-1)+'T09:00:00'),'due1',t.title,'غدًا موعد التسليم النهائي'+cl,o.rec.id,'_');
  }
 }
 try{for(const r of S.tasks.values()){const t=r.data;if(!t.due||t.rec&&t.rec.freq)continue;
   if(t.due>=today())continue;if(t.occ&&t.occ._&&t.occ._.status==='done')continue;late.push('تسليم: '+t.title)}}catch(e){}
 try{for(const r of debtList()){const d=r.data;if(!d.due||d.due>=today())continue;const rem=remOf(d);if(!(rem>0))continue;
   late.push((dirOf(d)==='for'?'علينا: ':'دين: ')+(d.clientName||'عميل')+' '+money(rem))}}catch(e){}
 const uniq=a=>{const o=[];for(const x of a)if(o.indexOf(x)<0)o.push(x);return o};
 const L=uniq(late),T=uniq(tdy),A=uniq(ahead);
 if(L.length||T.length||A.length){
  const cut=(a,n)=>a.slice(0,n).join('، ')+(a.length>n?' +'+(a.length-n):'');
  const parts=[];
  if(L.length)parts.push('متأخرات ('+L.length+'): '+cut(L,2));
  if(T.length)parts.push('النهاردة ('+T.length+'): '+cut(T,2));
  if(A.length)parts.push('قادم ('+A.length+'): '+cut(A,2));
  const body=parts.join(' · ');
  const first=String(L[0]||T[0]||A[0]||'').replace(/^(مهمة|موعد|دين|تسليم|علينا): /,'');
  const total=L.length+T.length+A.length;
  const title=(L.length?'متأخر: ':T.length?'النهاردة: ':'قادم: ')+first+(total>1?' +'+(total-1):'');
  for(let d=0;d<7;d++)for(const h of [9,17]){const ms=+new Date(addD(today(),d)+'T'+p2(h)+':00:00');add(ms,'digest',title,body,'_digest',d+'-'+h)}
 }
 return out;
}
let pushQT=null,pushBusy=false,pushLast=0;
function mbtPushQueue(now){if(!pushEnabled())return;clearTimeout(pushQT);pushQT=setTimeout(()=>pushQueue(),now===true?0:5000)}
async function pushQueue(force){
 if(pushBusy)return;
 if(!pushEnabled()||S.mode!=='cloud'||!S.user||!S.user.approved||!navigator.onLine)return;
 if(!force&&Date.now()-pushLast<60000)return;
 pushBusy=true;
 try{
  const rows=pushRows();
  await api('/rest/v1/mbt_remind?user_id=eq.'+S.user.id+'&sent=eq.false',{method:'DELETE'});
  for(let i=0;i<rows.length;i+=50)await api('/rest/v1/mbt_remind?on_conflict=id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(rows.slice(i,i+50))});
  pushLast=Date.now();S.pushCount=rows.length;S.pushAt=pushLast;
  if(S.view==='set')render();
 }catch(e){console.warn('pushQueue',e)}
 pushBusy=false;
}
function pushNext(n){const now=Date.now(),seen={},out=[];
 for(const r of pushRows().filter(r=>+new Date(r.at)>now).sort((a,b)=>a.at<b.at?-1:1)){
  const k=r.title+'|'+r.body;if(r.kind==='digest'){if(seen[k])continue;seen[k]=1}
  out.push(r);if(out.length>=(n||6))break}
 return out}
function mbtPushInit(){
 if(!pushEnabled())return;
 setTimeout(()=>pushQueue(),3000);
 setInterval(()=>{if(document.visibilityState==='visible')pushQueue()},18*60000);
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')pushQueue()});
 pushFixResub();
}
async function pushFixResub(){
 try{const c=await caches.open('mbt-lastpush');const r=await c.match('/__resub');if(!r)return;
  const j=await r.json();await c.delete('/__resub');
  const id=await pushSha(j.endpoint);
  await api('/rest/v1/mbt_push?on_conflict=id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify([{id,user_id:S.user.id,endpoint:j.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth,ua:(navigator.userAgent||'').slice(0,180),enabled:true}])});
 }catch(e){}}

/* ---- زر المنبه في تطبيق الساعة ---- */
function alarmIntent(t,time){
 if(!time)return '';
 const[h,m]=String(time).split(':').map(Number);
 const lbl=encodeURIComponent((t.title||'مهمة')+' — MB');
 return 'intent:#Intent;action=android.intent.action.SET_ALARM;i.android.intent.extra.HOUR='+h+';i.android.intent.extra.MINUTES='+m+';S.android.intent.extra.ALARM_LABEL='+lbl+';end';
}
const isAndroid=()=>/android/i.test(navigator.userAgent||'');

/* ---- كارت الإعدادات ---- */
function pushCardHtml(){
 if(S.mode!=='cloud')return '';
 const on=pushEnabled(),perm=pushPerm();
 let st;
 if(pushInApk())st='<span class="badge b-late">مش متاح جوه نسخة الأندرويد</span>';
 else if(!pushSupported())st='<span class="badge b-late">المتصفح مش بيدعم الإشعارات</span>';
 else if(on&&perm==='granted')st='<span class="badge b-done">مفعّلة على الجهاز ده</span>';
 else if(perm==='denied')st='<span class="badge b-late">مرفوضة من إعدادات كروم</span>';
 else st='<span class="badge">مش مفعّلة</span>';
 let nx=[];try{nx=on?pushNext(5):[]}catch(e){}
 return `<div class="card" id="pushcard"><h3>🔔 تذكير على الموبايل</h3>
 <p class="sm" style="margin:0 0 8px">${st}</p>
 ${pushInApk()?'<p class="sm muted">نسخة الـ APK مش بتدعم الإشعارات. افتح <b dir="ltr">mbservices-eg.github.io/mb-tasks</b> من كروم على الموبايل، واضغط «تثبيت / إضافة إلى الشاشة الرئيسية»، وبعدها فعّل الإشعارات من هنا.</p>':''}
 ${(!pushInApk()&&pushSupported()&&perm==='denied')?'<p class="sm muted">الإشعارات مرفوضة لهذا الموقع. من كروم: اضغط على علامة القفل بجانب العنوان ← الإشعارات ← السماح.</p>':''}
 <div class="row wrap">
  ${(!on||perm!=='granted')&&!pushInApk()?'<button class="btn" data-act="push_on">فعّل الإشعارات</button>':''}
  ${on?'<button class="btn sec sm" data-act="push_test">جرّب إشعار الآن</button><button class="btn ghost sm" data-act="push_off">إيقاف على الجهاز ده</button>':''}
 </div>
 <div class="fg" style="margin-top:10px"><label class="f"><span>تنبيه قبل الموعد بـ (دقيقة)</span><input type="number" id="spushlead" value="${pushLeadMin()}"></label><label class="f"><span>تذكير القادم قبلها بـ (أيام)</span><input type="number" id="spushdays" value="${pushLeadDays()}"></label></div>
 <label class="chk" style="margin-top:10px"><input type="checkbox" id="spushhide" ${pushHide()?'checked':''}> إخفاء تفاصيل الإشعار على شاشة القفل (اسم المهمة/العميل/الدين)</label>
 <button class="btn sec sm" data-act="push_lead">حفظ المدد</button>
 ${nx.length?`<div style="margin-top:12px"><b class="sm">التذكيرات الجاية</b>${nx.map(r=>{const dt=new Date(r.at);return `<div class="trow"><div class="tm">${fmtT(p2(dt.getHours())+':'+p2(dt.getMinutes()))}<small>${fmtDs(dstr(dt))}</small></div><div class="tt"><b>${E(r.title)}</b><span>${E(r.body)}</span></div></div>`}).join('')}</div>`:'<p class="sm muted" style="margin-top:10px">مفيش تذكيرات قادمة دلوقتي.</p>'}
 <p class="sm muted">الإشعار بيوصل والتطبيق مقفول، بصوت واهتزاز، واسم المهمة بيبان على شاشة القفل. وكمان تذكير بالمتأخرات (مهام ومواعيد وديون) الساعة 9 الصبح و5 العصر.</p><p class="sm muted">لو الإشعار بيوصل صامت: إعدادات أندرويد ← التطبيقات ← MB Tasks ← الإشعارات ← القناة ← اختار نغمة + اهتزاز + الأهمية «عاجل».</p></div>`;
}
