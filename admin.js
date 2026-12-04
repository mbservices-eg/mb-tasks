'use strict';
/* ---------- الإدارة والتحكم ---------- */
const SET_DEF={name:'مركز إم بي للخدمات الإلكترونية',short:'MB Tech Tasks',from:'09:00',to:'18:00',remBefore:30,debtsStaff:true};
const setOf=()=>({...SET_DEF,...(S.set||{})});
const services=()=>[...S.services.values()].sort((a,b)=>String(a.data.name||'').localeCompare(String(b.data.name||''),'ar'));
const staffList=()=>S.profiles.slice().sort((a,b)=>(a.role==='admin'?-1:1)-(b.role==='admin'?-1:1)||String(a.name||a.email||'').localeCompare(String(b.name||b.email||''),'ar'));
async function saveSettings(patch){const data={...setOf(),...patch};await saveRec('setting','appset',data);S.set=data;toast('تم الحفظ');render()}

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

 <div class="card"><h3>غير متاح من هنا</h3><p class="sm muted" style="margin:0">تغيير الشعار والأيقونة، وإشعارات النظام، والدومين، والنسخ الاحتياطي التلقائي — كلها إعدادات في نسخة التطبيق نفسه، مش من الشاشة. لو محتاجها قول للمساعد.</p></div>`;
}

function staffForm(p){
 const rec=p?S.profiles.find(x=>x.id===p):null;
 sheet(`<h2><span>${rec?'إدارة الحساب':'موظف جديد'}</span><button class="x" data-act="close">✕</button></h2>
 ${field('stUser','اسم المستخدم (بيدخل بيه)',`<input type="text" id="stUser" dir="ltr" placeholder="zad" value="${E(rec?(rec.username||''):'')}">`)}
 ${field('stName','الاسم الظاهر',`<input type="text" id="stName" placeholder="مثال: زياد محمد" value="${E(rec?rec.name||'':'' )}">`)}
 ${field('stJob','الوظيفة',`<input type="text" id="stJob" placeholder="مثال: خدمة عملاء" value="${E(rec?(rec.job||''):'')}">`)}
 ${field(rec?'stPass2':'stPass',rec?'كلمة مرور جديدة (اتركها فارغة لعدم التغيير)':'كلمة المرور',`<input type="text" id="${rec?'stPass2':'stPass'}" dir="ltr" autocomplete="off" placeholder="6 أحرف على الأقل">`)}
 ${rec?`<div class="row wrap" style="margin:6px 0 10px"><button class="btn ghost sm" data-act="adm_staff_appr" data-id="${rec.id}">${rec.approved?'إيقاف الحساب':'اعتماد الحساب'}</button></div>`:''}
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
 await api('/rest/v1/mbt_profiles',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({id:u.id,email:email.toLowerCase(),name,role:'staff',approved:true,username:username||null,job:job||null})});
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
  case'adm_staff_appr':{const p=S.profiles.find(x=>x.id===id);if(!p)return;await patchProfile(id,{approved:!p.approved});closeSheet();render();toast(p.approved?'تم الاعتماد':'تم الإيقاف');break}
  case'adm_staff_save':{const er=$('#stErr');er.textContent='';const nm=$('#stName').value.trim();
   try{
    const un=($('#stUser').value||'').trim().toLowerCase(),jb=($('#stJob').value||'').trim();
    if(!id){
     const pw=$('#stPass').value;
     if(!/^[a-z0-9._-]{3,20}$/.test(un)){er.textContent='اسم المستخدم 3 أحرف على الأقل، حروف إنجليزية صغيرة أو أرقام';return}
     if(!pw||pw.length<6){er.textContent='كلمة المرور 6 أحرف على الأقل';return}
     const dup=await api('/rest/v1/mbt_profiles?username=eq.'+encodeURIComponent(un)+'&select=id');if(dup&&dup.length){er.textContent='اسم المستخدم مستخدم بالفعل';return}
     await createStaff(nm||un,un+'@mb.local',pw,un,jb);closeSheet();render();toast('تم إنشاء الحساب');}
    else{const pw=$('#stPass2').value;
     if(un&&!/^[a-z0-9._-]{3,20}$/.test(un)){er.textContent='اسم المستخدم 3 أحرف على الأقل، حروف إنجليزية صغيرة أو أرقام';return}
     if(un){const dup=await api('/rest/v1/mbt_profiles?username=eq.'+encodeURIComponent(un)+'&id=neq.'+encodeURIComponent(id)+'&select=id');if(dup&&dup.length){er.textContent='اسم المستخدم مستخدم بالفعل';return}}
     await patchProfile(id,{name:nm||null,username:un||null,job:jb||null});
     if(pw){if(pw.length<6){er.textContent='كلمة المرور 6 أحرف على الأقل';return}await setPassword(id,pw)}
     closeSheet();render();toast('تم الحفظ');}
   }catch(err){if(/23505|duplicate key/i.test(String(err.message))){er.textContent='اسم الدخول أو البريد مستخدم بالفعل';return}
    er.textContent=/admin|denied|permission|42501/i.test(String(err.message))?'تعذر تنفيذ العملية: صلاحية المدير مطلوبة':String(err.message||err)}
   break}
 }
});
