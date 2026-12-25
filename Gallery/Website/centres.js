/* This strip uses the live stage's projection. One lossless alpha channel per frame.
   Switch to it when the live canvas is unavailable. */
window.BissenProofDesk=function(root,stage){
 const tape=window.BissenProofFrames;
 const {frameFor}=window.SuspensionGeometry;
 const frames=new Map();
 let film=null,box=null,aim=null,pending=-1,previous=0,work=0,loop=0,live=false;
 const name=i=>'a'+Math.min(tape.n,Math.max(0,i)).toString().padStart(3,'0');
 function place(k,img){
  if(!live||!box||!img.complete||!img.naturalWidth)return;
  const [q,yaw,x,y,w,h]=tape.keys[k],F=frameFor(box,q,yaw,0,1,1);
  const px=(1.+F.offset[0])*box.w*.5+x*F.pxSize,py=(1.-F.offset[1])*box.h*.5+y*F.pxSize;
  img.style.width=w*F.pxSize+'px';img.style.height=h*F.pxSize+'px';
  img.style.transform='translate3d('+px+'px,'+py+'px,0)';
  img.hidden=false;
  if(img!==film){root.append(img);film?.remove();film=img}
  root.dataset.folio=k;
 }
 function trim(){
  if(frames.size<10)return;
  for(let key of frames.keys()){
   let what=frames.get(key);if(key===aim||what===film||!what.complete)continue;
   frames.delete(key);
   if(frames.size<8)return;
  }
 }
 function get(k){
  if(!frames.has(k)){
   const img=new Image();
   img.className='floatingProof';img.hidden=true;img.alt='';
   img.decoding='async';img.draggable=false;
   img.onload=()=>{
    if(aim===k&&live){place(k,img);delete root.dataset.fall}
    trim()
   };
   img.onerror=()=>{frames.delete(k);if(aim===k)root.dataset.fall='failed'};
   img.src='./Gallery/Website/media/scales/'+k+'.webp';
   frames.set(k,img);
  }
  return frames.get(k);
 }
 function present(view,q,angle,ink){
  live=true;box=view;
  const tick=Math.min(tape.n,Math.round(q/.84*tape.n));
  let pose=Math.round(angle*9/(2*Math.PI));pose=(pose%9+9)%9;
  const turn=pose&&q<.052&&!ink;
  const k=ink?'x'+Math.min(6,Math.round(q/.14)):turn?'t'+pose:name(tick);
  const changed=aim!==k;
  aim=k;
  const img=get(k);
  if(img.complete&&img.naturalWidth>0)place(k,img);
  const f=tape.keys[k];
  if(changed&&!ink&&!turn){
   const dir=tick-previous>=0?1:-1;previous=tick;
   for(let delta of [1,2,-1])get(name(tick+delta*dir));
  }
  trim();
  return {F:frameFor(box,f[0],f[1],0,1,1),p:f[0]};
 }
 function close(){
  if(!live)return;live=false;aim=null;box=null;
  film?.remove();film=null;frames.clear();delete root.dataset.folio;
 }
 return {present,close};
};
