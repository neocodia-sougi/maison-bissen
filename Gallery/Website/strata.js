/* A portable measured section. Display offsets separate whole pieces perpendicular to each cut. */
(()=>{
'use strict';
const by=n=>document.getElementById(n),site=by('strata'),host=by('geoSurface'),surface=by('construction');
const gauge=by('geoMarks'),stage=site.firstElementChild,steps=[...site.querySelectorAll('[data-plane]')];
const {outcrop,cuts}=window.BissenData;
const head=[
 ['Land model','Two lines','in the hill.','The street curves past the entrance. Higher up, a single railway crosses the slope at an angle.','Street to rail','The rail height is approximate.'],
 ['Cut lines','In four','pieces.','Three cuts divide the model. The same wall sits at a different distance from the house in each slice.','A   /   B   /   C','Pieces separate for the study.'],
 ['Section A','By the','bedroom.','Of the three cuts, this has the widest terrace. A little over two metres of stone separate the house from the wall.','2.198 m','Terrace depth at A'],
 ['Section B','Past the','office.','Through the next cut the bank draws closer. The office stays clear, with just the fitted wardrobe.','1.506 m','Terrace depth at B'],
 ['Section C','At the','living room.','Here the stone narrows to a strip. The window looks back into the shallow cut in the hill.','0.925 m','Terrace depth at C'],
 ['Threshold','Holding','the bank.','The wall rises 700 mm above the floor. The earth reaches the back of it while the paving falls away from the house.','+700 mm','Illustrative wall and ground section']
];
const mix=(x,y,n)=>x+(y-x)*n,clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x));
const blend=(a,b,t)=>a.map((v,k)=>mix(v,b[k],t));
const ease=t=>t*t*(3-2*t);
const step=(a,b,t)=>ease(clamp((t-a)/(b-a)));
const toDeg=Math.PI/180;
function layout(u,w,h,yaw){
 const tall=w/h<=1.1||w<700;
 const gap=step(0,.92,u)*(1.-step(1.02,2.,u));
 const offset=[-6.15,-2.14,1.96,6.03];
 const shift=offset.map((v,i)=>{
  const fall=step(1.07+i,1.885+i,u);
  return [v*gap-6.45*fall,(i===1||i===2?.86:0)*gap-27*fall,-13.75*fall];
 });
 shift[3]=[offset[3]*gap,0,0];
 for(let i=0;i<3;i++)if(u>=1.94+i)shift[i]=null;
 const view=[
  [7.6,1.67,8.16,tall?14:63,tall?51:24,42.,tall?31:21.5],
  [6.8,1.4,8.5,tall?30:45,tall?46:32,tall?47:49,tall?39:33.1],
  [2.172,1.22,2.1,65,21,18.3,9.52],
  [5.083,1.27,2.36,74,15,14.83,7.77],
  [7.529,1.29,2.39,80,10,12.33,6.78],
  [7.529,.317,5.04,89.25,1.95,4.14,2.24]
 ];
 const i=clamp(Math.floor(u),0,4),t=clamp(u-i),f=.14*t+.86*ease(t);
 const a=view[i],b=view[i+1],m=blend(a,b,f);
 const swing=Math.sin(t*Math.PI)*(i===0?1:i===1?-1:.43);
 const pivot=m.slice(0,3),bearing=(m[3]+swing*12)*toDeg,elevation=(m[4]+swing*6)*toDeg;
 const sx=Math.exp(mix(Math.log(a[5]),Math.log(b[5]),f)),sy=Math.exp(mix(Math.log(a[6]),Math.log(b[6]),f));
 const span=Math.max(sx/(tall?.946:.867),sy*(w/h)/(tall?.436:.664))*(1+.141*Math.abs(swing));
 const frame=window.VillaLens({pivot,bearing,elevation,span},w,h,yaw);
 const mid=tall?.514:.537;
 frame.offset=[(tall?0:.166)*step(1.42,2.1,u)*(1-step(3,4,u))+(tall?.04:.129)*step(3.84,4.84,u),1.-mid*2];
 // At rest use the evaluated Blender transform, including the small translation
 // left by saving the orthographic camera in single precision.
 if(yaw===0&&Math.abs(u-Math.round(u))<.000001){
  const k=(tall?['upright','open','A','B','C','wall']:['slope','parts','A','B','C','wall'])[Math.round(u)];
  const A=window.BissenData.impressions[k].projection;
  const column=n=>[A[0][n],A[2][n],-A[1][n]],origin=column(3);
  frame.side=column(0);frame.up=column(1);frame.forward=column(2).map(x=>-x);
  frame.image=frame.offset.slice();
  frame.offset=[frame.side,frame.up].map((v,n)=>frame.image[n]+v.reduce((sum,z,j)=>sum+z*(frame.pivot[j]-origin[j]),0)*frame.pixel[n]);
 }
 return {frame,shift};
}
window.BissenStrataPose=layout;
window.BissenStrata=({prime,warm,ready,project,reduced,pressed,queue,cut})=>{
 let last='',index=-1,touch=null,angle=0,p=0,hand=0;
 const reset=()=>{last='';queue()};
 function jump(i){
  if(reduced()){hand=i;reset();return}
  window.scrollTo({top:scrollY+site.getBoundingClientRect().top+(site.offsetHeight-stage.offsetHeight)*i/5,behavior:'smooth'});
 }
 function place(){
  return scrollY+site.getBoundingClientRect().top+(reduced()?0:(site.offsetHeight-stage.offsetHeight)*p/5);
 }
 steps.forEach((b,j)=>{
  b.onclick=()=>jump(j);
  b.onkeydown=e=>{
   const i=({ArrowLeft:Math.max(0,j-1),ArrowRight:Math.min(5,j+1),Home:0,End:5})[e.key];if(i==null)return;
   e.preventDefault();steps[i].focus({preventScroll:true});jump(i);
  }
 });
 let readingPlan=false;
 by('geoSheet').addEventListener('click',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
  readingPlan=true;cut(index<2?2:clamp(index-2,0,2));
 });
 const unlock=()=>{readingPlan=false};
 ['wheel','touchstart','keydown','pointerdown'].forEach(ev=>window.addEventListener(ev,unlock,{passive:true}));
 by('geoLeft').onclick=()=>{angle-=.23;reset()};
 by('geoRight').onclick=()=>{angle+=.23;reset()};
 by('geoReset').onclick=()=>{angle=0;reset()};
 const hold=by('geoMove');
 hold.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  touch={x:e.clientX,angle};hold.setPointerCapture(e.pointerId);
 };
 hold.onpointermove=e=>{if(touch){angle=touch.angle+(e.clientX-touch.x)*4.2/hold.clientWidth;reset()}};
 hold.onpointerup=hold.onpointercancel=hold.onlostpointercapture=()=>{touch=null};
 window.addEventListener('strata-composed',reset);
 const pins=Array.from({length:3},()=>{
  const t=document.createElement('span');t.className='geo-tag';t.innerHTML='<span></span><i></i>';gauge.append(t);return t;
 });
 const photos=window.BissenData.impressions,bank=new Map(),over=by('geoPrint'),original=by('geoOriginal'),g=by('geoGauge');
 const frameName=(i,w,h)=>(w/h<=1.1||w<700?['upright','open','A','B','C','wall']:['slope','parts','A','B','C','wall'])[i];
 function look(name){
  if(!photos[name])return null;
  const full=photos[name];
  const a=full.small&&stage.clientWidth<=754&&stage.clientWidth*Math.max(1,devicePixelRatio)<=1650?full.small:full;
  if(bank.get(name)?.src===a.img)return bank.get(name);
  let card={name,im:new Image(),ready:false,src:a.img};
  const im=card.im;im.alt='';im.decoding='async';im.dataset.photo=name;
  bank.set(name,card);
  im.onload=()=>{
   if(bank.get(name)!==card)return;
   if(im.naturalWidth===a.w&&im.naturalHeight===a.h){card.ready=true;reset()}
  };
  im.src=a.img;
  return card;
 }
 function impression(i,c,w,h,active,low){
  const name=frameName(i,w,h),a=photos[name],card=look(name);
  const still=!active||Math.abs(i-p)<.00001&&angle===0;
  const show=!!(card?.ready&&still);
  original.hidden=!a.paper;
  if(a.paper){original.href=a.paper;original.setAttribute('aria-label','Open the 4,200 pixel render. '+a.desc)}
  const next=frameName(Math.min(5,i+1),w,h),prev=frameName(Math.max(0,i-1),w,h);
  for(const key of bank.keys())if(key!==next&&key!==prev&&key!==name)bank.delete(key);
  if(active&&!low&&card?.ready&&Math.abs(i-p)>.03)look(i<p?next:prev);
  if(!show){
   if(over.firstChild)over.replaceChildren();
   return null;
  }
  const f=c.frame,centre=f.image||f.offset,ww=f.pxSize*a.span,l=(1+centre[0])*w*.5,t=(1-centre[1])*h*.5;
  let im=card.im;
  Object.assign(im.style,{width:ww+'px',height:ww*a.h/a.w+'px',left:l+'px',top:t+'px'});
  over.dataset.display=active?'pair':'flat';over.dataset.soft=String(i>=2);
  if(over.firstChild!==im){
   over.replaceChildren(im);
   if(!low&&active&&im.animate)im.animate([{opacity:0},{opacity:1}],{duration:288,easing:'cubic-bezier(.33,.04,.5,.99)'});
  }
  return {name,width:ww,height:ww*a.h/a.w,l,t};
 }
 function rule(i,pt,al,w,h){
  g.style.opacity=0;
  if(i<2||al<.035||Math.abs(angle)>.495)return;
  const ground=cuts[Math.min(i-2,2)];
  const x=ground.cut_x_m,z=4.53+ground.terrace_depth;
  const wall=i===5,n=wall?3:i-1;
  let a,b;
  if(wall){
   a=pt(n,[x,0,z+.24]);b=pt(n,[x,ground.retaining_height,z+.24]);
  }else{
   a=pt(n,[x,0,4.53]);b=pt(n,[x,0,z]);
  }
  if(!a||!b)return;
  const dist=Math.hypot(a[0]-b[0],a[1]-b[1]);
  if(dist<17)return;
  const dx=wall?clamp(dist*.365,18,w*.13):0,dy=wall?0:clamp(dist*.42,18,h*.073);
  const shift=v=>[v[0]+dx,v[1]+dy];
  const start=shift(a),end=shift(b);
  if(Math.max(start[1],end[1])>h*.803||Math.max(start[0],end[0])>w*.958)return;
  const from=v=>'M'+v.join(' '),to=v=>'L'+v.join(' ');
  const dash=v=>from([v[0]-3.4,v[1]+3.4])+to([v[0]+3.4,v[1]-3.4]);
  g.firstElementChild.setAttribute('d',from(a)+to(start)+to(end)+to(b)+dash(start)+dash(end));
  g.querySelectorAll('circle').forEach((el,j)=>{
   const v=j?b:a;el.setAttribute('cx',v[0]);el.setAttribute('cy',v[1]);
  });
  g.style.opacity=al;
 }
 function marks(i,pose,w,h,active){
  const {frame:f,shift}=pose;
  const {side,up,offset,pivot,pxSize}=f;
  const dot=(a,b)=>a.reduce((s,n,j)=>s+n*b[j],0);
  const coord=(n,xyz)=>{
   if(!shift[n])return null;
   const r=xyz.map((e,j)=>e+shift[n][j]-pivot[j]);
   return [(1+offset[0])*w*.5+dot(side,r)*pxSize,(1-offset[1])*h*.5-dot(up,r)*pxSize];
  };
  const strength=active?1-step(.25,.457,Math.abs(i-p)):1;
  rule(i,coord,strength,w,h);
  let entries=[];
  if(i===0)entries=[['Street',3,[13.,-.38,-6.5]],['Railway',2,[6.54,5.84,20.23]]];
  if(i===1)entries=cuts.map((x,j)=>[x.section,j+1,[x.cut_x_m,3.54,2.265]]);
  if(i>=2&&i<5){const x=cuts[i-2];entries=[[x.section,i-1,[x.cut_x_m,3.54,2.265]]]}
  if(i===5)entries=[['Floor',3,[7.529,0,4.233]],['+700 mm',3,[7.529,.70,5.574]]];
  pins.forEach((pin,n)=>{
   const entry=entries[n],q=entry&&shift[entry[1]];
   if(!q){pin.style.opacity=0;return}
   const [x,y]=coord(entry[1],entry[2]);
   pin.firstElementChild.textContent=entry[0];
   pin.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-100%)';
   const across=pin.clientWidth/2+6;
   pin.style.opacity=String((x>across&&x<w-across&&y>h*.211&&y<h*.8)?strength:0);
  });
 }
 function draw(){
  const r=site.getBoundingClientRect();
  if(r.top<innerHeight*2.7&&r.bottom>-innerHeight){prime();if(ready())warm();if(r.top>=innerHeight&&bank.size===0)look(frameName(0,stage.clientWidth,stage.clientHeight))}
  if(r.top>=innerHeight+6||r.bottom<=-5){last='';readingPlan=false;return false}
  const w=stage.clientWidth,h=stage.clientHeight,low=reduced();
  if(!w||!h)return false;
  const val=low?hand:clamp(-r.top/Math.max(1,r.height-h))*5;
  const rem=val%1;
  p=low?val:Math.floor(val)+mix(step(.048,.952,rem),clamp((rem-.048)/.904),.54);hand=Math.round(p);
  const i=Math.round(p);
  const active=ready()&&surface.dataset.strata==='ready';
  const key=[w,h,low,active,angle,p].join(' ');
  if(key!==last){
   last=key;
   site.dataset.land=active?'ready':'illustration';
   if(i!==index){
    const sign=Math.sign(i-index);index=i;
    const [n,a,b,d,v,k]=head[i];
    by('geoCount').textContent=String(i+1).padStart(2,'0')+'    /    '+n;
    by('geoHeadline').innerHTML=a+' <em>'+b+'</em>';
    by('geoLead').textContent=d;by('geoMetric').textContent=v;by('geoReason').textContent=k;
    if(!low&&by('geoHeadline').animate){
     [by('geoHeadline'),by('geoLead'),by('geoMetric')].forEach((e,j)=>{
      e.getAnimations().forEach(m=>m.cancel());
      e.animate([{opacity:.06,transform:'perspective(620px) translateY('+(sign*.51)+'em) rotateX('+(-sign*32)+'deg)',clipPath:'inset(0% 0% 52% 0%)'},{opacity:1,transform:'perspective(620px) translateY(0em) rotateX(0deg)',clipPath:'inset(-25% -10% -30% -5%)'}],{duration:520,delay:j*41,fill:'backwards',easing:'cubic-bezier(.18,.7,.25,1)'});
     });
    }
    steps.forEach((btn,j)=>pressed(btn,i===j));
    if(i>1&&!readingPlan)cut(Math.min(2,i-2));
   }
   stage.style.setProperty('--station',p*100/6+'%');
   stage.style.setProperty('--wash',step(1.3,1.9,p));
   stage.style.setProperty('--hood',step(4.09,4.66,p));
   const c=active?layout(p,w,h,angle):layout(i,w,h,0);
   const v=[-.448,.773,-.51],len=Math.hypot(...v);
   if(active){
    project(host,{p:6,wire:false,angle,box:{w,h},exhibit:3,reduced:low,...c,sun:v.map(n=>n/len)},true);
   }
   const plate=impression(i,c,w,h,active,low);
   marks(i,c,w,h,active);
   stage.dataset.pose=JSON.stringify({p,i,active,w,h,...c,plate,angle});
  }
  return r.top<1&&r.bottom>h-1;
 }
 return {draw,place};
};
})();

