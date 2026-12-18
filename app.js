'use strict';
const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)];
const header=$('header'), burger=$('#burger'), nav=$$('nav a');
function menu(open){
 header.classList.toggle('open',open);
 burger.setAttribute('aria-expanded',open);
 burger.setAttribute('aria-label',open?'Menü schließen':'Menü öffnen');
}
burger.onclick=()=>menu(!header.classList.contains('open'));
document.addEventListener('click', e=>{if(!burger.contains(e.target))menu(false)});
header.addEventListener('focusout',e=>{if(!header.contains(e.relatedTarget))menu(false)});
const steps=$('.steps'), milestones=$$('.steps div');
function updateNav(){
 if(steps){
 const track=steps.getBoundingClientRect();
 const progress=Math.max(0,Math.min(innerHeight*.58-track.top,track.height));
 steps.style.setProperty('--progress',progress+'px');
 milestones.forEach(m=>m.classList.toggle('reached',m.getBoundingClientRect().top+16<=innerHeight*.58));
 }
 header.classList.toggle('scrolled',scrollY>45);
 const here=nav.filter(a=>a.hash&&document.getElementById(a.hash.slice(1))?.getBoundingClientRect().top<=innerHeight*.32).pop();
 nav.forEach(a=>a.classList.toggle('active',a===here));
}
updateNav();addEventListener('scroll',updateNav,{passive:true});
addEventListener('resize',()=>{if(innerWidth>920)menu(false);updateNav()});
if('IntersectionObserver' in window){
 const watch=new IntersectionObserver(items=>items.forEach(item=>{
 if(item.isIntersecting){item.target.classList.add('go');watch.unobserve(item.target)}
 }),{rootMargin:'0px 0px -24px'});
 $$('.reveal').forEach(el=>watch.observe(el));
}
const controls=$('.slides'),frames=$$('.hero .frame');
if(controls && frames.length>1){
 const [current,total]=$$('.slide-count span');
 const status=$('.slide-status');
 const number=n=>String(n).padStart(2,'0');
 let active=0;
 function slide(index){
  active=(index+frames.length)%frames.length;
  frames.forEach((frame,i)=>{
   frame.classList.toggle('current',i===active);
   frame.setAttribute('aria-hidden',i!==active);
  });
  current.textContent=number(active+1);
  status.textContent='Bild '+(active+1)+' von '+frames.length+' – '+frames[active].querySelector('img').alt;
 }
 total.textContent=number(frames.length);
 $('.slide-back').onclick=()=>slide(active-1);
 $('.slide-forward').onclick=()=>slide(active+1);
 controls.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   e.preventDefault();
   slide(active+(e.key==='ArrowRight'?1:-1));
  }
 });
 swipe($('.hero'),d=>slide(active+d));
 controls.hidden=false;
}
function swipe(el,cb){
 let x,y;
 el.addEventListener('touchstart',ev=>{x=null;if(ev.touches.length===1&&!ev.target.closest('input,button,video,a')){x=ev.touches[0].clientX;y=ev.touches[0].clientY}},{passive:true});
 el.addEventListener('touchcancel',()=>{x=null},{passive:true});
 el.addEventListener('touchend',ev=>{if(x==null)return;const d=x-ev.changedTouches[0].clientX;if(Math.abs(d)>55&&Math.abs(d)>Math.abs(y-ev.changedTouches[0].clientY)*1.6)cb(Math.sign(d));x=null},{passive:true});
}
const sound=$('#sound'),play=$('#play'),seek=$('#seek'),bars=$$('.wave i');
if(sound){
const listen=$('.listen');
if(listen)listen.onclick=()=>play.click();
function audioState(){
 const on=!sound.paused;
 $('.player').classList.toggle('playing',on);
 play.setAttribute('aria-label',on?'Stimmprobe pausieren':'Stimmprobe anhören');
 if(listen){
  listen.classList.toggle('is-on',on);
  listen.querySelector('span:nth-child(2)').textContent=on?'Stimmprobe pausieren':'Stimmprobe anhören';
  listen.setAttribute('aria-label',on?'Stimmprobe hier pausieren':'Stimmprobe hier anhören');
 }
 $('.player-name').textContent=on?'Pause':'Stimmprobe';
}
function tick(){
 const duration=sound.duration||43.39;
 seek.max=duration;seek.value=sound.currentTime;
 seek.setAttribute('aria-valuetext',Math.round(sound.currentTime)+' Sekunden');
 bars.forEach((el,i)=>el.classList.toggle('played',i/bars.length<sound.currentTime/duration));
 $('.player time').textContent='0:'+String(Math.round(duration-sound.currentTime)).padStart(2,'0');
 if(listen)listen.querySelector('time').textContent=$('.player time').textContent;
}
play.onclick=async()=>{if(sound.paused){try{await sound.play()}catch{$('.player-name').textContent='Erneut versuchen'}}else sound.pause()};
sound.onplay=sound.onpause=audioState;sound.ontimeupdate=tick;
sound.onended=()=>{sound.currentTime=0;tick()};
seek.oninput=()=>{sound.currentTime=+seek.value;tick()};
}
const topics=$$('.occasions details'),scenes=$$('.scenes img');
topics.forEach((d,i)=>d.addEventListener('toggle',()=>{
 if(!d.open)return;
 topics.forEach((o,j)=>{if(o!==d)o.open=false;scenes[j].classList.toggle('current',i===j);scenes[j].setAttribute('aria-hidden',i!==j)});
 requestAnimationFrame(()=>{if(d.open && d.contains(document.activeElement) && d.getBoundingClientRect().top < 68)d.scrollIntoView({block:'start'})});
}));
$$('[data-event]').forEach(a=>a.onclick=()=>{$('select').value=a.dataset.event});
const allPhotos=$$('[data-photo]'),box=$('#media'),canvas=$('.canvas');
let photos=allPhotos,photoIndex=0;
const filterButtons=$$('[data-filter]'),pager=$('.pager');
if(pager){
 let page=0;
 const prev=$('.page-prev'),next=$('.page-next');
 const size=8;
 function showPage(focus=false){
  const from=page*size,to=Math.min(photos.length,from+size);
  const showing=photos.slice(from,to);
  for(const item of allPhotos)item.hidden=!showing.includes(item);
  prev.disabled=page===0;
  next.disabled=to>=photos.length;
  pager.querySelector('span').textContent=(from+1)+' – '+to+' von '+photos.length+' Fotos';
  if(focus){
   showing[0]?.focus({preventScroll:true});
   $('.shelf').scrollIntoView({block:'start'});
  }
 }
 for(const b of filterButtons)b.onclick=()=>{
  for(const btn of filterButtons)btn.setAttribute('aria-pressed',btn===b);
  photos=allPhotos.filter(item=>b.dataset.filter==='all'||item.dataset.kind===b.dataset.filter);
  page=0;showPage();
 };
 prev.onclick=()=>{page--;showPage(true)};
 next.onclick=()=>{page++;showPage(true)};
 showPage();
}
function photo(i){
 photoIndex=(i+photos.length)%photos.length;
 const next=photos[photoIndex].querySelector('img').cloneNode();
 if(next.srcset)next.sizes='(max-width: 700px) 96vw, 86vw';
 next.hidden=false;next.loading='eager';
 canvas.replaceChildren(next);
}
if(box){
allPhotos.forEach(btn=>btn.onclick=()=>{box.classList.remove('movie');box.showModal();photo(photos.indexOf(btn))});
$('.next').onclick=()=>photo(photoIndex+1);$('.prev').onclick=()=>photo(photoIndex-1);
swipe(box,d=>{if(!box.classList.contains('movie'))photo(photoIndex+d)});
$$('[data-film]').forEach(btn=>btn.onclick=()=>{
 sound?.pause();
 const video=document.createElement('video');video.playsInline=true;video.controls=true;
 video.src=btn.dataset.url;
 video.onerror=()=>{if(box.open&&video.hasAttribute('src')){const msg=document.createElement('p');msg.textContent='Dieses Video kann hier nicht abgespielt werden. Bitte öffnet die Seite in einem aktuellen Browser.';msg.style.cssText='max-width:32ch;color:white';canvas.replaceChildren(msg)}};
 video.setAttribute('aria-label',btn.textContent.trim());
 box.classList.add('movie');canvas.replaceChildren(video);box.showModal();video.play().catch(()=>{});
});
box.onclose=()=>{const v=box.querySelector('video');if(v){v.pause();v.removeAttribute('src');v.load()}canvas.replaceChildren()};
}
$$('dialog').forEach(d=>{
 d.querySelector('.close').onclick=()=>d.close();
 d.onclick=e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}};
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&header.classList.contains('open')){menu(false);burger.focus()}
 if(box?.open&&!box.classList.contains('movie')){
 if(e.key==='ArrowRight')photo(photoIndex+1);
 if(e.key==='ArrowLeft')photo(photoIndex-1);
 }
});
const form=$('form');
if(form){
function draft(){
 const data=new FormData(form),value=k=>String(data.get(k)).trim();
 return {subject:value('event')?'Anfrage – '+value('event'):'Anfrage an Britta',body:['Hallo Britta,','',...(value('event')?['Anlass: '+value('event')]:[]),'Name: '+value('person'),'E-Mail: '+value('email'),'',value('message'),'','Viele Grüße',value('person')].join('\r\n')};
}
form.onsubmit=e=>{
 e.preventDefault();
 const {subject,body}=draft();
 $('.fallback').hidden=false;
 location.href='mailto:info@britta-rethfeldt.de?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
};
$('#copy').onclick=async()=>{
 const status=$('.fallback span');
 try{await navigator.clipboard.writeText(draft().body);status.textContent='Kopiert.'}
 catch{const t=document.createElement('textarea');t.value=draft().body;t.readOnly=true;status.replaceChildren(t);t.select()}
};
}
