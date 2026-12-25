/* Real-time horizontal sections align with five orthographic Cycles plates. */
(()=>{
'use strict';
const by=k=>document.getElementById(k),one=k=>document.querySelector(k),all=k=>[...document.querySelectorAll(k)];
const text=(el,v)=>{if(el.textContent!==v)el.textContent=v};
const mix=(x,y,n)=>x+(y-x)*n,clamp=(n,x=0,y=1)=>Math.max(x,Math.min(y,n));
const step=(x,y,n)=>{let f=clamp((n-x)/(y-x));return f*f*(3-2*f)};
const glide=(x,y,n)=>{let f=clamp((n-x)/(y-x));return f*f*f*(10.-15.*f+6.*f*f)};
const tween=(a,b,t)=>a.map((v,k)=>mix(v,b[k],t));
function poseAt(a,b,q,bank=0){
 const v={pivot:tween(a.pivot,b.pivot,q),aspect:mix(a.aspect,b.aspect,q),bearing:mix(a.bearing,b.bearing,q)};
 v.elevation=mix(a.elevation,b.elevation,q)+bank*.422*Math.sin(q*Math.PI);
 v.span=Math.exp(mix(Math.log(a.span),Math.log(b.span),q))*(1+.656*bank*Math.sin(q*Math.PI));
 return v;
}
const lens=(pose,width,height,twist=0)=>{
 let bearing=pose.bearing+twist,elevation=pose.elevation;
 let co=Math.cos(bearing),si=Math.sin(bearing),se=Math.sin(elevation),ce=Math.cos(elevation);
 const span=pose.span*(twist===0?1:1+.16*Math.abs(Math.sin(twist))),pxSize=width/span;
 const side=[-co,0,si],up=[si*se,ce,co*se],forward=[si*ce,-se,co*ce];
 return {side,up,forward,bearing,el:elevation,pivot:pose.pivot,pixel:[2/span,2*pxSize/height],offset:[0,0],lensK:0,pxSize};
};
window.VillaLens=lens;
window.BissenAtelier=({project,ready,queue,prime,reduced,pressed})=>{
 const planes=window.BissenInterior.poses,scope=by('atlas'),pin=one('.atlas-sticky');
 const screen=by('atelierScreen'),clip=by('aperture'),host=by('atlasGL'),drag=one('.roll-model'),spinButton=by('turnCentre');
 const photos=all('.atlas-photo'),menu=all('button[data-vista]'),script=all('.atlas-names>div');
 const points=[.19,.395,.607,.799,.989],windowAt=[[.129,.241],[.349,.445],[.56,.658],[.753,.843],[.944,1.08]];
 const background=[[34,58,50],[81,49,38],[42,60,55],[61,54,49],[32,47,44]];
 const open={pivot:[5.8,1.41,2.265],bearing:.311,elevation:.378,span:14.18,aspect:1.5};
 let last=-1,previous=-1,lastGPU=false,manual=0,grab=null,sort=0,orbit=0,studio=false,wake=false;
 const active=()=>!reduced()&&innerHeight>554;
 function reset(){previous=-1;queue()}
 function orbitMode(on,rotation=0){
  studio=on;orbit=rotation;pressed(spinButton,on);
  text(spinButton,on?'Reset view':'Turn model');
  spinButton.setAttribute('aria-label',on?'Return to the rendered cutaway':'Turn the model by dragging');
  scope.classList.toggle('studio',on);
  reset();
 }
 function seek(i){
  i=clamp(i,0,4);prime();manual=i;
  orbitMode(false);
  if(!active()){reset();return}
  scrollTo({top:scope.getBoundingClientRect().top+scrollY+(scope.offsetHeight-pin.offsetHeight)*points[i],behavior:'smooth'});
 }
 function reveal(i){
  if(sort===i&&last===i)return;
  sort=i;last=i;
  text(by('atlasIndex'),'0'+(i+1));
  by('openAtlas').href='./Gallery/Cutaways/'+planes[i].id+'.webp';
  by('openAtlas').setAttribute('aria-label','Open cutaway, 4,200 pixels wide. '+photos[i].alt);
  script.forEach((v,k)=>{
   const here=k===i;
   v.setAttribute('aria-hidden',String(!here));v.classList.toggle('spoken',here);
   pressed(menu[k],here);
  });
 }
 menu.forEach((b,i)=>{
  b.onclick=()=>seek(i);
  b.addEventListener('keydown',e=>{
   const n={ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:4}[e.key];if(n===undefined)return;
   e.preventDefault();menu[clamp(n,0,4)].focus({preventScroll:true});seek(n);
  });
 });
 by('turnPrevious').onclick=()=>orbitMode(true,orbit-Math.PI/7);
 by('turnNext').onclick=()=>orbitMode(true,orbit+Math.PI/7);
 spinButton.onclick=()=>orbitMode(!studio,studio?0:.311);
 drag.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||!ready())return;
  grab={id:e.pointerId,x:e.clientX,y:e.clientY,a:orbit};drag.setPointerCapture(e.pointerId);
 });
 drag.addEventListener('pointermove',e=>{
  if(!grab||e.pointerId!==grab.id)return;
  const dx=e.clientX-grab.x;if(Math.abs(dx)>5)orbitMode(true,grab.a+dx/Math.max(300,clip.clientWidth)*Math.PI*1.72);
 });
 drag.onpointercancel=drag.onlostpointercapture=drag.onpointerup=()=>{grab=null};
 scope.addEventListener('keydown',e=>{if(e.key==='Escape'&&studio)orbitMode(false)});
 function load(){
  prime();if(wake)return;wake=true;
  photos.forEach(photo=>{
   const online=()=>{photo.dataset.available='yes';reset()};
   photo.loading='eager';
   if(photo.complete&&photo.naturalWidth)online();else photo.addEventListener('load',online,{once:true});
  });
 }
 const io=new IntersectionObserver(events=>{if(events.some(s=>s.isIntersecting)){load();io.disconnect()}},{rootMargin:'100% 0px'});
 io.observe(scope);
 function draw(){
  const span=scope.getBoundingClientRect();
  if(span.top>=innerHeight+18||span.bottom<=-18){previous=-1;return false}
  load();
  const pinMax=scope.offsetHeight-pin.offsetHeight;
  const q=active()?clamp(-span.top/Math.max(1,pinMax)):points[manual];
  let avail=ready();
  if(q===previous&&avail===lastGPU)return span.top<=2&&span.bottom>innerHeight*.9;
  if(studio&&previous>=0&&Math.abs(q-previous)>.00028&&!grab)orbitMode(false);
  previous=q;lastGPU=avail;
  let i=0;
  while(i<4&&q>(windowAt[i][1]+windowAt[i+1][0])*.5)i++;
  if(i!==sort){orbit=0;studio=false;pressed(spinButton,false);scope.classList.remove('studio');text(spinButton,'Turn model');spinButton.setAttribute('aria-label','Turn the model by dragging')}
  reveal(i);
  const mid=points[i],w=windowAt[i],before=q<mid,A=before?i-1:i,B=before?i:i+1;
  let u=A<0?glide(-.012,w[0],q):B>4?1:glide(windowAt[A][1],windowAt[B][0],q);
  const a=A<0?open:planes[A],b=planes[Math.min(4,B)];
  const drift=B>4?0:A<0?.145:[.787,.51,.55,.49][A];
  const pose=avail&&active()?poseAt(a,b,u,drift):planes[i];
  const colour=tween(background[Math.max(0,A)],background[Math.min(B,4)],u).map(Math.round);
  scope.style.setProperty('--room-color',colour.join(' '));
  scope.style.setProperty('--through',String(q));
  const ww=screen.clientWidth,hh=screen.clientHeight;
  const width=Math.min(ww,hh*pose.aspect),height=width/pose.aspect;
  clip.style.width=width+'px';clip.style.height=height+'px';
  const dim=avail&&active()?mix(3.645,1.20,glide(.013,.127,q)):1.2;
  const t=avail&&active()?step(w[0],w[0]+.026,q)*(1-step(w[1]-.024,w[1],q)):1;
  const photo=photos[i],signal=photo.dataset.available==='yes';
  const amount=studio||!signal?0:t;
  photos.forEach((s,j)=>{s.style.visibility=i===j&&amount>.0001?'visible':'hidden'});
  scope.classList.toggle('render-only',!avail);
  clip.style.setProperty('--photo-edge',(100*(1-amount))+'%');
  clip.style.setProperty('--photo-beam',String(4*amount*(1-amount)));
  clip.style.setProperty('--display',String(amount>=.9999?0:1));
  clip.style.setProperty('--shadow',i===0||i===4?'1':'0');
  by('cutline').style.top=amount*100+'%';
  text(by('cutHeight'),dim>3.54?'Full':dim.toFixed(2)+' m');
  if(avail){
   const f=lens(pose,width,height,orbit);
   project(host,{p:6,box:{w:width,h:height},angle:orbit,wire:false,reduced:reduced(),exhibit:1,clip:dim,frame:f},amount<.99999);
   clip.dataset.pose=JSON.stringify({id:i,t:q,frame:f,reveal:amount,section:dim,w:width,h:height,orbit});
  }
  return span.top<3&&span.bottom>innerHeight*.9;
 }
 function preserve(isReduced){
  manual=sort;orbitMode(false);
  return scope.getBoundingClientRect().top+scrollY+(isReduced?0:points[manual]*Math.max(0,scope.offsetHeight-pin.offsetHeight));
 }
 return {draw,reset,preserve};
};
})();
