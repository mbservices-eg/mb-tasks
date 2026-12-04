'use strict';
/* ---------- الإدارة والتحكم ---------- */
const SET_DEF={name:'مركز إم بي للخدمات الإلكترونية',short:'MB Tech Tasks',from:'09:00',to:'18:00',remBefore:30,debtsStaff:true};
const setOf=()=>({...SET_DEF,...(S.set||{})});
const services=()=>[...S.services.values()].sort((a,b)=>String(a.data.name||'').localeCompare(String(b.data.name||''),'ar'));
const staffList=()=>S.profiles.slice().sort((a,b)=>(a.role==='admin'?-1:1)-(b.role==='admin'?-1:1)||String(a.name||a.email||'').localeCompare(String(b.name||b.email||''),'ar'));
async function saveSettings(patch){const data={...setOf(),...patch};await saveRec('setting','appset',data);S.set=data;toast('تم الحفظ');render()}

const appUrl=()=>location.origin+location.pathname;
const notifGranted=()=>typeof Notification!=='undefined'&&Notification.permission==='granted';
const notifState=()=>typeof Notification==='undefined'?'غير مدعومة في هذه النسخة':(Notification.permission==='granted'?'الإشعارات مفعّلة':Notification.permission==='denied'?'مرفوضة من إعدادات الجهاز':'الإشعارات متوقفة');
const bkList=()=>[...S.backups.values()].sort((a,b)=>((b.data||{}).at||0)-((a.data||{}).at||0));
function bkRows(){const l=bkList();if(!l.length)return '<div class="empty" style="padding:10px">لا توجد نسخ محفوظة بعد.</div>';
 return '<div class="tblw" style="margin-top:10px"><table class="tbl"><tr><th>النسخة</th><th>مهام</th><th>عملاء</th><th>ديون</th><th></th></tr>'+l.slice(0,7).map(b=>{const d=b.data||{},c=d.counts||{};return '<tr><td>'+fmtTs(d.at)+'</td><td>'+(c.tasks||0)+'</td><td>'+(c.clients||0)+'</td><td>'+(c.debts||0)+'</td><td><button class="btn ghost sm" data-act="adm_bk_restore" data-id="'+b.id+'">استعادة</button></td></tr>'}).join('')+'</table></div>'}
async function loadProfiles(){try{const pr=await api('/rest/v1/mbt_profiles?select=*&order=created_at');S.profiles=pr||[];await metaSet('profiles',S.profiles)}catch(e){}}
async function makeBackup(silent){
 const all=await prom(tx('recs').getAll());
 const recs=all.filter(r=>!r.deleted&&r.kind!=='backup').map(r=>({id:r.id,kind:r.kind,owner:r.owner,assignee:r.assignee||null,data:r.data,updated_at:r.updated_at}));
 const at=Date.now(),id='bk_'+at;
 await saveRec('backup',id,{at,n:recs.length,counts:{tasks:recs.filter(r=>r.kind==='task').length,clients:recs.filter(r=>r.kind==='client').length,debts:recs.filter(r=>r.kind==='debt').length},recs});
 const l=bkList();for(const b of l.slice(7))await delRec(b);
 if(S.mode==='cloud')await sync();
 if(!silent){render();toast('تم إنشاء نسخة احتياطية')}
 return at}
async function restoreBackup(id){
 const b=S.backups.get(id);if(!b)return;
 if(!confirm('استعادة نسخة '+fmtTs((b.data||{}).at)+'؟ السجلات الأحدث هتفضل زي ما هي.'))return;
 for(const r of ((b.data||{}).recs||[])){const o=await dbGet(r.id);if(!o||o.updated_at<r.updated_at)await dbPut({...r,deleted:false,dirty:1})}
 await loadAll();await sync();render();toast('تمت الاستعادة')}
async function maybeAutoBackup(){
 try{
  if(S.mode!=='cloud'||!S.user||S.user.role!=='admin'||!navigator.onLine)return;
  if(!setOf().autoBackup)return;
  const l=bkList();const last=l.length?(((l[0].data||{}).at)||0):0;
  if(Date.now()-last<864e5)return;
  await makeBackup(true);
 }catch(e){}}
