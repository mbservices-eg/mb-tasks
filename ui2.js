'use strict';
/* ---------- reports ---------- */
function repRange(){const r=S.repSet||(S.repSet={type:'daily',from:today(),to:today()});return r}
function setRepType(tp){const r=repRange(),td=today();r.type=tp;
 if(tp==='daily'){r.from=td;r.to=td}else if(tp==='weekly'){r.from=weekStart(td);r.to=addD(weekStart(td),6)}
 else if(tp==='monthly'||tp==='clients'||tp==='completion'){const d=pd(td);r.from=dstr(new Date(d.getFullYear(),d.getMonth(),1));r.to=dstr(new Date(d.getFullYear(),d.getMonth()+1,0))}
 else if(tp==='late'){r.from=addD(td,-365);r.to=td}}
function repRows(){const r=repRange();let os=occs(r.from,r.to);if(r.type==='late')os=os.filter(isLate);
 return os.map(o=>({o,date:o.date,time:o.time,title:o.t.title,type:o.t.type||'',client:o.t.clientName||'',phone:o.t.phone||'',who:staffName(o.rec.assignee||o.rec.owner),st:stOf(o),late:isLate(o),prio:o.t.priority||'normal',mins:(o.o.startedAt&&o.o.endedAt)?Math.round((o.o.endedAt-o.o.startedAt)/6e4):null}))}
const stTxt=x=>x.late&&x.st!=='done'?'متأخرة':ST[x.st];
function vRep(){const r=repRange();const rows=repRows();const done=rows.filter(x=>x.st==='done').length,late=rows.filter(x=>x.late).length,open=rows.length-done;
 const types=[['daily','يومي'],['weekly','أسبوعي'],['monthly','شهري'],['clients','العملاء'],['late','التأخير'],['completion','الإنجاز']];
 let extra='';
 if(r.type==='clients'){const m={};rows.forEach(x=>{const k=x.client||'(بدون عميل)';(m[k]=m[k]||{n:0,d:0,types:{}});m[k].n++;if(x.st==='done')m[k].d++;m[k].types[x.title]=1});
  extra=`<div class="card"><h3>الخدمات المقدمة لكل عميل</h3><div class="tblw"><table class="tbl"><tr><th>العميل</th><th>الخدمات</th><th>المنجز</th><th>الأعمال</th></tr>${Object.entries(m).map(([k,v])=>`<tr><td>${E(k)}</td><td>${v.n}</td><td>${v.d}</td><td>${E(Object.keys(v.types).slice(0,4).join('، '))}</td></tr>`).join('')||'<tr><td colspan=4 class="empty">لا بيانات</td></tr>'}</table></div></div>`}
 if(r.type==='completion'){const ms=rows.filter(x=>x.mins!=null);const avg=ms.length?Math.round(ms.reduce((a,x)=>a+x.mins,0)/ms.length):null;const pc=rows.length?Math.round(done*100/rows.length):0;const bc={};rows.forEach(x=>{(bc[x.type||'بدون تصنيف']=bc[x.type||'بدون تصنيف']||{n:0,d:0});bc[x.type||'بدون تصنيف'].n++;if(x.st==='done')bc[x.type||'بدون تصنيف'].d++});
  extra=`<div class="card"><h3>نسبة الإنجاز: ${pc}%</h3><div class="bar"><i style="width:${pc}%"></i></div><p class="sm muted">متوسط وقت التنفيذ (من «بدء التنفيذ» إلى «تم التنفيذ»): ${avg==null?'غير متاح، استخدم زر بدء التنفيذ':avg+' دقيقة'} · مهام مسجّل لها وقت: ${ms.length}</p><div class="tblw"><table class="tbl"><tr><th>التصنيف</th><th>الكل</th><th>المنجز</th><th>النسبة</th></tr>${Object.entries(bc).map(([k,v])=>`<tr><td>${E(k)}</td><td>${v.n}</td><td>${v.d}</td><td>${Math.round(v.d*100/v.n)}%</td></tr>`).join('')}</table></div></div>`}
 return `<div id="rep"><div class="seg nonprint" style="margin-bottom:10px;overflow-x:auto">${types.map(([k,l])=>`<button class="${r.type===k?'on':''}" data-act="rtype" data-t="${k}" style="white-space:nowrap">${l}</button>`).join('')}</div>
 <div class="row wrap nonprint" style="margin-bottom:10px"><label class="f" style="margin:0;flex:1"><span>من</span><input type="date" id="rfrom" value="${r.from}"></label><label class="f" style="margin:0;flex:1"><span>إلى</span><input type="date" id="rto" value="${r.to}"></label></div>
 <div class="row wrap nonprint" style="margin-bottom:12px"><button class="btn sec sm" data-act="rcsv">⬇ تصدير Excel (CSV)</button><button class="btn sec sm" data-act="rprint">🖨 طباعة / حفظ PDF</button></div>
 <div class="card"><h3>${({daily:'التقرير اليومي',weekly:'التقرير الأسبوعي',monthly:'التقرير الشهري',clients:'تقرير العملاء',late:'تقرير التأخير',completion:'تقرير الإنجاز'})[r.type]} · ${r.from===r.to?fmtDs(r.from):fmtDs(r.from)+' إلى '+fmtDs(r.to)}</h3><div class="stats" style="margin:0"><div class="stat s1"><b>${rows.length}</b><span>إجمالي المهام</span></div><div class="stat s2"><b>${done}</b><span>تمت</span></div><div class="stat s3"><b>${open}</b><span>لم تتم</span></div><div class="stat s4"><b>${late}</b><span>متأخرة</span></div></div></div>
 ${extra}<div class="card"><h3>تفاصيل المهام</h3><div class="tblw"><table class="tbl"><tr><th>التاريخ</th><th>الساعة</th><th>المهمة</th><th>العميل</th><th>الحالة</th></tr>${rows.map(x=>`<tr><td>${fmtDs(x.date)}</td><td>${x.time?fmtT(x.time):'-'}</td><td>${E(x.title)}</td><td>${E(x.client)}</td><td>${stTxt(x)}</td></tr>`).join('')||'<tr><td colspan=5 class="empty">لا توجد مهام في هذه الفترة</td></tr>'}</table></div></div></div>`}
function bindRep(){const f=$('#rfrom'),t=$('#rto');if(f)f.onchange=()=>{repRange().from=f.value;render()};if(t)t.onchange=()=>{repRange().to=t.value;render()}}
function csvOut(){const rows=repRows();const h=['التاريخ','الساعة','المهمة','النوع','العميل','الهاتف','الأولوية','الحالة','الموظف','دقائق التنفيذ'];
 const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';const lines=[h.map(q).join(',')].concat(rows.map(x=>[x.date,x.time||'',x.title,x.type,x.client,x.phone,PR[x.prio],stTxt(x),x.who,x.mins==null?'':x.mins].map(q).join(',')));
 download('\ufeff'+lines.join('\r\n'),'تقرير-MB-'+repRange().type+'-'+repRange().from+'.csv','text/csv;charset=utf-8')}
