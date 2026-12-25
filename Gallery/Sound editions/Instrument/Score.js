/* Cut line. Select any of the actual 35 components, or play the recorded phrase. */
(()=>{
'use strict';
const by=k=>document.getElementById(k),desk=by('deck'),field=by('field'),tines=by('tines'),run=by('run');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v)),ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const step=n=>String(n).padStart(2,'0');
const note=p=>['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'][p%12]+(Math.floor(p/12)-1);
const name=s=>s.replace('Fixed glass ','Pane 0').replace('Fixed inside ','Lining 0').replace('Fixed spacer ','Spacer ').replace('Fixed stop ','Stop 0').replace('Fixed gasket ','Seal 0').replace('Jamb metal ','Jamb 0').replace('Reveal head','Head trim').replace('Left','Left stile').replace('Right','Right stile').replace('Fold ','Fold 0').replace('Foot','Bottom rail');
const knows=()=>self!==parent;
function fault(e){
 const gate=by('gate');
 gate.classList.add('error');gate.setAttribute('role','alert');desk.dataset.issue=String(e);
 gate.replaceChildren(document.createTextNode('The instrument could not start.'));
 const link=document.createElement('a');link.textContent='Hear the film score';link.href='Cut%20line/Full%20mix.wav';gate.appendChild(link);
 const esc=document.createElement('a');esc.href='../Website/Bissen.html#window';esc.textContent='Back to the window';
 esc.onclick=ev=>{if(knows()){ev.preventDefault();parent.postMessage({detail:'Bissen/W01',action:'return'},'*')}};gate.appendChild(esc)
}
function main(){
 const sounds=window.W01Sounds,keys=sounds.keys,items=DetailFilm.decode(BissenGlass);
 const small=()=>field.clientWidth<540;
 if(items.length!==35||keys.length!==35||new Set(keys.map(x=>x.part)).size!==35||sounds.sampleRate!==48000||sounds.fps!==25)throw Error('Missing layer');
 const origin=sounds.onset,rate=sounds.sampleRate;
 const times=keys.map(x=>x.at-origin);
 const nodes=[];
 for(const [i,k]of keys.entries()){
  const a=items[k.part];
  if(a.name!==k.label||a.part!==k.id||k.frame*1920!==k.at)throw Error('Mismatched piece');
  a.key=i;a.level=0;a.flare=0;
  const n=document.createElement('button');n.type='button';n.dataset.key=String(i);
  n.dataset.metal=k.voice.toLowerCase();n.style.setProperty('--bar',String((k.pitch-55)/28));
  n.title=step(i+1)+' · '+name(k.label)+' · '+note(k.pitch);
  n.setAttribute('aria-label','Note '+(i+1)+' of 35, '+name(k.label)+', '+note(k.pitch).replace('♯',' sharp '));
  n.tabIndex=i===11?0:-1;
  const tag=document.createElement('span');tag.className='tone fine';tag.textContent=step(i+1);n.appendChild(tag);
  tines.appendChild(n);nodes.push(n)
 }
 const player=W01Music.instrument(sounds,action);
 const moon=by('shade').getContext('2d'),wire=by('stroke').getContext('2d');
 const trace={state:'idle',onsets:[],finger:[],resume:0,turns:0};
 let reducedExplicit=location.hash==='#still',left=0,frame=0,dest=1.992,now=1.992,base=1.992,epoch=0,span=0,spin=0;
 const still=()=>reducedExplicit||reduced.matches;
 let pointer=null,ray=null,hover=-1,identity=11,hot=11,previous=0;
 let rise=0,first=false,lastVoice=-1,playing=false,read=0,last=null,revert=null;
 const impulses=new Float64Array(35).fill(-100000);
 const boost=new Float32Array(35).fill(-1);
 let nudge=0,from=0,flight=0;
 const stage=W01Light.mount(by('model'),items,queue);
 function queue(){if(!frame)frame=requestAnimationFrame(draw)}
 function view(a,duration=616){
  base=now;dest=a;epoch=performance.now();span=still()?0:duration;
  if(!span)now=dest;queue()
 }
 function centre(){
  if(document.activeElement===by('restore')&&field.classList.contains('angled'))field.focus({preventScroll:true});
  spin=Math.atan2(Math.sin(spin),Math.cos(spin));from=spin;flight=performance.now();nudge=still()?0:462;
  if(!nudge)spin=0;
  if(!playing)view(1.992);
  queue()
 }
 function show(i){
  if(i<0||i>34)return;
  const v=keys[i];
  if(last===i)return;
  if(last!==null)nodes[last].classList.remove('is-now');
  by('step').textContent=step(i+1);by('part').textContent=name(v.label);
  by('pitch').textContent=note(v.pitch);
  nodes[i].classList.add('is-now');last=i;desk.dataset.selected=i;
 }
 function current(i,announce=false){
  if(hot!==i){nodes[hot].tabIndex=-1;hot=i;nodes[i].tabIndex=0}
  show(i);
  if(announce)by('screenReader').textContent=nodes[i].getAttribute('aria-label')
 }
 function action(reason){
  if(reason==='blocked')return fault('Audio permission');
  if(reason==='play'){
   playing=true;rise=performance.now();first=player.state().cursor<2160;
   if(first){
    base=now;read=0;lastVoice=-1;trace.onsets=[];trace.start=performance.now();
    from=Math.atan2(Math.sin(spin),Math.cos(spin));flight=performance.now();nudge=still()?0:310;if(!nudge)spin=0;
   }else trace.resume++;
   span=0;pointer=null;hover=-1;left=previous=player.state().cursor;
   trace.state='playing';run.setAttribute('aria-pressed','true');by('runTag').textContent='Pause';
   run.setAttribute('aria-label','Pause score');
  }else if(['end','reset','pause'].includes(reason)){
   playing=false;const ended=reason==='end';
   if(reason==='reset'||ended){
    left=0;read=0;lastVoice=-1;
    if(ended){trace.end=performance.now();trace.state='finished'}
    else trace.state='idle';
    if(ended&&!still())view(1.992,1660)
   }else{
    trace.state='paused';dest=base=now;span=0;
   }
   const text=reason==='pause'?'Resume':ended?'Replay':'Play score';
   run.setAttribute('aria-pressed','false');by('runTag').textContent=text;run.setAttribute('aria-label',text)
  }
  if(reason==='track')for(const q of ['solo','room'])by(q).setAttribute('aria-pressed',String(player.state().mix===q));
  queue()
 }
 function play(){
  try{if(playing)player.pause();else player.start()}
  catch(e){fault(e)}
 }
 function touch(i,focus=false){
  if(!Number.isInteger(i)||i<0||i>=keys.length)return;
  try{
   if(player.state().cursor>0||playing){player.reset();view(1.992,805)}
   const at=performance.now();identity=i;hover=-1;
   player.strike(i);impulses[i]=at;
   current(i,focus);if(focus)nodes[i].focus({preventScroll:true});
   const tag=[i,keys[i].part,at];trace.finger.push(tag);
   if(trace.finger.length>600)trace.finger.shift();
   if(still())show(i);queue()
  }catch(e){fault(e)}
 }
 function pixel(c,w,h){
  const k=Math.min(2,Math.max(1.4,devicePixelRatio));
  const ww=Math.round(k*w),hh=Math.round(k*h),cv=c.canvas;
  if(cv.width!==ww||cv.height!==hh){cv.width=ww;cv.height=hh}
  c.setTransform(ww/w,0,0,hh/h,0,0);c.clearRect(0,0,w,h)
 }
 function focusLight(w,h,at){
  pixel(moon,w,h);pixel(wire,w,h);
  const a=items[keys[identity].part],center=stage.measure(a);
  const energy=still()?0:clamp((at-impulses[identity])/1060);
  const rad=Math.min(w*.419,h*.388);
  const f=moon.createRadialGradient(w*.51,h*.47,0,w*.51,h*.47,rad*1.16);
  f.addColorStop(0,'#83cbdf39');f.addColorStop(.58,'#41839721');f.addColorStop(1,'#73aba200');
  moon.fillStyle=f;moon.fillRect(0,0,w,h);
  if(!still()){
   for(let j=0;j<35;j++){
    const t=(at-impulses[j])/880;
    if(t<0||t>=1)continue;
    const b=items[keys[j].part],v=stage.measure(b);
    const n=rad*(.48+.59*t),opacity=.24*(1-t)*(1-t);
    const g=moon.createRadialGradient(v[0],v[1],0,v[0],v[1],n);
    g.addColorStop(0,'rgba(250,172,78,'+opacity+')');g.addColorStop(1,'rgba(249,127,37,0)');
    moon.fillStyle=g;moon.fillRect(v[0]-n,v[1]-n,n*2,n*2)
   }
  }
  if(hover>=0||(!still()&&energy<.894)||trace.state==='idle'){
   const id=hover>=0?hover:identity;
   const p=hover>=0?stage.measure(items[keys[hover].part]):center;
   const [x,y]=p,ct=hover>=0||trace.state==='idle',alpha=ct?.782:Math.pow(1-energy,1.3);
   wire.globalAlpha=alpha;wire.lineWidth=1;wire.strokeStyle='#ffe2bd';wire.fillStyle='#ffdaac';
   wire.beginPath();wire.arc(x,y,ct?4:3.1,0,Math.PI*2);wire.fill();
   wire.beginPath();wire.arc(x,y,(ct?11:9+24*ease(energy)),0,Math.PI*2);wire.stroke();
   if(ct&&!playing){
    const l=small()?24:43,side=x>w*.72?-1:1,up=y<h*.22?1:-1;
    const ox=x+side*l,oy=y+up*l;
    wire.beginPath();wire.moveTo(x+side*7.7,y+up*7.7);wire.lineTo(ox,oy);wire.lineTo(ox+side*l*.66,oy);wire.stroke();
    wire.font=(small()?'10px':'12px')+' Menlo,monospace';wire.textAlign=side===1?'left':'right';wire.textBaseline='middle';
    wire.fillStyle='#fff3d4';wire.fillText(step(id+1),ox+side*(l*.66+7),oy)
   }
   wire.globalAlpha=1
  }
 }
 function draw(at){
  frame=0;let active=false;
  const s=player.state();
  if(nudge>0){
   const f=clamp((at-flight)/nudge);spin=from*(1-ease(f));active=true;
   if(f>=1)nudge=0
  }
  if(s.live){
   const relative=s.cursor/rate;
   const f=W01Pose(676+relative*25);
   if(still())now=1.992;
   else now=first?base+(f-base)*ease(relative/.32):f;
   active=true;
   while(read<keys.length&&times[read]<=s.cursor){
    const i=read++;const late=s.cursor-times[i];
    impulses[i]=at-1000*late/rate;identity=i;show(i);
    trace.onsets.push([i,keys[i].part,s.cursor,times[i],now,at]);lastVoice=i
   }
   left=s.cursor;previous=s.cursor
  }else if(span>0){
   const t=clamp((at-epoch)/span);
   now=base+(dest-base)*ease(t);if(t>=1)span=0;else active=true
  }
  if(s.live||s.cursor!==previous||s.cursor===0||trace.state==='finished'){
   const tick=clamp(s.cursor/s.total);
   by('rail').style.width=(tick*100).toFixed(4)+'%';
   by('elapsed').textContent=(s.cursor/rate).toFixed(2).padStart(5,'0');
   run.querySelector('.meter').setAttribute('stroke-dashoffset',1-tick)
  }
  for(const a of items){
   const i=a.key,age=at-impulses[i];
   const peak=age>=0&&age<1590?(still()?Number(age<94)*.14:Math.exp(-age/341)):0;
   const focus=hover===i?.69:!s.live&&identity===i?.239:0;
   const value=clamp(peak+focus);
   if(peak>.011)active=true;
   a.level=value;a.flare=still()?0:peak;
   if(Math.abs(value-boost[i])>.011){
    nodes[i].style.setProperty('--boost',value.toFixed(3));nodes[i].toggleAttribute('data-lit',value>.4);
    boost[i]=value
   }
  }
  const angled=Math.abs(Math.atan2(Math.sin(spin),Math.cos(spin)))>.036;
  if(field.classList.contains('angled')!==angled)field.classList.toggle('angled',angled);
  const f=stage.paint(now,spin,s.cursor/s.total);
  if(f)focusLight(field.clientWidth,field.clientHeight,at);
  if(active)queue()
 }
 function atPoint(e){
  const b=field.getBoundingClientRect();
  return stage.locate(e.clientX-b.left,e.clientY-b.top,e.pointerType==='touch'?11:5.7)
 }
 function marker(i){
  if(playing)return;
  if(hover===i)return;
  hover=i;show(hover>=0?hover:identity);
  field.classList.toggle('can-play',i>=0);queue()
 }
 field.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  pointer={at:e.clientX,top:e.clientY,start:spin,id:e.pointerId,turned:false};
  field.setPointerCapture(e.pointerId);nudge=0
 };
 field.onpointermove=e=>{
  if(pointer&&e.pointerId===pointer.id){
   const dx=e.clientX-pointer.at;
   if(!pointer.turned&&Math.hypot(dx,e.clientY-pointer.top)>6){
    pointer.turned=true;trace.turns++;marker(-1)
   }
   if(pointer.turned){spin=pointer.start+dx/field.clientWidth*Math.PI*1.59;queue()}
  }else if(!pointer&&e.pointerType!=='touch'&&!playing){
   const id=atPoint(e)[0]?.key;marker(id??-1)
  }
 };
 field.onpointerup=e=>{
  if(!pointer||e.pointerId!==pointer.id)return;
  if(!pointer.turned){
   const obj=atPoint(e)[0];
   if(obj)touch(obj.key)
  }
  pointer=null
 };
 field.onpointerleave=()=>{if(!pointer)marker(-1)};
 field.onpointercancel=field.onlostpointercapture=()=>{pointer=null};
 field.onkeydown=e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();spin+=(e.key==='ArrowLeft'?-1:1)*.25;nudge=0;trace.turns++;queue()}
  if(e.key==='Home'){e.preventDefault();centre()}
  if(e.key==='Enter'){e.preventDefault();touch(hover>=0?hover:identity)}
 };
 const finger=new Map();
 function sense(e){
  const node=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-key]');
  if(!node||node.parentNode!==tines)return -1;
  return +node.dataset.key
 }
 tines.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  const j=sense(e);if(j<0)return;
  e.preventDefault();tines.setPointerCapture(e.pointerId);
  finger.set(e.pointerId,[j,e.clientX,e.clientY]);touch(j)
 });
 tines.addEventListener('pointermove',e=>{
  if(!finger.has(e.pointerId)){
   if(e.pointerType==='mouse')marker(sense(e));
   return
  }
  const j=sense(e),old=finger.get(e.pointerId);if(j<0||old[0]===j)return;
  const dir=j>old[0]?1:-1,narrow=nodes[0].getBoundingClientRect().width>tines.clientWidth/10;
  if(!narrow||Math.floor(j/7)===Math.floor(old[0]/7)){
   for(let x=old[0]+dir;x!==j;x+=dir)touch(x)
  }
  finger.set(e.pointerId,[j,e.clientX,e.clientY]);touch(j)
 });
 for(const type of ['pointerup','lostpointercapture','pointercancel'])tines.addEventListener(type,e=>finger.delete(e.pointerId));
 tines.onpointerleave=()=>marker(-1);
 for(const [j,key]of nodes.entries()){
  key.addEventListener('click',e=>{if(e.detail===0)touch(j,true)});
  key.onfocus=()=>{if(!playing){current(j);marker(j)}};
  key.onblur=()=>marker(-1);
  key.onkeydown=e=>{
   if(e.ctrlKey||e.altKey||e.metaKey)return;
   const k={ArrowRight:j+1,ArrowLeft:j-1,ArrowUp:j-7,ArrowDown:j+7,Home:0,End:34}[e.key];
   if(k==null)return;
   e.preventDefault();nodes[clamp(k,0,34)].focus({preventScroll:true})
  }
 }
 const close=action=>parent.postMessage({detail:'Bissen/W01',action},'*');
 if(knows())for(const k of ['studio','exit','watch'])by(k).onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();player.quiet();close(k==='watch'?'film':'return')
 };
 window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&knows()){e.preventDefault();player.quiet();close('return');return}
  if(e.altKey||e.metaKey||e.ctrlKey)return;
  if(e.key===' '&&!e.target.closest('button,a')){e.preventDefault();if(!e.repeat)play()}
 });
 by('restore').onclick=centre;
 field.ondblclick=e=>{if(!atPoint(e).length)centre()};
 run.onclick=play;run.disabled=false;
 for(const k of ['solo','room']){by(k).disabled=false;by(k).onclick=()=>player.choose(k)}
 const resize=new ResizeObserver(()=>queue());resize.observe(field);
 reduced.addEventListener?.('change',()=>{if(still()){span=0;now=1.992;nudge=0}queue()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)player.quiet();else queue()});
 window.addEventListener('pagehide',e=>{if(e.persisted)player.quiet();else player.close()});
 current(11);
 desk.classList.add('ready');by('gate').setAttribute('aria-hidden','true');
 queue();
 window.W01Status=()=>{
  const f=stage.frame(),box=field.getBoundingClientRect(),ctx=player.inspect();
  return {audio:ctx,mode:stage.engine(),samples:player.state().total,trace,p:now,spin,key:identity,hover,read,progress:ctx.cursor,still:still(),
   vertices:items.reduce((j,a)=>j+a.v.length/5,0),selected:keys[identity].label,angle:f?.angle,
   items:items.map(a=>[a.key,a.name,a.part,...a.movement]),width:box.width,height:box.height,
   samples2d:f?items.map(a=>[a.key,...stage.measure(a)]):[],frame:f}
 };
 if(knows())close('ready')
}
try{main()}catch(e){fault(e);console.error(e)}
})();