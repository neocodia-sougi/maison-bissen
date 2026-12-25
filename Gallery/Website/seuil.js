/* No sound on scroll. The user starts the original concert master explicitly. */
(()=>{
'use strict';
const by=n=>document.getElementById(n),one=(s,e=document)=>e.querySelector(s),all=(s,e=document)=>[...e.querySelectorAll(s)];
const bound=(s,a=0,b=1)=>Math.max(a,Math.min(b,s)),ease=(s,a,b)=>{let v=bound((s-a)/(b-a));return v*v*(3-2*v)};
const out=v=>v<.5?4*v*v*v:1-4*(1-v)*(1-v)*(1-v);
const text=(el,v)=>{if(el.textContent!==String(v))el.textContent=String(v)};
const css=(el,k,v)=>{if(el.style.getPropertyValue(k)!==String(v))el.style.setProperty(k,String(v))};
const two=v=>String(Math.floor(v)).padStart(2,'0'),clock=v=>two(v/60)+':'+two(v%60);
const svg=(name)=>document.createElementNS('http://www.w3.org/2000/svg',name);
const anchors=[.016,.366,.692,.976];
const mark=t=>t<.211?0:t<.535?1:t<.879?2:3;
const gear=window.BissenMovement;
window.BissenSeuil=({queue,reduced,pressed})=>{
 const root=by('hearing'),stage=one('.turntable',root),canvas=by('musicLens'),turns=one('.aim-tools',root);
 const data=window.BissenPiano,box=window.BissenMusical;
 const image=by('musicPlate'),labels=all('[data-seuil]',stage),audio=by('concert'),slider=by('seuilTime'),play=by('listenSeuil');
 const clockEl=by('seuilClock'),title=by('currentInstrument'),count=by('seuilNumber'),music=by('cadenza'),alert=by('concertError');
 const hit=(n,seconds=0)=>n.on/data.hz-seconds;
 const points=data.notes.map(n=>{
  const v=data.voices[n.lane];
  const a=10*hit(n),b=n.off/data.hz*10,y=40-(v.midi-38)*.905;
  const bar=svg('path'),entry=svg('path');
  bar.setAttribute('d','M'+a+' '+y+'H'+b);
  entry.setAttribute('d','M'+a+' '+(y-2.4)+'v4.8');
  music.append(bar,entry);
  return {n,v,bar,entry}
 });
 const room=gear.mechanism(data);
 let busy=false,rig=null,lastFrame='',current=null,frameId=0,painted=false,photo=-1,failed=false,visible=false;
 let manual=false,previous=null,skip=false,t=0,yaw=0,rise=0,drag=null,spin=null,now=0;
 let playing=false,seeked=false,follow=false,openTime=null,pressedClock=false,restart=false;
 let slot=-1,tick=-1,active=null,lastSample=-1,terminated=false;
 let w=0,h=0;
 const narrow=()=>stage.clientWidth/stage.clientHeight<.94;
 const distance=()=>Math.max(1,root.offsetHeight-stage.clientHeight);
 const height=()=>root.getBoundingClientRect().top+scrollY;
 const inactive=()=>document.hidden||!!document.querySelector('dialog[open]');
 function still(){
  const view=mark(t),mobile=narrow(),k=(mobile?'phone':'')+view;
  if(photo===k)return;
  photo=k;
  image.src='./Gallery/Website/media/seuil-'+(mobile?'phone-':'')+view+'.jpg';
  image.alt=['The house as a miniature music box.','The lacquered drawer opens beneath the miniature.','Brass markers follow the original score.','The drum and the two rows of notes from above.'][view]
 }
 function showFallback(err){
  if(err)stage.dataset.problem=String(err.message||err).slice(0,200);
  rig=null;failed=true;busy=false;turns.hidden=true;
  stage.dataset.state='print';still();queue()
 }
 async function start(){
  if(rig||failed||busy)return;
  if(!('DecompressionStream'in window)||!window.WebGL2RenderingContext)return showFallback();
  busy=true;
  try{
   const body=await box.load();
   if(body.data.buffer!==data.buffer)throw Error('The roll has changed');
   if(terminated)return;
   rig=box.bench(canvas,body.data,body.blob);
   if(!rig)return showFallback();
   turns.hidden=false;lastFrame='';busy=false;queue()
  }catch(e){showFallback(e)}
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();showFallback()});
 canvas.addEventListener('webglcontextrestored',()=>{failed=false;busy=false;rig=null;lastFrame='';start()});
 function restartLens(){
  lastFrame='';w=0;h=0;queue()
 }
 function animate(){if(visible&&!frameId&&!inactive())frameId=requestAnimationFrame(run)}
 function updateControls(){
  const v=playing;
  stage.classList.toggle('singing',v);
  const a=v?'Pause Seuil':now>=79.999?'Replay Seuil':'Play Seuil';
  if(play.getAttribute('aria-label')!==a){play.title=a;play.setAttribute('aria-label',a);text(one('.song-name .fine',stage),v?'Pause':now>=79.999?'Replay':'Play score')}
 }
 function wheel(){
  let s=Math.round(now*data.hz);
  if(lastSample===s)return;lastSample=s;
  const pulse=room.at(now);
  const n=pulse.chosen,v=n?data.voices[n.lane]:null;
  const view=pulse.count;
  css(stage,'--play',(s/data.total).toFixed(7));
  const index=Math.min(80000,Math.round(s/48));
  if(!pressedClock&&Number(slider.value)!==index)slider.value=String(index);
  stage.dataset.sample=String(s);stage.dataset.pins=String(view);
  if(tick!==Math.floor(now)){
   tick=Math.floor(now);clockEl.firstChild.nodeValue=clock(now);
   slider.setAttribute('aria-valuetext',clock(now)+' of 01:20');
  }
  if(active!==view){
   text(count,String(view).padStart(3,'0')+' / 102');
   text(title,v?(v.instrument?'Felt piano':'Bowed strings')+'   ·   '+v.name.replace('#','♯'):'Felt piano & bowed strings');
   active=view;
   for(const p of points)p.bar.classList.toggle('is-on',p.n.on<=s)
  }
  for(const p of points){
   const on=p.n.on<=s&&p.n.off>s;
   if(on!==p.alive){p.alive=on;p.bar.classList.toggle('sustain',on)}
  }
 }
 function render(){
  const intro=1-ease(t,.166,.336),middle=ease(t,.253,.34)*(1-ease(t,.411,.489)),wide=ease(t,.397,.607);
  css(stage,'--first',intro.toFixed(5));css(stage,'--wide',wide.toFixed(5));css(stage,'--middle',middle.toFixed(5));
  stage.dataset.pose=t.toFixed(6);
  const i=mark(t);
  if(i!==slot){
   labels.forEach((v,j)=>pressed(v,i===j));slot=i;
   stage.dataset.view=String(slot)
  }
  updateControls();wheel();
  if(!rig){still();return}
  if(!w||!h){
   const width=stage.clientWidth,height=stage.clientHeight;
   const grid=Math.min(2.03,Math.max(1.47,devicePixelRatio||1),Math.sqrt(2950000/(width*height)),2960/width);
   w=Math.max(2,Math.round(width*grid));h=Math.max(2,Math.round(height*grid))
  }
  const frame=[t.toFixed(6),lastSample,yaw.toFixed(5),rise.toFixed(5),w,h].join('/');
  if(lastFrame===frame)return;
  try{
   current=rig.shoot({t,time:lastSample/data.hz,yaw,rise,phone:narrow(),width:w,height:h});
   if(!painted){
    const err=rig.gl.getError();
    if(err!==rig.gl.NO_ERROR)throw Error('Graphics error '+err);
    painted=true
   }
   if(stage.dataset.state!=='live')stage.dataset.state='live';
   lastFrame=frame;stage.dataset.orientation=yaw.toFixed(4)+' '+rise.toFixed(4);
   stage.dataset.motion=current.rev.toFixed(9);
   stage.dataset.travel=(current.drawer*data.travel).toFixed(4)
  }catch(e){showFallback(e)}
 }
 function setT(v,easeMs=0){
  manual=true;follow=false;
  spin=null;
  if(reduced()||!easeMs)t=v;
  else spin={from:t,to:v,start:performance.now(),length:easeMs};
  animate();queue()
 }
 function run(ms){
  frameId=0;
  if(!visible||inactive())return;
  if(playing&&!audio.seeking&&audio.readyState>=2&&!pressedClock)now=bound(audio.currentTime,0,80);
  if(spin){
   let s=bound((ms-spin.start)/spin.length);
   const target=follow?gear.position(now):spin.to;
   t=spin.from+(target-spin.from)*out(s);
   if(s>=1)spin=null
  }else if(follow&&!reduced())t=gear.position(now);
  render();
  if(playing||spin)animate()
 }
 function resetTurn(){yaw=rise=0;drag=null;stage.classList.remove('scrubbing');animate();queue()}
 function step(i){
  
  resetTurn();setT(anchors[i],790);
  if(!playing&&now===0&&i!==0){now=[0,1.076,27.28,62.697][i];seeked=false}
 }
 function stop(){
  playing=false;
  if(!audio.paused)audio.pause();
  if(!audio.seeking&&audio.readyState>=2)now=audio.currentTime;
  animate();queue();updateControls()
 }
 function setClock(seconds){
  now=bound(seconds,0,80);
  seeked=false;
  if(audio.readyState!==0){
   try{audio.currentTime=now;seeked=true}catch{}
  }
  if(t<.24&&!spin)setT(.464,717);
  animate();queue()
 }
 function neighbour(s){
  const n=s<0?data.notes.findLast(n=>hit(n,now)<-.001):data.notes.find(n=>hit(n,now)>.001);
  setClock(n?hit(n):s<0?0:80);
 }
 function playError(){
  if(audio.error){alert.hidden=false;playing=false;play.disabled=true;updateControls();queue()}
 }
 function begin(){
  alert.hidden=true;
  if(now>=79.99||audio.ended){now=0;seeked=false}
  if(!seeked||Math.abs(now-audio.currentTime)>.034){
   try{audio.currentTime=now;seeked=true}catch{}
  }
  if(!reduced()&&!manual){
   setT(gear.position(now),t<.2?1920:813);follow=true
  }else if(t<.2)setT(.464,1175);
  playing=true;updateControls();
  const attempt=audio.play();
  if(attempt)attempt.catch(e=>{if(e.name!=='AbortError'){playing=false;playError();queue();updateControls()}});
  animate();queue()
 }
 play.onclick=()=>playing?stop():begin();
 audio.onloadedmetadata=()=>{if(!seeked||Math.abs(audio.currentTime-now)>.047){audio.currentTime=now;seeked=true}};
 audio.onerror=playError;
 audio.onplaying=()=>{playing=true;updateControls();animate()};
 audio.onpause=()=>{if(!pressedClock&&audio.paused){playing=false;updateControls();queue()}};
 audio.onended=()=>{playing=false;now=80;seeked=true;animate();queue()};
 slider.onpointerdown=()=>{restart=playing;pressedClock=true;if(playing)audio.pause()};
 slider.onpointerup=slider.onpointercancel=slider.onlostpointercapture=()=>{
  if(!pressedClock)return;
  pressedClock=false;
  if(restart){playing=false;restart=false;begin()}
  animate()
 };
 slider.oninput=()=>setClock(Number(slider.value)/1000);
 slider.onkeydown=e=>{
  if(['Home','End','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
   e.preventDefault();
   const v=e.key==='Home'?0:e.key==='End'?80:now+(e.shiftKey?5:.25)*(['ArrowLeft','ArrowDown'].includes(e.key)?-1:1);
   setClock(v)
  }
 };
 by('pinBefore').onclick=()=>neighbour(-1);
 by('pinAfter').onclick=()=>neighbour(1);
 labels.forEach((b,j)=>b.onclick=()=>step(j));
 by('toneBack').onclick=()=>{yaw-=Math.PI*.167;animate()};
 by('toneForward').onclick=()=>{yaw+=Math.PI*.167;animate()};
 by('toneReset').onclick=resetTurn;
 canvas.onpointerdown=e=>{
  if(!rig||e.button!==0||!e.isPrimary)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:yaw,b:rise};
  canvas.setPointerCapture(e.pointerId);stage.classList.add('scrubbing')
 };
 canvas.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  yaw=drag.a-(e.clientX-drag.x)*3.95/stage.clientWidth;
  rise=bound(drag.b+(e.clientY-drag.y)*1.84/stage.clientHeight,-1.05,1.09);
  animate()
 };
 canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=()=>{drag=null;stage.classList.remove('scrubbing')};
 const quiet=()=>{if(playing)stop()};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)quiet();else queue()});
 window.addEventListener('pagehide',quiet);
 document.addEventListener('play',e=>{if(e.target!==audio&&e.target instanceof HTMLMediaElement&&!e.target.muted&&!e.target.paused)quiet()},true);
 const watch=new MutationObserver(()=>{if(inactive())quiet()});
 for(const dialog of document.querySelectorAll('dialog'))watch.observe(dialog,{attributes:true,attributeFilter:['open']});
 function keep(){
  const to=height()+(reduced()?0:t*distance());
  previous=null;skip=true;spin=null;follow=false;manual=true;
  return to
 }
 function draw(){
  const b=root.getBoundingClientRect(),v=innerHeight;
  const here=b.top<v&&b.bottom>.01;
  if(!busy&&!failed&&!rig&&b.top<v*1.8&&b.bottom>-.8*v)start();
  if(!here){
   if(visible){visible=false;quiet();spin=null;cancelAnimationFrame(frameId);frameId=0}
   return false
  }
  visible=true;
  if((b.bottom<v*.36||b.top>v*.64)&&playing)quiet();
  const q=bound(-b.top/distance());
  const changed=previous==null||Math.abs(previous-q)>.000005;
  if(!reduced()&&!skip&&changed){
   t=q;spin=null;manual=false;follow=false;
   if(!playing&&!pressedClock){now=gear.clock(t);seeked=false}
   if(previous!==null&&Math.abs(q-previous)>.2)resetTurn()
  }
  previous=q;skip=false;
  render();if(playing||spin)animate();
  const rect=stage.getBoundingClientRect();
  return rect.top<73&&rect.bottom>v*.68
 }
 return {draw,reset:restartLens,keep}
}
})();

