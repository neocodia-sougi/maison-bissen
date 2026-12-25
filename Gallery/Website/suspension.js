/* Suspended / a maquette and the entrance photograph share a lens. */
(()=>{
'use strict';
const clamp=x=>Math.max(0,Math.min(1,x)),mix=(x,y,k)=>x+(y-x)*k;
const blend=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k));
const ease=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const {sin,cos,PI}=Math;
const numeric=(e,k,x)=>{e.setAttribute(k,typeof x==='number'?x.toFixed(3):x)};
function release(p,spread,breathe=0){
 const clad=1-ease(.447,.706,p);
 const crown=ease(.038,.165,p)*(1-ease(.535,.676,p));
 const trolley=ease(.085,.234,p)*(1-ease(.455,.631,p));
 const skin=ease(.084,.223,p)*(1-ease(.28,.387,p));
 return row=>{
  const [a,b,c,d,x,y,z,dx,dy,dz,r,k]=row;
  const phase=clamp(x/11.6),f=1-phase;
  const weight=spread*(1+.043*breathe);
  const seal=1-ease(.052+.044*phase,.205+.055*phase,p);
  let u=0,v=0,w=0,turn=0;
  if(k===2){
   v=-.55*weight*(1-ease(.025+.14*f,.194+.189*f,p));
  }else if(k===3){
   v=-.55*weight*(1-ease(.06,.274,p));
  }else if(k===4||k===6){
   u=Math.sign(dx)*weight*((k===6?.79:.61)*seal);
   w=Math.sign(dz)*weight*((k===6?.79:.61)*seal);
   v=weight*.57*(1-ease(.084,.224,p));
  }else if(k===5||k===7||k===8){
   v=weight*.57*(1-ease(.084,.224,p));
  }else if(k===9){
   const order=(a-3.094)/.485;
   const wave=1-ease(.28+.26*order,.53+.18*order,p);
   let dist=weight*(1.304*wave+.257*clad*(.5+.5*cos(order*PI*2+breathe))+skin*(.78+.21*cos(order*PI*2.+p*11.)));
   u=Math.sign(dx)*dist;w=Math.sign(dz)*dist;
   v=weight*(.57*(1-ease(.12,.32,p))+.31*wave*sin(order*PI));
  }else if(k===10){
   v=weight*(dy<2?1.77:2.683)*(1-ease(dy<2?.36:.458,dy<2?.627:.704,p));
  }else if(k===11){
   v=weight*(2.683*(1-ease(.458,.704,p))+(.69+.24*cos(phase*PI*2-.5+breathe))*(1-ease(.436+.148*f,.644+.106*f,p)));
  }else if(k===12){
   w=(dy<1?1.865:1.824)*Math.sign(dz)*weight*(1-ease(.46,.742,p));
   v=weight*(dy<1?.52:1.54)*(1-ease(.48,.723,p));
  }
  if(k===10||k===11){v+=crown*4.8;w+=trolley*11.6}
  return [u,v,w,turn];
 };
}
function frameFor(view,q,yaw,pitch,scale,settle){
 const {w,h,small,photo}=view;
 const shot=window.BissenData.fromStreet,f=shot.aim,sight=f.map((x,j)=>x-shot.point[j]),dist=Math.hypot(...sight);
 const end=Math.atan2(sight[0],sight[2]);
 const dock=ease(.565,.839,q);
 const depart=ease(.013,.263,q),bank=ease(.221,.629,q);
 const bearing=mix(-.688+1.154*depart-1.162*bank+yaw,end,dock);
 const el=mix(.376+.933*ease(.072,.311,q)-1.046*ease(.337,.649,q)+pitch,Math.asin(-sight[1]/dist),dock);
 const sn=sin(bearing),cs=cos(bearing),t=sin(el),b=cos(el);
 const forward=[sn*b,-t,cs*b],up=[sn*t,b,cs*t],side=[-cs,0,sn];
 const centre=[5.805,2.52+1.14*(1-settle)-.92*ease(.116,.465,q),1.912-1.44*ease(.106,.312,q)+1.55*ease(.36,.657,q)];
 const pivot=blend(centre,f,dock);
 const px0=Math.min(w*(small?.911:.749)/16.21,h*(small?.471:.598)/11.48);
 const px1=Math.min(w*(small?.974:.888)/16.1,h*.787/14.81);
 const px2=photo.width*shot.lens/(36*dist);
 const pxPartial=Math.min(w*(small?.907:.849)/15.4,h*.728/10.86);
 const pxSize=mix(mix(mix(px0*scale,px1,ease(.084,.252,q)),pxPartial,ease(.36,.569,q))*(1+.106*ease(.41,.69,q)),px2,dock);
 const offset=blend([0,(small?.044:-.102)+(small?.022:.127)*depart-.097*bank],[(photo.x+.5*photo.width)*2/w-1,1.-(photo.y+photo.width*(9/32+shot.shift))*2/h],dock);
 const lensK=mix(.013+.006*depart,1/dist,dock);
 return {side,up,forward,pivot,bearing,el,pixel:[2*pxSize/w,2*pxSize/h],offset,lensK,pxSize};
}
function project(v,F,w,h){
 const d=v.map((a,i)=>a-F.pivot[i]),s=F.pxSize/(1.+F.lensK*dot(d,F.forward));
 return [w*(.5+.5*F.offset[0])+dot(d,F.side)*s,h*(.5-.5*F.offset[1])-dot(d,F.up)*s];
}
function setView(host){
 const plate=host.querySelector('.cover-plate').getBoundingClientRect(),fit=host.querySelector('.cover-in').getBoundingClientRect();
 const [ax,ay]=getComputedStyle(host.querySelector('.cover-plate')).objectPosition.split(' ').map(x=>parseFloat(x)/100);
 const width=Math.max(plate.width,plate.height*16/9);
 return {w:fit.width,h:fit.height,small:fit.width<680&&fit.height>fit.width,photo:{width,x:plate.x-fit.x+(plate.width-width)*ax,y:plate.y-fit.y+(plate.height-width*9/16)*ay}};
}
window.SuspensionGeometry={release,frameFor,project};
window.BissenSuspension=function({host,prime,ready,queue,project:paint}){
 const one=s=>host.querySelector(s),stage=one('#suspension'),glass=one('#suspensionGL');
 const launch=one('#sweepHouse'),caption=one('#sweepCaption'),pause=one('#motionKey'),drag=one('#turnPendant');
 const ink=one('#threads'),rack=one('#rackTrail'),bead=one('#rackBead'),measure=one('#indication');
 const paper=window.BissenProofDesk(glass,stage);
 const steps=[0,.17,.312,.466,.614,.745,1];let quiet=false,selected=0;
 const ticks=one('#indexMarks'),origin=one('.struck'),line=one('#verticals'),orbit=one('#horizon'),slope=one('#horizon2');
 const title=Array.from(one('.bigName div').children),words=one('.cover-content');
 const shaft=one('#turnLength'),dial=one('.edgeStamp');
 const labels=['In suspension','The plan','Cladding','Ridge line'];
 let time0=null,on=false,frozen=false,ix=-1,q=0,box,raf=0,t0=0,age=0,lastPaint=-1,settled=0,snapshot=false;
 let target=0,yaw=0,tilt=0,turn=0,grip=null,holding=false,auto=false,base=0,distance=0,dragged=false,trace=false,visible=false;
 const update=(k,x)=>stage.style.setProperty('--'+k,x);
 ticks.innerHTML=Array.from({length:196},(_,i)=>'<path d="M500 .4V'+(i%7===0?13:5)+'" transform="rotate('+(i*360/196)+' 500 500)"/>').join('');
 const letters=title.map((el,i)=>[el,i]);
 function lines(F,fly,s,q,w,h,b){
  const at=v=>project(v,F,w,h);
  const pack=a=>a.map(v=>v.toFixed(2)).join(' ');
  const path=a=>'M'+a.map(p=>pack(at(p))).join('L');
  const top=fly([0,0,0,0,0,0,0,0,2.85,0,0,10])[1]+2.756;
  if(!line.firstChild)line.innerHTML='<path/>';
  const verticals=[];
  line.style.opacity=.62*(1-ease(.035,.136,q))+.51*ease(.576,.655,q);
  for(const x of [0,11.6])for(const z of [0,4.53])verticals.push(path([[x,-.3,z],[x,top,z]]));
  numeric(line.firstChild,'d',verticals.join(''));
  const arc=(start,end,r,up)=>{
   const p=[];
   for(let j=0;j<=96;j++){
    const a=mix(start,end,j/96);p.push([5.8+r*cos(a),up,2.265+.765*r*sin(a)]);
   }
   return path(p);
  };
  numeric(orbit,'d',arc(.037*PI,1.58*PI,8.48,-1.03));
  numeric(slope,'d',arc(.642,5.58,8.736,-1.03));
  const key=q<.068?0:q<.345?1:q<.574?2:3;
  const f=F.side[0]<0?.085:11.54;
  const p=at([[f,top+.04,.05],[4.05,1.98,.31],[f,1.37,-.43],[f,Math.min(3.54,top+.73),2.24]][key]);
  const m=measure.getBoundingClientRect(),pos=stage.getBoundingClientRect();
  const x=m.left-pos.left-15,y=m.top-pos.top+m.height*.5;
  numeric(rack,'d','M'+pack(p)+' L'+pack([mix(p[0],x,.55),y])+'H'+x);
  numeric(bead,'cx',p[0]);numeric(bead,'cy',p[1]);
  if(ix!==key){ix=key;measure.children[0].textContent='0'+(ix+1)+' / 04';measure.children[1].textContent=labels[ix]}
 }
 function animate(now){
  raf=0;if(!on||document.hidden||stage.hidden)return;
  if(!box)layout();
  const {w,h,small}=box;
  if(!w||!h)return;
  if(time0===null)time0=now;
  const step=Math.min(56,Math.max(0,now-t0));t0=now;
  if(!frozen)age+=step;
  const full=ready()&&!quiet;
  const t=quiet?3:age/1000;
  const in0=frozen?1:ease(0,1.79,t);
  const intro=1-Math.pow(1-Math.min(1,t/1.94),3.49);
  const float=sin(t*.72)*.052;
  yaw=quiet?target:mix(yaw,target,1-Math.exp(-.014*step));
  tilt=mix(tilt,turn,1-Math.exp(-.008*step));
  const orbitYaw=(yaw+float-.79*(1-intro))*(1-ease(.093,.562,q));
  const pack=1+.088*(1-in0);
  const zoom=1.-.139*(1-intro);
  const F=frameFor(box,q,orbitYaw,(tilt+.031*(1-in0))*(1-ease(.1,.488,q)),zoom,intro);
  const fly=release(q,pack,cos(t*.744));
  const writing=(1-ease(.007,.236,q));
  for(let [el,i]of letters){
   const f=frozen?1:ease(.035+i*.066,.93+i*.064,t);
   el.style.transform='translate3d(0,'+((1-f)*.58*100-(1-writing)*(i%2?.34:.24)*100)+'%,0) rotate('+((1-f)*6.-(1-writing)*(i-3)*3.2)+'deg)';
   el.style.opacity=.15+.85*f;
  }
  update('inscription',writing);update('enlarge',1+.158*(1-writing));
  update('notch',1-ease(.185,.726,q));
  update('lines',(trace&&!full?0:ease(.436,1.89,t))*(1-ease(.666,.754,q)));
  update('topFade',Math.round(Math.max(Math.min(w*.059,86),54)*(1-ease(.625,.815,q)))+'px');
  update('falloff',Math.round(Math.max(Math.min(w*.105,143),101)*(1-ease(.625,.815,q)))+'px');
  update('floorTone',.89*(1-ease(.535,.797,q)));
  update('hint',!dragged&&!frozen&&!quiet?ease(2.36,3.33,t)*(1-ease(.003,.084,q)):0);
  update('buttons',quiet?1:1-ease(.761,.839,q));update('storyWords',1-ease(.057,.143,q));
  one('.editionRight').inert=q>.11;
  origin.style.transform='translate(-50%,-50%) rotate('+(-6+t*1.12+q*63)+'deg)';
  if(full){
   paper.close();
   lines(F,fly,pack,q,w,h,t);
   const opts={exhibit:4,p:5,angle:orbitYaw,wire:trace,flight:fly,box:{w,h},frame:F,immediate:true,fine:snapshot,lowMotion:false};
   paint(glass,opts,true);
   stage.dataset.engine='cast';
  }else{
   stage.dataset.engine='print';
   const pull=paper.present(box,q,yaw,trace);
   lines(pull.F,release(pull.p,1,0),1,pull.p,w,h,t);
  }
  const need=full&&!frozen&&!holding&&q<.733;
  const drift=Math.abs(yaw-target)>.00013||Math.abs(tilt-turn)>.00014;
  if(!quiet&&(need||drift||t<2.1&&!frozen)){snapshot=false;raf=requestAnimationFrame(animate)}
  else if(!snapshot){snapshot=true;raf=requestAnimationFrame(animate)}
 }


 function request(){
  snapshot=false;if(!raf&&on&&!document.hidden)raf=requestAnimationFrame(animate);
 }
 function layout(){
  box=setView(host);
  numeric(ink,'viewBox','0 0 '+box.w+' '+box.h);
  request();
 }
 function stop(){
  if(!auto)return;
  auto=false;
  launch.setAttribute('aria-label','Play the assembly through to the rendered view');
  caption.textContent='Scroll to assemble';
 }
 const abort=()=>stop();
 for(const event of ['pointerdown','touchstart','wheel'])window.addEventListener(event,e=>{if(!launch.contains(e.target))stop()},{passive:true});
 window.addEventListener('keydown',e=>{if(!['Enter',' '].includes(e.key))stop()});
 function run(now){
  if(!auto)return;
  if(document.hidden||holding){stop();return}
  if(!base)base=now;
  const u=clamp((now-base)/Math.max(1350,7210*(1.-distance)));
  const v=distance+(1.-distance)*(u*u*(3-2*u));
  window.scrollTo({top:Math.round(v*length()),behavior:'instant'});
  if(u===1){stop();return}
  requestAnimationFrame(run);
 }
 launch.onclick=()=>{
  if(quiet){
   selected=Math.min(steps.length-1,selected+1);target=0;turn=0;queue();
   if(selected===steps.length-1)requestAnimationFrame(()=>host.querySelector('.scroll-in').focus({preventScroll:true}));
   return
  }
  if(auto){stop();return}
  distance=clamp(scrollY/length());base=0;auto=true;
  launch.setAttribute('aria-label','Pause assembly');caption.textContent='Pause';
  requestAnimationFrame(run);
 };
 pause.onclick=()=>{
  frozen=!frozen;
  if(frozen&&age<1980)age=1980;
  stage.dataset.motion=frozen?'off':'on';
  pause.setAttribute('aria-pressed',String(frozen));pause.setAttribute('aria-label',(frozen?'Resume':'Pause')+' model motion');request();
 };
 drag.addEventListener('pointerdown',e=>{
  if(e.button!==0||grip||q>.552)return;
  grip={id:e.pointerId,x:e.clientX,y:e.clientY,a:target};
  drag.setPointerCapture(e.pointerId);
 });
 drag.addEventListener('pointermove',e=>{
  if(grip?.id===e.pointerId){
   const d=(e.clientX-grip.x)/Math.max(297,box.w)*5.92;
   target=grip.a+d;dragged=true;turn=quiet?0:clamp(.5+(grip.y-e.clientY)/box.h)*.44-.22;request()
  }else if(!grip&&!quiet&&!frozen&&e.pointerType==='mouse'&&q<.1){
   turn=(e.clientY/box.h-.5)*.167;request();
  }
 });
 drag.addEventListener('pointerleave',()=>{if(!grip){turn=0;request()}});
 const letGo=e=>{if(grip?.id===e.pointerId){grip=null;turn=0;request()}};
 for(const k of ['pointerup','pointercancel','lostpointercapture'])drag.addEventListener(k,letGo);
 drag.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','Home','Enter',' '].includes(e.key))return;
  e.preventDefault();dragged=true;
  target=e.key==='Home'?0:target+(e.key==='ArrowLeft'?-1:1)*(!quiet&&ready()?.411:2*PI/9);request()
 });
 for(let home of document.querySelectorAll('a[href="#bissen"]')){
  home.addEventListener('click',()=>{selected=0;target=yaw=tilt=turn=0;dragged=false;stop();queue()});
 }
 const length=()=>Math.round(host.querySelector('.cover-in').offsetHeight*(matchMedia('(max-width:680px)').matches?2.34:2.60));
 function tick(y,reduced,tracing,dialog){
  const run=reduced?0:length();
  if(reduced!==quiet){stop();quiet=reduced;selected=0;target=yaw=tilt=turn=0;stage.classList.toggle('firm',quiet)}
  q=run?clamp(y/run):steps[selected];
  trace=tracing;
  holding=!!dialog;
  const show=q<.99999;
  on=show&&!holding&&(reduced?y<host.offsetHeight+1:true);
  stage.hidden=!show;
  if(show){
   if(!quiet)prime();
   if(!visible){box=null;visible=true;t0=performance.now()}
   const wipe=ease(.809,.998,q);
   stage.style.clipPath=wipe?'polygon(0 0, '+(110-125*wipe)+'% 0, '+(100-125*wipe)+'% 100%, 0 100%)':'none';
   stage.style.opacity=1-ease(.925,1,q);
   stage.inert=q>.82;
   const supports=ready()&&!quiet;
   pause.hidden=!supports||q>.11;
   drag.hidden=supports?q>.545:q>.05;
   stage.dataset.motion=quiet||frozen?'off':'on';
   stage.classList.toggle('is-turning',q>.055&&q<.74);
   if(!auto){
    const text=quiet?(selected===steps.length-2?'See the house':'Next stage'):'Scroll to assemble';
    if(caption.textContent!==text)caption.textContent=text;
    launch.setAttribute('aria-label',quiet?(selected===steps.length-2?'See the rendered house':'Next stage of assembly, '+(selected+2)+' of '+steps.length):'Play the assembly through to the rendered view');
   }
   numeric(shaft,'stroke-dashoffset',1.-q);
   if(y<3)distance=auto?distance:0;
   if(!box)layout();
   request();
  }else if(visible){visible=false;paper.close();cancelAnimationFrame(raf);raf=0;turn=target=0;yaw=tilt=0}
  if(holding||reduced)stop();
  host.classList.toggle('jig-up',q<.855);
  host.classList.toggle('jig-full',show);
  return {run,q,show};
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();cancelAnimationFrame(raf);raf=0}else{t0=performance.now();request()}});
 return {tick,layout};
};
})();
