/* 06 · On set. Normal scrolling stays with the camera. Open the small 3D study by hand. */
(()=>{
'use strict';
const by=n=>document.getElementById(n),all=s=>Array.from(document.querySelectorAll(s));
const {load,calc:{clamp,smooth,mix}}=window.BissenCompany;
const {page,roadshow,looks}=window.BissenFocus;
const show=(n,s)=>{if(n.textContent!==s)n.textContent=s};
const attr=(n,k,s)=>{if(n.getAttribute(k)!==String(s))n.setAttribute(k,String(s))};
const two=v=>String(Math.floor(v)).padStart(2,'0'),stamp=i=>two(i/1500)+':'+two(i/25%60)+':'+two(i%25);
const label=(n,s)=>{attr(n,'title',s);attr(n,'aria-label',s)};
const css=(n,k,val)=>{if(n.style.getPropertyValue(k)!==String(val))n.style.setProperty(k,String(val))};
const vis=(n,s)=>{if(n.hidden===s)n.hidden=!s};
const takes=window.BissenCast,root=by('passing'),stage=root.firstElementChild,plate=by('drawingGate');
const roll=by('takeRoll'),slider=by('takeFrame'),hint=by('scaleHint'),trails=by('flightLines'),reset=by('flightReset'),area=by('focusRing'),canvas=by('players');
const inks=by('gatePrint'),photograph=by('gatePicture'),flash=by('expose');
const understudy=by('castPaper'),turns=by('stillCount').parentElement;
const planes=all('#passing [data-study-plane]'),tabs=all('[data-portrait-no]'),curtain=root.querySelector('.shutter-leaf');
const [title,italic]=all('#guest>span>span,#guest>em>span');
const clock=by('takeClock'),bar=roll.parentNode,length=by('rollScale'),subtitle=by('takeStory');
const positions=[.045,.228,.53],models=new Map(),plates=new Map();
const warp=u=>smooth(.3,.474,u),director=u=>clamp((u-.419)/.539);
const negative=u=>smooth(.075,.212,u),dropline=u=>1-smooth(.268,.319,u);
const activity=(take,u)=>mix(take.frame,take.count-1,smooth(.448,.943,u));
function preview(take){
 if(plates.has(take.k))return;
 const printed=new Image(),filmed=new Image();printed.src=take.drawing;
 if(take.picture)filmed.src=take.picture;
 for(const plate of [printed,filmed])if(plate.src)plate.decode().catch(()=>{});
 plates.set(take.k,[printed,filmed])
}
window.BissenPassing=({queue,reduced,pressed,present})=>{
 const landscape=window.BissenLandscape(root);
 let focusId=null,lastPlace='',cue=false;
 const study=()=>!now?.picture||focusId===now.k;
 const timeline=(shot,t)=>study()?activity(shot,t):landscape.travel(shot,t);
 let engine=null,flat=false,lost=false,visible=false,pinned=false,inView=false;
 let height=0,width=0,still=-1,deck=null,panel=null,scale=1;
 let manual=0,raw=-2,subject=-1,mode=-1,track=true,now=null,stageTime=0;
 let yaw=0,pitch=0,drag=null,roller=null,clocked=0,waiting=0,again=0,previous=-99;
 let playing=false,blocked=false,held=false,requested=null,skip=false,lastDraw='',lastPos=0;
 let lastStep=0,frame=0,distance=0,transition=0,direction=1,shutter=null,pausedByPage=false;
 const span=()=>Math.max(1,root.offsetHeight-stage.offsetHeight);
 const origin=()=>root.getBoundingClientRect().top+scrollY;
 const narrow=()=>root.offsetHeight-stage.offsetHeight<30;
 const canPlay=()=>visible&&!document.hidden&&!document.querySelector('dialog[open]');
 function off(){
  clearTimeout(waiting);waiting=0;cancelAnimationFrame(again);again=0;
  clocked=0
 }
 function queueLight(){
  if(again===0&&visible&&!document.hidden)again=requestAnimationFrame(run)
 }
 function paper(){
  off();flat=true;playing=false;root.dataset.stock='paper';
  requestReset();show(planes[2],'Model');vis(turns,study());queue()
 }
 function requestReset(){
  requested=null;transition=0;drag=roller=null;lastDraw='';mode=-1;still=-1;
  delete root.dataset.painted;delete root.dataset.position;delete root.dataset.pose;
 }
 function paperTurn(dir){
  if(!flat||!now)return;
  const n=mode===2?(still+4+dir)%4:dir>0?0:3;
  seek(subject+.50+.125*n,true)
 }
 function showFlat(step){
  const n=clamp(Math.floor(4*(step-.44)/.5),0,3);
  const moment=now.fallback[n];
  if(n!==still||understudy.getAttribute('src')!==moment.src){
   still=n;attr(understudy,'src',moment.src);root.dataset.pose=String(n);
  }
  vis(understudy,step>.269);
  const title=mode===2?'Pose '+two(n+1)+' / 04':'Four poses';
  show(by('stillCount'),title);
  css(root,'--flat-on',String(smooth(.27,.4,step)));
  if(mode===2)frame=moment.f
 }
 function material(k){
  if(flat||models.has(k)||lost)return;
  if(!engine){
   try{
    if(!window.DecompressionStream||!window.WebGL2RenderingContext)return paper();
    engine=window.BissenSpot(canvas,{shadow:innerWidth<=640?1024:1536});
    if(!engine)return paper()
   }catch(err){root.dataset.failure=err.name;return paper()}
  }
  root.dataset.stock='models';
  models.set(k,null);
  Promise.all([load(k),k==='01'?Promise.resolve(null):load('stage')]).then(([model,ground])=>{
   const duty=()=>{window.BissenWake.prepare(model);models.set(k,{model,ground});lastDraw='';queue()};
   if(now?.k===k)duty();
   else if(window.requestIdleCallback)requestIdleCallback(duty,{timeout:1100});else setTimeout(duty,25)
  }).catch(err=>{root.dataset.failure=err.name;paper()})
 }
 function prime(k,both=false){
  const n=clamp(k,0,3);preview(takes[n]);material(takes[n].k);
  if(both&&n<3)preview(takes[n+1])
 }
 const observer=new IntersectionObserver(s=>{
  if(s.some(r=>r.isIntersecting)){
   const box=root.getBoundingClientRect();
   const k=Math.floor(clamp(-box.top/Math.max(1,box.height-innerHeight)*4,0,3));
   prime(k,true);observer.disconnect()
  }
 },{rootMargin:'115% 0px 115% 0px'});
 observer.observe(root);
 canvas.addEventListener('webglcontextlost',event=>{
  event.preventDefault();lost=true;engine=null;models.clear();paper()
 });
 canvas.addEventListener('webglcontextrestored',()=>{
  lost=flat=false;requestReset();delete root.dataset.stock;show(planes[2],'In 3D');vis(turns,false);vis(understudy,false);if(now)material(now.k);queue()
 });
 function resize(){
  width=stage.clientWidth;height=stage.clientHeight;
  panel=page(width,height);
  scale=Math.min(2.18,Math.max(1.225,devicePixelRatio||1),Math.sqrt(2950000/(height*width)));
  const W=Math.round(width*scale),H=Math.round(height*scale);
  deck=page(W,H);deck.centre=panel.centre;deck.tall=panel.tall;deck.small=panel.small;
  // Match the exact CSS gate, including at a fractional device pixel ratio.
  deck.plate=panel.plate.map((x,j)=>x*(j%2?H/height:W/width));
  const [x,y,w,h]=panel.plate;
  css(plate,'left',x+'px');css(plate,'top',y+'px');css(plate,'width',w+'px');css(plate,'height',h+'px');
  lastDraw=''
 }
 function tools(){
  const rig=mode===2&&!flat,rotated=Math.abs(yaw)+Math.abs(pitch)>.001;
  vis(turns,flat&&mode===2);
  if(now)show(length,mode===2?looks[now.k].rate.toFixed(2).replace(/0$/,'')+'×':'1×');
  vis(reset,rig&&rotated);vis(trails,rig);
  attr(area,'aria-disabled',!rig);area.tabIndex=rig?0:-1;
  const message=mode===2?(flat?'Choose a pose':drag?'Turning':rotated?'':'Drag to turn'):pinned?(width<680?'Scroll':'Scroll through the shot'):(width<680?'':'Choose a view');
  show(hint,message);
  if(!message)vis(hint,false);else vis(hint,true);
  attr(roll,'aria-label',playing?'Pause movement':frame>=now.count-1.001?'Replay movement':'Play movement');
  bar.dataset.mode=playing?'run':frame>=now.count-1.001?'reset':'paused'
 }
 function expose(n){
  const next=clamp(n,0,3),before=subject;
  const cut=takes[next];
  if(before!==next)focusId=null;
  subject=next;now=cut;mode=-1;off();lastPlace='';
  landscape.prepare(cut);
  yaw=0;pitch=0;drag=roller=null;playing=held=blocked=pausedByPage=false;
  distance=transition=0;frame=cut.frame;lastDraw='';
  prime(next,true);
  root.dataset.take=cut.k;
  const active=!!cut.picture;
  const holder=by('heldFrame'),gate=cut.aperture;
  holder.classList.toggle('trimmed',!!gate);
  if(gate){
   const {raster,crop_from_top:rect}=gate;
   ['left','top','width','height'].forEach((a,i)=>css(holder,'--b-'+a,(rect[i]*100/raster[i%2])+'%'));
  }
  vis(planes[1],active);vis(by('takeMovie'),!!cut.film);
  by('takeMovie').onclick=()=>{if(now.film){playing=false;blocked=true;held=true;off();tools();present(now)}};
  label(by('takeMovie'),'Play shot '+cut.k+', '+cut.title);
  const passage=by('takePassing');
  const film=window.BissenFilms?.reels.find(q=>q.id==='passing');
  vis(passage,!!film);
  if(film){
   const chapter=film.negs[['01','02','04','11'].indexOf(now.k)+1];
   label(passage,'Watch In passing, '+chapter.label);
   passage.onclick=()=>{playing=false;blocked=true;held=true;off();tools();present(now,true)}
  }
  attr(by('takePrint'),'href',cut.large);label(by('takePrint'),'Open 4K print of '+cut.name.toLowerCase());
  show(by('takeId'),'Shot '+cut.k);show(by('takeLength'),cut.lens+' mm');show(by('takeTime'),cut.time);
  show(title,cut.part);show(italic,cut.ending);show(subtitle,cut.words);
  show(by('takeCaption'),'Shot '+cut.k+'. '+cut.part+' '+cut.ending+' '+cut.words);
  inks.decoding=photograph.decoding='sync';
  attr(inks,'src',cut.drawing);attr(inks,'alt',cut.alt);
  if(active)attr(photograph,'src',cut.picture);else photograph.removeAttribute('src');
  vis(photograph,active);vis(flash,active);
  show(by('castNumber'),cut.k+'   /   '+String(cut.frame+1).padStart(3,'0'));
  show(length,looks[cut.k].rate.toFixed(2).replace(/0$/,'')+'×');
  slider.max=String(cut.count-1);label(slider,'Position within shot '+cut.k);
  tabs.forEach((v,j)=>pressed(v,next===j));
  if(!reduced()&&canPlay()&&before>=0&&!skip&&curtain.animate){
   const f=direction;
   shutter?.cancel();
   shutter=curtain.animate([
    {transform:'translateX('+f*(-7)+'%)',opacity:.8,offset:0},
    {transform:'translateX('+f*66+'%)',opacity:.5,offset:.49},
    {transform:'translateX('+f*107+'%)',opacity:0}
   ],{duration:407,easing:'cubic-bezier(.12,.65,.31,1)'});
   for(const [j,obj]of [title,italic].entries()){
    obj.getAnimations().forEach(x=>x.cancel());
    obj.animate([{transform:'translateY('+f*104+'%)'},{transform:'translateY(0)'}],{duration:706,delay:58*j,easing:'cubic-bezier(.15,.83,.3,1)',fill:'backwards'})
   }
   subtitle.animate([{opacity:0,translate:'0 .7em'},{opacity:1,translate:'0 0'}],{duration:572,fill:'backwards',delay:91})
  }
 }
 function updateMeter(){
  const n=clamp(Math.round(frame),0,now.count-1);
  const forced=!study()&&(held||roller||playing);
  const id=[now.k,n,stageTime,study(),!!forced,reduced()].join('/');
  if(id!==lastPlace){
   landscape.setFrame(now,stageTime,frame,study(),!!forced,reduced());
   lastPlace=id
  }
  if(n!==previous||lastStep!==subject){
   lastStep=subject;previous=n;
   if(!roller)slider.value=String(n);
   css(bar,'--running',String(n/(now.count-1)));
   show(clock,stamp(now.first+n));
   attr(slider,'aria-valuetext','Frame '+(n+1)+' of '+now.count);
   clock.title='Time in A day on the slope, at 25 frames per second';
   root.dataset.frame=String(n)
  }
  const state=playing?'run':frame>=now.count-1.001?'reset':'paused';
  if(bar.dataset.mode!==state)tools()
 }
 function run(time){
  again=0;
  if(!visible||!now)return;
  if(!canPlay()){
   if(playing)pausedByPage=true;
   playing=false;off();tools();return
  }
  let dt=clocked?Math.max(0,Math.min(.086,(time-clocked)*.001)):0;clocked=time;
  if(playing){
   if(study()?stageTime<.47||flat||!models.get(now.k):stageTime<.205)playing=false;
   else if(!study()&&cue){
    cue=!landscape.cued(now,Math.round(frame))
   }
   else{
    // A long browser paint can take more than the 40 ms between two exposures.
    // Preserve each photograph in order, even after an unusually long refresh.
    const add=study()?dt*25*looks[now.k].rate:
     landscape.shown(now,Math.round(frame))?Math.min(1,dt*25):0;
    frame=clamp(frame+add,0,now.count-1);
    if(frame>=now.count-1.001){frame=now.count-1;playing=false;blocked=held=true}
   }
  }
  if(transition>0){
   const q=clamp((time-transition)/196);
   frame=clamp(timeline(now,stageTime)+distance*(1-smooth(0,1,q)),0,now.count-1);
   if(q>=1)transition=0;
  }
  if(drag||playing||transition>0)queueLight();
  updateMeter();
  if(!study()||flat||!models.get(now.k)||stageTime<.204)return;
  const {model,ground}=models.get(now.k);
  const match=1-warp(stageTime),p=director(stageTime);
  const signature=[deck.w,deck.h,now.k,frame.toFixed(4),p.toFixed(5),match.toFixed(5),yaw.toFixed(4),pitch.toFixed(4),track].join('/');
  if(signature===lastDraw)return;
  const settings=roadshow(model,frame,deck,{p,match,yaw,pitch,track:track?1:0,stroke:Math.max(.83,scale*.743),
    magnify:(deck.tall?.743:.688)+(now.k==='11'?.058:0)});
   settings.corner=[.036,.109,.094];settings.halo=[.32,.431,.384];settings.road=[.128,.168,.143];
  try{
   const report=engine.render(model,ground,settings);
   if(!report)return;
   lastDraw=signature;
   const info={k:now.k,phase:stageTime,frame:report.frame,lines:report.lines,count:report.drawn,faces:report.faces,
    pitch,yaw,match,turn:p,tracks:track,renderer:[deck.w,deck.h]};
   root.dataset.position=JSON.stringify(info);
   if(root.dataset.painted!==now.k){root.dataset.painted=now.k;display()}
  }catch(e){root.dataset.failure=e.name;paper()}
 }
 function display(){
  const step=stageTime;
  const close=study(),committed=close&&!flat&&models.get(now.k)&&root.dataset.painted===now.k;
  const alpha=!close?1:flat?1-smooth(.26,.377,step):committed?dropline(step):1;
  const wipe=now.picture?negative(step):0;
  const previousMode=mode;
  mode=close&&(flat?step>.329:committed&&step>.302)?2:wipe>.49?1:0;
  if(flat&&close)showFlat(step);else vis(understudy,false);
  if(previousMode!==mode){
   root.dataset.medium=String(mode);
   planes.forEach((v,i)=>pressed(v,mode===i));
   show(by('castStock'),mode===0?'In passing   /   Drawing':'A day on the slope');
   tools()
  }
  css(root,'--wipe',String(wipe));
  css(root,'--spark',String(smooth(.001,.08,wipe)*(1-smooth(.92,.999,wipe))));
  css(root,'--gate',String(alpha));
  css(root,'--cs',String(!pinned||subject===0||flat?1:smooth(-.027,.058,step)));
  css(root,'--plate',String(alpha));
  css(root,'--develop',String(committed?smooth(.195,.29,step):0));
  vis(plate,alpha>.0001);
  tabs.forEach((el,j)=>css(el,'--begin',String(j===subject?Math.max(step,.012):j<subject?1:0)));
  roll.disabled=slider.disabled=close?(flat||!models.get(now.k)):!now.film;
  const missing=close&&step>.29&&!flat&&!committed;
  if(missing)show(hint,'Focusing…');
  else if(hint.textContent==='Focusing…')tools();
  updateMeter()
 }
 function schedule(){
  clearTimeout(waiting);waiting=0;
  if(!study()||playing||flat||blocked||roller||held||drag||reduced()||!pinned||!inView||stageTime<.471||stageTime>.932||!models.get(now.k)||!canPlay())return;
  waiting=setTimeout(()=>{
   if(!blocked&&!held&&inView&&mode===2&&!drag&&canPlay()&&frame<now.count-1){
    clocked=0;playing=true;tools();queueLight()
   }
  },635)
 }
 function follow(value){
  const goal=Math.min(3,Math.floor(value)),t=clamp(value-goal),shift=goal!==subject;
  const moved=Math.abs(value-raw)>1.e-6;
  if(moved)direction=value>raw?1:-1;
  if(shift)expose(goal);
  if(moved){
   const before=stageTime;raw=value;manual=value;stageTime=t;
   if(t<.274&&before>=.302&&!requested&&direction<0)focusId=null;
   const previousFrame=frame;
   if(playing||held||roller||pausedByPage)off();
   const wasActive=held||playing;
   held=playing=pausedByPage=false;drag=roller=null;
   if(t<.443||t>.94||direction<0&&t<.49){
    yaw=0;pitch=0;blocked=false
   }
   frame=timeline(now,t);
   if(!reduced()&&!shift&&wasActive&&Math.abs(t-before)<.115&&t>(study()?.49:.38)&&t<.928&&!skip){
    transition=performance.now();distance=previousFrame-timeline(now,before)
   }else if(shift||t<.46||t>.934||skip||reduced())transition=0;
   if(transition)frame=clamp(frame+distance*(1-smooth(0,1,(performance.now()-transition)/196)),0,now.count-1);
   tools()
  }
  if(requested&&Math.abs(requested.q-value)<.0025){
   const action=requested;requested=null;
   transition=0;held=true;blocked=true;frame=action.time;playing=action.run;clocked=0;tools()
  }
  if(pausedByPage&&canPlay()){pausedByPage=false;playing=true;clocked=0;tools()}
  display();skip=false;
  if(visible&&(study()?!flat&&models.get(now.k)&&stageTime>=.204:!!(playing||transition>0))){queueLight();schedule()}
  if(inView&&stageTime>.32&&subject<3&&!models.has(takes[subject+1].k))prime(subject+1)
 }
 function draw(){
  const pos=root.getBoundingClientRect();
  const shown=pos.top<innerHeight+1&&pos.bottom>0;
  const before=visible;
  visible=shown;
  if(!shown){if(before){off();playing=false;inView=false;landscape.close();lastPlace=''}return false}
  pinned=!narrow()&&!reduced();
  if(width!==stage.clientWidth||height!==stage.clientHeight)resize();
  const s=stage.getBoundingClientRect();
  inView=pos.y<innerHeight*.24&&pos.bottom>innerHeight*.68;
  if(!before)skip=true;
  const q=pinned?clamp(-pos.top/span(),0,1)*4:manual;
  follow(q);return s.top<=72&&s.bottom>=Math.min(height,innerHeight)*.79
 }
 function seek(q,hard=false){
  const at=clamp(q,0,3.994);
  manual=at;
  if(narrow()||reduced()){
   skip=reduced();follow(at);queue();return
  }
  const y=origin()+at*.25*span();
  window.scrollTo({top:y,behavior:hard?'instant':'smooth'});queue()
 }
 function change(i,part){
  if(!now)return;
  const goal=clamp(i,0,3);
  requested=null;off();held=blocked=playing=false;
  let aim=positions[part];
  if(part===2&&mode===2&&subject===goal&&!flat){yaw=0;pitch=0;tools();queueLight();schedule();return}
  focusId=part===2?takes[goal].k:null;
  if(part===2){raw=-8;lastPlace='';lastDraw='';transition=0}
  seek(goal+aim,part===2)
 }
 function at(t,run=false){
  if(flat&&study())return;
  cue=run&&!study();
  clearTimeout(waiting);transition=0;const at=clamp(t,0,now.count-1);
  if(mode===2&&stageTime>=.475||!study()&&mode===1&&stageTime>.211){
   frame=at;held=blocked=true;clocked=0;playing=run;tools();queueLight();return
  }
  const q=subject+(study()?.531:.39);
  requested={q,run,time:at};
  seek(q,true)
 }
 function play(){
  if(flat&&study()||!now||roll.disabled)return;
  if(playing){playing=false;blocked=held=true;off();tools();return}
  at(frame>=now.count-1.001||!study()&&mode===0?0:frame,true)
 }
 function rotate(a,b){
  yaw=a;pitch=clamp(b,-92,80);tools();queueLight()
 }
 function keep(){
  off();blocked=held=playing=false;transition=0;
  if(subject<0)return origin();
  const anchor=flat?.50+.125*Math.max(0,still):clamp(stageTime,.50,.982);
  manual=subject+(mode===2?anchor:positions[Math.max(0,mode)]);raw=-4;
  return origin()+(narrow()||reduced()?0:manual*span()*.25)
 }
 function resetSize(){
  width=0;lastDraw='';off();clocked=0;queue()
 }
 tabs.forEach((b,j)=>b.onclick=()=>change(j,0));
 planes.forEach((b,j)=>b.onclick=()=>change(subject,j));
 by('stillNext').onclick=()=>paperTurn(1);by('stillBack').onclick=()=>paperTurn(-1);
 roll.onclick=play;
 slider.oninput=()=>at(Number(slider.value),false);
 slider.onpointerdown=e=>{roller=e.pointerId;blocked=held=true;playing=false;tools()};
 slider.onpointerup=slider.onpointercancel=slider.onlostpointercapture=()=>{roller=null;updateMeter()};
 trails.onclick=()=>{track=!track;pressed(trails,track);label(trails,track?'Hide motion trails':'Show motion trails');queueLight()};
 pressed(trails,true);label(trails,'Hide motion trails');
 reset.onclick=()=>{rotate(0,0);area.focus({preventScroll:true})};
 area.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||mode!==2||flat)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:yaw,b:pitch};area.setPointerCapture(e.pointerId);tools()
 };
 area.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const w=Math.max(270,area.clientWidth),h=Math.max(146,area.clientHeight);
  rotate(drag.a+(e.clientX-drag.x)*320/w,drag.b+(e.clientY-drag.y)*110/h)
 };
 area.onpointerup=area.onpointercancel=area.onlostpointercapture=()=>{drag=null;tools();schedule()};
 area.ondblclick=()=>rotate(0,0);
 root.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||!now||e.defaultPrevented)return;
  if(e.target!==root&&e.target!==area)return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   const dx=e.key==='ArrowLeft'?-1:1;
   if(e.target===area&&mode===2)rotate(yaw+dx*20,pitch);
   else change(subject+dx,0);
  }else if(e.key==='Home'&&e.target===area)rotate(0,0);
  else if(e.key==='ArrowUp'&&e.target===area)rotate(yaw,pitch+8);
  else if(e.key==='ArrowDown'&&e.target===area)rotate(yaw,pitch-8);
  else if(e.key===' ')play();
  else if(flat&&study()&&(e.key===','||e.key==='.'))paperTurn(e.key===','?-1:1);
  else if(e.key===','||e.key==='.')at(Math.round(frame)+(e.key===','?-1:1));
  else if(e.key==='Enter'&&mode!==2)change(subject,2);
  else return;
  e.preventDefault()
 });
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&visible){pausedByPage=playing;playing=false;off();tools()}
 });
 return {draw,reset:resetSize,keep}
};
})();