function download(content,name,type){if(window.MBApp&&MBApp.saveFile){try{MBApp.saveFile(name,String(type).split(';')[0],content);return}catch(e){}}const b=new Blob([content],{type});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{a.remove();URL.revokeObjectURL(a.href)},500)}

/* ---------- settings ---------- */
const SOUNDS={bell:'جرس',beep:'بيب',chime:'رنين هادئ',alarm:'منبّه'};
function vSet(){const c=S.cfg;const pend=S.profiles.filter(p=>!p.approved);
 return `<div class="card"><h3>التصنيفات (سطر لكل تصنيف)</h3><textarea id="scats">${E(cats().join('\n'))}</textarea><button class="btn sm" style="margin-top:8px" data-act="savecats">حفظ التصنيفات</button></div>
 <div class="card"><h3>التنبيهات</h3><label class="f"><span>صوت التنبيه</span><div class="row"><select id="ssound">${Object.entries(SOUNDS).map(([k,v])=>`<option value="${k}" ${c.sound===k?'selected':''}>${v}</option>`).join('')}</select><button class="btn sec sm" data-act="testsound">تجربة</button></div></label>
 <label class="chk"><input type="checkbox" id="srep" ${c.repeat?'checked':''}> تكرار التنبيه حتى أؤكد الاطلاع عليه</label>
 <div class="fg" style="margin-top:10px"><label class="f"><span>التذكير المسبق الافتراضي (دقيقة)</span><input type="number" id="sbef" value="${c.beforeDef}"></label><label class="f"><span>سؤال الإنجاز بعد الموعد بـ (دقيقة)</span><input type="number" id="saft" value="${c.afterDef}"></label></div>
 <div class="row wrap"><button class="btn sm" data-act="savealert">حفظ</button><button class="btn sec sm" data-act="notif">تفعيل إشعارات المتصفح (${typeof Notification==='undefined'?'غير مدعوم':Notification.permission==='granted'?'مفعّلة':'غير مفعّلة'})</button></div>
 <p class="sm muted">التنبيهات تعمل والتطبيق مفتوح (حتى لو في الخلفية). لتذكير يعمل والتطبيق مغلق: من أي مهمة اضغط «إضافة للتقويم» فيصل التذكير من تقويم الموبايل نفسه.</p></div>
 <div class="card"><h3>القفل بالرقم السري</h3><p class="sm muted">${localStorage.getItem('mbt_pin')?'القفل مفعّل. يُقفل التطبيق بعد 5 دقائق في الخلفية.':'القفل غير مفعّل.'}</p><div class="row wrap"><button class="btn sm" data-act="setpin">${localStorage.getItem('mbt_pin')?'تغيير الرقم السري':'تعيين رقم سري'}</button>${localStorage.getItem('mbt_pin')?'<button class="btn ghost sm" data-act="lockNow">قفل الآن</button><button class="btn ghost sm" data-act="rmpin">إلغاء القفل</button>':''}</div></div>
 <div class="card"><h3>نسخة احتياطية</h3><p class="sm muted">البيانات محفوظة على هذا الجهاز فقط. خذ نسخة احتياطية من وقت لآخر، وبها تنقل بياناتك لجهاز آخر.</p><div class="row wrap"><button class="btn sm" data-act="backup">⬇ تنزيل نسخة احتياطية</button><label class="btn sec sm" style="cursor:pointer">⬆ استعادة نسخة<input type="file" id="restoreF" accept=".json" hidden></label></div></div>
 ${S.mode==='cloud'?`<div class="card"><h3>الحساب والفريق</h3><p class="sm">${E(S.user.email)} · ${S.user.role==='admin'?'مدير':'موظف'}</p>${S.user.role==='admin'?'<h3 style="margin:10px 0 6px">إضافة موظف</h3><div class="fg"><label class="f"><span>الاسم</span><input type="text" id="snm"></label><label class="f"><span>البريد الإلكتروني</span><input type="email" id="sem" dir="ltr"></label><label class="f full"><span>كلمة مرور مؤقتة (6 أحرف على الأقل)</span><input type="text" id="spw" dir="ltr" autocomplete="off"></label></div><div class="err" id="serr"></div><button class="btn sm" data-act="addstaff" style="margin-bottom:12px">+ إضافة الموظف</button>'+S.profiles.map(p=>`<div class="trow" style="cursor:default"><div class="tt"><b>${E(p.name||p.email)}</b><span>${E(p.email)} · ${p.role==='admin'?'مدير':'موظف'}</span></div>${p.role==='admin'?'':`<button class="btn sm ${p.approved?'ghost':'ok'}" data-act="appr" data-id="${p.id}" data-v="${p.approved?0:1}">${p.approved?'إيقاف':'موافقة'}</button>`}</div>`).join(''):''}<button class="btn bad sm" data-act="logout">تسجيل الخروج</button></div>`:`<div class="card"><h3>المزامنة وحسابات الموظفين</h3><p class="sm muted">غير مفعّلة في هذه النسخة. التطبيق يعمل على هذا الجهاز، وطبقة البيانات جاهزة لتشغيل المزامنة بين الأجهزة وحسابات الموظفين لاحقًا بدون إعادة بناء.</p></div>`}
 <p class="sm muted" style="text-align:center">MB Tech Tasks · مركز إم بي للخدمات الإلكترونية · أ/ باسم وجيه</p>`}

