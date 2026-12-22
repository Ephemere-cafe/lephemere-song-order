(()=>{
'use strict';
function setup(){
const $=s=>document.querySelector(s),flow=$('#orderFlow'),cover=$('.regular-menu-cover'),summary=$('.order-summary'),list=$('#cartList'),heading=$('.order-heading h2'),clock=$('#wrap .clock');
if(!flow||!cover||!summary||!list||!heading||!clock||$('#menuTheme'))return;
const button=(id,text)=>{let el=document.createElement('button');el.type='button';el.id=id;el.textContent=text;return el};
const theme=button('menuTheme','夜間菜單'),jump=button('menuJump','查看點單'),back=button('menuBack','↑  回到菜單');
flow.prepend(cover);
const garden=cover.cloneNode(true);
garden.setAttribute('aria-hidden','true');
garden.removeAttribute('id');
garden.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
document.querySelector('#wrap>.header')?.after(garden);
clock.append(theme);flow.append(jump);summary.prepend(back);
const low=document.createElement('p');low.className='minimum229';low.textContent='每位餐飲低消 30,000 Gil。';heading.after(low);
const staff=document.createElement('div');staff.id='staff229';$('#orderDataPanel h3').after(staff);
const assignee=$('#visitAssignee');
function updateStaff(){
 const name=assignee?.textContent.replace(/^今晚女僕[｜|]/,'').trim();
 staff.hidden=!name||!$('#menuBrowseNotice').hidden;staff.replaceChildren();
 if(staff.hidden)return;
 const cast={'夏沐':'xiamu','彌亞璃卡':'miarica','玥紅雪':'yuehongxue','Naipa':'naipa','小顏':'xiaoyan','蒼':'cang','璐可':'ruko','草莓':'strawberry','諾依':'noi','馬鈴薯':'potato','魔可娜':'mokona'};
 if(Object.hasOwn(cast,name)){let img=new Image();img.alt='';img.onerror=()=>img.remove();img.src='photo/assets/chibi-cast/'+cast[name]+'.png';staff.append(img)}
 staff.append('今晚由'+name+'接待您');
}
if(assignee)new MutationObserver(updateStaff).observe(assignee,{childList:true,subtree:true,characterData:true});
new MutationObserver(updateStaff).observe($('#menuBrowseNotice'),{attributes:true,attributeFilter:['hidden']});updateStaff();
let night=true;
try{night=localStorage.getItem('cafe-order-theme')!=='paper'}catch{}
function paint(){document.documentElement.classList.remove('cafe-night-start');
 document.body.classList.toggle('menu-night',night);
 theme.textContent=night?'切換淺色':'切換深色';theme.setAttribute('aria-label','切換至'+theme.textContent);
 heading.textContent=night?'今晚的菜單':'今晚，想吃點什麼？';
}
paint();theme.onclick=()=>{night=!night;paint();try{localStorage.setItem('cafe-order-theme',night?'night':'paper')}catch{}};
jump.setAttribute('aria-controls','orderDataPanel orderSubmitPanel');
jump.onclick=()=>{summary.scrollIntoView({block:'start'});back.focus({preventScroll:true})};
back.onclick=()=>{flow.scrollIntoView({block:'start'});$('#orderTab').focus({preventScroll:true})};
function update(){
 const total=list.querySelector('.cart-total');
 jump.textContent=total?'查看點單　'+total.firstElementChild.textContent.replace('總計','')+'　　'+total.lastElementChild.textContent+'　↓':'';
 jump.hidden=!total;
}
new MutationObserver(update).observe(list,{childList:true,subtree:true,characterData:true});update();
new IntersectionObserver(entries=>{jump.classList.toggle('at-cart',entries[0].isIntersecting)}).observe(summary);
document.body.classList.add('menu229');
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup);else setup();
})();
(()=>{
 const bar=document.getElementById('categoryNav'),menu=document.getElementById('menuList');
 if(!bar||!menu)return;
 const en={'前菜':'Appetizers','湯品':'Soups','主菜':'Main courses','飲品':'Drinks','甜點':'Desserts','套餐':'Sets'};
 function refresh(){
  for(const el of document.querySelectorAll('#categoryNav .category-link,#menuList .cat-title')){
   const label=el.textContent.trim(),part=label.match(/^[A-Za-z ]+\s+(前菜|湯品|主菜|飲品|甜點|套餐)$/);
   if(!part)continue;
   el.textContent=part[1];
   if(el.classList.contains('cat-title')){const small=document.createElement('small');small.textContent=en[part[1]];el.append(small)}
  }
 }
 const obs=new MutationObserver(refresh);obs.observe(bar,{childList:true});obs.observe(menu,{childList:true});refresh();
})();
