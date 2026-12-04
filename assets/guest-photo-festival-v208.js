(function(){
  'use strict';
  var root=document.getElementById('photoNativeRoot'),embedded=true,prefillShareCode='',purchaseEnabled=false,linkedCode='',linkedMember='',linkedVisitId='';if(!root)return;
  root.classList.add('is-embedded');
  var firebaseConfig={apiKey:'AIzaSyAPIpmaLgXp3TVTV7y-yrH63xkMtAuYMSQ',authDomain:'lephemere-queue-c38d5.firebaseapp.com',databaseURL:'https://lephemere-queue-c38d5-default-rtdb.asia-southeast1.firebasedatabase.app',projectId:'lephemere-queue-c38d5',storageBucket:'lephemere-queue-c38d5.firebasestorage.app',messagingSenderId:'35595928973',appId:'1:35595928973:web:36a8a4695fd293061d29c4'};
  var photoApp=firebase.apps&&firebase.apps.length?firebase.app():firebase.initializeApp(firebaseConfig);var db=photoApp.database(),fn=photoApp.functions('asia-southeast1'),linkTicket=fn.httpsCallable('polaroidLinkTicket'),createOrder=fn.httpsCallable('festivalNativePhotoOrderV105',{timeout:22000}),getReceipt=fn.httpsCallable('polaroidGetVisitReceipt');
  var scheduler=window.CafeSchedule,clockOffset=0,customerOrders={},receipt=null,receiptBusy=false,submitting=false,submitMessage="",pendingServiceOrders=new Map(),loadState={operation:false,session:false},loaderTimer=null,accessKnown=false,accessGateDismissed=false,identitySwitching=false;
  function timeNow(){return Date.now()+clockOffset}
  function nextRound(){try{return session?scheduler.next(session,timeNow()):null}catch(_){return null}}
  function effectiveRound(t){try{return scheduler.effective(session,t,timeNow())}catch(_){return t.roundId||''}}
  function currentTasks(){var out=[],seen={};Object.values(customerOrders).forEach(function(o){if(!activeAccess()||o.sessionId!==session.sessionId||o.memberKey!==access.memberKey)return;Object.values(o.tasks||{}).forEach(function(t){var key=t.id||t.taskId||t.taskNumber;seen[key]=true;out.push(t)})});if(activeAccess()&&receipt)list(receipt.photo).forEach(function(t){if(t.memberKey!==access.memberKey)return;var key=t.id||t.taskId||t.taskNumber;if(!seen[key])out.push(t)});return out}
  function isClosed(p){return !operationOpen||!session||session.isOpen===false||session.salesOpen===false||(p.processingMode!=='delivery'&&!nextRound())||(scheduler.onsite(p)&&session.onsiteSalesOpen===false)}
  var session=null,publicSession=null,operationSessionId="",access=null,cart={},accessRef=null,ordersRef=null,operationOpen=false,activeMaid='all',activeCategory='全部',exampleProductId='',linkChallenge='',currentNativeView='shop',connectSequence=0;
  function finishLoading(part){loadState[part]=true;if(!loadState.operation||!loadState.session)return;var loader=el('siteLoader');if(!loader)return;loader.classList.add('is-hidden');clearTimeout(loaderTimer);setTimeout(function(){loader.hidden=true},450)}
  loaderTimer=setTimeout(function(){var loader=el('siteLoader');if(loader){el('siteLoaderText').textContent='準備時間較長，先為您開啟頁面…';loader.classList.add('is-hidden');setTimeout(function(){loader.hidden=true},450)}},8000);
  var fallback={'草莓':'strawberry.png','璐可':'ruko.png','馬鈴薯':'potato.png','彌亞璃卡':'miarica.png','彌亞':'miarica.png','夏沐':'xiamu.png','Naipa':'naipa.png','奈帕':'naipa.png','小顏':'xiaoyan.png','玥紅雪':'yuehongxue.png','月紅雪':'yuehongxue.png','蒼':'cang.png','諾依':'noi.png','Mokona':'mokona.png'};
  function el(id){return root.querySelector('#np-'+id)}function esc(v){var d=document.createElement('div');d.textContent=String(v==null?'':v);return d.innerHTML}function gil(v){return Number(v||0).toLocaleString('en-US')+' Gil'}function list(v){return Array.isArray(v)?v:Object.values(v||{})}
  if(prefillShareCode)el('linkShareCode').value=prefillShareCode;
  function show(view){currentNativeView=view||currentNativeView||'shop';root.querySelectorAll('.view').forEach(function(x){x.hidden=x.id!=='np-'+currentNativeView+'View'});root.querySelectorAll('[data-view]').forEach(function(x){x.classList.toggle('active',x.dataset.view===currentNativeView)});if(currentNativeView==='orders'){renderOrders();renderReceipt();fetchReceipt(false)}}
  function maidName(id){return session&&session.maids&&session.maids[id]&&session.maids[id].name||''}
  var festivalMemberPhotos=Object.create(null);
  function festivalName(value){var name=String(value||'').replace(/\s+/g,'').toLowerCase();var aliases={'草莓':'麻辣草莓湯','鈴薯':'爌肉馬鈴薯','馬鈴薯':'爌肉馬鈴薯','彌亞':'彌亞璃卡','奈帕':'naipa','mokona':'魔可娜','夏目美雪':'夏目美雪'};return aliases[name]||name;}
  var missingPortrait='school-festival-assets/member-photo-pending.svg';
  var chairmanPortrait='school-photos/natsume-miyuki.png';
  function isChairman(name){return ['夏沐','夏目美雪'].includes(festivalName(name));}
  function maidImageById(id){
    var name=maidName(id);
    return festivalMemberPhotos[festivalName(name)] || (isChairman(name)?chairmanPortrait:missingPortrait);
  }
  window.FestivalPresentation.load().then(function(design){
    var photos=Object.create(null),portrait=design.page?.chairmanPhoto || chairmanPortrait;
    Object.values(design.teams||{}).forEach(function(team){
      (team.members||[]).forEach(function(member){if(member.photo)photos[festivalName(member.name)]=member.photo;});
    });
    for(const name of ['夏沐','夏目美雪'])photos[name]=portrait;
    festivalMemberPhotos=photos;
    if(session)renderSession();
  }).catch(function(){});
  root.addEventListener('error',function(event){
    var image=event.target;
    if(!image.matches?.('#np-maidNav img'))return;
    var fallback=isChairman(maidName(image.closest('[data-maid]')?.dataset.maid)) && image.getAttribute('src')!==chairmanPortrait &&
      image.getAttribute('src')!==missingPortrait ? chairmanPortrait : missingPortrait;
    if(image.getAttribute('src')!==fallback)image.src=fallback;
  },true);
  function normalizeProducts(){var source=session&&session.products||{},items=Object.keys(source).map(function(id){return Object.assign({id:id},source[id]||{})});if(items.length)return items;return Object.keys(session&&session.maids||{}).map(function(id,index){var m=session.maids[id]||{};return{id:'onsite_'+id.replace(/[.#$\[\]\/]/g,'_'),name:(m.name||'女僕')+'・拍攝服務',category:'拍攝服務',description:'完成下訂後，拍攝時段將由遊戲內私訊通知。',price:m.price,stock:m.quota,sold:m.sold,perPersonLimit:session.perMaidPerGuestLimit||1,processingMode:'round',providerIds:[id],imageUrl:m.imageUrl,enabled:m.enabled!==false,sortOrder:index*10}})}
  function customerDescription(value){return value==='完成登記後可查看本場拍攝輪次。'||value==='完成登記後，可在「我的拍立得」查看預計拍攝時段。'?'完成下訂後，拍攝時段將由遊戲內私訊通知。':value}
  function productById(id){return normalizeProducts().find(function(p){return p.id===id})}
  function productImage(p){if(p.imageUrl)return p.imageUrl;var provider=list(p.providerIds)[0];return provider?maidImageById(provider):'festival-base/photo/assets/logo.webp'}
  function productRemaining(p){var left=Number(p.stock)<0?Infinity:Math.max(0,Number(p.stock||0)-Number(p.sold||0));if(scheduler.onsite(p))scheduler.providers(p).forEach(function(id){var m=session.maids&&session.maids[id]||{};left=Math.min(left,m.enabled===false?0:Math.max(0,scheduler.quota(session,id)-Number(m.sold||0)))});return left}
  function activeAccess(){return access&&session&&access.sessionId===session.sessionId?access:null}
  function fetchReceipt(showLoading){if(!activeAccess()||receiptBusy)return Promise.resolve();receiptBusy=true;if(showLoading)el('receiptSummary').innerHTML='<p class="empty">正在更新本桌消費…</p>';return getReceipt({visitId:access.visitId}).then(function(res){receipt=res.data||null;renderReceipt();renderOrders();renderSession()}).catch(function(err){if(showLoading)el('receiptSummary').innerHTML='<p class="empty">'+esc(customerOrderError(err))+'</p>'}).finally(function(){receiptBusy=false})}
  function renderReceipt(){var host=el('receiptSummary');if(!host)return;if(!activeAccess()){host.innerHTML='<p class="empty">請先加入本桌。</p>';return}if(!receipt){host.innerHTML='<p class="empty">正在讀取本桌消費…</p>';return}var dining=list(receipt.dining),photos=list(receipt.photo),diningRows=[];dining.forEach(function(o){list(o.items).forEach(function(item){diningRows.push('<div class="receipt-line"><span>'+esc(item.name)+' × '+Number(item.qty||0)+(item.addon?'＋'+esc(item.addon.label):'')+'</span><b>'+gil(Number(item.price||0)*Number(item.qty||0)+Number(item.addon&&item.addon.price||0)*Number(item.qty||0))+'</b></div>')})});var photoRows=photos.map(function(t){var delivery=t.taskType==='delivery',when=delivery?'完成後由女僕交付':t.roundId?((t.roundLabel||'拍攝時段')+' '+(t.startTime||'')+'–'+(t.endTime||'')):'拍攝時段安排中',member=(t.memberLabel||'').split('｜')[0]||'本桌主人',maid=t.maidName||'由女僕安排',updated=!delivery&&t.scheduleUpdatedAt&&t.previousRoundId&&t.previousRoundId!==t.roundId,previous=(t.previousRoundLabel||'原時段')+' '+(t.previousStartTime||'')+'–'+(t.previousEndTime||''),updateLine=updated?'<div class="visit-photo-update"><strong>拍攝時間已更新</strong><span>原 '+esc(previous)+' → 新 '+esc(when)+'</span></div>':'';return'<article class="visit-photo-card"><div class="visit-photo-card-head"><div><small>'+esc(member)+'</small><h4>'+esc(t.productName||'拍攝／紀念服務')+'</h4></div><span class="visit-photo-status">'+esc(orderStatus(t.status,t))+'</span></div><dl><div><dt>對應女僕</dt><dd>'+esc(maid)+'</dd></div><div><dt>'+(delivery?'交付安排':'拍攝時段')+'</dt><dd>'+esc(when)+'</dd></div><div><dt>金額</dt><dd>'+gil(t.price)+'</dd></div></dl>'+updateLine+'</article>'});var total=Number(receipt.diningTotal||0)+Number(receipt.photoTotal||0),attention=receipt.paymentAttention===true?'<p class="receipt-alert">⚠ 結清後有新增訂單，請離店前向女僕再次確認金額。</p>':'';host.innerHTML=attention+'<div class="receipt-columns"><section><h3>餐點</h3>'+(diningRows.join('')||'<p class="empty">尚無餐點訂單。</p>')+'</section><section><h3>拍攝／紀念服務</h3>'+(photoRows.join('')||'<p class="empty">尚無拍攝／紀念服務訂單。</p>')+'</section></div><div class="receipt-totals"><span>餐點小計 <b>'+gil(receipt.diningTotal)+'</b></span><span>拍攝／紀念服務小計 <b>'+gil(receipt.photoTotal)+'</b></span><strong>本次總計 '+gil(total)+'</strong></div>'}
  function orderStatus(status,task){var delivery=task&&task.taskType==='delivery';if(status==='pending')return delivery?'已完成下訂・完成後由女僕交付':'已完成下訂・時段將由遊戲內私訊通知';return{shooting:'已完成下訂・拍攝安排進行中',completed:'服務已完成',delivered:'已完成並交付',deferred:'已完成下訂・時段將另行通知',no_show:'已完成下訂・請聯絡女僕確認',cancelled:'此項服務已取消'}[status]||'已完成下訂'}
  function purchaseBlockReason(p){if(!p)return'服務內容已更新';if(!purchaseEnabled)return'本桌餐點達低消後即可選購';if(!activeAccess())return'請先確認本桌角色';if(!operationOpen||!session||session.isOpen===false||session.salesOpen===false)return'本場已停止接單';if(p.processingMode!=='delivery'&&!nextRound())return'本場拍攝時段已結束';if(scheduler.onsite(p)&&session.onsiteSalesOpen===false)return'拍攝服務已停止接單';var mine=currentTasks().filter(function(t){return t.status!=='cancelled'});if(mine.filter(function(t){return t.productId===p.id}).length>=Number(p.perPersonLimit||1))return'已達此商品限購';if(scheduler.onsite(p)){if(mine.filter(function(t){return scheduler.onsiteTask(session,t)}).length>=3)return'已達每人 3 份上限';var used={};mine.filter(function(t){return scheduler.onsiteTask(session,t)}).forEach(function(t){scheduler.providers(t).forEach(function(id){used[id]=true})});if(scheduler.providers(p).some(function(id){return used[id]}))return'已選購過同一位女僕的拍攝服務';if(scheduler.providers(p).some(function(id){var m=session.maids&&session.maids[id]||{};return m.enabled===false||scheduler.quota(session,id)-Number(m.sold||0)<=0}))return'該女僕今日額滿'}if(Number(p.stock)>=0&&Number(p.stock||0)-Number(p.sold||0)<=0)return'商品今日已售完';return''}
  function renderMaidNav(items){
    var nav=el('maidNav'),focused=nav.contains(document.activeElement)?document.activeElement.dataset.maid:null;
    var counts=Object.create(null);
    items.forEach(function(product){
      scheduler.providers(product).forEach(function(id){counts[id]=(counts[id]||0)+1;});
    });
    var ids=Object.keys(session?.maids||{}).filter(function(id){return counts[id]>0;});
    if(activeMaid!=='all'&&!counts[activeMaid])activeMaid='all';
    function filter(id,label,count){
      var all=id==='all',button=document.createElement('button');
      button.type='button';
      button.className=all?'maid-filter-all':'maid-filter';
      button.classList.toggle('active',activeMaid===id);
      button.dataset.maid=id;
      button.setAttribute('aria-pressed',String(activeMaid===id));
      if(!all){
        var image=document.createElement('img');
        image.src=maidImageById(id);
        image.alt='';
        image.decoding='async';
        button.append(image);
      }
      var name=document.createElement('span'), total=document.createElement('small');
      name.textContent=label;
      total.textContent=count+' 項';
      button.append(name,total);
      return button;
    }
    nav.replaceChildren(filter('all','全部服務',items.length),...ids.map(function(id){
      return filter(id,maidName(id)||'女僕',counts[id]);
    }));
    if(focused){
      var target=Array.from(nav.children).find(function(button){return button.dataset.maid===focused;});
      (target || nav.firstElementChild)?.focus({preventScroll:true});
    }
    el('serviceFilterTitle').textContent=activeMaid==='all'?'全部服務':(maidName(activeMaid)||'女僕')+'的服務';
  }
  function renderCategories(items){var categories=['全部'];items.forEach(function(p){var c=p.category||'其他';if(categories.indexOf(c)===-1)categories.push(c)});if(categories.indexOf(activeCategory)===-1)activeCategory='全部';el('categoryNav').innerHTML=categories.map(function(c){return'<button type="button" class="'+(c===activeCategory?'active':'')+'" data-category="'+esc(c)+'">'+esc(c)+'</button>'}).join('')}
  function serviceStateText(){if(!session||session.isOpen===false)return'本場服務尚未開放';var master=session.salesOpen!==false,timed=master&&session.onsiteSalesOpen!==false&&!!nextRound(),other=master;return'拍攝'+(timed?'接單中':'已停接')+'・其他服務'+(other?'接單中':'已停接')}
  function renderSession(){var summary=el('sessionSummary'),grid=el('productGrid');if(!session){summary.textContent=operationOpen?'本場特殊服務尚未開放。請向女僕確認。':'目前沒有開放中的服務場次。';el('maidNav').innerHTML='';el('serviceFilterTitle').textContent='全部服務';grid.innerHTML='<p class="empty">今晚尚未開放拍攝／紀念服務。</p>';renderCart();return}summary.textContent=(session.title||session.businessDate||'本次營業')+'・'+serviceStateText();var allItems=normalizeProducts().filter(function(p){return p.enabled!==false}).sort(function(a,b){return Number(a.sortOrder||0)-Number(b.sortOrder||0)});renderMaidNav(allItems);var items=allItems.filter(function(p){return activeMaid==='all'||scheduler.providers(p).indexOf(activeMaid)!==-1});renderCategories(items);items=items.filter(function(p){return activeCategory==='全部'||(p.category||'其他')===activeCategory});grid.innerHTML=items.map(function(p){var left=productRemaining(p),selected=!!cart[p.id],reason=purchaseBlockReason(p),closed=!!reason||isClosed(p)||left<=0,examples=list(p.examples).filter(function(x){return x&&x.enabled!==false&&x.url});var img=productImage(p),isChibi=false;var title=p.name||'未命名商品',kind=p.category||'其他服務',availability=(left<=0?'今日已售完':left===Infinity?'不限量':'尚有 '+left+' 名額');if(!operationOpen||!session||session.isOpen===false||session.salesOpen===false)availability='本場已停止接單';else if(p.processingMode!=='delivery'&&!nextRound())availability='拍攝時段已結束';else if(scheduler.onsite(p)&&session.onsiteSalesOpen===false)availability='拍攝服務已停止接單';return'<article class="product-card"><div class="product-heading"><h2>'+esc(title)+'</h2><span class="availability '+(closed?'sold':left<=2?'low':'')+'">'+esc(availability)+'</span></div><p class="product-service">'+esc(kind)+'</p><div class="product-image '+(isChibi?'is-chibi':'is-photo')+'"><img class="'+(isChibi?'chibi':'')+'" src="'+esc(img)+'" alt="'+esc(p.name||'商品圖片').replace(/"/g,'&quot;')+'"></div><div class="product-body"><p class="product-description">'+esc(customerDescription(p.description)||'由曇時為今晚留下紀念。')+'</p><div class="price">'+gil(p.price)+'</div><small class="product-limit">每位客人限購 '+Number(scheduler.onsite(p)?1:p.perPersonLimit||1)+' 份・'+(p.processingMode==='delivery'?'完成後交付':'依預約時段拍攝')+'</small><div class="product-actions"><button class="outline" data-example="'+esc(p.id)+'" '+(examples.length?'':'disabled')+'>'+(examples.length?'查看範例':'尚無範例')+'</button><button data-product="'+esc(p.id)+'" class="'+(selected?'selected':'')+'" '+(closed?'disabled':'')+'>'+(closed?esc(reason||'暫不開放'):selected?'已加入':'加入選擇')+'</button></div></div></article>'}).join('')||'<p class="empty">目前沒有符合這個篩選的公開商品。</p>';renderCart()}
  function renderAccess(){var box=el('accessNotice'),current=activeAccess(),choosing=!current||identitySwitching,gateOpen=false,switcher=el('switchLinkedIdentity');box.classList.toggle('access-pending',!accessKnown);box.classList.toggle('gate-open',gateOpen);root.classList.toggle('access-gate-open',gateOpen);if(current&&!identitySwitching){box.classList.add('linked');el('ticketLinkForm').hidden=true;el('memberLinkForm').hidden=true;el('linkStatus').innerHTML='<b>已確認・'+esc(String(current.memberLabel||'').split('｜')[0])+'</b>，現在可以選購服務。';el('linkedIdentity').textContent='目前角色・'+String(current.memberLabel||'').split('｜')[0]}else{box.classList.remove('linked');el('ticketLinkForm').hidden=true;el('memberLinkForm').hidden=true;el('linkStatus').textContent=current?'正在確認新的角色…':'正在確認本桌角色…';el('linkedIdentity').textContent=current?'目前角色・'+String(current.memberLabel||'').split('｜')[0]:'尚未確認本桌角色'}switcher.hidden=true;switcher.textContent=identitySwitching?'取消切換':'切換角色';if(gateOpen)setTimeout(function(){el('linkShareCode').focus()},80)}
  function serviceRequestKey(){
    const user=firebase.auth().currentUser, linked=activeAccess();
    return user && linked ? 'cafePhotoRequest:'+user.uid+':'+linked.memberKey+':'+session.sessionId : '';
  }
  function readPendingService(){
    const key=serviceRequestKey();
    if(!key)return null;
    if(pendingServiceOrders.has(key))return pendingServiceOrders.get(key);
    try{
      const saved=JSON.parse(sessionStorage.getItem(key)||'null');
      return saved?.id && Array.isArray(saved.ids) && saved.ids.length ? saved : null;
    }catch{return null;}
  }
  function samePendingCart(ids){
    const saved=readPendingService();
    return Boolean(saved?.id && saved.ids.length===ids.length && ids.every(id=>saved.ids.includes(id)));
  }
  function cartBlockReason(ids){
    if(activeAccess() && readPendingService())return ''; 
    if(!session)return '本場特殊服務尚未開放。';
    return ids.map(function(id){return purchaseBlockReason(productById(id));}).find(Boolean) || '';
  }
  let restoredPendingId='';
  function renderCart(){
    const pending=readPendingService();
    if(!Object.keys(cart).length && pending && restoredPendingId!==pending.id){
      restoredPendingId=pending.id;
      cart=Object.fromEntries(pending.ids.map(id=>[id,true]));
      submitMessage ||= '上一筆服務訂單尚待確認，可按重試查看結果。';
    }
    var ids=Object.keys(cart),total=ids.reduce(function(s,id){var p=productById(id);return s+Number(p&&p.price||0)},0),host=el('cartItems');host.innerHTML=ids.length?ids.map(function(id){var p=productById(id)||{};return'<div class="cart-line"><span>'+esc(p.name||'商品')+'<small>'+esc(p.category||'其他')+'</small></span><b>'+gil(p.price)+'</b></div>'}).join(''):'<p class="empty">尚未選擇商品。</p>';el('cartTotal').textContent=gil(total);el('submitSelection').textContent=submitting?'正在送出服務訂單…':pending&&ids.length?(samePendingCart(ids)?'重試這筆服務訂單':'確認並送出目前選擇'):ids.length?'送出服務訂單・'+ids.length+' 項':'送出服務訂單';var reason=cartBlockReason(ids);el('submitSelection').disabled=submitting||!activeAccess()||!ids.length||Boolean(reason);
    el('cartStatus').textContent=submitMessage || (!session&&operationOpen?'本場特殊服務尚未開放。請向女僕確認。':ids.length&&reason?reason:'');el('mobileCartCount').textContent=ids.length?'已選 '+ids.length+' 項':'尚未選擇';el('mobileCartTotal').textContent=gil(total)}
  function renderOrders(){var host=el('orderList');if(!activeAccess()){host.innerHTML='<p class="empty">請先確認本桌角色。</p>';return}var rounds=session.rounds||{},rows=currentTasks();rows.sort(function(a,b){return Number(a.createdAt||0)-Number(b.createdAt||0)});host.innerHTML=rows.map(function(t){var id=t.roundId||effectiveRound(t),r=rounds[id]||{},when=t.taskType==='delivery'?'完成後交付':id?((t.roundLabel||r.label||'')+' '+(t.startTime||r.startTime||'')+'–'+(t.endTime||r.endTime||'')):'等待安排中',status=orderStatus(t.status,t);return '<section class="round-card"><div class="round-head"><h2>'+esc(t.productName||t.maidName||'商品')+'</h2><span>'+esc(when)+'</span></div><div class="task-row"><div><h3>'+esc(t.taskNumber||'')+'</h3><small>下單 '+esc(new Date(t.createdAt).toLocaleTimeString('zh-TW',{timeZone:'Asia/Taipei',hour:'2-digit',minute:'2-digit'}))+'</small></div><span class="task-status">'+esc(status)+'</span></div></section>'}).join('')||'<p class="empty">今晚尚未選購服務。</p>'}
  function toggleProduct(id){if(submitting)return;if(!readPendingService())submitMessage="";if(cart[id]){delete cart[id];renderSession();return}var p=productById(id),reason=purchaseBlockReason(p);if(!p||reason||isClosed(p)||productRemaining(p)<=0){alert(reason||'此項服務目前無法選購。');return}var selected=Object.keys(cart).map(productById).concat(p).filter(Boolean),mine=currentTasks().filter(function(t){return t.status!=='cancelled'});if(scheduler.onsite(p)){var count=mine.filter(function(t){return scheduler.onsiteTask(session,t)}).length+selected.filter(scheduler.onsite).length;if(count>3){alert('已達每人 3 份上限。');return}var seen={};mine.filter(function(t){return scheduler.onsiteTask(session,t)}).forEach(function(t){scheduler.providers(t).forEach(function(id){seen[id]=true})});for(var item of selected.filter(scheduler.onsite)){for(var provider of scheduler.providers(item)){if(seen[provider]){alert('已選購過同一位女僕的拍攝服務。');return}seen[provider]=true}}}cart[id]=true;renderSession()}
  function openExamples(id){var p=productById(id);if(!p)return;var examples=list(p.examples).filter(function(x){return x&&x.enabled!==false&&x.url}).sort(function(a,b){return Number(a.sortOrder||0)-Number(b.sortOrder||0)});if(!examples.length)return;exampleProductId=id;el('exampleEyebrow').textContent=(p.category||'PHOTO')+' · PHOTO EXAMPLES';var provider=list(p.providerIds)[0],name=maidName(provider);el('exampleProvider').innerHTML=provider?'<img src="'+esc(maidImageById(provider))+'" alt=""><strong>'+esc(name||p.name)+' 的作品範例</strong>':'<strong>'+esc(p.name)+' 的作品範例</strong>';el('exampleTitle').textContent=examples[0].title||p.name;el('exampleDescription').textContent=customerDescription(examples[0].description||p.description)||'';el('exampleThumbs').innerHTML=examples.map(function(x,i){return'<button class="'+(i===0?'active':'')+'" data-example-index="'+i+'"><img src="'+esc(x.url)+'" alt="'+esc(x.title||p.name)+'"></button>'}).join('');el('exampleMainImage').src=examples[0].url;el('exampleMainImage').alt=examples[0].title||p.name;el('exampleOverlay').dataset.examples=JSON.stringify(examples);el('exampleSelectProduct').textContent=cart[id]?'從選擇中移除':'選擇這項商品';el('exampleOverlay').hidden=false}
  function bindUser(user){if(accessRef)accessRef.off();if(ordersRef)ordersRef.off();accessRef=db.ref('lephemere/polaroid/access/'+user.uid);ordersRef=db.ref('lephemere/polaroid/customerOrders/'+user.uid);accessRef.on('value',function(s){var before=access&&access.memberKey;access=s.val();if(before!==(access&&access.memberKey))receipt=null;accessKnown=true;renderAccess();renderCart();if(activeAccess())fetchReceipt(false);if(!el('ordersView').hidden)renderOrders()});ordersRef.on('value',function(s){customerOrders=s.val()||{};renderCart();if(!el('ordersView').hidden)renderOrders()})}
  function customerOrderError(err){
    var code=String(err&&err.code||''),message=String(err&&err.message||'');
    if(/internal|unavailable|deadline|unknown|aborted|network/.test(code))return '送出結果尚未確認，請保留原選擇並再試一次。';
    var copy={'尚未設定本場服務。':'今晚的拍攝／紀念服務尚未開放，請稍候或詢問女僕。','\u73fe\u5834\u5408\u7167\u5c1a\u672a\u8a2d\u5b9a\u5973\u50d5\u3002':'此項拍攝服務暫時無法選購，請詢問女僕。','本桌授權或營業場次已失效。':'本次服務連結已失效，請重新確認通行密碼或詢問女僕。','最後一輪已結束，現場拍攝已停止接單。':'今晚現場拍攝已停止接受新訂單。','請設定有效營業日期。':'本場拍照服務暫時無法使用，請詢問女僕。','請選擇商品。':'請先選擇今晚想要的服務。','請先連結本桌。':'請先加入本桌。','不可重複提交同一商品。':'這項服務已在您的訂單中。','商品已停止販售。':'這項服務目前已停止接受訂單。','超過本場其他商品購買上限。':'已達本場其他服務的選購上限。'};
    if(copy[message])return copy[message];
    var legacy={'\u672c\u5834\u5df2\u505c\u6b62\u63a5\u53d7\u65b0\u73fe\u5834\u5408\u7167\u3002':'本場已停止接受新的拍攝訂單。','\u9078\u64c7\u7684\u5973\u50d5\u672a\u958b\u653e\u672c\u5834\u73fe\u5834\u5408\u7167\u3002':'選擇的女僕未開放本場拍攝服務。','\u540c\u4e00\u4f4d\u5973\u50d5\uff0c\u6bcf\u4f4d\u5ba2\u4eba\u6bcf\u5834\u6700\u591a\u8cfc\u8cb7 1 \u5f35\u73fe\u5834\u5408\u7167\u3002':'同一位女僕，每位客人每場最多選購 1 份同一位女僕的拍攝服務。','\u6bcf\u4f4d\u5ba2\u4eba\u6bcf\u5834\u6700\u591a\u8cfc\u8cb7 3 \u5f35\u73fe\u5834\u5408\u7167\u3002':'每位客人每場最多選購 3 份拍攝服務。','\u9019\u4f4d\u5973\u50d5\u672c\u5834\u73fe\u5834\u5408\u7167\u540d\u984d\u5df2\u6eff\u3002':'這位女僕本場拍攝服務名額已滿。'};
    if(legacy[message])return legacy[message];
    if(/^(請選擇商品。|請先加入本桌。|不可重複提交同一商品。|商品已停止販售。|本場已停止接受新的拍攝訂單。|選擇的女僕未開放本場拍攝服務。|同一位女僕，每位客人每場最多選購 1 份同一位女僕的拍攝服務。|每位客人每場最多選購 3 份拍攝服務。|這位女僕本場拍攝服務名額已滿。|超過本場其他商品購買上限。)$/.test(message)||/^已達「[^\r\n]+」的每人限購數。$/.test(message)||/^「[^\r\n]+」已售完。$/.test(message))return message;
    return '暫時無法送出服務訂單，請稍後再試或聯絡女僕。';
  }
  function friendlyError(err,fallback){var code=String(err&&err.code||'').toLowerCase();if(code.indexOf('not-found')!==-1)return '找不到今晚的本桌資料，請確認通行密碼後再試。';if(code.indexOf('permission')!==-1)return '本桌通行密碼不正確或已逾時，請重新確認。';if(code.indexOf('failed-precondition')!==-1)return '目前沒有開放中的營業場次。';if(code.indexOf('network')!==-1||code.indexOf('unavailable')!==-1||code.indexOf('internal')!==-1)return '暫時無法確認，請稍後再試。';return fallback}
  function updateServiceSession(){
    var previousId=session&&session.sessionId;
    session=operationSessionId && publicSession?.sessionId===operationSessionId ? publicSession : null;
    if(previousId!==(session&&session.sessionId)){
      cart={};submitMessage='';receipt=null;activeMaid='all';activeCategory='全部';
      closeOrderConfirmation();
    }
    renderSession();renderAccess();renderOrders();
    if(session)window.dispatchEvent(new CustomEvent('lephemere-photo-native-ready'));
  }
  firebase.auth().onAuthStateChanged(function(u){if(u){bindUser(u)}else firebase.auth().signInAnonymously().catch(function(){accessKnown=true;renderAccess();el('linkStatus').textContent='目前無法連上服務頁，請稍後重新整理。'})});
  db.ref('lephemere/operationStatus').on('value',function(s){var operation=s.val()||{};operationOpen=operation.isOpen===true;operationSessionId=operation.sessionId||'';updateServiceSession();finishLoading('operation')});
  db.ref('lephemere/polaroid/public/current').on('value',function(s){publicSession=s.val();updateServiceSession();finishLoading('session')});
  root.addEventListener('click',function(e){var view=e.target.closest('[data-view]');if(view){show(view.dataset.view);return}var maid=e.target.closest('[data-maid]');if(maid){activeMaid=maid.dataset.maid;activeCategory='全部';renderSession();return}var category=e.target.closest('[data-category]');if(category){activeCategory=category.dataset.category;renderSession();return}var product=e.target.closest('[data-product]');if(product){toggleProduct(product.dataset.product);return}var example=e.target.closest('[data-example]');if(example){openExamples(example.dataset.example);return}if(e.target.closest('[data-open-cart]'))root.querySelector('.cart').classList.toggle('open');if(e.target.closest('[data-close-example]'))el('exampleOverlay').hidden=true;if(e.target.closest('[data-close-success]'))el('successOverlay').hidden=true;if(e.target.closest('[data-show-orders]')){el('successOverlay').hidden=true;window.dispatchEvent(new CustomEvent('lephemere-photo-open-total'))}var thumb=e.target.closest('[data-example-index]');if(thumb){var examples=JSON.parse(el('exampleOverlay').dataset.examples||'[]'),item=examples[Number(thumb.dataset.exampleIndex)];if(item){el('exampleMainImage').src=item.url;el('exampleMainImage').alt=item.title||'拍立得範例';el('exampleTitle').textContent=item.title||productById(exampleProductId).name;el('exampleDescription').textContent=customerDescription(item.description||productById(exampleProductId).description)||'';el('exampleThumbs').querySelectorAll('button').forEach(function(b){b.classList.toggle('active',b===thumb)})}}});
  function closeAccessGate(){if(identitySwitching){identitySwitching=false;linkChallenge='';el('memberLinkForm').hidden=true}else accessGateDismissed=true;renderAccess()}
  el('dismissAccessGate').addEventListener('click',closeAccessGate);root.addEventListener('keydown',function(e){if(e.key==='Escape'&&el('accessNotice').classList.contains('gate-open'))closeAccessGate()});
  el('switchLinkedIdentity').addEventListener('click',function(){if(!activeAccess())return;if(identitySwitching){identitySwitching=false;linkChallenge='';renderAccess();return}if(Object.keys(cart).length&&!confirm('切換角色會清空尚未送出的選擇；已送出的訂單不受影響。\n確定要繼續嗎？'))return;cart={};identitySwitching=true;accessGateDismissed=false;linkChallenge='';el('linkShareCode').value='';renderSession();renderAccess()});
  el('exampleSelectProduct').addEventListener('click',function(){if(!exampleProductId)return;toggleProduct(exampleProductId);el('exampleOverlay').hidden=true});
  el('verifyTable').addEventListener('click',function(){var code=el('linkShareCode').value.trim(),status=el('linkStatus'),btn=this;if(!/^\d{6}$/.test(code)){status.textContent='請輸入六位數本桌通行密碼。';return}btn.disabled=true;status.textContent='正在確認本桌通行密碼…';linkTicket({shareCode:code}).then(function(res){var d=res.data||{};if(!d.challenge||!Array.isArray(d.members))throw new Error('missing-members');linkChallenge=d.challenge;el('linkMember').innerHTML=d.members.map(function(member){return'<option value="'+esc(member)+'">'+esc(String(member).split('｜')[0])+'</option>'}).join('');el('memberLinkForm').hidden=false;status.textContent='請選擇您在本桌使用的角色。'}).catch(function(err){linkChallenge='';el('memberLinkForm').hidden=true;status.textContent=friendlyError(err,'通行密碼確認失敗，請重新再試。')}).finally(function(){btn.disabled=false})});
  el('confirmMember').addEventListener('click',function(){if(!linkChallenge)return;var btn=this,status=el('linkStatus');btn.disabled=true;status.textContent='正在確認角色…';linkTicket({challenge:linkChallenge,memberLabel:el('linkMember').value}).then(function(res){var d=res.data||{};if(d.access)access=d.access;identitySwitching=false;accessGateDismissed=false;linkChallenge='';renderAccess();renderCart()}).catch(function(err){status.textContent=friendlyError(err,'角色確認失敗，請重新輸入本桌通行密碼。');linkChallenge='';el('memberLinkForm').hidden=true}).finally(function(){btn.disabled=false})});
  function openOrderConfirmation(){var ids=Object.keys(cart);if(!ids.length||submitting||!activeAccess())return;if(cartBlockReason(ids)){renderCart();return}var total=0;el('confirmRole').textContent='目前角色：'+String(access.memberLabel||'').split('｜')[0];el('confirmOrderItems').innerHTML=ids.map(function(id){var p=productById(id)||{},maid=scheduler.providers(p).map(maidName).filter(Boolean).join('、')||'由店內安排';total+=Number(p.price||0);return'<div class="confirm-order-line"><span><b>'+esc(p.name||'商品')+'</b><small>服務女僕：'+esc(maid)+'｜數量：1</small></span><strong>'+gil(p.price)+'</strong></div>'}).join('');el('confirmOrderTotal').textContent=gil(total);el('confirmOrderOverlay').hidden=false}
  function closeOrderConfirmation(){el('confirmOrderOverlay').hidden=true}
  async function submitConfirmed(){
    const ids=Object.keys(cart),linked=activeAccess(),key=serviceRequestKey();
    if(!ids.length||submitting||!linked||!key)return;
    closeOrderConfirmation();
    if(cartBlockReason(ids)){renderCart();return;}
    let pending=readPendingService(),resolving=Boolean(pending&&!samePendingCart(ids));
    const forget=()=>{
      pendingServiceOrders.delete(key);
      try{sessionStorage.removeItem(key)}catch{}
    };
    submitting=true;
    submitMessage=resolving?'正在確認上一筆服務訂單…':'正在確認服務名額與本桌資料…';
    renderCart();
    try{
      if(resolving){
        const result=(await createOrder({action:'resolvePrevious',requestId:pending.id,
          sessionId:linked.sessionId,visitId:linked.visitId,memberKey:linked.memberKey})).data;
        if(!result?.orderId && result?.cleared!==true)throw Object.assign(Error('結果未確認'),{code:'unknown'});
        forget();
        resolving=false;
        if(serviceRequestKey()!==key)return;
        if(result.orderId){
          pending.ids.forEach(id=>delete cart[id]);
          submitMessage='上一筆服務訂單已成立，請到「本次消費」查看。其餘品項已保留，可再確認送出。';
          fetchReceipt(false);
          window.dispatchEvent(new CustomEvent('lephemere-photo-order-created'));
          return;
        }
        pending=null;
        const reason=cartBlockReason(ids);
        if(reason){submitMessage=reason;return}
      }
      pending ||= {ids,id:crypto.randomUUID()};
      restoredPendingId=pending.id;
      pendingServiceOrders.set(key,pending);
      try{sessionStorage.setItem(key,JSON.stringify(pending))}catch{}
      const data=(await createOrder({productIds:pending.ids,requestId:pending.id,visitId:linked.visitId})).data;
      if(!data?.orderId)throw Object.assign(Error('未收到訂單確認'),{code:'unknown'});
      forget();
      if(serviceRequestKey()!==key)return;
      submitMessage='';cart={};root.querySelector('.cart').classList.remove('open');
      const scheduled=Boolean(data.roundLabel);
      const round=scheduled?data.roundLabel+(data.roundTime?'・'+data.roundTime:''):'完成後由女僕交付';
      el('successTitle').textContent=scheduled?'您的拍攝時段已安排':'拍攝／紀念服務已登記';
      el('successMessage').innerHTML='已為您登記 '+Number(data.count||ids.length)+' 項服務。<br>'+
        (scheduled?'今晚安排：<b>'+esc(round)+'</b>':'交付方式：<b>'+esc(round)+'</b>')+
        '<br>詳細內容會同步整理在「本次消費／服務安排」。';
      el('successOverlay').hidden=false;fetchReceipt(false);
      window.dispatchEvent(new CustomEvent('lephemere-photo-order-created'));
    }catch(error){
      const uncertain=/internal|unavailable|deadline|unknown|aborted|network/.test(String(error.code||''));
      if(!resolving && !uncertain)forget();
      if(serviceRequestKey()===key){
        submitMessage=resolving?'上一筆訂單仍待確認，目前選擇已保留。請再試一次，或到「本次消費」查看。':
          uncertain?'送出結果尚待確認。你可以重試，也可以先修改品項。':customerOrderError(error);
      }
    }finally{
      submitting=false;renderSession();
    }
  }
  el('submitSelection').addEventListener('click',openOrderConfirmation);el('confirmOrderSubmit').addEventListener('click',submitConfirmed);el('cancelOrderConfirm').addEventListener('click',closeOrderConfirmation);el('closeOrderConfirm').addEventListener('click',closeOrderConfirmation);el('confirmOrderOverlay').addEventListener('click',function(e){if(e.target===this)closeOrderConfirmation()});el('refreshReceipt').addEventListener('click',function(){fetchReceipt(true)});
  db.ref('.info/serverTimeOffset').on('value',function(s){clockOffset=Number(s.val()||0)});
  function refreshVisibleReceipt(){
    if(!document.hidden && !root.closest('[hidden]') && currentNativeView==='orders' && activeAccess()) fetchReceipt(false);
  }
  setInterval(function(){if(session){renderSession();refreshVisibleReceipt();if(!el('ordersView').hidden)renderOrders()}},15000);
  window.addEventListener('focus',refreshVisibleReceipt);
  document.addEventListener('visibilitychange',refreshVisibleReceipt);
  function connectWithTable(code,memberLabel,expectedVisitId){code=String(code||'').trim();memberLabel=String(memberLabel||'').trim();expectedVisitId=String(expectedVisitId||'').trim();if(!session||!operationOpen||!/^\d{6}$/.test(code)||!memberLabel)return Promise.resolve(false);var requestId=++connectSequence;if(activeAccess()&&String(access.memberLabel||'')===memberLabel&&(!expectedVisitId||String(access.visitId||'')===expectedVisitId)){linkedCode=code;linkedMember=memberLabel;linkedVisitId=access.visitId||expectedVisitId;return Promise.resolve(true)}el('linkStatus').textContent='正在確認本桌角色…';return linkTicket({shareCode:code}).then(function(res){if(requestId!==connectSequence)throw new Error('stale-connect');var d=res.data||{},members=Array.isArray(d.members)?d.members:[],chosen=members.find(function(m){return String(m)===memberLabel})||members.find(function(m){return String(m).split('｜')[0]===memberLabel.split('｜')[0]});if(!d.challenge||!chosen)throw new Error('missing-member');return linkTicket({challenge:d.challenge,memberLabel:chosen})}).then(function(res){if(requestId!==connectSequence)return false;var d=res.data||{};if(d.access)access=d.access;if(expectedVisitId&&String(access&&access.visitId||'')!==expectedVisitId)throw new Error('visit-mismatch');linkedCode=code;linkedMember=access&&access.memberLabel||memberLabel;linkedVisitId=access&&access.visitId||expectedVisitId;identitySwitching=false;accessGateDismissed=true;renderAccess();renderCart();return true}).catch(function(err){if(requestId!==connectSequence||String(err&&err.message)==='stale-connect')return false;el('linkStatus').textContent=String(err&&err.message)==='visit-mismatch'?'目前連結的號碼牌不一致，請重新整理後再試。':friendlyError(err,'暫時無法確認本桌角色，請稍後再試。');return false})}
  window.LephemerePhotoNative={connect:connectWithTable,disconnect:function(){connectSequence++;access=null;receipt=null;cart={};linkedCode='';linkedMember='';linkedVisitId='';renderAccess();renderCart()},setPurchaseEnabled:function(value){purchaseEnabled=!!value;root.dataset.purchaseEnabled=purchaseEnabled?'true':'false';renderSession();renderCart()},refresh:function(){if(activeAccess())fetchReceipt(true)},showOrders:function(){show('orders')}};window.dispatchEvent(new CustomEvent('lephemere-photo-native-ready'));
  show('shop');
})();

