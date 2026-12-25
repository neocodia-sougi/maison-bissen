/* The film's aerial swallows. A second flight, seen through the still camera.
   96 physical poses a second. Only the two small transparent tiles are repainted. */
window.BissenFlight=function(cover) {
 const roll=window.BissenSwallows,glass=cover.querySelector('.exposure'),plate=glass.querySelector('.cover-plate');
 if(!roll)return ()=>{};
 const {scale,rate,rows,centres,box}=roll,len=rows[0].length;
 const birds=[0,1].map(j=>{
  const c=document.createElement('canvas');
  c.width=c.height=box;
  c.className='swift';c.setAttribute('aria-hidden','true');
  plate.after(c);
  return c.getContext('2d',{alpha:true});
 });
 if(!birds.every(Boolean))return ()=>{};
 let reel=null,frame=0,due=0,animate=0,last=-1,phase=-1,allowed=false,seen=false,armed=true,geometry=null;
 let ready=false,failed=false,unused=0;
 const set=(key)=>{glass.dataset.flight=key};
 function place(){
  const {width:w,height:h}=plate.getBoundingClientRect();
  const W=Math.max(w,h*16/9),s=W/scale;
  const [x,y]=getComputedStyle(plate).objectPosition.split(' ').map(v=>parseFloat(v)/100);
  if(!w||!h||!Number.isFinite(x+y))return;
  geometry={s,x:(w-W)*x,y:(h-W*9/16)*y,w,h};
  for(let ctx of birds){
   ctx.canvas.style.width=ctx.canvas.style.height=(box*s)+'px';
  }
  last=-1;
 }
 function draw(k){
  if(!geometry)place();
  if(!geometry)return;
  const {s,x,y,w,h}=geometry;
  const i=Math.round(k),b=Math.floor(k),f=k-b;
  for(let j=0;j<2;j++){
   const ctx=birds[j],c=ctx.canvas,tile=rows[j][i];
   if(!tile){c.style.visibility='hidden';continue}
   const [px,py,a,d,left,top]=tile,pts=centres[j];
   const correction=n=>pts[b][n]*(1.-f)+pts[Math.min(b+1,len-1)][n]*f-pts[i][n];
   const X=x+(px-2+correction(0))*s,Y=y+(py-2+correction(1))*s;
   if(last!==i){
    ctx.clearRect(0,0,box,box);
    ctx.drawImage(reel,left,top,a,d,2,2,a,d);
   }
   c.style.transform='translate3d('+X+'px,'+Y+'px,0)';
   c.style.visibility=(X+a*s+4<0||X>w||Y+d*s+4<0||Y>h)?'hidden':'visible';
  }
  last=i;phase=k;
 }
 function clock(now){
  frame=0;
  if(!allowed||document.hidden||!ready||!reel)return clear();
  if(!animate){animate=now;set('flying')}
  const k=(now-animate)*rate/1000;
  if(k>len-1){seen=true;armed=false;clear();return}
  draw(k);
  frame=requestAnimationFrame(clock);
 }
 function clear(){
  cancelAnimationFrame(frame);frame=0;animate=0;
  clearTimeout(due);due=0;last=phase=-1;
  for(let ctx of birds)ctx.canvas.style.visibility='hidden';
  set('idle');
  if(reel?.complete&&ready&&!unused)unused=setTimeout(()=>{if(!frame&&!due){ready=false;reel=null}unused=0},8000);
 }
 function play(){
  if(!armed||failed||document.hidden||!allowed||due||frame)return;
  clearTimeout(unused);unused=0;
  set('waiting');
  const wait=!seen?Math.max(180,2260-performance.now()):880;
  due=setTimeout(()=>{
   due=0;
   if(!allowed||document.hidden||failed)return;
   if(!ready){play();return}
   place();
   frame=requestAnimationFrame(clock);
  },wait);
  if(!reel){
   reel=new Image();
   reel.decoding='async';
   reel.onload=()=>{
    if(!reel||reel.naturalWidth!==roll.atlas[0]||reel.naturalHeight!==roll.atlas[1]){failed=true;clear();return}
    ready=true;
    if(!allowed)clear();
   };
   reel.onerror=()=>{failed=true;clear()};
   reel.src='./Gallery/Website/media/swallows.webp';
  }
 }
 function update(){
  if(allowed&&!document.hidden)play();
  else if(frame||due)clear();
 }
 new ResizeObserver(()=>{
  geometry=null;
  if(frame&&phase>=0){place();draw(phase)}
 }).observe(plate);
 document.addEventListener('visibilitychange',update);
 window.addEventListener('pagehide',clear);
 window.addEventListener('pageshow',update);
 cover.ownerDocument.querySelector('.identity')?.addEventListener('click',()=>{
   if(!armed&&!frame){armed=true;play()}
 });
 set('idle');
 return (atStart,away,quiet)=>{
  if(away)armed=true;
  const next=atStart&&!quiet;
  if(next!==allowed){allowed=next;update()}
 };
};

