/* The index and the full reader share a single bound volume.
   Compressed imprints load when the index opens, then one or two full plates on demand. */
(()=>{
'use strict';
const by=n=>document.getElementById(n),all=(s,x=document)=>Array.from(x.querySelectorAll(s));
const clamp=(t,a=0,b=1)=>Math.max(a,Math.min(t,b)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t);
const two=v=>String(v).padStart(2,'0'),arr=()=>[0,0,0,0,0,0,0,0];
const fresh=p=>arr().map((_,i)=>clamp(Math.floor(p/2)-i));
const active=(e,y)=>e.setAttribute('aria-pressed',String(y));
const heading=['Cover','Ground','Assembly','Interior','Material','Light','Cinema','Notes','Cover'];
const target=['bissen','strata','making','atlas','window','day','cinema','notes','bissen'];
const topics=['Back to Bissen','Explore the slope','Build the house','Open the rooms','Look at the window','Follow the sun','Enter the cinema','Study notes','Back to Bissen'];
const catalogue=[],large=new Map(),resolvers=new Map();
function readFrame(data){
 const img=new Image();
 return new Promise((ok,fail)=>{
  img.onload=()=>ok(img);img.onerror=()=>fail(Error('Page image'));img.src=data
 })
}
window.BissenPaper={
 leaves(items){
  Promise.all(items.map(item=>readFrame(item.web))).then(images=>{
   for(let i=0;i<items.length;i++){
    if(images[i].naturalWidth!==640)throw Error('Small imprint size');
    catalogue.push({...items[i],image:images[i]})
   }
   resolvers.get(0)?.resolve()
  }).catch(err=>resolvers.get(0)?.reject(err))
 },
 large(n,data){
  if(!resolvers.has(n))return;
  readFrame(data).then(img=>{
   if(img.naturalWidth!==1600)throw Error('Large imprint size');
   large.set(n,img);resolvers.get(n).resolve(img)
  }).catch(err=>resolvers.get(n)?.reject(err))
 }
};
function request(n){
 if(!n&&catalogue.length)return Promise.resolve();
 if(n&&large.has(n))return Promise.resolve(large.get(n));
 if(resolvers.has(n))return resolvers.get(n).task;
 const r={};
 r.task=new Promise((resolve,reject)=>{r.resolve=resolve;r.reject=reject});
 resolvers.set(n,r);
 const script=document.createElement('script');
 script.onerror=()=>r.reject(Error('Unable to load imprint '+n));
 script.onload=()=>script.remove();
 script.src=n?catalogue[n-1].source:'./Gallery/Website/media/library.js';
 document.head.appendChild(script);
 r.task.then(()=>resolvers.delete(n),()=>resolvers.delete(n));
 return r.task
}
window.BissenLibrary=({menu,jump,modal,changeStage,reduced})=>{
 const wrap=by('bookWrap'),canvas=by('bookStage'),desk=by('readImprint'),reader=by('reader'),stage=by('binding');
 const prev=by('leafBack'),next=by('leafNext'),status=by('pageStatus'),topic=by('paperTopic'),visit=by('paperVisit');
 const flat=all('#flatPaper img'),rows=all('#menu [data-spread]'),ticks=[];
 let open=false,single=false,visible=false,waiting=false,ready=false,loading=null;
 let renderer=null,unavailable=false,scheduled=0,painted=0,running=null,turn=fresh(1),place=.495;
 let page=1,spot=1,drag=null,anchor=null,last=null,expanded=-1;
 let tilt=[0,0],shift=[0,0],lastWheel=-Infinity,speed=0,quiet=0;
 let zoom=1,pan=[0,0],magnify=1,panFrom=null,panTarget=[0,0];
 const lens=by('paperLens'),doubles=new Map();
 function stopLens(){
  panFrom=null;doubles.clear();zoom=1;magnify=1;pan=[0,0];panTarget=[0,0];
  active(lens,false);lens.setAttribute('aria-label','Zoom into the page');lens.querySelector('span').textContent='Zoom';
  stage.classList.remove('enlarged');by('flatPaper').style.transform=''
 }
 function limit(z,a,b){
  const w=wrap.clientWidth,h=wrap.clientHeight;
  const unit=Math.min(w/(single?1.11:2.16),h/(single?1.402:1.418));
  const ax=Math.max(0,unit*z*(single||page===16||page===1?.519:1.022)-w*.452),ay=Math.max(0,unit*z*.647-h*.452);
  return [clamp(a,-ax,ax),clamp(b,-ay,ay)]
 }
 function lensTo(z,immediate=false,p=pan){
  if(!open)return;
  magnify=clamp(z,1,3.8);
  const on=magnify>1.003;
  active(lens,on);lens.setAttribute('aria-label',on?'Fit the page':'Zoom into the page');
  lens.querySelector('span').textContent=on?'Fit page':'Zoom';
  stage.classList.toggle('enlarged',on);
  panTarget=on?limit(magnify,p[0],p[1]):[0,0];
  if(immediate||reduced()){zoom=magnify;pan=panTarget.slice()}
  draw()
 }
 function toggleLens(){
  if(magnify>1.003){lensTo(1);return}
  const up=single?2.16:2.03;
  const aim=page>1&&page<16&&!single?(page%2?-1:1)*wrap.clientWidth*.29:0;
  lensTo(up,false,[aim,wrap.clientHeight*.187])
 }
 lens.onclick=toggleLens;
 reader.addEventListener('cancel',e=>{if(magnify>1){e.preventDefault();lensTo(1)}});
 const draw=()=>{if(!scheduled&&visible)scheduled=requestAnimationFrame(render)};
 const facing=p=>single||p===1||p===16?[p]:[2*Math.floor(p/2),2*Math.floor(p/2)+1];
 const at=p=>single?(p%2?.498:-.498):p===1?.495:p===16?-.495:0;
 const including=p=>facing(p).map(two).join(' – ');
 const chapter=p=>Math.floor(p/2);
 const fullBook=()=>open&&ready&&facing(page).every(v=>large.has(v));
 function labels(){
  const pages=facing(page),p=chapter(page);
  wrap.classList.toggle('single',pages.length===1);
  status.textContent=including(page)+'  /  16';
  prev.disabled=page<=1;next.disabled=page>=16;
  for(let i=0;i<16;i++){
   active(ticks[i],pages.includes(i+1));
   ticks[i].tabIndex=(i===page-1)?0:-1
  }
  topic.textContent=topics[p];visit.dataset.jump=target[p];
  by('pageNums').textContent=including(page);
  if(ready)by('paperWords').textContent=pages.map(n=>catalogue[n-1].alt).join(' ');
  rows.forEach((v,i)=>v.classList.toggle('pointed',spot===i+1));
  wrap.dataset.page=pages.join(',');wrap.dataset.title=heading[p];
  wrap.dataset.large=String(fullBook());
  if(!open)desk.setAttribute('aria-label','Open the folio at '+heading[p]+', pages '+including(page));
 }
 for(let i=1;i<=16;i++){
  const b=document.createElement('button');b.title=two(i)+'   /   '+heading[chapter(i)];
  b.setAttribute('aria-label','Page '+i+', '+heading[chapter(i)]);
  b.onclick=()=>go(i);by('paperTicks').appendChild(b);ticks.push(b)
 }
 function tint(error){
  if(error)wrap.dataset.problem=String(error.message||error).slice(0,250);
  unavailable=true;renderer=null;wrap.dataset.paper='still';draw()
 }
 function methods(){
  if(!ready||!visible||reduced()||unavailable||renderer||!wrap.clientWidth)return;
  try{
   renderer=window.VellumGL(canvas);
   if(!renderer){unavailable=true;return}
   catalogue.forEach((p,i)=>renderer.put(i+1,p.image))
  }catch(e){tint(e)}
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();tint()});
 canvas.addEventListener('webglcontextrestored',()=>{unavailable=false;methods();draw()});
 function onLarge(){
  if(!ready||!open)return;
  const pages=facing(page);
  for(const n of pages)request(n).then(()=>{
   if(!open||!facing(page).includes(n))return;
   labels();draw()
  }).catch(e=>{wrap.dataset.enlargement=e.message});
  for(const k of large.keys())if(large.size>4&&!pages.includes(k))large.delete(k)
 }
 function populate(onArrival){
  methods();labels();onLarge();
  if(onArrival&&!open&&renderer&&!reduced()){
   turn=fresh(1);place=at(1);
   animate(page,470)
  }
  draw()
 }
 function prepare(arrival){
  if(ready){populate(arrival);return}
  if(loading)return;
  loading=request(0).then(()=>{
   ready=true;loading=null;if(visible)populate(arrival)
  }).catch(e=>{loading=null;wrap.dataset.problem=e.message;wrap.dataset.paper='fail'})
 }
 function state(now){
  if(!running)return;
  const {start,duration,lag,indices,initial,offset,dest,final}=running;
  const total=duration+lag*Math.max(0,indices.length-1);
  const overall=clamp((now-start)/total);
  if(overall>=1||reduced()){
   turn=dest;place=final;running=null;return
  }
  place=mix(offset,final,ease(overall));
  for(let i=0;i<indices.length;i++){
   const k=indices[i],t=ease(clamp((now-start-i*lag)/duration));
   turn[k]=mix(initial[k],dest[k],t)
  }
 }
 function animate(p,ms=0){
  const dest=fresh(p),final=at(p),start=performance.now();
  state(start);
  const indices=turn.map((v,k)=>Math.abs(dest[k]-v)>.0001?k:-1).filter(k=>k!==-1);
  if(dest.reduce((s,n)=>s+n,0)<turn.reduce((s,n)=>s+n,0))indices.reverse();
  const length=indices.length;
  if(!renderer||reduced()||(!length&&Math.abs(place-final)<.0001)){
   running=null;turn=dest;place=final;draw();return
  }
  const lag=length>1?Math.min(126,398/(length-1)):0;
  const duration=ms||(length>0?(open?633:548):432);
  running={start,duration,indices,lag,initial:turn.slice(),dest,final,offset:place};draw()
 }
 function go(p,quick=false){
  stopLens();page=clamp(p,1,16);if(!open)spot=chapter(page);
  labels();onLarge();
  if(quick){running=null;turn=fresh(page);place=at(page);draw();return}
  animate(page)
 }
 function advance(p,dir){
  if(single)return clamp(p+dir,1,16);
  return clamp((chapter(p)+dir)*2,1,16)
 }
 function step(dir){
  const j=advance(page,dir);if(j===page)return;
  go(j);if(ticks.includes(document.activeElement))ticks[j-1].focus({preventScroll:true})
 }
 function images(){
  const pp=facing(page);
  for(let i=0;i<2;i++){
   flat[i].hidden=!pp[i];if(!pp[i])continue;
   const val=pp[i],im=open&&large.get(val)||catalogue[val-1].image;
   if(flat[i].getAttribute('src')!==im.src)flat[i].src=im.src
  }
 }
 function render(now){
  scheduled=0;
  if(!visible||!ready||!wrap.clientWidth)return;
  const dt=clamp((now-quiet)/1000,.003,.051);quiet=now;
  state(now);
  let move=false;
  for(let i=0;i<2;i++){
   const to=reduced()||open?0:shift[i];
   const diff=to-tilt[i];
   tilt[i]+=Math.abs(diff)<.003?diff:diff*(1-Math.exp(-11*dt));
   if(Math.abs(diff)>=.003&&!open)move=true
  }
  if(open){
   const t=1-Math.exp(-15*dt);
   if(Math.abs(magnify-zoom)>.002||Math.hypot(pan[0]-panTarget[0],pan[1]-panTarget[1])>.35){
    zoom=mix(zoom,magnify,t);pan=pan.map((p,i)=>mix(p,panTarget[i],t));move=true
   }else{zoom=magnify;pan=panTarget.slice()}
  }
  wrap.dataset.zoom=zoom.toFixed(3);
  const still=reduced()||!renderer;
  wrap.dataset.paper=still?'still':'turn';
  wrap.dataset.moving=String(!!(running||drag?.moving));
  wrap.dataset.large=String(fullBook());
  if(still){
   images();
   by('flatPaper').style.transform=zoom>1?'translate('+pan[0]+'px,'+pan[1]+'px) scale('+zoom+')':'';
   if(move)draw();return
  }
  try{
   const pages=facing(page);
   for(const k of pages)if(open&&large.has(k))renderer.put(k,large.get(k),true);
   if(!running&&!drag)renderer.trim(open?pages:[]);
   const proof=renderer.paint({turn,place,open,single,tilt,zoom,pan,dimensions:[wrap.clientWidth,wrap.clientHeight],pages});
   if(proof){
    last=proof;proof.number=++painted;proof.single=single;
    if(!running&&!drag&&!move)proof.code=renderer.error();
    wrap.dataset.render=JSON.stringify(proof)
   }
  }catch(e){tint(e)}
  if(running||move)draw()
 }
 function format(){
  single=open&&(stage.clientWidth/stage.clientHeight<1.17||stage.clientWidth<670);
  stage.classList.toggle('one-page',single);
  wrap.classList.toggle('single',single||page===1||page===16)
 }
 function adjust(){
  if(!visible)return;
  format();methods();running=null;drag=null;go(page,true)
 }
 window.addEventListener('resize',adjust,{passive:true});
 const guard=new ResizeObserver(()=>{if(visible){methods();draw()}});
 guard.observe(wrap);
 function index(){
  if(menu.open||reader.open)return;
  const id=parseInt(by('mastChapter').textContent.trim(),10)||1;
  spot=clamp(id,1,6);page=2*spot;visible=true;open=false;
  modal(menu);format();
  turn=fresh(page);place=at(page);shift=[0,0];tilt=[0,0];
  prepare(true)
 }
 function read(p,source){
  if(reader.open)return;
  visible=true;open=true;anchor=source;running=null;
  stage.appendChild(wrap);
  if(menu.open)reader.showModal();else modal(reader);
  stage.focus({preventScroll:true});page=p;
  format();methods();go(p,true);prepare(false)
 }
 function detach(){
  visible=false;shift=[0,0];tilt=[0,0];running=null;drag=null;
  renderer?.trim([]);large.clear();cancelAnimationFrame(scheduled);scheduled=0
 }
 reader.addEventListener('close',()=>{
  stopLens();stage.classList.remove('dragging');drag=null;open=false;
  desk.appendChild(wrap);renderer?.trim([]);large.clear();
  if(menu.open){
   const initial=clamp(chapter(page),1,6);
   page=2*initial;spot=initial;format();go(page,true);
   if(anchor?.isConnected)anchor.focus({preventScroll:true})
  }else detach();
  anchor=null;
 });
 menu.addEventListener('close',()=>{if(!reader.open)detach()});
 desk.onclick=()=>read(spot*2,desk);
 by('folioCall').onclick=()=>read(spot*2,by('folioCall'));
 by('wholeBook').onclick=()=>read(1,by('wholeBook'));
 prev.onclick=()=>step(-1);next.onclick=()=>step(1);
 for(const row of rows){
  const select=()=>{
   if(!visible||open||+row.dataset.spread===spot)return;
   spot=+row.dataset.spread;go(2*spot)
  };
  row.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')select()});
  row.addEventListener('focusin',select)
 }
 menu.querySelector('[data-roof]').addEventListener('click',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
  e.preventDefault();jump(by('making'),'#making');changeStage(4)
 });
 menu.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch'||open||!visible||reduced())return;
  shift=[clamp(2*e.clientX/innerWidth-1,-1,1),clamp(2*e.clientY/innerHeight-1,-1,1)];
  draw()
 },{passive:true});
 visit.onclick=()=>{
  const key=visit.dataset.jump;
  reader.close();if(menu.open)menu.close();
  if(key==='notes')by('notesToggle').click();
  else jump(by(key),'#'+key)
 };
 reader.addEventListener('keydown',e=>{
  if(!open||e.altKey||e.metaKey||e.ctrlKey)return;
  if(e.key==='z'||e.key==='Z'){e.preventDefault();toggleLens();return}
  if(e.key==='+'||e.key==='='||e.key==='-'){e.preventDefault();lensTo(magnify*(e.key==='-'?.77:1.3));return}
  if(magnify>1&&e.key.startsWith('Arrow')){
   e.preventDefault();lensTo(magnify,false,[panTarget[0]+(e.key==='ArrowRight'?-76:e.key==='ArrowLeft'?76:0),panTarget[1]+(e.key==='ArrowUp'?76:e.key==='ArrowDown'?-76:0)]);return
  }
  if(e.key==='Home')go(1);
  else if(e.key==='End')go(16);
  else if(['ArrowRight','ArrowDown','PageDown'].includes(e.key))step(1);
  else if(['ArrowLeft','ArrowUp','PageUp'].includes(e.key))step(-1);
  else if(e.code==='Space'&&e.target===stage)step(e.shiftKey?-1:1);
  else return;
  if(ticks.includes(document.activeElement))ticks[page-1].focus({preventScroll:true});
  e.preventDefault()
 });
 stage.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  stage.setPointerCapture(e.pointerId);
  doubles.set(e.pointerId,[e.clientX,e.clientY]);
  if(doubles.size>2)return;
  if(doubles.size===2||magnify>1.003){
   drag=null;running=null;place=at(page);turn=fresh(page);
   const [[a,b],[x,y]=[a,b]]=[...doubles.values()];
   panFrom={length:Math.max(1,Math.hypot(a-x,b-y)),x:(a+x)*.5,y:(b+y)*.5,z:zoom,offset:pan.slice()};
   stage.classList.add('dragging');draw();return
  }
  if(drag||!e.isPrimary)return;
  const q=stage.getBoundingClientRect();
  running=null;place=at(page);turn=fresh(page);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,side:e.clientX<q.x+q.width/2?-1:1,from:page,amount:0,moving:false,time:performance.now()};
  stage.classList.add('dragging')
 });
 stage.addEventListener('pointermove',e=>{
  if(panFrom&&doubles.has(e.pointerId)){
   doubles.set(e.pointerId,[e.clientX,e.clientY]);
   const [[a,b],[x,y]=[a,b]]=[...doubles.values()],p=panFrom;
   const q=doubles.size>1?clamp(p.z*Math.hypot(a-x,b-y)/p.length,1,3.8):p.z;
   const r=wrap.getBoundingClientRect(),rx=p.x-r.x-r.width/2,ry=p.y-r.y-r.height/2;
   lensTo(q,true,[(a+x)*.5-p.x+rx+(p.offset[0]-rx)*q/p.z,(b+y)*.5-p.y+ry+(p.offset[1]-ry)*q/p.z]);return
  }
  if(!drag||drag.id!==e.pointerId)return;
  const dx=drag.x-e.clientX,dy=drag.y-e.clientY;
  if(!drag.moving&&Math.hypot(dx,dy)<6)return;
  drag.moving=true;
  const towards=advance(drag.from,dx>0?1:-1);
  const width=last?.unit||wrap.clientWidth/(single?1:2);
  const u=clamp(Math.abs(dx)/(width*(single?.96:1.55)));
  drag.amount=u;drag.dest=towards;
  if(!renderer||reduced())return;
  const a=fresh(drag.from),b=fresh(towards);
  turn=a.map((t,i)=>mix(t,b[i],u));
  place=mix(at(drag.from),at(towards),ease(u));draw()
 });
 function drop(e){
  doubles.delete(e.pointerId);
  if(panFrom){
   if(doubles.size===1){
    const [[a,b]]=[...doubles.values()];panFrom={length:1,x:a,y:b,z:zoom,offset:pan.slice()};return
   }
   panFrom=null;stage.classList.remove('dragging');
   if(magnify<1.08)lensTo(1);return
  }
  if(!drag||drag.id!==e.pointerId)return;
  const x=drag;drag=null;
  stage.classList.remove('dragging');
  const distance=Math.abs(x.x-e.clientX),elapsed=Math.max(1,performance.now()-x.time);
  if(e.type==='pointercancel'){go(x.from);return}
  if(!x.moving||distance<7){
   if(Math.abs(e.clientY-x.y)>20){go(x.from);return}
   let pick=null;
   if(!single&&chapter(page)===7&&x.side===1||single&&page===15){
    const q=wrap.getBoundingClientRect();
    const span=last?.unit||Math.min(q.width/(single?1.1:2.16),q.height/1.419);
    const v=(e.clientY-q.y-q.height/2)*544/span+340;
    if(v>=180&&v<600)pick=2+2*Math.floor((v-180)/60)
   }
   go(pick||advance(x.from,x.from===1?1:x.from===16?-1:x.side));return
  }
  const finish=x.amount>.19||(distance>30&&distance/elapsed>.32);
  go(finish?x.dest:x.from)
 }
 stage.addEventListener('pointerup',drop);stage.addEventListener('pointercancel',drop);
 stage.addEventListener('wheel',e=>{
  if(!reader.open)return;
  e.preventDefault();
  if(e.ctrlKey){lensTo(magnify*Math.exp(-e.deltaY*.012),true);return}
  if(magnify>1){lensTo(magnify,true,[pan[0]-e.deltaX,pan[1]-e.deltaY]);return}
  const now=performance.now(),amount=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode===1?20:1);
  const elapsed=now-lastWheel;lastWheel=now;
  if(elapsed>144)speed=0;
  if(Number.isNaN(speed))return;
  speed+=amount;
  if(Math.abs(speed)>32){step(speed>0?1:-1);speed=NaN}
 },{passive:false});
 function location(){
  const m=window.location.hash.match(/^#folio(?:-(\d{1,2}))?$/);
  if(m)read(clamp(Number(m[1])||1,1,16),null)
 }
 window.addEventListener('hashchange',location);
 return {index,adjust,location}
};
})();
