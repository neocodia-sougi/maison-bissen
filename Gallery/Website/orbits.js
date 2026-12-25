/* A clock in the local coordinate system of the house. Each sample carries the apparent sun vector.
   The final camera is registered to the 29 mm evening exposure including both lens shifts. */
(()=>{
'use strict';
const by=n=>document.getElementById(n),all=n=>[...document.querySelectorAll(n)];
const {start,end,samples,lens:shot,frontage}=window.SolarStudy;
const {radius,centre}=window.SolarGround;
const focus=[centre[0],.02,centre[1]],toR=Math.PI/180,tau=Math.PI*2;
const mix=(x,y,n)=>x+(y-x)*n,clamp=x=>Math.min(1,Math.max(0,x));
const bend=(a,b,t)=>a.map((v,k)=>mix(v,b[k],t));
const ease=t=>t*t*(3-2*t);
const step=(a,b,t)=>ease(clamp((t-a)/(b-a)));
const dir=(e,r,h=-1.935)=>[focus[0]+Math.cos(e)*r,h,focus[2]+Math.sin(e)*r];
const fmt=v=>Math.round(v).toString().padStart(2,'0');
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const text=(el,v)=>{if(el.textContent!==v)el.textContent=v};
const sky=([x,y,z])=>[focus[0]+x*11.41,y*11.41+1.23,focus[2]+z*11.41];
const site=by('day'),stage=site.querySelector('.sun-stage'),host=by('helioGL');
const slider=by('dayMinute'),photo=by('sunPhoto'),labels=by('sunLabels'),legend=by('sunLegend');
const face=all('.sun-buttons button'),timing=face.map(b=>+b.dataset.time);
const frame=shot.aim,sight=frame.map((v,i)=>v-shot.point[i]),length=Math.hypot(...sight);
const target=tau+Math.atan2(sight[0],sight[2]);
const last=.805;
const stages=[
 [330,.486,.666],[535,1.429,.737],[818,2.973,.634],
 [1048,4.421,.804],[1255,5.896,.64],[1319,6.233,.57]
];
const captions=[
 'Sunrise lies beyond the glazed end.',
 'The roof casts its shadow towards the street.',
 'Solar noon falls at 13:38. The sun reaches 63.7°.',
 'The sun moves round to the entrance.',
 'Low light catches the steps and the edge of the roof.',
 'The two lamps frame the entrance.'
];
const markers=Array.from({length:360},(_,i)=>(i-frontage)*toR);
const cardinals=['N','E','S','W'].map(c=>{
 const node=document.createElementNS('http://www.w3.org/2000/svg','text');
 node.textContent=c;labels.append(node);return node
});
const trace=[];
for(let i=0;i<samples.length;i+=7)trace.push(sky(samples[i]));
trace.push(sky(samples.at(-1)));
const plate=by('afterDark');
const query=(m,id)=>{
 let k=1;while(k<stages.length-1&&m>stages[k][0])++k;
 const a=stages[k-1],b=stages[k];
 const t=clamp((m-a[0])/(b[0]-a[0]));
 return mix(a[id],b[id],.46*t+.54*ease(t));
};
function camera(m,slide,ready,width,height){
 const tall=width<=680||width<height*.84;
 const hand=step(.803,.922,slide);
 const x=tall?.50:.641,y=tall?.552:.511;
 const bearing=mix(ready?query(m,1):0,target,hand);
 const elevation=mix(ready?query(m,2):Math.PI*.5,Math.asin(-sight[1]/length),hand);
 const span=Math.min(width*(tall?.806:.637),height*(tall?.411:.669))*(tall?1.042:1.074);
 const frameW=tall?width:Math.max(width,height*16/9);
 const px=mix(span/22.45,frameW*shot.lens/(36*length),hand);
 const v=window.VillaLens({bearing,elevation,span:width/px,pivot:bend([focus[0],2.08,focus[2]],frame,hand)},width,height);
 const cx=mix(width*x,width*.5-shot.shiftX*frameW,hand);
 const cy=mix(height*y,height*.5+shot.shift*frameW,hand);
 v.lensK=hand/length;
 v.offset=[cx*2/width-1.,1.-cy*2/height];
 return v;
}
function dial(f,w,h,sun){
 function project(p){
  const u=[p[0]-f.pivot[0],p[1]-f.pivot[1],p[2]-f.pivot[2]];
  const z=dot(u,f.forward),scale=f.pxSize/(1.+f.lensK*z);
  return [w*(1.+f.offset[0])*.5+scale*dot(u,f.side),h*(1.-f.offset[1])*.5-scale*dot(u,f.up)];
 }
 const xy=p=>p[0].toFixed(2)+' '+p[1].toFixed(2);
 let line='',marks='',rays='',ring='';
 const q=project(sky(sun));
 for(let k=0;k<360;k++){
  const a=markers[k];
  const r=k%90===0?10.16:k%15===0?10.44:k%5===0?10.62:10.805;
  if(k%2===0)ring+=(k===0?'M':'L')+xy(project(dir(a,10.93)));
  if(k%90===0){
   const label=cardinals[k/90],p=project(dir(a,11.67));
   label.setAttribute('x',p[0]);label.setAttribute('y',p[1]);
  }
  marks+='M'+xy(project(dir(a,10.912)))+'L'+xy(project(dir(a,r)));
 }
 for(let i=0;i<trace.length;i++)line+=(i?'L':'M')+xy(project(trace[i]));
 for(let i=360;i<end;i+=60){
  const p=project(sky(samples[i-start]));
  rays+='M'+xy(p)+'h.07';
 }
 const b=project([focus[0],1.23,focus[2]]);
 by('brassLimb').setAttribute('d',ring+'Z');
 by('degreeMarks').setAttribute('d',marks);
 by('ecliptic').setAttribute('d',line);
 by('sunHours').setAttribute('d',rays);
 by('hourArm').setAttribute('d','M'+xy(q)+'L'+xy(b));
 const long=Math.atan2(sun[2],sun[0]),hit=project(dir(long,10.93));
 by('sunPin').setAttribute('transform','translate('+xy(q)+')');
 by('pinStem').setAttribute('x2',hit[0]-q[0]);by('pinStem').setAttribute('y2',hit[1]-q[1]);
 by('meridian').setAttribute('d','M'+xy(project(dir(long,10.05)))+'L'+xy(hit));
 stage.style.setProperty('--pinx',q[0].toFixed(1)+'px');stage.style.setProperty('--piny',q[1].toFixed(1)+'px');
}
window.BissenSun=({project,ready,queue,prime,reduced,pressed})=>{
 let lastQ=-1,lastReady=false,focusMinute=535,pinned=false,manual=.147,lead=-1,restore=-1,activeIndex=-1;
 const travel=()=>!reduced()&&innerHeight>=548;
 const topic=()=>site.getBoundingClientRect().top+scrollY;
 const lengthScroll=()=>Math.max(0,site.offsetHeight-stage.offsetHeight);
 const of=m=>last*(m-start)/(end-start);
 function reset(){lastQ=-1;queue()}
 function jump(q,stepMotion=false){
  prime();manual=q;reset();lead=-1;
  if(!travel())return;
  const target=topic()+lengthScroll()*q;
  if(stepMotion){scrollTo({top:target,behavior:'smooth'})}
  else{
   scrollTo({top:target,behavior:'instant'});
   lead=scrollY;
  }
 }
 slider.addEventListener('input',()=>{jump(of(+slider.value))});
 face.forEach((b,i)=>{b.style.setProperty('--pin',String((timing[i]-start)/(end-start)));b.onclick=()=>jump(of(timing[i]),true)});
 photo.onclick=()=>jump(lastQ<.895?.992:of(restore<start||restore>end?1255:restore),true);

 function draw(){
  const span=site.getBoundingClientRect();
  if(span.top>=innerHeight+18||span.bottom<=-18){lastQ=-1;return false}
  prime();
  const live=travel(),active=ready();
  if(Math.abs(scrollY-lead)>1.1)lead=-1;
  const q=live&&lead<0?clamp(-span.top/Math.max(1,lengthScroll())):manual;
  pinned=span.top<=2&&span.bottom>innerHeight*.9;
  if(lastQ===q&&lastReady===active)return pinned;
  const now=Math.round(mix(start,end,clamp(q/last)));
  const data=samples[now-start],sun=data.slice(0,3);
  const a=data[3],e=data[4],lamps=step(1242,1301,now);
  const h=fmt(Math.floor(now/60)),minute=fmt(now%60);
  const frameTime=h+':'+minute;
  if(lastQ>=0&&lastQ<=last&&q>last)restore=focusMinute;
  lastQ=q;lastReady=active;focusMinute=now;
  const dim=step(.916,.971,q);
  let sel=0;
  while(sel<timing.length-1&&now>(timing[sel]+timing[sel+1])*.5)sel++;
  if(sel!==activeIndex){
   face.forEach((b,i)=>pressed(b,i===sel));
   activeIndex=sel;
  }
  const msg=captions[now<429?0:now<694?1:now<930?2:now<1140?3:now<1295?4:5];
  text(legend,dim>.51?'Light spreads up and down the boards beside the door.':active?msg:'Sun direction in plan. The street is along the lower edge.');
  text(by('heliHours'),h);text(by('heliMinutes'),minute);
  text(by('azimuth'),a.toFixed(1)+'°');text(by('altitude'),e.toFixed(1)+'°');
  text(photo.querySelector('span'),q>=.895?'Return to dial':'Dusk view');
  pressed(photo,q>=.895);
  if(+slider.value!==now)slider.value=now;
  slider.setAttribute('aria-valuetext',frameTime+', altitude '+e.toFixed(1)+' degrees');
  const w=stage.clientWidth,height=stage.clientHeight;
  const v=camera(now,q,active,w,height);
  const flight=step(.817,.9,q);
  const opal=v=>v.map(Math.round).join(' ');
  const warmth=1-step(5,46,e),night=step(1268,1319,now),early=1-step(330,441,now);
  const ground=bend(bend([44,66,64],[97,59,39],warmth),[18,31,53],Math.max(night,.63*early));
  const shine=bend(bend([144,184,177],[255,160,91],warmth),[242,181,125],night);
  const toggle=(s,n)=>stage.style.setProperty(s,String(n));
  toggle('--dusk',dim);toggle('--into',flight);
  toggle('--dial',1-step(.806,.859,q));
  toggle('--desk',opal(ground));toggle('--sky',opal(shine));
  toggle('--day',clamp(q/last));toggle('--cast',1-night*.72);
  if(q<.872)dial(v,w,height,sun);
  stage.classList.toggle('photo',dim>.62);
  stage.classList.toggle('sun-plan',!active);
  const box={w,h:height};
  if(active)project(host,{p:6,box,angle:0,wire:false,reduced:reduced(),exhibit:2,frame:v,sun,lamps},dim<.99999);
  stage.dataset.pose=JSON.stringify({q,now,az:a,elevation:e,sun,lamps,dim,ready:active,box,v});
  return pinned;
 }
 const io=new IntersectionObserver(events=>{if(events.some(s=>s.isIntersecting)){prime();plate.loading='eager';io.disconnect()}},{rootMargin:'120% 0px'});
 io.observe(site);
 return {draw,reset,preserve:v=>{
   manual=Math.max(0,lastQ);reset();lead=-1;
   return topic()+(v?0:lengthScroll()*manual);
 }};
};
})();