/* ---------- task sheets ---------- */
async function readAtt(file){return new Promise(res=>{const rd=new FileReader();rd.onload=()=>{
  if(/^image\//.test(file.type)){const im=new Image();im.onload=()=>{const m=1280,k=Math.min(1,m/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);res({id:uid(),name:file.name,type:'image/jpeg',data:c.toDataURL('image/jpeg',.72)})};im.onerror=()=>res(null);im.src=rd.result}
  else if(file.size>2.5e6){toast('الملف أكبر من 2.5 ميجا');res(null)}else res({id:uid(),name:file.name,type:file.type,data:rd.result})};rd.onerror=()=>res(null);rd.readAsDataURL(file)})}
async function attHtml(ids){let h='';for(const id of ids||[]){const a=await dbGet(id);if(!a||a.deleted)continue;const d=a.data;h+=/^image\//.test(d.type)?`<a href="${d.data}" target="_blank" download="${E(d.name)}"><img src="${d.data}" alt=""></a>`:`<a href="${d.data}" download="${E(d.name)}">📎 ${E(d.name)}</a>`}return h?'<div class="att">'+h+'</div>':''}
async function openTask(id,key){const rec=S.tasks.get(id);if(!rec)return;const t=rec.data;const k=key||'_';const o=(t.occ&&t.occ[k])||{};const date=k==='_'?t.startDate:(o.moved?o.moved.date:k),time=k==='_'?t.startTime:(o.moved?o.moved.time:t.startTime);
 const oc={rec,t,key:k,date,time,o};const st=stOf(oc),late=isLate(oc);const cl=clientOf(t);
 const btn=(a,l,c)=>`<button class="btn ${c||''}" data-act="${a}" data-id="${id}" data-key="${E(k)}">${l}</button>`;
 let acts='';if(st==='new')acts+=btn('tstart','▶ بدء التنفيذ');if(st==='doing')acts+=btn('tpause','⏸ إيقاف مؤقت','warn');if(st==='paused')acts+=btn('tresume','▶ استئناف');
 if(st!=='done'){acts+=btn('tdone','✔ تم التنفيذ','ok')+btn('tpost','⏭ تأجيل','sec')}else acts+=btn('treopen','↺ إعادة فتح','sec');
 acts+=btn('tedit','✎ تعديل','ghost')+btn('tics','📅 إضافة للتقويم','ghost');
 if(t.phone)acts+=`<a class="btn ghost" href="https://wa.me/20${normPh(t.phone)}" target="_blank">واتساب</a><a class="btn ghost" href="tel:${E(t.phone)}">اتصال</a>`;
 if(S.user.role==='admin')acts+=btn('tdel','🗑 حذف','bad');
 const h=(o.hist||[]).slice().reverse();
 const atts=await attHtml(t.atts);
 sheet(`<h2><span>${E(t.title)}</span><button class="x" data-act="close">✕</button></h2><div class="row wrap"><span class="badge ${late?'b-late':'b-'+st}">${late?'متأخرة':ST[st]}</span><span class="badge p-${t.priority||'normal'}">${PR[t.priority||'normal']}</span>${t.type?`<span class="badge">${E(t.type)}</span>`:''}${t.rec&&t.rec.freq?'<span class="badge">متكررة</span>':''}</div>
 <div class="info"><div><small>الموعد</small>${date?fmtD(date):'-'}${time?' · '+fmtT(time):''}</div><div><small>التسليم</small>${t.due?fmtD(t.due):'-'}</div><div><small>العميل</small>${cl?`<a href="#" data-act="client" data-id="${cl.id}">${E(cl.data.name)}</a>`:E(t.clientName||'-')}</div><div><small>الهاتف</small><span dir="ltr">${E(t.phone||'-')}</span></div>${S.user.role==='admin'&&S.profiles.length?`<div><small>المسؤول</small>${E(staffName(rec.assignee||rec.owner))}</div>`:''}<div><small>التذكير</small>${t.remind&&t.remind.on?'مفعّل':'بدون'}</div></div>
 ${t.desc?`<p><b>الوصف:</b> ${E(t.desc).replace(/\n/g,'<br>')}</p>`:''}${t.notes?`<p><b>ملاحظات:</b> ${E(t.notes).replace(/\n/g,'<br>')}</p>`:''}${atts}
 ${o.startedAt?`<p class="sm muted">بدأ التنفيذ: ${fmtTs(o.startedAt)}${o.endedAt?' · انتهى: '+fmtTs(o.endedAt):''}</p>`:''}
 <div class="row wrap" style="margin:12px 0">${acts}</div>${(o.logs||[]).length?`<h3 style="color:var(--b2);margin:8px 0">سجل الإنجاز</h3>`+(o.logs||[]).slice().reverse().map(l=>`<div class="card" style="padding:10px"><div class="sm muted">${fmtTs(l.t)} · ${l.full?'اكتملت':'جزئي'}</div>${l.done?'<div>تم: '+E(l.done)+'</div>':''}${l.remaining?'<div>المتبقي: '+E(l.remaining)+'</div>':''}${l.delivered?'<div>سُلّمت للعميل ✔</div>':''}${l.notes?'<div>ملاحظات: '+E(l.notes)+'</div>':''}</div>`).join(''):''}
 ${h.length?'<h3 style="color:var(--b2);margin:8px 0">تاريخ المهمة</h3><div class="hist">'+h.map(x=>`<div><small>${fmtTs(x.t)}</small>${E(x.tx)}</div>`).join('')+'</div>':''}`)}
async function setStatus(id,key,st,txt,extra){const rec=S.tasks.get(id);const t=JSON.parse(JSON.stringify(rec.data));const o=getOcc(t,key);o.status=st;if(extra)Object.assign(o,extra);hist(t,key,txt);await saveTask(t);return t}
function reopen(id,key){closeSheet();render();openTask(id,key)}
function field(id,l,inner,cls){return `<label class="f ${cls||''}"><span>${l}</span>${inner}</label>`}
function taskForm(rec,pre){const t=rec?rec.data:{};const p=pre||{};const rm=t.remind||(rec?{on:false}:{on:true,before:S.cfg.beforeDef,at:true,after:S.cfg.afterDef});const rc=t.rec||{};
 const clients=[...S.clients.values()];const st=rec?((t.occ&&t.occ._&&t.occ._.status)||'new'):'new';
 window._f={atts:(t.atts||[]).slice(),newAtts:[]};
 const staff=(S.user.role==='admin'&&S.profiles.filter(x=>x.approved).length)?field('fass','إسناد إلى',`<select id="fass">${S.profiles.filter(x=>x.approved).map(x=>`<option value="${x.id}" ${(rec?(rec.assignee||rec.owner):S.user.id)===x.id?'selected':''}>${E(x.name||x.email)}</option>`).join('')}</select>`,'full'):'';
 sheet(`<h2><span>${rec?'تعديل المهمة':'إضافة مهمة جديدة'}</span><button class="x" data-act="close">✕</button></h2><div class="fg">
 ${field('ftitle','عنوان المهمة *',`<input type="text" id="ftitle" value="${E(t.title||'')}" placeholder="مثال: تسجيل طلب تأمين صحي">`,'full')}
 ${field('ftype','نوع المهمة',`<select id="ftype">${cats().concat(t.type&&!cats().includes(t.type)?[t.type]:[]).map(c=>`<option ${(t.type||cats()[0])===c?'selected':''}>${E(c)}</option>`).join('')}</select>`)}
 ${field('fprio','الأولوية',`<select id="fprio">${Object.entries(PR).map(([k,v])=>`<option value="${k}" ${(t.priority||'normal')===k?'selected':''}>${v}</option>`).join('')}</select>`)}
 ${field('fclient','اسم العميل (اختياري)',`<input type="text" id="fclient" list="cl" value="${E(t.clientName||p.clientName||'')}" autocomplete="off"><datalist id="cl">${clients.map(c=>`<option value="${E(c.data.name)}">`).join('')}</datalist>`)}
 ${field('fphone','رقم الهاتف (اختياري)',`<input type="tel" id="fphone" dir="ltr" value="${E(t.phone||p.phone||'')}">`)}
 ${field('fdesc','وصف المهمة',`<textarea id="fdesc">${E(t.desc||'')}</textarea>`,'full')}
 ${field('fsd','تاريخ البداية',`<input type="date" id="fsd" value="${t.startDate||p.date||today()}">`)}
 ${field('fst','ساعة البداية',`<input type="time" id="fst" value="${t.startTime!==undefined?t.startTime:(p.time||'')}">`)}
 ${field('fdue','تاريخ التسليم',`<input type="date" id="fdue" value="${t.due||''}">`)}
 ${field('fstatus','الحالة',`<select id="fstatus">${['new','doing','done'].map(k=>`<option value="${k}" ${st===k||(st==='paused'&&k==='doing')?'selected':''}>${ST[k]}</option>`).join('')}</select>`)}
 ${staff}
 <div class="full card" style="padding:10px;background:var(--bg)"><label class="chk"><input type="checkbox" id="rmon" ${rm.on?'checked':''}> <b>تذكير</b></label><div class="row wrap" style="margin-top:8px"><label class="chk"><input type="checkbox" id="rmbef" ${rm.before?'checked':''}> قبل الموعد بـ <select id="rmbmin" style="width:auto">${[5,10,15,30,60,120,1440].map(m=>`<option value="${m}" ${(rm.before||S.cfg.beforeDef)===m?'selected':''}>${m>=1440?'يوم':m>=60?m/60+' ساعة':m+' د'}</option>`).join('')}</select></label><label class="chk"><input type="checkbox" id="rmat" ${rm.at!==false&&rm.on||rm.at?'checked':''}> عند الموعد</label><label class="chk"><input type="checkbox" id="rmaft" ${rm.after?'checked':''}> بعد الموعد بـ <select id="rmamin" style="width:auto">${[15,30,60,120].map(m=>`<option value="${m}" ${(rm.after||S.cfg.afterDef)===m?'selected':''}>${m>=60?m/60+' ساعة':m+' د'}</option>`).join('')}</select></label></div></div>
 <div class="full card" style="padding:10px;background:var(--bg)"><b>التكرار</b><div class="fg" style="margin-top:6px"><select id="rfreq"><option value="">بدون تكرار</option>${[['daily','يوميًا'],['weekly','أسبوعيًا'],['monthly','شهريًا'],['yearly','سنويًا']].map(([k,v])=>`<option value="${k}" ${rc.freq===k?'selected':''}>${v}</option>`).join('')}</select><label class="f" style="margin:0"><span>ينتهي التكرار في (اختياري)</span><input type="date" id="runtil" value="${rc.until||''}"></label></div><div class="wd" id="rdays" style="margin-top:6px;display:${rc.freq==='weekly'?'flex':'none'}">${['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'].map((n,i)=>`<label><input type="checkbox" value="${i}" ${(rc.days||[]).includes(i)?'checked':''}>${n}</label>`).join('')}</div></div>
 <div class="full"><span style="font-weight:700;font-size:13.5px;color:var(--b2)">المرفقات (صور أو ملفات)</span><div><input type="file" id="fatt" multiple style="margin-top:4px"></div><div class="att" id="fattl"></div></div>
 ${field('fnotes','ملاحظات',`<textarea id="fnotes">${E(t.notes||'')}</textarea>`,'full')}
 </div><div class="err" id="ferr"></div><div class="row"><button class="btn" style="flex:1" data-act="tsave" data-id="${rec?rec.id:''}" data-r="0">حفظ</button><button class="btn sec" style="flex:1" data-act="tsave" data-id="${rec?rec.id:''}" data-r="1">حفظ مع تذكير</button></div>`);
 $('#rfreq').onchange=e=>{$('#rdays').style.display=e.target.value==='weekly'?'flex':'none'};
 $('#fclient').onchange=e=>{const c=[...S.clients.values()].find(x=>x.data.name===e.target.value);if(c&&c.data.phone&&!$('#fphone').value)$('#fphone').value=c.data.phone};
 $('#fatt').onchange=async e=>{for(const f of e.target.files){const a=await readAtt(f);if(a){_f.newAtts.push(a)}}e.target.value='';paintAtt()};paintAtt()}
function paintAtt(){const el=$('#fattl');if(!el)return;el.innerHTML=_f.atts.map(id=>`<span>📎 مرفق محفوظ <a href="#" data-act="rmatt" data-id="${id}">✕</a></span>`).join('')+_f.newAtts.map(a=>`<span>${/^image/.test(a.type)?`<img src="${a.data}">`:'📎'} ${E(a.name.slice(0,18))} <a href="#" data-act="rmnew" data-id="${a.id}">✕</a></span>`).join('')}
async function saveTaskForm(id,withRem){
 const v=i=>$('#'+i).value.trim();const title=v('ftitle');const er=$('#ferr');
 if(!title){er.textContent='اكتب عنوان المهمة';return}if(!v('fsd')){er.textContent='اختر تاريخ البداية';return}
 const rec=id?S.tasks.get(id):null;const t=rec?JSON.parse(JSON.stringify(rec.data)):{id:uid(),created:Date.now(),occ:{}};
 const name=v('fclient'),phone=v('fphone');
 let cl=findClient(name,phone);if(!cl&&(name||phone)){const cid=uid();cl=await saveRec('client',cid,{name:name||phone,phone,notes:'',created:Date.now()})}
 else if(cl&&phone&&!cl.data.phone){await saveRec('client',cl.id,{...cl.data,phone})}
 Object.assign(t,{title,type:v('ftype'),priority:v('fprio'),clientName:cl?cl.data.name:name,phone:phone||(cl?cl.data.phone:''),clientId:cl?cl.id:null,desc:v('fdesc'),startDate:v('fsd'),startTime:v('fst'),due:v('fdue'),notes:v('fnotes')});
 const on=withRem||$('#rmon').checked;
 t.remind=on?{on:true,before:(withRem&&!$('#rmbef').checked&&!$('#rmat').checked&&!$('#rmaft').checked)?S.cfg.beforeDef:($('#rmbef').checked?+$('#rmbmin').value:0),at:withRem&&!$('#rmbef').checked&&!$('#rmat').checked&&!$('#rmaft').checked?true:$('#rmat').checked,after:withRem&&!$('#rmbef').checked&&!$('#rmat').checked&&!$('#rmaft').checked?S.cfg.afterDef:($('#rmaft').checked?+$('#rmamin').value:0)}:{on:false};
 const fq=v('rfreq');t.rec=fq?{freq:fq,until:v('runtil')||'',days:fq==='weekly'?[...document.querySelectorAll('#rdays input:checked')].map(x=>+x.value):[]}:null;
 for(const a of _f.newAtts){await saveRec('att',a.id,{name:a.name,type:a.type,data:a.data});_f.atts.push(a.id)}t.atts=_f.atts;
 const ns=v('fstatus');const o=getOcc(t,'_');if(!t.rec){const old=o.status||'new';if(ns!==old){o.status=ns;if(ns==='doing'&&!o.startedAt)o.startedAt=Date.now();hist(t,'_','تغيير الحالة إلى: '+ST[ns])}}
 if(!rec)hist(t,'_','تم تسجيل المهمة');else hist(t,'_','تم تعديل المهمة');
 const asg=$('#fass')?$('#fass').value:(rec?rec.assignee:S.user.id);
 await saveTask(t,asg||null);await markPast(t);closeSheet();toast('تم الحفظ'+(t.remind.on?' مع التذكير':''));render();if(t.remind.on)askNotif()}
async function markPast(t){const f=(await metaGet('fired'))||{};const n=Date.now();const r={id:'x',data:t};for(const o of occsOf(r,addD(today(),-1),addD(today(),400)))for(const a of alertsFor({...o,t})){if(+a.at<=n)f[o.rec.id+'|'+o.key+'|'+a.kind+'|'+(+a.at)]=n}await metaSet('fired',f)}
function doneForm(id,key){const rec=S.tasks.get(id);if(!rec)return;window._f={atts:[],newAtts:[]};
 sheet(`<h2><span>تسجيل الإنجاز: ${E(rec.data.title)}</span><button class="x" data-act="close">✕</button></h2>
 ${field('dd','ماذا تم إنجازه؟',`<textarea id="dd"></textarea>`)}
 <div class="row wrap" style="margin-bottom:10px"><b class="sm">هل تم إنجاز المهمة بالكامل؟</b><label class="chk"><input type="radio" name="full" value="1" checked> نعم</label><label class="chk"><input type="radio" name="full" value="0"> لا</label></div>
 ${field('drem','هل يوجد شيء متبقٍ؟',`<textarea id="drem"></textarea>`)}
 ${field('dend','وقت انتهاء التنفيذ',`<input type="time" id="dend" value="${nowT()}">`)}
 <label class="chk" style="margin-bottom:10px"><input type="checkbox" id="ddel"> تم تسليم الخدمة للعميل</label>
 ${field('dnotes','ملاحظات التنفيذ',`<textarea id="dnotes"></textarea>`)}
 <div style="margin-bottom:10px"><b class="sm" style="color:var(--b2)">إضافة صورة أو ملف إنجاز</b><div><input type="file" id="fatt" multiple></div><div class="att" id="fattl"></div></div>
 <button class="btn ok" style="width:100%" data-act="dsave" data-id="${id}" data-key="${E(key)}">حفظ سجل الإنجاز</button>`);
 $('#fatt').onchange=async e=>{for(const f of e.target.files){const a=await readAtt(f);if(a)_f.newAtts.push(a)}e.target.value='';paintAtt()}}
async function saveDone(id,key){const rec=S.tasks.get(id);const t=JSON.parse(JSON.stringify(rec.data));const o=getOcc(t,key);const full=document.querySelector('input[name=full]:checked').value==='1';
 const ids=[];for(const a of _f.newAtts){await saveRec('att',a.id,{name:a.name,type:a.type,data:a.data});ids.push(a.id);t.atts=(t.atts||[]).concat(a.id)}
 const l={t:Date.now(),done:$('#dd').value.trim(),full,remaining:$('#drem').value.trim(),endTime:$('#dend').value,delivered:$('#ddel').checked,notes:$('#dnotes').value.trim(),atts:ids};
 o.logs=(o.logs||[]).concat(l);o.status=full?'done':'doing';if(full)o.endedAt=Date.now();else if(!o.startedAt)o.startedAt=Date.now();
 hist(t,key,full?'تم التنفيذ بالكامل':'تم تنفيذ جزء من المهمة');await saveTask(t);closeSheet();toast('تم تسجيل الإنجاز');render()}
function postForm(id,key){const rec=S.tasks.get(id);const t=rec.data;const o=(t.occ&&t.occ[key])||{};const d=key==='_'?t.startDate:(o.moved?o.moved.date:key);const tm=key==='_'?t.startTime:(o.moved?o.moved.time:t.startTime);
 sheet(`<h2><span>تأجيل المهمة</span><button class="x" data-act="close">✕</button></h2><div class="fg">${field('pd','الموعد الجديد',`<input type="date" id="pd" value="${d>today()?d:addD(today(),1)}">`)}${field('pt','الساعة',`<input type="time" id="pt" value="${tm||''}">`)}${field('pr','سبب التأجيل (اختياري)',`<input type="text" id="pr">`,'full')}</div><button class="btn" style="width:100%" data-act="psave" data-id="${id}" data-key="${E(key)}">تأجيل</button>`)}
async function moveOcc(id,key,date,time){const rec=S.tasks.get(id);const t=JSON.parse(JSON.stringify(rec.data));
 if(key==='_'){t.startDate=date;if(time!==undefined)t.startTime=time;if(t.due&&t.due<date)t.due=date}else{const o=getOcc(t,key);o.moved={date,time:time!==undefined?time:(o.moved?o.moved.time:t.startTime)}}
 hist(t,key,'تغيير الموعد إلى '+fmtDs(date)+(time?' '+fmtT(time):''));await saveTask(t);await markPast(t);render()}
function pauseForm(id,key){sheet(`<h2><span>إيقاف مؤقت</span><button class="x" data-act="close">✕</button></h2>${field('pre','سبب التوقف',`<input type="text" id="pre" placeholder="مثال: ينتظر أوراق من العميل">`)}<button class="btn warn" style="width:100%" data-act="pasave" data-id="${id}" data-key="${E(key)}">إيقاف</button>`)}
function clientForm(c){sheet(`<h2><span>${c?'تعديل العميل':'عميل جديد'}</span><button class="x" data-act="close">✕</button></h2>${field('cn','الاسم *',`<input type="text" id="cn" value="${E(c?c.data.name:'')}">`)}${field('cp','رقم الهاتف',`<input type="tel" id="cp" dir="ltr" value="${E(c?c.data.phone||'':'')}">`)}${field('cno','ملاحظات',`<textarea id="cno">${E(c?c.data.notes||'':'')}</textarea>`)}<div class="err" id="cerr"></div><button class="btn" style="width:100%" data-act="csave" data-id="${c?c.id:''}">حفظ</button>`)}
function clientSheet(id){const c=S.clients.get(id);if(!c)return;const s=clientStats(c);const ts=s.ts.sort((a,b)=>(b.data.startDate||'').localeCompare(a.data.startDate||''));
 sheet(`<h2><span>${E(c.data.name)}</span><button class="x" data-act="close">✕</button></h2><div class="info"><div><small>الهاتف</small><span dir="ltr">${E(c.data.phone||'-')}</span></div><div><small>الخدمات</small>${s.n} (منجزة ${s.done} · مفتوحة ${s.open})</div></div>${c.data.notes?`<p><b>ملاحظات:</b> ${E(c.data.notes)}</p>`:''}
 <div class="row wrap" style="margin-bottom:12px"><button class="btn sm" data-act="addfor" data-id="${id}">+ مهمة لهذا العميل</button><button class="btn ghost sm" data-act="editclient" data-id="${id}">✎ تعديل</button>${c.data.phone?`<a class="btn ghost sm" target="_blank" href="https://wa.me/20${normPh(c.data.phone)}">واتساب</a><a class="btn ghost sm" href="tel:${E(c.data.phone)}">اتصال</a>`:''}${S.user.role==='admin'?`<button class="btn bad sm" data-act="delclient" data-id="${id}">حذف</button>`:''}</div>
 ${clientDebtLine(c)}<h3 style="color:var(--b2);margin:6px 0">سجل الخدمات والمهام</h3><div class="tblw"><table class="tbl"><tr><th>الخدمة</th><th>الاستلام</th><th>التسليم</th><th>الحالة</th></tr>${ts.map(r=>{const t=r.data;const st=(t.occ&&t.occ._&&t.occ._.status)||'new';return `<tr data-act="open" data-id="${r.id}" data-key="_" style="cursor:pointer"><td>${E(t.title)}<br><small class="muted">${E(t.type||'')}</small></td><td>${fmtDs(t.startDate)}</td><td>${t.due?fmtDs(t.due):'-'}</td><td><span class="badge b-${st}">${ST[st]}</span></td></tr>`}).join('')||'<tr><td colspan=4 class="empty">لا توجد مهام</td></tr>'}</table></div>`)}
function icsFold(txt){const enc=new TextEncoder();return txt.split('\r\n').map(l=>{if(enc.encode(l).length<=74)return l;let out=[],cur='',n=0;for(const ch of l){const b=enc.encode(ch).length;if(n+b>72){out.push(cur);cur=' '+ch;n=1+b}else{cur+=ch;n+=b}}out.push(cur);return out.join('\r\n')}).join('\r\n')}
function icsText(t,key,date,time){return icsFold(icsRaw(t,key,date,time))}
function icsRaw(t,key,date,time){const z=s=>s.replace(/-/g,'');const tm=(time||'09:00').replace(':','')+'00';const st=z(date)+'T'+tm;const en=new Date(date+'T'+(time||'09:00')+':00');en.setMinutes(en.getMinutes()+30);const es=dstr(en).replace(/-/g,'')+'T'+p2(en.getHours())+p2(en.getMinutes())+'00';
 let rr='';if(t.rec&&t.rec.freq&&key!=='_'){rr='RRULE:FREQ='+({daily:'DAILY',weekly:'WEEKLY',monthly:'MONTHLY',yearly:'YEARLY'})[t.rec.freq]+(t.rec.freq==='weekly'&&t.rec.days&&t.rec.days.length?';BYDAY='+t.rec.days.map(d=>['SU','MO','TU','WE','TH','FR','SA'][d]).join(','):'')+(t.rec.until?';UNTIL='+z(t.rec.until)+'T235959':'')+'\r\n'}
 const esc=s=>String(s||'').replace(/[\\;,]/g,m=>'\\'+m).replace(/\n/g,'\\n');const rm=t.remind&&t.remind.on?t.remind:{before:30,at:true};
 const al=(m,d)=>`BEGIN:VALARM\r\nTRIGGER:-PT${m}M\r\nACTION:DISPLAY\r\nDESCRIPTION:${esc(d)}\r\nEND:VALARM\r\n`;
 return 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//MB Tech Tasks//AR\r\nBEGIN:VEVENT\r\nUID:'+t.id+'-'+key+'@mbtasks\r\nDTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z\r\nDTSTART:'+st+'\r\nDTEND:'+es+'\r\nSUMMARY:'+esc(t.title)+'\r\nDESCRIPTION:'+esc((t.clientName?'العميل: '+t.clientName+'\n':'')+(t.desc||''))+'\r\n'+rr+(rm.before?al(rm.before,'استعد: '+t.title):'')+(rm.at||!rm.before?al(0,'حان موعد: '+t.title):'')+'END:VEVENT\r\nEND:VCALENDAR\r\n'}

/* ---------- alerts engine ---------- */
let actx=null;function unlockAudio(){try{if(!actx)actx=new (window.AudioContext||window.webkitAudioContext)();if(actx.state==='suspended')actx.resume()}catch(e){}}
function playSound(){unlockAudio();if(!actx)return;const seq={bell:[[880,.0,.25],[1175,.25,.5],[880,.75,.4]],beep:[[1000,0,.15],[1000,.25,.15],[1000,.5,.15]],chime:[[523,0,.4],[659,.35,.4],[784,.7,.6]],alarm:[[900,0,.2],[700,.22,.2],[900,.44,.2],[700,.66,.2],[900,.88,.3]]}[S.cfg.sound]||[];const t0=actx.currentTime;
 for(const[f,s,d]of seq){const o=actx.createOscillator(),g=actx.createGain();o.type=S.cfg.sound==='alarm'?'square':'sine';o.frequency.value=f;g.gain.setValueAtTime(0,t0+s);g.gain.linearRampToValueAtTime(.35,t0+s+.02);g.gain.exponentialRampToValueAtTime(.001,t0+s+d);o.connect(g);g.connect(actx.destination);o.start(t0+s);o.stop(t0+s+d+.05)}}
function askNotif(){if(typeof Notification!=='undefined'&&Notification.permission==='default')Notification.requestPermission().then(()=>{if(S.view==='set')render()})}
async function sysNotify(title,body,tag){if(typeof Notification==='undefined'||Notification.permission!=='granted')return;try{const reg=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration();const opt={body,tag,icon:'icon-192.png',lang:'ar',dir:'rtl',requireInteraction:true,vibrate:[200,100,200]};if(reg)reg.showNotification(title,opt);else new Notification(title,opt)}catch(e){}}
const alive=new Map();
function fireAlert(k,title,body,id,key,kind){if(alive.has(k))return;playSound();sysNotify(title,body,k);if(navigator.vibrate)navigator.vibrate([200,100,200]);
 let box=$('#alertbox');if(!box){box=document.createElement('div');box.id='alertbox';box.className='alertbox';document.body.appendChild(box)}
 const d=document.createElement('div');d.className='al';d.innerHTML=`<b>🔔 ${E(title)}</b><div>${E(body)}</div><div class="row wrap" style="margin-top:8px"><button class="btn sm" data-al="ok">اطلعت</button>${id?'<button class="btn sec sm" data-al="open">فتح المهمة</button>':''}${id&&kind==='after'?'<button class="btn ok sm" data-al="done">تم التنفيذ</button>':''}${id?'<button class="btn ghost sm" data-al="snz">تأجيل 10 د</button>':''}</div>`;box.appendChild(d);
 const rep=S.cfg.repeat?setInterval(playSound,25000):null;alive.set(k,rep);
 const kill=()=>{clearInterval(rep);alive.delete(k);d.remove()};
 d.onclick=async e=>{const a=e.target.dataset.al;if(!a)return;unlockAudio();
  if(a==='snz'){const z=(await metaGet('snz'))||{};z[k]={until:Date.now()+600000,title,body,id,key,kind};await metaSet('snz',z)}
  kill();if(a==='open')openTask(id,key);if(a==='done')doneForm(id,key)}}
async function tick(){if(!S.user||!S.user.approved)return;
 try{const f=(await metaGet('fired'))||{};const n=Date.now();let ch=false;
  for(const o of occs(addD(today(),-1),addD(today(),2)))for(const a of alertsFor(o)){const k=o.rec.id+'|'+o.key+'|'+a.kind+'|'+(+a.at);if(f[k])continue;const at=+a.at;
   if(at<=n&&at>n-6*36e5){f[k]=n;ch=true;fireAlert(k,o.t.title,a.tx+(o.time?' ('+fmtT(o.time)+')':''),o.rec.id,o.key,a.kind)}else if(at<=n-6*36e5){f[k]=n;ch=true}}
  const z=(await metaGet('snz'))||{};for(const k in z){if(n>=z[k].until){const x=z[k];delete z[k];await metaSet('snz',z);fireAlert(k+'~'+n,x.title,x.body,x.id,x.key,x.kind)}}
  const nn=new Date();if(nn.getHours()>=10){const lk='late-'+today();if(!f[lk]){const L=lateOccs().length;f[lk]=n;ch=true;if(L)fireAlert(lk,'مهام متأخرة','لديك '+L+' مهام متأخرة تحتاج إلى متابعة')}}
  for(const k in f)if(n-f[k]>4*864e5){delete f[k];ch=true}
  if(ch)await metaSet('fired',f)}catch(e){console.warn('tick',e)}}
setInterval(()=>{if(DB)tick()},15000);

/* ---------- PIN lock ---------- */
async function sha(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('mbt|'+s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
function pinScreen(mode,cb){const setup=mode==='set';
 $('#app').innerHTML=`<div class="login"><div class="box"><img src="logo.svg" alt=""><h1>MB Tech Tasks</h1><p>${setup?'اختر رقمًا سريًا (4 إلى 8 أرقام) لقفل التطبيق':'اكتب الرقم السري'}</p><input type="password" inputmode="numeric" id="pin" maxlength="8" placeholder="••••" style="text-align:center;font-size:24px;letter-spacing:8px" autofocus>${setup?'<input type="password" inputmode="numeric" id="pin2" maxlength="8" placeholder="أعد كتابته" style="text-align:center;font-size:20px;margin-top:8px">':''}<div class="err" id="perr"></div><button class="btn" style="width:100%" id="pgo">${setup?'حفظ':'فتح'}</button>${setup?'<button class="btn ghost" style="width:100%;margin-top:8px" id="pskip">متابعة بدون قفل</button>':''}</div></div>`;
 const go=async()=>{const v=$('#pin').value;const er=$('#perr');
  if(setup){if(!/^\d{4,8}$/.test(v)){er.textContent='الرقم السري من 4 إلى 8 أرقام';return}if(v!==$('#pin2').value){er.textContent='الرقمان غير متطابقين';return}localStorage.setItem('mbt_pin',await sha(v));cb()}
  else{if(await sha(v)===localStorage.getItem('mbt_pin'))cb();else{er.textContent='الرقم السري غير صحيح';$('#pin').value=''}}};
 $('#pgo').onclick=go;$('#pin').onkeydown=e=>{if(e.key==='Enter')(setup?$('#pin2'):{focus:go}).focus()};if(setup)$('#pin2').onkeydown=e=>{if(e.key==='Enter')go()};
 const sk=$('#pskip');if(sk)sk.onclick=()=>{localStorage.setItem('mbt_nopin','1');cb()}}
let hiddenAt=0;document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')hiddenAt=Date.now();else if(hiddenAt&&localStorage.getItem('mbt_pin')&&Date.now()-hiddenAt>5*60000&&S.user){lockNow()}});
function lockNow(){closeSheet();pinScreen('unlock',()=>startApp())}

/* ---------- events ---------- */
document.addEventListener('click',async e=>{const el=e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;unlockAudio();
 if(el.tagName==='A'&&el.getAttribute('href')==='#')e.preventDefault();
 const id=el.dataset.id,key=el.dataset.key;
 if(e.target.closest('a[href^="http"],a[href^="tel"]')&&a!=='open')return;
 switch(a){
  case'nav':S.view=el.dataset.v;if(S.view==='today'&&!S.tfKeep)S.tf='today';S.taskQ='';render();window.scrollTo(0,0);break;
  case'tf':S.tf=el.dataset.f;S.taskQ='';S.view='today';render();break;
  case'add':taskForm(null);break;
  case'addat':if(e.target.closest('.chip'))break;taskForm(null,{date:el.dataset.d,time:el.dataset.t});break;
  case'addfor':{const c=S.clients.get(id);taskForm(null,{clientName:c.data.name,phone:c.data.phone});break}
  case'open':e.stopPropagation();openTask(id,key||'_');break;
  case'close':closeSheet();break;
  case'sync':sync();toast(S.mode==='cloud'?'جارٍ المزامنة':'البيانات محفوظة على هذا الجهاز');break;
  case'cm':S.calMode=el.dataset.m;render();break;
  case'cnav':{const n=+el.dataset.n;const m=S.calMode;if(m==='day')S.calDate=addD(S.calDate,n);else if(m==='week')S.calDate=addD(S.calDate,7*n);else{const d=pd(S.calDate);S.calDate=dstr(new Date(d.getFullYear(),d.getMonth()+n,1))}render();break}
  case'ctoday':S.calDate=today();render();break;
  case'gotoday':if(e.target.closest('.chip'))break;S.calDate=el.dataset.d;S.calMode='day';render();break;
  case'tstart':await setStatus(id,key,'doing','بدء التنفيذ',{startedAt:Date.now()});reopen(id,key);break;
  case'tpause':pauseForm(id,key);break;
  case'pasave':{const r=$('#pre').value.trim();await setStatus(id,key,'paused','إيقاف مؤقت'+(r?': '+r:''));reopen(id,key);break}
  case'tresume':await setStatus(id,key,'doing','استئناف التنفيذ');reopen(id,key);break;
  case'tdone':doneForm(id,key);break;
  case'dsave':await saveDone(id,key);break;
  case'treopen':await setStatus(id,key,'doing','إعادة فتح المهمة',{endedAt:null});reopen(id,key);break;
  case'tpost':postForm(id,key);break;
  case'psave':{const d=$('#pd').value,t=$('#pt').value,r=$('#pr').value.trim();if(!d)return;await moveOcc(id,key,d,t);if(r){const rec=S.tasks.get(id);const tt=JSON.parse(JSON.stringify(rec.data));hist(tt,key,'سبب التأجيل: '+r);await saveTask(tt)}closeSheet();toast('تم التأجيل');render();break}
  case'tedit':taskForm(S.tasks.get(id));break;
  case'tsave':await saveTaskForm(id||null,el.dataset.r==='1');break;
  case'tdel':if(confirm('حذف المهمة؟')){await delRec(S.tasks.get(id));closeSheet();render()}break;
  case'tics':{const rec=S.tasks.get(id),t=rec.data,o=(t.occ&&t.occ[key])||{};const date=key==='_'?t.startDate:(o.moved?o.moved.date:key);download(icsText(t,key,date,key==='_'?t.startTime:(o.moved?o.moved.time:t.startTime)),'task-'+t.id+'.ics','text/calendar;charset=utf-8');break}
  case'rmatt':_f.atts=_f.atts.filter(x=>x!==id);paintAtt();break;
  case'rmnew':_f.newAtts=_f.newAtts.filter(x=>x.id!==id);paintAtt();break;
  case'client':clientSheet(id);break;
  case'addclient':clientForm(null);break;
  case'editclient':clientForm(S.clients.get(id));break;
  case'csave':{const n=$('#cn').value.trim();if(!n){$('#cerr').textContent='اكتب الاسم';return}const c=id?S.clients.get(id):null;const nid=id||uid();await saveRec('client',nid,{...(c?c.data:{created:Date.now()}),name:n,phone:$('#cp').value.trim(),notes:$('#cno').value.trim()});closeSheet();render();if(id)clientSheet(id);break}
  case'delclient':if(confirm('حذف العميل؟ المهام تبقى كما هي.')){await delRec(S.clients.get(id));closeSheet();render()}break;
  case'rtype':setRepType(el.dataset.t);render();break;
  case'rcsv':csvOut();break;
  case'rprint':window.print();break;
  case'savecats':{const l=$('#scats').value.split('\n').map(x=>x.trim()).filter(Boolean);S.cfg.cats=l.length?l:DEFCATS;await saveCfg();toast('تم الحفظ');break}
  case'savealert':S.cfg.sound=$('#ssound').value;S.cfg.repeat=$('#srep').checked;S.cfg.beforeDef=+$('#sbef').value||30;S.cfg.afterDef=+$('#saft').value||30;await saveCfg();toast('تم الحفظ');break;
  case'testsound':S.cfg.sound=$('#ssound').value;playSound();break;
  case'notif':if(typeof Notification==='undefined')toast('المتصفح لا يدعم الإشعارات');else Notification.requestPermission().then(p=>{toast(p==='granted'?'تم تفعيل الإشعارات':'لم يتم السماح');render()});break;
  case'setpin':pinScreen('set',()=>startApp());S.view='set';break;
  case'rmpin':if(confirm('إلغاء القفل؟')){localStorage.removeItem('mbt_pin');render()}break;
  case'lockNow':lockNow();break;
  case'backup':await backup();break;
  case'logout':logout();break;
  case'addstaff':{const nm=$('#snm').value.trim(),em=$('#sem').value.trim().toLowerCase(),pw=$('#spw').value;const er=$('#serr');er.textContent='';
   if(!nm||!/^\S+@\S+\.\S+$/.test(em)||pw.length<6){er.textContent='اكتب الاسم وبريدًا صحيحًا وكلمة مرور 6 أحرف على الأقل';return}
   el.disabled=true;try{const j=await authCall('signup',{email:em,password:pw,data:{name:nm}});const uidN=(j.user&&j.user.id)||j.id;if(!uidN)throw new Error('تعذر إنشاء الحساب');
    if(j.user&&j.user.identities&&j.user.identities.length===0)throw new Error('هذا البريد مسجّل من قبل في المشروع');
    await api('/rest/v1/mbt_profiles',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({id:uidN,email:em,name:nm,role:'staff',approved:true})});
    await sync();render();toast('تمت إضافة الموظف. سلّمه البريد وكلمة المرور.')}catch(e){er.textContent=e.message;el.disabled=false}break}
  case'appr':await api('/rest/v1/mbt_profiles?id=eq.'+id,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({approved:el.dataset.v==='1'})});await sync();render();break;
 }});
document.addEventListener('input',e=>{if(e.target.id==='tq'){S.taskQ=e.target.value;const p=e.target.selectionStart;render();const n=$('#tq');n.focus();n.setSelectionRange(p,p)}
 if(e.target.id==='cq'){S.clientQ=e.target.value;const p=e.target.selectionStart;render();const n=$('#cq');n.focus();n.setSelectionRange(p,p)}
 if(e.target.id==='lq'){S.logQ=e.target.value;const p=e.target.selectionStart;render();const n=$('#lq');n.focus();n.setSelectionRange(p,p)}});
document.addEventListener('change',async e=>{if(e.target.id==='restoreF'){const f=e.target.files[0];if(f)await restore(f)}});
document.addEventListener('dragstart',e=>{const c=e.target.closest('[data-drag]');if(c){e.dataTransfer.setData('text/plain',c.dataset.drag);e.dataTransfer.effectAllowed='move'}});
document.addEventListener('dragover',e=>{const d=e.target.closest('[data-drop]');if(d){e.preventDefault();d.classList.add('over')}});
document.addEventListener('dragleave',e=>{const d=e.target.closest('[data-drop]');if(d)d.classList.remove('over')});
document.addEventListener('drop',async e=>{const d=e.target.closest('[data-drop]');if(!d)return;e.preventDefault();d.classList.remove('over');const v=e.dataTransfer.getData('text/plain');if(!v)return;const[id,key]=v.split('|');const[date,time]=d.dataset.drop.split('|');await moveOcc(id,key,date,time===undefined?undefined:time)});
async function saveCfg(){const old=await dbGet('cfg');const rec={id:'cfg',kind:'cfg',owner:S.user.id,assignee:null,data:{...S.cfg},updated_at:Date.now(),deleted:false,dirty:1};await dbPut(rec);scheduleSync()}
async function backup(){const all=await prom(tx('recs').getAll());download(JSON.stringify({app:'mbtasks',v:1,at:Date.now(),recs:all}),'MB-Tasks-backup-'+today()+'.json','application/json')}
async function restore(f){try{const j=JSON.parse(await f.text());if(j.app!=='mbtasks')throw 0;if(!confirm('استعادة '+j.recs.length+' سجل؟ السجلات الأحدث ستبقى كما هي.'))return;for(const r of j.recs){const o=await dbGet(r.id);if(!o||o.updated_at<r.updated_at){r.dirty=1;await dbPut(r)}}await loadAll();render();toast('تمت الاستعادة')}catch(e){toast('ملف غير صالح')}}
