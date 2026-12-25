/* Fold a single registered pair of prints along eight parallel panels of equal width.
   The final plane is a plain pair of images, with no animated scale or canvas resolution. */
(()=>{
 'use strict';
 const section=document.getElementById('line');
 if(!section)return;
 const root=document.documentElement;
 const $=s=>section.querySelector(s),display=$('.ink-display'),scene=$('.ink-scene'),surface=$('.ink-surface'),crease=$('.ink-crease'),slider=$('.ink-slider'),shadow=$('.ink-shadow');
 const plate=document.createElement('div'),pleats=document.createElement('div'),folds=[];
 const base=new URL('./Gallery/Website/media/',document.baseURI);
 function image(letter){
  const pic=new Image();pic.alt='';pic.decoding='async';pic.width=1920;pic.height=1080;pic.draggable=false;
  pic.src=new URL('paper-13'+letter+'.jpg',base).href;return pic;
 }
 let planned=false,ready=false,near=false,user=null,id=null,
     q=0,fold=0,balance=.486,limit=0,cover=null,w=0,request=0,which='',before=0,changes=0;
 const clamp=x=>Math.min(1,Math.max(0,x));
 const smooth=x=>clamp(x)*clamp(x)*(3-2*clamp(x));
 function show(amount){
  balance=Math.round(clamp(amount)*1920)/1920;
  if(balance===cover)return;cover=balance;
  scene.style.setProperty('--coverage',(100*balance)+'%');
  const percent=Math.round(balance*100);
  slider.setAttribute('aria-valuenow',percent);
  slider.setAttribute('aria-valuetext',percent+'% drawing, '+(100-percent)+'% render');
 }
 async function start(){
  if(planned)return;planned=true;
  const a=image('a'),b=image('b');
  try{
   await Promise.all([a.decode(),b.decode()]);
   plate.className='ink-flat';plate.append(b,a);pleats.className='ink-pleats';
   const imgs=[];
   for(let i=0;i<8;i++){
    const leaf=document.createElement('div');leaf.className='ink-slice';
    const A=a.cloneNode(),B=b.cloneNode();
    leaf.append(B,A);imgs.push(A,B);pleats.append(leaf);folds.push(leaf);
   }
   crease.append(pleats,plate);
   await Promise.all(imgs.map(pic=>pic.decode()));
   ready=true;measure();queue();
  }catch(e){section.dataset.fallback='still';slider.tabIndex=-1}
 }
 function measure(){
  w=surface.getBoundingClientRect().width;
  limit=section.offsetHeight-display.offsetHeight;
  scene.style.setProperty('--stock',w+'px');
  surface.style.perspective=3.25*w+'px';
  folds.forEach((f,i)=>f.style.setProperty('--cut',-w*i/8+'px'));
  queue();
 }
 function mode(next){
  if(which===next)return;
  crease.dataset.loaded=which=next;
  slider.setAttribute('aria-disabled',next!=='show');
  slider.tabIndex=next==='show'?0:-1;
 }
 function update(){
  request=0;
  const rect=section.getBoundingClientRect();
  if(rect.bottom<0||rect.top>innerHeight)return;
  const still=root.classList.contains('reduced')||limit<3;
  q=still?1:Math.max(-1,Math.min(1,-rect.top/limit));
  if(!ready||!w)return;
  if(user!==null&&Math.abs(q-before)>.032&&id===null)user=null;
  const manual=user!==null;
  const s=still||manual?1:smooth((q+.28)/.58);
  const a=1-s;
  fold=a*1.155;
  if(s<.99999){
   mode('fold');
   const u=w/8;
   let x=0,z=0;
   const tr=[];
   for(let k=0;k<8;k++){
    const theta=(k%2?1:-1)*fold*(1+.05*Math.sin(k*1.73+q*3.1));
    tr.push([x,z,theta]);x+=u*Math.cos(theta);z-=u*Math.sin(theta);
   }
   for(let k=0;k<8;k++){
    const [left,depth,theta]=tr[k];
    folds[k].style.transform='translate3d('+(left-x/2+w/2)+'px,0,'+(depth-z/2-u*.52*Math.sin(fold))+'px) rotateY('+theta+'rad)';
   }
   pleats.style.setProperty('--depth',Math.pow(a,.76));
   crease.style.transform='translateY('+(-a*5)+'%) rotateX('+(a*14)+'deg) rotateY('+(-a*8)+'deg) rotateZ('+(-a*8)+'deg)';
   shadow.style.transform='translateY('+(a*40)+'%) scale('+(x/w)+','+(.27+a*.46)+')';
   shadow.style.opacity=.13+a*.27;
  }else{
   mode('show');crease.style.transform='none';shadow.style.transform='scale(1,.28)';shadow.style.opacity=.15;
  }
  const span=smooth((q-.23)/.436),rest=smooth((q-.715)/.25);
  const value=1-span+.486*rest;
  show(manual?user:still ? .486 : value);
  section.dataset.open=String(Math.round(s*100));changes++;
 }
 function queue(){if(!request)request=requestAnimationFrame(update)}
 function set(v){before=q;user=clamp(v);update()}
 function locate(e){const r=surface.getBoundingClientRect();set((e.clientX-r.left)/r.width)}
 slider.addEventListener('pointerdown',e=>{
  if(!ready||which!=='show'||!e.isPrimary||e.button!==0)return;
  id=e.pointerId;slider.setPointerCapture(id);locate(e);
 });
 slider.addEventListener('pointermove',e=>{if(id===e.pointerId)locate(e)});
 for(const t of ['pointerup','pointercancel','lostpointercapture'])slider.addEventListener(t,e=>{if(e.pointerId===id){id=null;before=q}});
 slider.addEventListener('dblclick',e=>{if(which==='show')set(.5);e.preventDefault()});
 slider.addEventListener('keydown',e=>{
  const delta=e.shiftKey ? .1 : .01;
  if(e.key==='Home')set(0);
  else if(e.key==='End')set(1);
  else if(e.key==='ArrowRight')set(balance+delta);
  else if(e.key==='ArrowLeft')set(balance-delta);
  else return;
  e.stopPropagation();e.preventDefault();
 });
 const observer=new IntersectionObserver(items=>{
  near=items[0].isIntersecting;if(near){start();queue()}
 },{rootMargin:'85% 0px'});
 observer.observe(section);
 new ResizeObserver(measure).observe(surface);
 new ResizeObserver(measure).observe(section);
 new MutationObserver(()=>{if(near)measure()}).observe(root,{attributes:true,attributeFilter:['class']});
 window.addEventListener('scroll',()=>{if(near)queue()},{passive:true});
 window.addEventListener('resize',measure,{passive:true});
 window.BissenPress=()=>({ready,w,limit,q,fold,balance,which,user,changes,images:[...plate.children].map(pic=>[pic.naturalWidth,pic.naturalHeight]),slices:folds.length});
})();
