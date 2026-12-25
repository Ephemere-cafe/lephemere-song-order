(()=>{
'use strict';
const $=id=>document.getElementById('rt-'+id);
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const no=n=>'#'+String(n).padStart(3,'0'),vals=o=>Object.values(o||{}),gil=n=>Number(n).toLocaleString('en-US');
const api=async data=>(await firebase.app().functions('asia-southeast1').httpsCallable('cafeRaffleV209')(data)).data;
const box=(parent,tag,cls)=>{const el=document.createElement(tag);el.className=cls;parent.append(el);return el};
const style=box(document.head,'style','');
style.textContent=`
.rt-panel{border:1px solid #8295a673;border-radius:14px;margin:14px 0;padding:18px;line-height:1.7;text-align:left;min-width:0;overflow-wrap:anywhere;color:inherit;background:color-mix(in srgb,currentColor 3%,transparent)}
.rt-panel summary{cursor:pointer;font-size:18px;font-weight:600}
.rt-panel .rt-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:14px 0}
.rt-panel label{display:flex;align-items:center;gap:7px;flex-wrap:wrap;font-size:15px}
.rt-panel :is(input,select){max-width:100%;width:auto;min-width:0;padding:8px;border:1px solid #8197aa89;border-radius:6px;font:inherit}
.rt-panel input[type=number]{width:130px}.rt-panel input[type=checkbox]{width:18px;height:18px}
.rt-panel button,.rt-mini button,.rt-popup button{color:inherit;background:transparent;border:1px solid #8197aaab;border-radius:8px;padding:8px 14px;cursor:pointer;font:inherit}
.rt-panel button.primary,.rt-popup button{background:#425f80;color:white;border-color:transparent}
.rt-panel button:disabled{opacity:.55;cursor:wait}
.rt-panel .rt-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:10px;margin:15px 0}
.rt-stats div{background:#8295a619;padding:12px;border-radius:9px}.rt-stats b{display:block;font-size:26px}
.rt-panel fieldset{border:0;padding:0;margin:0;min-width:0}.rt-panel .rt-list{max-height:440px;overflow:auto}
.rt-panel .rt-ticket{border-top:1px solid #8295a654;padding:10px 0;display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.rt-ticket span{flex:1;min-width:140px}.rt-ticket b,.rt-mini strong,.rt-popup strong{font-size:20px}
.rt-mini{padding:10px 0;overflow-wrap:anywhere}.rt-popup{box-sizing:border-box;text-wrap:pretty;max-width:min(420px,92vw);border:1px solid #ccb996;border-radius:20px;background:#fffaf1;color:#59383a;padding:28px;text-align:center;line-height:1.85;overflow-wrap:anywhere}
.rt-popup::backdrop{background:#17242b80}.rt-popup strong{display:block;font-size:25px;color:#8c3e50;margin:15px 0}
.rt-panel [role=status]{font-weight:600}.rt-panel [hidden],.rt-panel[hidden]{display:none!important}
`;
const host=document.getElementById('todayTab');
if(!host){
 const head=document.getElementById('visitTotalIdentity');
 if(!head)return;
 const card=document.createElement('div');card.className='rt-panel';card.hidden=true;head.after(card);
 const pop=box(document.body,'dialog','rt-popup');
 let current='',serial=0,last='',timer;
 const seen=new Set();
 async function check(){
  if(!current||document.hidden||!window.firebase?.apps?.length||!firebase.auth().currentUser)return;
  const order=++serial;
  try{
   const d=await api({op:'guest',id:current});
   if(order!==serial)return;
   const p=d.people?.[0];
   card.hidden=!d.enabled||!p;
   if(card.hidden){pop.close();return}
   const numbers=(p.numbers||[]).map(no).join('、');
   const rule=d.rules||{},hint=[
    rule.gift?'累計滿 '+gil(rule.base)+' Gil 可領 '+rule.gift+' 張':'',
    rule.step?'每滿 '+gil(rule.step)+' Gil '+(rule.gift?'再':'')+'領 '+rule.extra+' 張':'',
    rule.cap?(rule.period==='session'?'本次營業':'活動期間')+'每位角色最多 '+rule.cap+' 張':''
   ].filter(Boolean).join('，');
   card.innerHTML='<b>'+esc(d.title)+' · 我的抽獎券</b><div>'+esc(p.label)+'</div><strong style="font-size:22px">'+(numbers||'目前尚無抽獎券')+'</strong><div>'+esc(hint)+(hint?'。':'')+'符合條件的'+(rule.photo?'餐飲與紀念服務':'餐飲')+'結帳後自動發券。</div>';
   const token=[d.generation,current,p.label,numbers].join(':');
   if(!numbers){pop.close();return}
   if(seen.has(token))return;
   try{if(localStorage.getItem('rt209:'+token))return}catch{}
   const title=d.title==='曇時聖誕夜'?'Éphémère Noël':d.title;
   const christmas=/聖誕|noël|christmas/i.test(title||'');
   const displayNumbers=(p.numbers||[]).map(n=>'<span style="display:inline-block">No. '+esc(String(n).padStart(3,'0'))+'</span>').join('、');
   pop.innerHTML=christmas
    ? '<b>'+esc(title)+'</b><p>主人，您的聖誕抽獎券來囉！♡</p><strong>'+displayNumbers+'</strong><p>收好您的券號，祝您今晚中獎！</p><p>想再看券號，隨時可以打開「本次消費」。</p><button type="button">收下這份幸運 ♡</button>'
    : '<b>'+esc(title)+'</b><p>主人，您的抽獎券來囉！</p><strong>'+numbers+'</strong><p>想看券號，請打開「本次消費」。</p><button type="button">我知道了</button>';
   pop.querySelector('button').onclick=()=>pop.close();
   if(!pop.open)pop.showModal();seen.add(token);
   try{localStorage.setItem('rt209:'+token,'1')}catch{}
  }catch{if(order===serial&&!card.hidden)card.textContent='暫時無法更新券號，請稍後重新整理。'}
 }
 document.addEventListener('cafe:visit209',e=>{
  const {id,stamp}=e.detail;
  if(current!==id){current=id;serial++;card.hidden=true;pop.close();last=''}
  if(!id||last===stamp)return;last=stamp;clearTimeout(timer);
  if(stamp==='waiting'){card.hidden=true;return}timer=setTimeout(check,500);
  if(stamp!=='open'&&stamp!=='waiting')for(const ms of [3200,9500])setTimeout(()=>{if(id===current&&last===stamp)check()},ms);
 });
 document.getElementById('refreshVisitTotal')?.addEventListener('click',check);
 document.addEventListener('visibilitychange',check);
 setInterval(()=>{if(current&&last!=='waiting')check()},60000);
 window.dispatchEvent(new Event('cafe:request209'));
 return;
}
const panel=document.createElement('details');panel.className='rt-panel';host.querySelector('.operations-hub-heading').after(panel);
panel.innerHTML=`<summary>抽獎券管理　<small id="rt-flag">查看活動與券號</small></summary>
<div class="rt-row"><button id="rt-refresh" type="button">重新整理</button><span id="rt-msg" role="status"></span></div>
<fieldset id="rt-body" hidden>
<div id="rt-stats" class="rt-stats"></div>
<div class="rt-row"><label>活動名稱 <input maxlength="50" id="rt-title"></label><label><input type="checkbox" role="switch" id="rt-enabled">啟用結帳發券</label><button class="primary" id="rt-save">儲存設定</button></div>
<details id="rt-settings"><summary>發券條件與試算</summary>
<div class="rt-row"><label>累計範圍 <select id="rt-period"><option value="event">整個活動期間</option><option value="session">每次營業分開</option></select></label><label>每人上限 <input type="number" id="rt-cap" min="0"> 張，0 為不限</label></div>
<div class="rt-row"><label>累計滿 <input type="number" id="rt-base" min="0"> Gil</label><label>首次發 <input type="number" id="rt-gift" min="0"> 張，0 為停用</label></div>
<div class="rt-row"><label>另外每滿 <input type="number" id="rt-step" min="0"> Gil，0 為停用</label><label>再發 <input type="number" id="rt-extra" min="1"> 張</label></div>
<div class="rt-row"><label><input type="checkbox" id="rt-photo">計入拍攝與紀念服務</label><label><input type="checkbox" id="rt-repeat">同一人可重複中獎</label></div>
<div class="rt-row"><label>消費試算 <input id="rt-test" type="number" value="200000" min="0"> Gil</label><b id="rt-result"></b></div>
<p>只計入開啟期間建立並在同段期間結清的訂單。首次結帳後鎖定計算規則。加贈從累計總額計算。</p></details>
<div class="rt-row"><input id="rt-filter" type="search" placeholder="券號（如 No. 001）、桌號或角色名稱"><button id="rt-csv">匯出名單</button></div>
<div id="rt-review"></div><div class="rt-list" id="rt-list"></div>
<div class="rt-row"><button class="primary" id="rt-all247">一鍵補發本場全部人</button><small>先預覽再確認。含本場首次開啟發券前的餐飲，依個人消費與上限補足。</small></div><div id="rt-report247" role="status" style="white-space:pre-line;max-height:220px;overflow:auto"></div>
<details><summary>補發與核對</summary><div class="rt-row"><select id="rt-person" aria-label="選擇客人"></select><button id="rt-manual">補發一張</button></div>
<p>補發也受每人上限限制。共享或未指定的餐點請核對後手動補發。</p>
<div class="rt-row"><input id="rt-id" placeholder="本桌識別碼"><button id="rt-sync">重新核對已收款訂單</button><button id="rt-one247">追補此桌餐飲</button></div><div id="rt-audit" class="rt-list"></div></details>
<div class="rt-row"><button id="rt-reset">封存並建立新活動</button><small>請先停止發券。新活動從 #001 開始，沿用原設定。</small></div>
</fieldset>`;
panel.querySelectorAll('button').forEach(b=>b.type='button');
let data,loading=false;
const fields=['title','enabled','period','base','gift','step','extra','cap','photo','repeat'];
function readRules(){return Object.fromEntries(fields.map(k=>{const el=$(k);return [k,el.type==='checkbox'?el.checked:el.type==='number'?el.valueAsNumber:el.value]}))}
function trial(){
 const r=readRules(),v=Math.max(0,$('test').valueAsNumber||0),n=(r.base&&v>=r.base?r.gift:0)+(r.step?Math.floor(v/r.step)*r.extra:0);
 $('result').textContent='共 '+(r.cap?Math.min(n,r.cap):n)+' 張';
}
$('settings').oninput=trial;
const status={won:'已中獎',valid:'有效',void:'已作廢',reversed:'已沖回'};
function rows(){return vals(data.tickets).sort((a,b)=>b.n-a.n).map(t=>({...t,label:data.people?.[t.key]?.label||'',state:t.claimed?'已領獎':status[t.status]}))}
function list(){
 const q=$('filter').value.normalize('NFKC').trim().toLowerCase().replace(/^(?:no\.?|#)\s*(?=\d+$)/,''),r=rows().filter(t=>/^#?\d+$/.test(q)?Number(q.replace('#',''))===t.n:[no(t.n),t.table,t.label].join(' ').toLowerCase().includes(q));
 $('list').innerHTML=r.slice(0,300).map(t=>'<div class="rt-ticket"><b>'+no(t.n)+'</b><span>'+esc(t.table+' · '+t.label)+'<br><small>'+esc(t.voidReason||t.prize||t.reason)+'</small></span>'+esc(t.state)+(t.review?' · 取消後待核對':'')+(t.status==='valid'?'<button type="button" data-op="win" data-n="'+t.n+'">中獎</button><button type="button" data-op="void" data-n="'+t.n+'">作廢</button>':t.status==='won'&&!t.claimed?'<button type="button" data-op="claim" data-n="'+t.n+'">已領獎</button><button type="button" data-op="undo" data-n="'+t.n+'">撤回中獎</button>':'')+'</div>').join('')+(r.length>300?'只顯示最近 300 張，請輸入券號查詢。':!r.length?'沒有符合的抽獎券。':'');
}
function draw(){
 const r=data.rules,t=rows(),won=t.filter(x=>x.status==='won').length,valid=t.filter(x=>x.status==='valid').length;
 $('body').hidden=false;$('flag').textContent=r.enabled?'發券中':'已關閉';
 $('stats').innerHTML=['已發','有效未中獎','作廢與沖回','中獎'].map((k,i)=>'<div>'+k+'<b>'+[t.length,valid,t.length-valid-won,won][i]+'</b></div>').join('');
 for(const k of fields){const el=$(k);el[el.type==='checkbox'?'checked':'value']=r[k];el.disabled=!!(t.length||vals(data.orders).length)&&!['title','enabled','repeat'].includes(k)}
 $('person').innerHTML=Object.entries(data.people||{}).map(([key,p])=>'<option value="'+key+'">'+esc(p.table+' · '+p.label+' · '+gil(p.gil)+' Gil')+'</option>').join('');
 $('review').textContent=vals(data.orders).filter(x=>x.review).map(x=>'待核對 '+x.table+' 訂單 '+x.number+' · '+x.review).join(' ／ ');
 $('audit').innerText=vals(data.audit).sort((a,b)=>b.at-a.at).slice(0,40).map(a=>new Date(a.at).toLocaleString('zh-TW')+' '+({save:'設定',batch247:'本場追補',manual:'補發',win:'中獎',void:'作廢',claim:'領獎',undo:'撤回'}[a.op]||'')+' '+(a.n?no(a.n):'')+' '+a.reason).join('\n');
 trial();list();
}
async function run(op='list',props={}){
 if(loading)return;loading=true;$('body').disabled=true;$('msg').textContent='更新中…';
 const uid=firebase.auth().currentUser?.uid;
 try{
  const result=await api({op,rev:data?.rev??0,...props});
  if(!uid||uid!==firebase.auth().currentUser?.uid)return;
  data=result;draw();$('msg').textContent=op==='list'?'已更新':'已完成，請核對紀錄。';staffStatus();
 }catch(e){$('msg').textContent=e.message||'請重新整理核對。'}
 finally{loading=false;$('body').disabled=false}
}
panel.ontoggle=()=>{if(panel.open)run()};
$('refresh').onclick=()=>run();$('filter').oninput=list;
$('save').onclick=()=>run('save',{rules:readRules()});
async function recover247(id){
 if(loading)return;
 loading=true;$('body').disabled=true;
 const out=$('report247');out.textContent='正在核對本場已收款餐飲…';
 try{
  const r=await api({op:'preview247',id});
  const extra=(r.review.length?'\n待核對分餐 '+r.review.join('、'):'')+(r.pending.length?'\n尚未結清，已略過 '+r.pending.join('、'):'');
  out.textContent='預覽 · '+r.note+extra+'\n'+r.added.map(x=>x[0]+' '+x[1]).join('、');
  if(!r.count){$('msg').textContent='沒有可追補的新訂單。';return}
  if(!confirm('確認追補'+(id?'指定桌':'本場所有已結清桌次')+'？\n'+r.note+extra+'\n'+r.added.slice(0,8).map(x=>x[0]+' '+x[1]).join('、')+(r.added.length>8?' 等':'' )+'\n按取消可先查看完整預覽。'))return;
  out.textContent='正在追補…';
  data=await api({op:'batch247',id,token:r.token});
  draw();out.textContent=data.notice247+extra;$('msg').textContent=data.notice247;staffStatus();
 }catch(e){out.textContent=e.message||'請重新整理並核對券號。'}
 finally{loading=false;$('body').disabled=false}
}
$('all247').onclick=()=>recover247('');
$('one247').onclick=()=>{const id=$('id').value.trim();if(!id)return alert('請填本桌識別碼。');recover247(id)};
$('sync').onclick=()=>run('sync',{id:$('id').value.trim()});
$('reset').onclick=()=>{if(data.rules.enabled)return alert('請先關閉發券並儲存。');const c=prompt('將封存全部券號與紀錄。請輸入活動全名確認。');if(c)run('reset',{confirm:c})};
$('manual').onclick=()=>{const reason=prompt('補發給 '+$('person').selectedOptions[0]?.textContent+'，請填寫原因');if(reason)run('manual',{key:$('person').value,reason})};
$('list').onclick=e=>{
 const {op,n}=e.target.dataset;if(!op)return;
 const reason=op==='claim'?(confirm('確認 '+no(n)+' 已領獎？')?'領獎':''):prompt(no(n)+(op==='win'?' 請填寫獎品':' 請填寫操作原因'));
 if(reason)run(op,{n:Number(n),reason});
};
$('csv').onclick=()=>{
 const csv=[['券號','桌號','角色與伺服器','狀態','獎項','原因','發放時間'],...rows().map(t=>[no(t.n),t.table,t.label,t.state,t.prize,t.voidReason||t.reason,new Date(t.at).toISOString()])].map(a=>a.map(x=>'"'+String(x||'').replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"').join(',')).join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}));a.download='抽獎券.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
let enabled=false;const cached=new Map();
function tables(){
 if(!enabled)return;
 for(const b of document.querySelectorAll('[data-settle-visit]')){
  const parent=b.closest('.visit-checkout')||b.parentElement.parentElement;
  if(parent.querySelector('.rt-mini')||parent.querySelector('[data-festival-table-tickets]'))continue;
  const mini=box(parent,'div','rt-mini'),id=b.dataset.settleVisit;
  mini.innerHTML='<button type="button">本桌抽獎券</button><div role="status"></div>';
  const output=mini.lastElementChild;
  const lookup=async(auto=false)=>{
   try{
    const prior=cached.get(id);const d=auto===true&&prior&&Date.now()-prior.at<4000?prior.d:await api({op:'table',id});if(!prior||d!==prior.d)cached.set(id,{at:Date.now(),d});
    if(!d.enabled){mini.remove();return}
    output.innerHTML=(d.people||[]).map(p=>esc(p.label)+'　<strong>'+(p.numbers||[]).map(no).join('、')+'</strong>'+(!p.numbers?.length?'尚無券號':'')).join('<br>')+(d.review?'<br>有未分配的餐點，請管理員核對。':'')+'<br><small>識別碼 '+esc(id)+'</small>';
   }catch{output.textContent='暫時無法查券，請重試。'}
  };
  mini.firstElementChild.onclick=lookup;
  if(parent.querySelector('.payment-settled')){setTimeout(()=>{if(mini.isConnected)lookup(true)},1500);setTimeout(()=>{if(mini.isConnected)lookup(true)},6500)}
 }
}
async function staffStatus(){
 if(!window.firebase?.apps?.length)return;
 const uid=firebase.auth().currentUser?.uid;
 if(!uid||document.hidden)return;
 try{const d=await api({op:'status'});if(uid!==firebase.auth().currentUser?.uid)return;enabled=d.enabled;if(enabled)tables();else{cached.clear();document.querySelectorAll('.rt-mini').forEach(x=>x.remove())}}catch{}
}
if(!window.firebase?.apps?.length)return;
firebase.auth().onAuthStateChanged(()=>{
 cached.clear();enabled=false;data=null;panel.open=false;$('body').hidden=true;$('flag').textContent='查看活動與券號';$('list').replaceChildren();$('person').replaceChildren();$('audit').replaceChildren();$('review').textContent='';$('stats').replaceChildren();
 document.querySelectorAll('.rt-mini').forEach(x=>x.remove());staffStatus()
});
setInterval(staffStatus,60000);
let pending;
new MutationObserver(records=>{if(enabled&&records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches('[data-settle-visit]')||n.querySelector('[data-settle-visit]'))))){clearTimeout(pending);pending=setTimeout(tables,200)}}).observe(document.body,{childList:true,subtree:true});
})();