function logoPicked(inp){
 const f=inp.files&&inp.files[0];if(!f)return;
 const done=async data=>{try{if(!data)throw 0;if(data.length>500000){toast('الصورة كبيرة، جرّب صورة أصغر');return}await saveSettings({logo:data});toast('تم تحديث الشعار')}catch(e){toast('تعذر قراءة الصورة')}};
 if(/svg/i.test(f.type)){f.text().then(t=>done('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(t))).catch(()=>done(null));return}
 const rd=new FileReader();
 rd.onload=()=>{const img=new Image();img.onload=()=>{const m=256;const sc=Math.min(1,m/Math.max(img.width,img.height));const cv=document.createElement('canvas');cv.width=Math.round(img.width*sc);cv.height=Math.round(img.height*sc);cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);done(cv.toDataURL('image/png'))};img.onerror=()=>done(null);img.src=rd.result};
 rd.onerror=()=>done(null);rd.readAsDataURL(f)}
document.addEventListener('change',e=>{if(e.target&&e.target.id==='admLogoF')logoPicked(e.target)});

function vAdmin(){
 if(S.user.role!=='admin')return '<div class="empty">هذه الصفحة للمدير فقط</div>';
 const st=setOf(),sv=services(),stf=staffList();
 return `<div class="stats"><div class="stat s1" style="cursor:default"><b>${stf.length}</b><span>حسابات</span><small>${stf.filter(p=>p.approved).length} معتمد</small></div><div class="stat s2" style="cursor:default"><b>${sv.length}</b><span>خدمة</span><small>في قائمة الأسعار</small></div><div class="stat s3" style="cursor:default"><b>${st.debtsStaff?'مفتوحة':'مغلقة'}</b><span>الديون للموظفين</span><small>${st.debtsStaff?'تظهر في قائمتهم':'للمدير فقط'}</small></div></div>

 <div class="card"><h3>هوية المركز</h3>
  <div class="fg">
   <label class="f full"><span>اسم المركز (يظهر في صفحة الإعدادات والتقارير)</span><input type="text" id="admName" value="${E(st.name)}"></label>
   <label class="f"><span>الاسم المختصر (أعلى القائمة)</span><input type="text" id="admShort" value="${E(st.short)}" dir="ltr"></label>
   <label class="f"><span>التذكير الافتراضي قبل المهمة (دقيقة)</span><input type="text" inputmode="numeric" id="admRem" value="${E(st.remBefore)}" dir="ltr"></label>
   <label class="f"><span>بداية العمل</span><input type="time" id="admFrom" value="${E(st.from)}" dir="ltr"></label>
   <label class="f"><span>نهاية العمل</span><input type="time" id="admTo" value="${E(st.to)}" dir="ltr"></label>
  </div>
  <button class="btn" style="width:100%;margin-top:10px" data-act="adm_save">حفظ الإعدادات</button>
 </div>

 <div class="card"><div class="row sp" style="margin-bottom:8px"><h3 style="margin:0">الخدمات والأسعار</h3><button class="btn ghost sm" data-act="adm_svc_add">+ خدمة</button></div>
  ${sv.length?`<div class="tblw"><table class="tbl"><tr><th>الخدمة</th><th>السعر</th><th></th></tr>${sv.map(r=>`<tr><td>${E(r.data.name||'')}</td><td>${r.data.price!=null&&r.data.price!==''?money(+r.data.price):'—'}</td><td><button class="btn ghost sm" data-act="adm_svc_edit" data-id="${r.id}">تعديل</button></td></tr>`).join('')}</table></div>`:'<div class="empty" style="padding:10px">لا توجد خدمات بعد. أضف خدمة وسعرها لتظهر في استمارة الدين كمُقترح.</div>'}
 </div>

 <div class="card"><div class="row sp" style="margin-bottom:8px"><h3 style="margin:0">الموظفون والحسابات</h3><button class="btn ghost sm" data-act="adm_staff_add">+ موظف</button></div>
  ${stf.length?stf.map(p=>`<div class="trow" style="cursor:default"><div class="tm">${E(p.role==='admin'?'مدير':'موظف')}<small>${p.approved?'معتمد':'موقوف'}</small></div><div class="tt"><b>${E(p.name||p.username||'')}</b><span>${p.job?E(p.job)+' · ':''}<span dir="ltr" style="unicode-bidi:plaintext">${E(p.username||'')}</span></span></div><div class="row" style="gap:6px"><button class="btn ghost sm" data-act="adm_staff_edit" data-id="${p.id}">إدارة</button><span class="badge ${p.approved?'b-done':'b-late'}">${p.approved?'معتمد':'موقوف'}</span></div></div>`).join(''):'<div class="empty" style="padding:10px">لا توجد حسابات ظاهرة.</div>'}
 </div>

 <div class="card"><h3>الديون</h3><div class="row sp"><div><b>إظهار صفحة الديون للموظفين</b><div class="sm muted">لو أغلقتها تختفي من قائمتهم ولا يستطيعون فتحها.</div></div><button class="btn ${st.debtsStaff?'ok':'ghost'} sm" data-act="adm_debts_toggle">${st.debtsStaff?'مفتوحة':'مغلقة'}</button></div></div>

 <div class="card"><h3>الشعار</h3>
  <div class="row" style="gap:12px;align-items:center">
   <img src="${E(logoSrc())}" alt="" style="width:56px;height:56px;border-radius:14px;border:1px solid #e3e8f2;object-fit:contain;background:#fff">
   <div style="flex:1"><b>شعار التطبيق داخل الشاشات</b><div class="sm muted">بيظهر في الهيدر وصفحة الدخول. PNG أو JPG أو SVG.</div></div>
  </div>
  <div class="row wrap" style="margin-top:10px;gap:8px">
   <label class="btn sec sm" style="cursor:pointer;margin:0">اختيار صورة من الجهاز<input type="file" id="admLogoF" accept="image/png,image/jpeg,image/svg+xml" style="display:none"></label>
   ${st.logo?'<button class="btn ghost sm" data-act="adm_logo_reset">استعادة الشعار الأصلي</button>':''}
  </div>
  <div class="sm muted" style="margin-top:8px">أيقونة التطبيق على شاشة الموبايل (جنب اسم MB) مش بتتغير من هنا، دي جوه نسخة التطبيق ومحتاجة نسخة جديدة.</div>
 </div>

 <div class="card"><h3>إشعارات النظام</h3>
  <div class="row sp"><div style="flex:1"><b>${notifState()}</b><div class="sm muted">تنبيه على الموبايل أو الكمبيوتر في ميعاد التذكير. بيوصل والتطبيق مفتوح أو في الخلفية، ومش بيوصل لو التطبيق مقفول تمامًا.</div></div>
  <button class="btn ${notifGranted()?'ok':'sec'} sm" data-act="adm_notif">${notifGranted()?'مفعّلة':'تفعيل'}</button></div>
 </div>

 <div class="card"><h3>رابط التطبيق</h3>
  <div class="sm muted">ده الرابط اللي بيفتح التطبيق على أي موبايل أو كمبيوتر:</div>
  <div class="row" style="gap:8px;margin-top:6px"><input type="text" id="admUrl" dir="ltr" readonly value="${E(appUrl())}"><button class="btn sec sm" data-act="adm_copy">نسخ</button></div>
  <div class="sm muted" style="margin-top:8px">دومين خاص (زي mbtasks.com) شراء مدفوع من شركة دومينات وربطه بالمشروع، ومش متاح من الشاشة.</div>
 </div>

 <div class="card"><h3>النسخ الاحتياطي التلقائي</h3>
  <div class="row sp"><div style="flex:1"><b>${st.autoBackup?'مفعّل':'متوقف'}</b><div class="sm muted">نسخة يومية من كل البيانات بتتحفظ على السيرفر، وتقدر ترجعها من هنا في أي وقت.</div></div>
  <button class="btn ${st.autoBackup?'ok':'ghost'} sm" data-act="adm_bk_toggle">${st.autoBackup?'مفعّل':'تشغيل'}</button></div>
  <div class="row wrap" style="margin-top:10px;gap:8px"><button class="btn sec sm" data-act="adm_bk_now">نسخة احتياطية الآن</button><button class="btn ghost sm" data-act="backup">تنزيل ملف على الجهاز</button></div>
  ${bkRows()}
 </div>`;
}

function staffForm(p){
 const rec=p?S.profiles.find(x=>x.id===p):null;
 sheet(`<h2><span>${rec?'إدارة الحساب':'موظف جديد'}</span><button class="x" data-act="close">✕</button></h2>
 ${field('stUser','اسم المستخدم (بيدخل بيه)',`<input type="text" id="stUser" dir="ltr" placeholder="zad" value="${E(rec?(rec.username||''):'')}">`)}
 ${field('stName','الاسم الظاهر',`<input type="text" id="stName" placeholder="مثال: زياد محمد" value="${E(rec?rec.name||'':'' )}">`)}
 ${field('stJob','الوظيفة',`<input type="text" id="stJob" placeholder="مثال: خدمة عملاء" value="${E(rec?(rec.job||''):'')}">`)}
 ${field(rec?'stPass2':'stPass',rec?'كلمة مرور جديدة (اتركها فارغة لعدم التغيير)':'كلمة المرور',`<input type="text" id="${rec?'stPass2':'stPass'}" dir="ltr" autocomplete="off" placeholder="6 أحرف على الأقل">`)}
 ${rec?`<div class="row wrap" style="margin:6px 0 10px"><button class="btn ghost sm" data-act="adm_staff_appr" data-id="${rec.id}">${rec.approved?'إيقاف الحساب':'اعتماد الحساب'}</button></div>`:''}
 ${rec&&rec.role!=='admin'?`<button class="btn bad sm" style="width:100%;margin-bottom:8px" data-act="adm_staff_del" data-id="${rec.id}">حذف الحساب نهائيًا</button>`:''}
 <div class="err" id="stErr"></div>
 <button class="btn" style="width:100%" data-act="adm_staff_save" data-id="${rec?rec.id:''}">حفظ</button>`);
}

function svcForm(id){
 const r=id?S.services.get(id):null,d=r?r.data:{};
 sheet(`<h2><span>${r?'تعديل خدمة':'خدمة جديدة'}</span><button class="x" data-act="close">✕</button></h2>
 ${field('svName','اسم الخدمة',`<input type="text" id="svName" value="${E(d.name||'')}" placeholder="مثال: استخراج شهادة ميلاد">`)}
 ${field('svPrice','السعر (ج.م)',`<input type="text" inputmode="decimal" id="svPrice" dir="ltr" value="${d.price!=null?d.price:''}">`)}
 <div class="err" id="svErr"></div>
 <div class="row wrap"><button class="btn" style="flex:1" data-act="adm_svc_save" data-id="${r?r.id:''}">حفظ</button>${r?`<button class="btn bad sm" data-act="adm_svc_del" data-id="${r.id}">حذف</button>`:''}</div>`);
}

async function createStaff(name,email,password,username,job){
 const r=await fetch(CFG.url+'/auth/v1/signup',{method:'POST',headers:{apikey:CFG.key,'Content-Type':'application/json'},body:JSON.stringify({email:email.toLowerCase(),password,data:{name}})});
 const j=await r.json().catch(()=>({}));
 if(!r.ok)throw new Error(j.msg||j.message||j.error_description||('خطأ '+r.status));
 const u=j.user||{};
 if(!u.id)throw new Error('تعذر إنشاء الحساب');
 if(Array.isArray(u.identities)&&u.identities.length===0)throw new Error('البريد مستخدم بالفعل');
 try{await api('/rest/v1/mbt_profiles',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({id:u.id,email:email.toLowerCase(),name,role:'staff',approved:true,username:username||null,job:job||null})})}
 catch(e){throw new Error('اتعمل الحساب بس بياناته ما اتحفظتش ('+String(e.message||e)+'). جرّب اسم مستخدم تاني، أو قول للمساعد.')}
 S.profiles.push({id:u.id,email:email.toLowerCase(),name,role:'staff',approved:true,username:username||null,job:job||null});
 await metaSet('profiles',S.profiles);
 return u.id;
}
async function setPassword(id,pw){await api('/rest/v1/rpc/mbt_set_password',{method:'POST',body:JSON.stringify({p_user_id:id,p_password:pw})})}
async function patchProfile(id,patch){await api('/rest/v1/mbt_profiles?id=eq.'+encodeURIComponent(id),{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify(patch)});const p=S.profiles.find(x=>x.id===id);if(p)Object.assign(p,patch);await metaSet('profiles',S.profiles)}

document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-act^="adm_"]');if(!el)return;
 if(S.user.role!=='admin')return;
 const a=el.dataset.act,id=el.dataset.id;
 switch(a){
  case'adm_save':{
   const rem=parseInt(num($('#admRem').value),10);
   await saveSettings({name:$('#admName').value.trim()||SET_DEF.name,short:$('#admShort').value.trim()||SET_DEF.short,from:$('#admFrom').value||SET_DEF.from,to:$('#admTo').value||SET_DEF.to,remBefore:isFinite(rem)?rem:SET_DEF.remBefore});
   document.title=(S.set.short||'MB Tech Tasks');break}
  case'adm_debts_toggle':await saveSettings({debtsStaff:!setOf().debtsStaff});break;
  case'adm_svc_add':svcForm(null);break;
  case'adm_svc_edit':svcForm(id);break;
  case'adm_svc_save':{const er=$('#svErr');const n=$('#svName').value.trim(),p=num($('#svPrice').value);
   if(!n){er.textContent='اكتب اسم الخدمة';return}
   await saveRec('service',id||uid(),{name:n,price:isFinite(p)?p:'',created:Date.now()});closeSheet();render();toast('تم حفظ الخدمة');break}
  case'adm_svc_del':{const r=S.services.get(id);if(!r)return;if(!confirm('حذف الخدمة؟'))return;await delRec(r);S.services.delete(id);closeSheet();render();toast('تم الحذف');break}
  case'adm_staff_add':staffForm(null);break;
  case'adm_staff_edit':staffForm(id);break;
  case'adm_logo_reset':await saveSettings({logo:''});break;
  case'adm_notif':{
   if(typeof Notification==='undefined'){toast('النسخة دي مش بتدعم إشعارات النظام');break}
   const pr=await Notification.requestPermission().catch(()=>'denied');
   toast(pr==='granted'?'تم تفعيل الإشعارات':pr==='denied'?'الإشعارات مرفوضة من إعدادات الجهاز':'لم يتم السماح');render();break}
  case'adm_copy':{const v=appUrl();try{await navigator.clipboard.writeText(v);toast('تم نسخ الرابط')}catch(e){const i=$('#admUrl');if(i){i.removeAttribute('readonly');i.select();try{document.execCommand('copy');toast('تم نسخ الرابط')}catch(x){toast('انسخ الرابط من الخانة')}i.setAttribute('readonly','')}}break}
  case'adm_bk_toggle':{const on=!setOf().autoBackup;await saveSettings({autoBackup:on});if(on)maybeAutoBackup();break}
  case'adm_bk_now':{el.disabled=true;try{await makeBackup(false)}catch(e){toast('تعذر إنشاء النسخة: '+String(e.message||e))}el.disabled=false;break}
  case'adm_bk_restore':await restoreBackup(id);break;
  case'adm_staff_del':{
   const p=S.profiles.find(x=>x.id===id);if(!p)return;
   if(p.id===S.user.id||p.role==='admin'){toast('مش ممكن تحذف حساب المدير');return}
   if(!confirm('حذف حساب '+(p.name||p.username||'')+' نهائيًا؟\nمهامه هتتنقل للمدير، ومش هيقدر يدخل تاني.'))return;
   try{await api('/rest/v1/rpc/mbt_delete_staff',{method:'POST',body:JSON.stringify({p_id:id})});closeSheet();await loadProfiles();await sync();render();toast('تم حذف الحساب')}
   catch(e){toast(/admin|denied|permission|42501/i.test(String(e.message))?'صلاحية المدير مطلوبة':String(e.message||e))}
   break}
  case'adm_staff_appr':{const p=S.profiles.find(x=>x.id===id);if(!p)return;await patchProfile(id,{approved:!p.approved});closeSheet();render();toast(p.approved?'تم الاعتماد':'تم الإيقاف');break}
  case'adm_staff_save':{const er=$('#stErr');er.textContent='';const nm=$('#stName').value.trim();
   try{
    const un=($('#stUser').value||'').trim().toLowerCase(),jb=($('#stJob').value||'').trim();
    if(!id){
     const pw=$('#stPass').value;
     if(!/^[a-z0-9._-]{3,20}$/.test(un)){er.textContent='اسم المستخدم 3 أحرف على الأقل، حروف إنجليزية صغيرة أو أرقام';return}
     if(!pw||pw.length<6){er.textContent='كلمة المرور 6 أحرف على الأقل';return}
     const dup=await api('/rest/v1/mbt_profiles?username=eq.'+encodeURIComponent(un)+'&select=id');if(dup&&dup.length){er.textContent='اسم المستخدم مستخدم بالفعل';return}
     await createStaff(nm||un,un+'@mb.local',pw,un,jb);await loadProfiles();closeSheet();render();toast('تم إنشاء الحساب');}
    else{const pw=$('#stPass2').value;
     if(un&&!/^[a-z0-9._-]{3,20}$/.test(un)){er.textContent='اسم المستخدم 3 أحرف على الأقل، حروف إنجليزية صغيرة أو أرقام';return}
     if(un){const dup=await api('/rest/v1/mbt_profiles?username=eq.'+encodeURIComponent(un)+'&id=neq.'+encodeURIComponent(id)+'&select=id');if(dup&&dup.length){er.textContent='اسم المستخدم مستخدم بالفعل';return}}
     await patchProfile(id,{name:nm||null,username:un||null,job:jb||null});
     if(pw){if(pw.length<6){er.textContent='كلمة المرور 6 أحرف على الأقل';return}await setPassword(id,pw)}
     await loadProfiles();closeSheet();render();toast('تم الحفظ');}
   }catch(err){if(/23505|duplicate key/i.test(String(err.message))){er.textContent='اسم الدخول أو البريد مستخدم بالفعل';return}
    er.textContent=/admin|denied|permission|42501/i.test(String(err.message))?'تعذر تنفيذ العملية: صلاحية المدير مطلوبة':String(err.message||err)}
   break}
 }
});
