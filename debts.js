'use strict';
/* ---------- ديون العملاء ---------- */
const AR_D='٠١٢٣٤٥٦٧٨٩';
const num=s=>{const t=String(s==null?'':s).replace(/[٠-٩]/g,d=>AR_D.indexOf(d)).replace(/[٬,\s]/g,'').replace('٫','.');const n=parseFloat(t);return isFinite(n)?n:NaN};
const money=n=>Number(n||0).toLocaleString('en-US',{maximumFractionDigits:2})+' ج.م';
const paidOf=d=>(d.payments||[]).reduce((a,p)=>a+(+p.amount||0),0);
const remOf=d=>Math.max(0,Math.round(((+d.amount||0)-paidOf(d))*100)/100);
const dStat=d=>{const r=remOf(d),p=paidOf(d);return r<=0?'paid':p>0?'part':'owed'};
const DST={paid:['مسددة','b-done'],part:['مسدد جزئياً','b-doing'],owed:['غير مسددة','b-late']};
const isoFromDmy=s=>{const m=String(s||'').trim().match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);if(!m)return null;let y=+m[3];if(y<100)y+=2000;const mo=+m[2],d=+m[1];if(mo<1||mo>12||d<1||d>31)return null;const dt=new Date(Date.UTC(y,mo-1,d));if(dt.getUTCDate()!==d||dt.getUTCMonth()!==mo-1)return null;return y+'-'+String(mo).padStart(2,'0')+'-'+String(d).padStart(2,'0')};
const dmyFromIso=s=>{const m=String(s||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?m[3]+'/'+m[2]+'/'+m[1]:''};
const dIso=id=>{const t=$('#'+id),n=$('#'+id+'_n');return isoFromDmy(t?t.value:'')||(n?n.value:'')||''};
const dfield=(id,l,iso)=>field(id,l,`<div style="display:flex;gap:6px;align-items:center"><input type="text" id="${id}" dir="ltr" inputmode="numeric" placeholder="يوم/شهر/سنة" style="flex:1 1 auto;min-width:0" value="${dmyFromIso(iso)}"><button type="button" class="btn ghost sm" style="flex:0 0 auto" data-act="d_pick" data-id="${id}">${ico('cal')}</button><input type="date" id="${id}_n" tabindex="-1" aria-hidden="true" style="position:absolute;width:1px;height:1px;opacity:0;left:-9999px" value="${iso||''}"></div>`);
const debtList=()=>[...S.debts.values()];
const debtsOfClient=c=>debtList().filter(r=>(r.data.clientId&&r.data.clientId===c.id)||(!r.data.clientId&&r.data.clientName===c.data.name));
const totalRem=list=>list.reduce((a,r)=>a+remOf(r.data),0);
const dirOf=d=>d.dir==='for'?'for':'on';
const remSigned=d=>{const r=remOf(d);return dirOf(d)==='for'?-r:r};
const netOf=list=>list.reduce((a,r)=>a+remSigned(r.data),0);
const totalOwed=list=>list.reduce((a,r)=>a+Math.max(0,remSigned(r.data)),0);
const totalCredit=list=>list.reduce((a,r)=>a+Math.max(0,-remSigned(r.data)),0);
S.dF='all';S.dQ='';

function debtsHomeCard(){const L=debtList().filter(r=>dirOf(r.data)!=='for'&&remOf(r.data)>0);const names=new Set(L.map(r=>r.data.clientId||r.data.clientName));
 return `<div class="card" data-act="nav" data-v="debts" style="cursor:pointer"><h3>ديون العملاء · المتبقي</h3>${L.length?`<div class="row sp"><b style="font-size:22px;color:#991b1b">${money(totalRem(L))}</b><span class="sm muted">متبقي على ${names.size} عميل · ${L.length} دين غير مسدد</span></div>`:'<div class="empty">لا توجد ديون غير مسددة</div>'}</div>`}

function clientDebtLine(c){const L=debtsOfClient(c),r=netOf(L);
 return `<div class="row sp" style="margin:0 0 12px;padding:10px 12px;border:1px solid var(--bd);border-radius:12px"><div><small class="muted">${r<0?'له عندنا':'مديونية العميل'}</small><div><b style="color:${r>0?'#991b1b':'#166534'}">${r>0?money(r):r<0?'-'+money(-r):'لا يوجد متبقي'}</b></div></div><div class="row"><button class="btn ghost sm" data-act="d_add" data-cid="${c.id}">+ دين</button>${L.length?`<button class="btn ghost sm" data-act="d_client" data-cid="${c.id}">عرض</button>`:''}</div></div>`}

function vDebts(){
 if(S.user.role!=='admin'&&S.set&&S.set.debtsStaff===false)return '<div class="empty">صفحة الديون مغلقة للموظفين. كلّم المدير لو محتاجها.</div>';
 const all=debtList(),q=(S.dQ||'').trim(),f=S.dF;
 let L=all.filter(r=>f==='all'||(f==='open'?remOf(r.data)>0:remOf(r.data)<=0));
 if(q)L=L.filter(r=>((r.data.clientName||'')+' '+(r.data.reason||'')+' '+(r.data.notes||'')).includes(q));
 const open=all.filter(r=>remOf(r.data)>0),names=new Set(open.filter(r=>dirOf(r.data)!=='for').map(r=>r.data.clientId||r.data.clientName));
 const totAll=all.reduce((a,r)=>a+(+r.data.amount||0),0),totPaid=all.reduce((a,r)=>a+paidOf(r.data),0);
 const g=new Map();
 for(const r of L){const d=r.data,k=(d.clientName||'').trim()||d.clientId||'—';
  if(!g.has(k))g.set(k,{cid:'',name:(d.clientName||'—').trim(),owed:0,credit:0,openN:0,n:0});
  if(d.clientId&&!g.get(k).cid)g.get(k).cid=d.clientId;
  const o=g.get(k);o.n++;const rs=remSigned(d);if(rs>0)o.owed+=rs;else o.credit-=rs;if(remOf(d)>0)o.openN++}
 const rows=[...g.values()].map(x=>({...x,net:Math.round((x.owed-x.credit)*100)/100})).sort((a,b)=>Math.abs(b.net)-Math.abs(a.net)||a.name.localeCompare(b.name,'ar'));
 const tOwed=totalOwed(all),tCredit=totalCredit(all);
 const n2=n=>Number(n||0).toLocaleString('en-US',{maximumFractionDigits:2});
 const tabs=[['open','غير مسددة'],['paid','مسددة'],['all','الكل']];
 const drow=x=>`<div class="drow" data-act="d_client" data-cid="${E(x.cid)}" data-nm="${E(x.name)}"><button class="dplus" data-act="d_add" data-cid="${E(x.cid)}" data-nm="${E(x.name)}" aria-label="إضافة مبلغ">+</button><b class="dname">${E(x.name)}</b><span class="dcnt">${x.openN||x.n}</span><span class="dnet${x.net===0?' dz':''}">${n2(Math.abs(x.net))}</span>${x.net===0?'<span class="dtri dz"></span>':`<span class="dtri ${x.net<0?'up':'dn'}"></span>`}</div>`;
 return `<div class="stats"><div class="stat s3" style="cursor:default"><b style="font-size:22px">${money(totalOwed(all))}</b><span>إجمالي المتبقي</span><small>على العملاء حتى الآن</small></div><div class="stat s1" style="cursor:default"><b>${names.size}</b><span>عملاء مدينون</span><small>${open.length} دين غير مسدد</small></div><div class="stat s2" style="cursor:default"><b style="font-size:22px">${money(totPaid)}</b><span>إجمالي المسدد</span><small>من ${money(totAll)}</small></div></div>
 <div style="display:flex;gap:8px;align-items:center;margin-bottom:10px"><input type="search" id="dq" style="flex:1 1 auto;min-width:0;width:auto" placeholder="بحث باسم العميل أو سبب الدين" value="${E(q)}"><button class="btn" style="flex:0 0 auto" data-act="d_add">+ دين</button></div>
 <div class="seg" style="margin-bottom:12px">${tabs.map(([k,l])=>`<button class="${f===k?'on':''}" data-act="d_f" data-f="${k}">${l}</button>`).join('')}</div>
 ${rows.length?rows.map(drow).join(''):`<div class="empty">${all.length?'لا توجد نتائج':'لا توجد ديون مسجلة. اضغط + لإضافة أول مبلغ.'}</div>`}
 ${all.length?`<div style="margin:10px 0 0"><button class="btn ghost sm" data-act="d_csv">⬇ تصدير الديون CSV</button></div>`:''}
 <div class="dbar"><div class="dtot"><small>عليك</small><b>${n2(tCredit)}</b></div><div class="dtot"><small>لك</small><b>${n2(tOwed)}</b></div></div>`}

function debtForm(d){const rec=d?S.debts.get(d):null,x=rec?rec.data:{};const cid=(typeof d==='object'&&d&&d.cid)||'';
 S.dDir=rec?dirOf(x):((typeof d==='object'&&d&&d.dir)||'on');
 const pre=cid&&S.clients.get(cid)?S.clients.get(cid).data.name:((typeof d==='object'&&d&&d.nm)||x.clientName||'');
 sheet(`<h2><span>${rec?'تعديل الدين':'دين جديد'}</span><button class="x" data-act="close">✕</button></h2>
 <div class="seg" id="ddir" style="margin-bottom:10px"><button class="${S.dDir==='on'?'on':''}" data-act="d_dir" data-v="on">عليه (مدين لنا)</button><button class="${S.dDir==='for'?'on':''}" data-act="d_dir" data-v="for">له (دائن عندنا)</button></div>
 ${field('dcl','العميل *',`<input type="text" id="dcl" list="dcls" value="${E(pre)}" placeholder="اكتب الاسم أو اختر من العملاء"><datalist id="dcls">${[...new Set([...[...S.clients.values()].map(c=>c.data.name),...debtList().map(r=>r.data.clientName)])].filter(Boolean).map(n=>`<option value="${E(n)}">`).join('')}</datalist>`)}
 ${rec?'':field('dph','هاتف العميل (لو عميل جديد)',`<input type="tel" id="dph" dir="ltr">`)}
 ${[...S.services.values()].length?field('dsv','خدمة من قائمة الأسعار (تملأ السبب والمبلغ)',`<select id="dsv"><option value="">— اختر —</option>${[...S.services.values()].map(r=>`<option value="${r.id}">${E(r.data.name||'')}${r.data.price!==''&&r.data.price!=null?' — '+money(+r.data.price):''}</option>`).join('')}</select>`):''}
 ${field('dam','المبلغ (ج.م) *',`<input type="text" inputmode="decimal" id="dam" dir="ltr" value="${x.amount!=null?x.amount:''}">`)}
 ${dfield('ddt','تاريخ الدين',x.date||today())}
 ${field('drs','عن ماذا؟',`<input type="text" id="drs" value="${E(x.reason||'')}" placeholder="مثال: باقي أتعاب استخراج أوراق">`)}
 ${dfield('ddu','تاريخ السداد المتوقع (اختياري)',x.due||'')}
 ${field('dnt','ملاحظات',`<textarea id="dnt">${E(x.notes||'')}</textarea>`)}
 <div class="err" id="derr"></div><button class="btn" style="width:100%" data-act="d_save" data-id="${rec?rec.id:''}">حفظ</button>`)}

function debtSheet(id){const r=S.debts.get(id);if(!r)return closeSheet();const d=r.data,st=dStat(d),rm=remOf(d);const c=[...S.clients.values()].find(c=>c.id===d.clientId||c.data.name===d.clientName);const ph=c&&c.data.phone;
 const pays=(d.payments||[]).slice().sort((a,b)=>(a.date||'').localeCompare(b.date||''));
 sheet(`<h2><span>${E(d.clientName||'دين')}</span><button class="x" data-act="close">✕</button></h2>
 <div class="info"><div><small>المبلغ</small><b>${money(d.amount)}</b></div><div><small>المسدد</small>${money(paidOf(d))}</div><div><small>المتبقي</small><b style="color:${rm>0?'#991b1b':'#166534'}">${rm>0?money(rm):'لا يوجد'}</b></div><div><small>النوع</small><b style="color:${dirOf(d)==='for'?'#166534':'#991b1b'}">${dirOf(d)==='for'?'له':'عليه'}</b></div><div><small>الحالة</small><span class="badge ${DST[st][1]}">${DST[st][0]}</span></div><div><small>تاريخ الدين</small>${fmtDs(d.date)} ${d.date?d.date.slice(0,4):''}</div>${d.due?`<div><small>السداد المتوقع</small>${fmtDs(d.due)}</div>`:''}</div>
 ${d.reason?`<p><b>عن:</b> ${E(d.reason)}</p>`:''}${d.notes?`<p class="sm muted">${E(d.notes)}</p>`:''}
 <h3 style="color:var(--b2);margin:10px 0 6px">الدفعات</h3>
 ${pays.length?`<div class="tblw"><table class="tbl"><tr><th>التاريخ</th><th>المبلغ</th><th>ملاحظة</th><th></th></tr>${pays.map(p=>`<tr><td>${fmtDs(p.date)}</td><td>${money(p.amount)}</td><td>${E(p.note||'')}</td><td><button class="btn ghost sm" data-act="d_unpay" data-id="${id}" data-pid="${p.id}">حذف</button></td></tr>`).join('')}</table></div>`:'<div class="empty" style="padding:8px">لا توجد دفعات بعد</div>'}
 ${rm>0?`<div class="card" style="margin-top:10px"><b>تسجيل دفعة</b><div class="fg">${field('pam','المبلغ',`<input type="text" inputmode="decimal" id="pam" dir="ltr" value="${rm}">`)}${dfield('pdt','التاريخ',today())}${field('pnt','ملاحظة','<input type="text" id="pnt">','full')}</div><div class="err" id="perr"></div><div class="row wrap"><button class="btn sm" data-act="d_pay" data-id="${id}">+ تسجيل الدفعة</button><button class="btn ok sm" data-act="d_settle" data-id="${id}">✔ تسوية كاملة (${money(rm)})</button></div></div>`:''}
 <div class="row wrap" style="margin-top:12px"><button class="btn ghost sm" data-act="d_edit" data-id="${id}">✎ تعديل</button>${rm>0&&ph?`<a class="btn ghost sm" target="_blank" href="https://wa.me/20${normPh(ph)}?text=${encodeURIComponent('السلام عليكم '+(d.clientName||'')+'، تذكير بخصوص المبلغ المتبقي '+money(rm)+(d.reason?' ('+d.reason+')':'')+'. مركز MB للخدمات الإلكترونية.')}">واتساب تذكير</a>`:''}<button class="btn bad sm" data-act="d_del" data-id="${id}">حذف</button></div>`)}

function clientLedger(cid,name){
 const nm=(name||'').trim();const L=debtList().filter(r=>(cid&&r.data.clientId===cid)||(nm&&(r.data.clientName||'').trim()===nm));
 const net=L.reduce((a,r)=>a+remSigned(r.data),0);
 const body=L.slice().sort((a,b)=>(b.data.date||'').localeCompare(a.data.date||'')).map(r=>{const d=r.data,st=dStat(d),rm=remSigned(d);
  return `<div class="trow" data-act="d_open" data-id="${r.id}"><div class="tm">${fmtDs(d.date)}<small>${dirOf(d)==='for'?'له':'عليه'}</small></div><div class="tt"><b>${E(d.reason||'مبلغ')}</b><span>${money(d.amount)}${paidOf(d)>0?' · مسدد '+money(paidOf(d)):''}</span></div>${rm===0?'<span class="badge b-done">مسدد</span>':(Math.abs(rm)===Number(d.amount)?'':`<span class="badge ${dirOf(d)==='for'?'b-done':'b-late'}">${money(Math.abs(rm))}</span>`)}</div>`}).join('');
 sheet(`<h2><span>${E(name||'العميل')}</span><button class="x" data-act="close">✕</button></h2>
  <div class="dhead">${net===0?'':`<span class="dtri ${net<0?'up':'dn'}"></span>`}<b>${money(Math.abs(net))}</b><small>${net>0?'عليه':net<0?'له':'مسدد بالكامل'}</small></div>
  <div class="row" style="gap:8px;margin:12px 0"><button class="btn ok" style="flex:1" data-act="d_new_dir" data-v="for" data-cid="${E(cid)}" data-nm="${E(name||'')}">+ له</button><button class="btn bad" style="flex:1" data-act="d_new_dir" data-v="on" data-cid="${E(cid)}" data-nm="${E(name||'')}">+ عليه</button></div>
  <div class="sm muted" style="margin-bottom:6px">له = فلوس ليه عندك · عليه = فلوس عليه لك</div>
  ${body||'<div class="empty" style="padding:10px">لا توجد حركات على هذا العميل بعد.</div>'}`)}

function clientDebtSheet(cid){const c=S.clients.get(cid);if(!c)return;S.dQ=c.data.name;S.dF='all';closeSheet();S.view='debts';render();window.scrollTo(0,0)}

document.addEventListener('change',e=>{const id=e.target.id||'';if(id.endsWith('_n')){const t=$('#'+id.slice(0,-2));if(t&&e.target.value)t.value=dmyFromIso(e.target.value)}});
document.addEventListener('input',e=>{const id=e.target.id||'';if(id==='ddt'||id==='ddu'||id==='pdt'){const n=$('#'+id+'_n'),v=isoFromDmy(e.target.value);if(n)n.value=v||''}});
document.addEventListener('change',e=>{if(e.target.id==='dsv'){const r=S.services.get(e.target.value);if(!r)return;const d=r.data;if($('#drs'))$('#drs').value=d.name||'';if($('#dam')&&d.price!==''&&d.price!=null)$('#dam').value=d.price}});
document.addEventListener('input',e=>{if(e.target.id==='dq'){S.dQ=e.target.value;const p=e.target.selectionStart;render();const n=$('#dq');n.focus();n.setSelectionRange(p,p)}});
document.addEventListener('click',async e=>{const el=e.target.closest('[data-act^="d_"]');if(!el)return;const a=el.dataset.act,id=el.dataset.id;
 switch(a){
  case'd_f':S.dF=el.dataset.f;render();break;
  case'd_add':debtForm((el.dataset.cid||el.dataset.nm)?{cid:el.dataset.cid||'',nm:el.dataset.nm||''}:null);break;
  case'd_pick':{const t=$('#'+el.dataset.id),n=$('#'+el.dataset.id+'_n');if(n){n.value=isoFromDmy(t.value)||'';try{(n.showPicker?n.showPicker():n.click())}catch(_){n.click()}}break}
  case'd_open':debtSheet(id);break;
  case'd_edit':debtForm(id);break;
  case'd_client':clientLedger(el.dataset.cid||'',el.dataset.nm||'');break;
  case'd_new_dir':debtForm({cid:el.dataset.cid||'',nm:el.dataset.nm||'',dir:el.dataset.v||'on'});break;
  case'd_dir':{S.dDir=el.dataset.v;document.querySelectorAll('#ddir button').forEach(b=>b.classList.toggle('on',b.dataset.v===S.dDir));break}
  case'd_save':{const er=$('#derr');er.textContent='';const name=$('#dcl').value.trim(),amt=num($('#dam').value);
   if(!name){er.textContent='اكتب اسم العميل';return}if(!(amt>0)){er.textContent='اكتب مبلغًا صحيحًا أكبر من صفر';return}
   if($('#ddt')&&$('#ddt').value.trim()&&!dIso('ddt')){er.textContent='التاريخ غير صحيح — اكتبه يوم/شهر/سنة';return}
   const old=id?S.debts.get(id):null;let cl=[...S.clients.values()].find(c=>c.data.name.trim()===name);
   const known=!cl&&debtList().find(r=>r.data.clientId&&(r.data.clientName||'').trim()===name);
   if(!cl&&!known){const nid=uid();cl=await saveRec('client',nid,{created:Date.now(),name,phone:($('#dph')?$('#dph').value.trim():''),notes:''})}
   const data={...(old?old.data:{payments:[],created:Date.now()}),dir:(S.dDir||'on'),clientId:cl?cl.id:(known?known.data.clientId:''),clientName:name,amount:amt,date:dIso('ddt')||today(),reason:$('#drs').value.trim(),due:dIso('ddu'),notes:$('#dnt').value.trim()};
   await saveRec('debt',id||uid(),data);closeSheet();render();toast('تم الحفظ');break}
  case'd_pay':case'd_settle':{const r=S.debts.get(id);if(!r)return;const rm=remOf(r.data);let amt,date,note;
   if(a==='d_settle'){if(!confirm('تسوية الدين بالكامل: '+money(rm)+'؟'))return;amt=rm;date=dIso('pdt')||today();note='تسوية كاملة'}
   else{amt=num($('#pam').value);date=$('#pdt').value||today();note=$('#pnt').value.trim();const er=$('#perr');
    if(!(amt>0)){er.textContent='اكتب مبلغًا صحيحًا';return}if(amt>rm+0.001){er.textContent='المبلغ أكبر من المتبقي ('+money(rm)+')';return}}
   await saveRec('debt',id,{...r.data,payments:[...(r.data.payments||[]),{id:uid(),amount:amt,date,note}]});render();debtSheet(id);toast(a==='d_settle'?'تمت التسوية':'تم تسجيل الدفعة');break}
  case'd_unpay':{if(!confirm('حذف هذه الدفعة؟'))return;const r=S.debts.get(id);await saveRec('debt',id,{...r.data,payments:(r.data.payments||[]).filter(p=>p.id!==el.dataset.pid)});render();debtSheet(id);break}
  case'd_del':if(confirm('حذف هذا الدين نهائياً؟')){await delRec(S.debts.get(id));closeSheet();render()}break;
  case'd_csv':{const rows=[['العميل','عن','تاريخ الدين','المبلغ','المسدد','المتبقي','الحالة']];for(const r of debtList()){const d=r.data;rows.push([d.clientName,d.reason||'',d.date||'',d.amount,paidOf(d),remOf(d),DST[dStat(d)][0]])}
   const csv='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"').join(',')).join('\r\n');download(csv,'ديون-العملاء-'+today()+'.csv','text/csv;charset=utf-8');break}
 }});
