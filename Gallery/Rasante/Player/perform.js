/* Discrete photographs on a 125 BPM clock. Scroll, keyboard, touch and the score share one position. */
(()=>{
'use strict';
const by=n=>document.getElementById(n),root=document.documentElement;
const a=by('audio'),movie=by('movie'),v=by('film'),watch=by('watch'),prop=by('prop'),screen=by('surface');
const needle=by('needle'),trace=by('trace'),label=by('caption'),clock=by('readout'),field=by('shown');
const prev=by('left'),next=by('right'),listen=by('listen'),snap=by('still');
const mode=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(pointer: fine)');
const map=window.PressBook,total=map.beats,period=60/map.tempo;
const {floor,round,abs,min,max,sin,PI}=Math;
const clip=(x,l=0,h=1)=>max(l,min(h,x)),safe=x=>clip(x,-1,total-1);
const smooth=(x,a,b)=>{let r=clip((x-a)/(b-a));return r*r*(3.-2*r)};
const txt=(d,t)=>{if(d.textContent!==String(t))d.textContent=String(t)};
const padded=(n)=>String(n).padStart(2,'0');
const tc=(t)=>padded(floor(t/60))+':'+padded(floor(t)%60)+'.'+padded(floor(t*100+.00001)%100);
const packet=new Map();
let deck=null,mounted=false,requests=0,stamp=0,previous=0;
let width=0,space=152,adjust=-1,detent=0,moved=0;
let score=false,ending=false,seek=-1,source=-1,frame=-1,speed=0,slider=false,gesture=null;
let yaw=0,pitch=0,aimX=0,aimY=0,lastPaint=-4,lastTime=-4,lastIndex=-4,lastArrow=-4;
const reduced=()=>mode.matches;
const actualBeat=k=>k<0?map.cover:min(k,total-1);
function fallback(message){
 deck=null;root.classList.remove('runtime');root.classList.add('still');
 if(message)screen.dataset.note=String(message).slice(0,200);
 queue()
}
function mount(){
 if(!window.TurnCinema||!window.RotaryParts)return fallback('Static presentation');
 try {
  deck=window.TurnCinema(screen,map,mount,()=>fallback('Graphics context lost'));
  if(!deck)return fallback('Use photographs');
  delete screen.dataset.note;lastPaint=-4;
  queue();
 }catch(e){fallback(e.message)}
}
function picture(k){
 k=actualBeat(k);
 let old=packet.get(k);
 if(old){packet.delete(k);packet.set(k,old);return old}
 if(!window.Roll)return;
 const im=new Image();im.decoding='async';
 const row={id:k,im,ready:false};packet.set(k,row);
 im.onload=()=>{
   if(im.naturalWidth===1600&&im.naturalHeight===900)row.ready=true;
   else screen.dataset.problem='photograph '+k;
   queue();
 };
 im.onerror=()=>{screen.dataset.problem='image '+k};
 im.src='data:image/jpeg;base64,'+window.Roll[k];
 while(packet.size>8)packet.delete(packet.keys().next().value);
 return row
}
function queue(){if(!requests&&!document.hidden)requests=requestAnimationFrame(step)}
function setClass(){
 let index=frame<-.48?-1:clip(round(frame),0,total-1);
 const filmTime=score?min(total*period,a.currentTime):index<0?0:ending?total*period:period*max(0,index);
 let number=score?clip(floor(a.currentTime/period+.00005),0,total-1):index;
 if(number!==lastIndex){
  lastIndex=number;
  const item=map.leaves[number],name=number<0?'Cover':padded(item.shot)+'   /   '+item.label;
  prop.dataset.beat=number;
  txt(label,name);txt(field,padded(number+1));
  needle.setAttribute('aria-valuetext',number<0?'Cover':('Beat '+(number+1)+' of '+total+', '+item.label));
  root.classList.toggle('begun',number>=0);
  prev.disabled=number<0;next.disabled=number>=total-1;
 }
 const status=number<0?total+' photos':tc(filmTime);
 txt(clock,status);
 const x=score?clip(a.currentTime/period,0,total):ending?total:clip(frame+1,0,total);
 if(!slider)needle.value=String(x);
 traceLine(x);
}
function traceLine(value){
 const W=trace.clientWidth,H=trace.clientHeight;
 const scale=Math.min(3,Math.max(1.5,devicePixelRatio||1)),w=round(W*scale),h=round(H*scale);
 if(!w||!h)return;
 if(trace.width!==w||trace.height!==h){trace.width=w;trace.height=h;lastTime=-4}
 const at=value<=0?0:score||ending?value:Math.max(0,value-.5);
 const x=clip(at/total,0,1)*w;
 if(abs(lastTime-x)<.25)return;
 lastTime=x;
 const c=trace.getContext('2d',{alpha:true});c.clearRect(0,0,w,h);
 const c0=h*.53;
 c.fillStyle='rgba(225,229,206,.32)';
 c.fillRect(0,round(c0),w,1);
 for(let i=0;i<=total;i++){
  const k=round(i*w/total);
  if(i%4===0){
   c.fillStyle=i<=at?'#eabd89':'#909988';c.fillRect(min(k,w-2),0,max(1.34,scale),h*.12);
  }else{
   c.fillStyle='rgba(221,226,209,.46)';c.fillRect(k,1,1,h*.048)
  }
 }
 if(!trace.buf||trace.buf.w!==w){
  const n=round(W/(W<420?2.36:2.68)),e=map.grain.length;
  const data=Array.from({length:n},(_,j)=>{
   let a=0;
   for(let i=floor(j*e/n);i<Math.ceil((j+1)*e/n);i++)a=Math.max(a,map.grain[i]||0);
   return a/255
  });
  trace.buf={w,n,data}
 }
 const {n,data}=trace.buf,step=w/n;
 for(let j=0;j<n;j++){
  const p=j*step+.5*step,y=max(1.,Math.pow(data[j],1.6)*h*.414);
  c.fillStyle=p<=x?'#efbd87':'#95a898';
  c.globalAlpha=p<=x?.97:.83;
  c.fillRect(round(p-step*.29),round(c0-y),max(1.2,floor(step*.58)),min(h,2*y+.2*scale));
 }
 c.globalAlpha=1;
 const r=clip(round(x),1,w-2);c.fillStyle='#ffdbab';
 c.fillRect(r-1,0,max(1.5,scale),h);c.beginPath();c.arc(r,h*.07,h*.058,0,PI*2);c.fill();
}
function render(now,dt){
 const right=frame+1;
 let first=floor(frame+.0000001),end=min(first+1,total-1);
 const turn=reduced()?0:smooth(frame-first,.035,.965);
 if(reduced()){first=round(frame);end=first}
 const u=picture(first),w=picture(end);
 if(!u||!w||!u.ready||!w.ready)return;
 const mobile=width<=680;
 if(deck){
  const angle0=mobile?.125:.205;
  const wiggle=reduced()?0:(frame<0?0:.104*sin((frame+2)*2.*PI/total));
  let base=(angle0+wiggle)*(reduced()?.4:1.);
  const pose={yaw:base+(reduced()?0:.185*yaw),pitch:(mobile?.092:.119)+(reduced()?0:.113*pitch),
     distance:5.72,zoom:mobile?.993:1.026,x:mobile?0:.014,y:.014};
  if(frame!==lastPaint||abs(lastArrow-yaw)>.00025||abs(lastPitch-pitch)>.00025||!root.classList.contains('runtime')){
   try{
    deck.draw(u,w,turn,right,pose,0);
    if(!deck)return;
    screen.dataset.face=first;screen.dataset.following=end;screen.dataset.amount=turn.toFixed(7);
    prop.dataset.photo=turn<.5?u.id:w.id;
    root.classList.add('runtime');root.classList.remove('waiting','still');
    lastArrow=yaw;lastPitch=pitch;lastPaint=frame;
   }catch(e){fallback(e.message);return}
  }
 }else{
  const take=turn<.5?u:w;
  if(snap.dataset.plate!==String(take.id)){snap.src=take.im.src;snap.dataset.plate=take.id}
  prop.dataset.photo=take.id;root.classList.add('still');root.classList.remove('waiting')
 }
 // Keep decoded image memory bounded even on the longer reel.
 if(score||Math.abs(frame-seek)<4){
  const soon=picture(min(total-1,end+1));if(!score&&first>=0)picture(first-1);
  // Upload quietly while both halves lie flat. A card change should only cost a texture bind.
  if(deck&&soon?.ready&&turn<.001&&soon.id!==u.id&&soon.id!==w.id){
   try{deck.prepare(soon)}catch(e){fallback(e.message)}
  }
 }
}
let lastPitch=-4;
function step(now){
 requests=0;
 if(movie.open||document.hidden)return;
 const dt=stamp?min(.073,max(.001,(now-stamp)/1000)):.016;
 stamp=now;
 if(score){
  const k=clip(a.currentTime/period,0,total);
  const position=clip(floor(k),0,total-1),phase=k-position;
  frame=reduced()?position:safe(position+smooth(phase,.56,.996));
  speed=0;seek=position;syncScroll((position+1)*space);
 }else if(slider||gesture?.committed||reduced()){
  frame=reduced()?round(seek):seek;speed=0;
 }else if(abs(frame-seek)>.00082||abs(speed)>.009){
  // Closed-form critical damping. The last visible photograph always lands exactly on a detent.
  const omega=25,off=frame-seek,b=speed+omega*off,e=Math.exp(-omega*dt);
  frame=safe(seek+(off+b*dt)*e);speed=(speed-omega*b*dt)*e;
 }else{speed=0;frame=seek}
 const lag=1.-Math.exp(-dt*9.);
 yaw+=(aimX-yaw)*lag;pitch+=(aimY-pitch)*lag;
 if(abs(aimX-yaw)<.0003)yaw=aimX;
 if(abs(aimY-pitch)<.0003)pitch=aimY;
 setClass();render(now,dt);
 if(score||frame!==(reduced()?round(seek):seek)||yaw!==aimX||pitch!==aimY)queue()
}
function resize(){
 if(gesture){gesture=null;prop.classList.remove('dragging');seek=round(seek);aimX=aimY=0}
 width=innerWidth;space=round(clip(innerHeight*.197,93,196));
 document.body.style.height=(innerHeight+space*total)+'px';
 lastTime=-4;lastPaint=-4;
 if(mounted)syncScroll((seek+1)*space);mounted=true;queue()
}
function syncScroll(pos){
 const y=round(pos);if(abs(scrollY-y)<.9)return;
 adjust=y;window.scrollTo({top:y,left:0,behavior:'instant'})
}
function paintButton(playing){
 listen.setAttribute('aria-pressed',String(playing));
 listen.setAttribute('aria-label',playing?'Pause the score':'Play score with pictures');
 txt(by('hear'),playing?'Pause score':'Play score');
 by('playIcon').setAttribute('href',playing?'#pause':'#triangle')
}
function stop(reset=true){
 if(!score)return;
 const at=clip(floor(a.currentTime/period),0,total-1);
 score=false;paintButton(false);a.pause();
 if(reset){seek=at;frame=at;speed=0;syncScroll((at+1)*space);queue()}
}
function aim(k,sync=true){
 clearTimeout(detent);ending=false;
 if(score)stop(false);
 seek=safe(k);source=-1;
 if(sync)syncScroll((seek+1)*space);
 queue()
}
listen.onclick=()=>{
 if(score){stop();return}
 clearTimeout(detent);
 if(ending||seek<0){a.currentTime=0;seek=0}
 else if(source<0)a.currentTime=period*max(0,round(seek));
 ending=false;source=0;score=true;paintButton(true);
 a.play().catch(()=>{stop();listen.dataset.error='The local soundtrack could not be played. Open the film instead.'});queue()
};
a.addEventListener('ended',()=>{stop(false);ending=true;seek=total-1;frame=seek;speed=0;syncScroll(total*space);queue()});
a.addEventListener('error',()=>{stop();listen.dataset.error='Sound unavailable'});
window.addEventListener('scroll',()=>{
 if(movie.open)return;
 if(adjust>=0&&abs(scrollY-adjust)<1.9){adjust=-1;return}
 adjust=-1;
 if(slider||gesture?.committed)return;
 const t=safe(scrollY/space-1);
 aim(t,false);moved=performance.now();
 detent=setTimeout(()=>{if(performance.now()-moved>=110&&!gesture&&!score&&!slider)aim(round(t))},165);
},{passive:true});
prop.addEventListener('pointermove',ev=>{
 if(!ev.isPrimary)return;
 const r=prop.getBoundingClientRect();
 const x=(ev.clientX-r.left)/r.width*2-1,y=(ev.clientY-r.top)/r.height*2-1;
 if(!gesture){
  if(fine.matches&&ev.pointerType!=='touch'){aimX=clip(x,-1,1);aimY=clip(y,-1,1);queue()}
  return
 }
 if(gesture.id!==ev.pointerId)return;
 const dx=gesture.x-ev.clientX,dy=gesture.y-ev.clientY;
 if(gesture.committed||abs(dx)>6&&abs(dx)>abs(dy)){
  gesture.committed=true;prop.classList.add('dragging');
  aim(gesture.pos+dx/clip(r.width/5.15,44,154))
 }
});
prop.addEventListener('pointerdown',ev=>{
 if(!ev.isPrimary||ev.button!==0||movie.open)return;
 prop.setPointerCapture(ev.pointerId);
 clearTimeout(detent);
 gesture={id:ev.pointerId,x:ev.clientX,y:ev.clientY,pos:seek,committed:false}
});
function release(ev){
 if(!gesture||gesture.id!==ev.pointerId)return;
 const q=gesture;gesture=null;
 prop.classList.remove('dragging');aimX=aimY=0;
 if(q.committed)aim(round(seek));
 else if(ev.type==='pointerup'){
  const r=prop.getBoundingClientRect();const x=(ev.clientX-r.left)/r.width;
  if(x>.16&&x<.84){if(score)stop();else watch.click()}
  else aim(round(seek)+(x<.5?-1:1))
 }
 queue()
}
prop.addEventListener('pointerup',release);prop.addEventListener('pointercancel',release);
prop.addEventListener('pointerleave',()=>{aimX=aimY=0;queue()});
prev.onclick=()=>aim(round(seek)-1);next.onclick=()=>aim(round(seek)+1);
needle.onpointerdown=()=>{slider=true;clearTimeout(detent)};
needle.oninput=()=>{aim(+needle.value-1)};
needle.onchange=()=>{slider=false;aim(round(+needle.value-1))};
window.addEventListener('pointerup',()=>{if(slider){slider=false;aim(round(seek))}});
window.addEventListener('pointercancel',()=>{if(slider){slider=false;aim(round(seek))}});
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||movie.open)return;
 let ok=true;
 if(e.key==='ArrowRight'||e.key==='ArrowDown')next.click();
 else if(e.key==='ArrowLeft'||e.key==='ArrowUp')prev.click();
 else if(e.key==='Home')aim(-1);
 else if(e.key==='End')aim(total-1);
 else if(e.key==='PageUp')aim(round(seek)-4);
 else if(e.key==='PageDown')aim(round(seek)+4);
 else if(e.code==='Space'&&(!e.target.closest?.('button,a')||e.target===listen))listen.click();
 else if(e.key==='Enter'&&!e.target.closest?.('button,a'))watch.click();
 else ok=false;
 if(ok)e.preventDefault()
});
let token=0,pick=0;
function playPrint(j,resume){
 const piece=j?map.effects.name:map.source.name;
 if(pick===j&&movie.open&&v.getAttribute('src')===piece)return;
 pick=j;
 const pending=++token,t=resume?v.currentTime:0,play=!resume||(!v.paused&&!v.ended);
 by('full').setAttribute('aria-pressed',String(!j));by('effects').setAttribute('aria-pressed',String(!!j));
 by('direct').href=piece;
 // When the user changes a paused print, still load the requested image.
 v.preload='auto';
 v.src=piece;
 v.addEventListener('loadedmetadata',()=>{
  if(pending!==token||!movie.open)return;
  if(t>0)v.currentTime=clip(t,0,v.duration-.001);
  if(!play)v.pause()
 },{once:true});
 if(play)v.play().catch(()=>{})
}
watch.addEventListener('click',ev=>{
 if(!movie.showModal||!v.canPlayType('video/mp4'))return;
 ev.preventDefault();clearTimeout(detent);
 stop();movie.showModal();by('exit').focus({preventScroll:true});playPrint(0,false)
});
by('full').onclick=()=>playPrint(0,true);
by('effects').onclick=()=>playPrint(1,true);
by('exit').onclick=()=>movie.close();
movie.addEventListener('close',()=>{
 token++;v.pause();v.removeAttribute('src');v.load();
 watch.focus({preventScroll:true});stamp=0;lastPaint=-4;queue()
});
window.addEventListener('resize',resize);
mode.addEventListener?.('change',()=>{lastPaint=-4;queue()});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){stop();v.pause();if(requests)cancelAnimationFrame(requests);requests=0}
 else{stamp=0;queue()}
});
window.addEventListener('pagehide',()=>{stop();v.pause()});
window.startBissenRoll=()=>{
 picture(-1);picture(0);picture(1);mount();queue()
};
window.scrollTo(0,0);resize();queue();
})();