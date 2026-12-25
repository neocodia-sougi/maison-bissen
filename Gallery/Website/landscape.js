/* 06 · In the frame
   The indexed exposures are the same renders used by the film, at the same 25 fps.
   Keep the last decoded photograph on the light table until the right one is ready. */
(()=>{
'use strict';
const by=n=>document.getElementById(n),pad=n=>String(n).padStart(4,'0');
const {calc:{clamp,smooth,mix}}=window.BissenCompany;
const ends={'01':129,'02':91,'04':96,'11':170};
const destination=(q,f)=>'./Gallery/Website/media/location/'+q.k+'/'+pad(f)+'.webp';
function booth(parent){
 const stage=by('heldFrame'),wall=by('shotHorizon'),slot=by('vista');
 const picture=by('gatePicture'),number=by('castNumber');
 const cache=new Map();
 let subject=null,requested=-1,position=-1,print=null,on=false,token=0,direction=1;
 let pending=0,broken=false,warming=false,stride=0;
 const small=()=>innerWidth<740,limit=()=>small()?8:11;
 const set=(e,n,s)=>{if(e.style.getPropertyValue(n)!==s)e.style.setProperty(n,s)};
 const text=(e,s)=>{if(e.textContent!==s)e.textContent=s};
 function trim(){
  if(cache.size<=limit())return;
  for(const [k,item]of cache){
   if(k===requested||k===position||k===subject.frame||k===ends[subject.k])continue;
   if(!item.done&&item.epoch===token)continue;
   cache.delete(k);
   if(cache.size<=limit())break;
  }
 }
 function close(){
  token++;
  if(pending)cancelAnimationFrame(pending);
  pending=0;slot.replaceChildren();print=null;cache.clear();
  subject=null;on=warming=false;requested=position=-1;direction=1;stride=0;
  delete wall.dataset.live;delete wall.dataset.target;
  slot.style.opacity='0'
 }
 const tails=[...by('featherTraces').querySelectorAll('path')],lamps=[by('tail01'),by('tail02')];
 function flight(){
  const data=subject.tails;
  for(const [j,line] of tails.entries()){
   const flight=data?.[j];
   if(!flight||position<flight.start+4||position>=flight.start+flight.trail.length+4){
    line.removeAttribute('d');continue
   }
   const i=position-flight.start;
   const start=Math.max(0,i-8),last=Math.min(i-1,flight.trail.length-1);
   const coords=flight.trail.slice(start,last+1);
   if(coords.length<2){line.removeAttribute('d');continue}
   const [x,y]=coords[0],[tx,ty]=coords.at(-1),v=lamps[j];
   v.setAttribute('x1',tx);v.setAttribute('y1',ty);v.setAttribute('x2',x);v.setAttribute('y2',y);
   line.setAttribute('d','M'+coords.map(p=>p.join(' ')).join('L'));
  }
 }
 function mark(){
  const q=subject;
  text(number,q.k+'   /   '+String(position+1).padStart(3,'0'));
  flight();
  wall.dataset.live=q.k+'/'+position;
  set(parent,'--head',(position/(q.count-1)).toFixed(6));
 }
 function present(n){
  if(!on||!subject||n===position)return;
  const item=cache.get(n);
  if(!item?.done)return;
  print=item.img;
  if(n===subject.frame)slot.replaceChildren();
  else slot.replaceChildren(print);
  position=n;mark()
 }
 function paint(){
  pending=0;if(!on||!subject)return;
  const goal=requested;
  if(cache.get(goal)?.done)present(goal);
  else{
   let nearest=position;
   for(const [k,it] of cache){
    // A late decode may be more than three frames behind on the rail pan. Keep moving
    // in the requested direction. A distant seek still goes straight to its destination.
    if(it.done&&(stride<=3||Math.abs(goal-k)<=3)&&Math.abs(goal-k)<Math.abs(goal-nearest)&&(k-position)*(goal-k)>=0)nearest=k;
   }
   if(nearest!==position)present(nearest);
  }
  pump();trim()
 }
 function later(){if(!pending&&on)pending=requestAnimationFrame(paint)}
 function get(n,immediate){
  if(!subject||n<0||n>=subject.count)return;
  const old=cache.get(n);
  if(old){cache.delete(n);cache.set(n,old);return old}
  const job=token;
  const img=new Image(1920,1080),entry={img,epoch:token,done:false};
  cache.set(n,entry);
  img.decoding='async';img.alt='';img.draggable=false;
  img.fetchPriority=immediate?'high':'low';
  img.src=destination(subject,n);
  img.decode().then(()=>{
   if(job!==token||cache.get(n)!==entry)return;
   entry.done=true;
   if(on&&requested===n)present(n);
   later()
  }).catch(()=>{
   if(job!==token||cache.get(n)!==entry)return;
   cache.delete(n);broken=true;parent.dataset.still='missing';
   if(requested===n)slot.style.opacity='0'
  });
  return entry
 }
 // Cap outstanding decodes. When the wheel moves rapidly, queue only the newest target.
 function pump(){
  if(!on||!subject||broken)return;
  let waiting=0;
  for(const entry of cache.values())if(!entry.done)waiting++;
  if(!cache.has(requested)&&waiting<3){get(requested,true);waiting++}
  if(!warming||stride>2)return;
  // Have the exit available in advance, even if a fast scroll overtakes the decoder.
  const exit=ends[subject.k];
  if(waiting<3&&!cache.has(exit)&&requested===subject.frame){get(exit,false);waiting++}
  const target=cache.get(requested);
  if(!target||(!target.done&&Math.abs(requested-position)>1))return;
  for(const d of (stride===2?[2,3,1,4]:small()?[1,2,3,-1]:[1,2,3,4,-1])){
   if(waiting>=3)break;
   const k=requested+d*direction;
   if(k>=0&&k<subject.count&&!cache.has(k)){get(k,false);waiting++}
  }
 }
 function prepare(q){
  if(subject===q)return;
  close();subject=q;broken=false;
  delete parent.dataset.still;
  requested=position=q.frame;
  cache.set(q.frame,{img:picture,epoch:token,done:true});mark()
 }
 function push(q,n,u,scrubbing){
  if(!q||!q.picture)return;
  prepare(q);
  if(!scrubbing){
   on=false;
   if(requested!==q.frame||position!==q.frame){
    slot.replaceChildren();requested=position=q.frame;print=null;mark()
   }
   set(slot,'opacity','0');delete wall.dataset.target;return
  }
  on=true;
  const t=clamp(Math.round(n),0,q.count-1);
  stride=Math.abs(t-requested);if(stride)direction=t>requested?1:-1;
  warming=u>.235||t!==q.frame;requested=t;
  wall.dataset.target=q.k+'/'+t;
  set(slot,'opacity',broken?'0':'1');
  const current=cache.get(t);
  if(current?.done)present(t);else later();
  pump();trim()
 }
 function setFrame(q,u,frame,study,command,reduced){
  const show=!study&&u>.204;
  const phase=study?0:command?1:smooth(.244,.374,u);
  if(!study&&u>.221&&q.picture&&q.aperture){
   const b=q.aperture.crop_from_top,r=q.aperture.raster;
   const scale=mix(1,r[0]/b[2],phase);
   const shift=[0,1].map(i=>-phase*100*b[i]/b[i+2]);
   wall.style.transform='translate3d('+shift[0].toFixed(5)+'%,'+shift[1].toFixed(5)+'%,0) scale('+scale.toFixed(7)+')';
   set(stage,'--marks',(1-phase).toFixed(4));
  }else{
   if(wall.style.transform!=='none')wall.style.transform='none';
   set(stage,'--marks','1')
  }
  const a=show&&!reduced&&!small()?1+.016*smooth(.28,.858,u):1;
  set(parent,'--push',a.toFixed(5));
  set(parent,'--film-ink',show?smooth(.27,.426,u).toFixed(4):'0');
  push(q,frame,u,show)
 }
 return {
  setFrame,close,prepare,
  shown(q,n){
   // During playback only, wait for the real exposure before advancing the shot clock.
   // Pointer dragging and rapid scroll jumps remain free to choose a distant position.
   return broken||(on&&subject===q&&position===n);
  },
  cued(q,start){
   if(!on||subject!==q)return false;
   if(broken)return true;
   direction=1;stride=1;
   let ready=position===start;
   for(let k=start;k<=Math.min(start+2,q.count-1);k++)if(!get(k,true)?.done)ready=false;
   return ready
  },
  travel:(q,u)=>{
   const at=clamp((u-.369)/.565),ease=.116;
   const t=at<ease?at*at/(2*ease):at>1-ease?1-ease-(1-at)*(1-at)/(2*ease):at-ease*.5;
   return mix(q.frame,ends[q.k],t/(1-ease))
  }
 }
}
window.BissenLandscape=booth;
})();

