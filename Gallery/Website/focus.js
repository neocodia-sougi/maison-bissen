/* Brief moving exposures in the film itself, fetched locally only when a picture comes to rest.
   The gallery remains fully functional when browser playback or texture upload is unavailable. */
(()=>{
'use strict';
const cache=new Map();
const key=(id,i)=>id+'-'+i;
window.BissenPreview=(id,index,content)=>{
 const o=cache.get(key(id,index));if(!o||o.url)return;
 try{
  let data;
  if(Uint8Array.fromBase64)data=Uint8Array.fromBase64(content);
  else{
   const source=atob(content);data=new Uint8Array(source.length);
   for(let j=0;j<data.length;j++)data[j]=source.charCodeAt(j);
  }
  o.url=URL.createObjectURL(new Blob([data],{type:'video/mp4'}));o.accept(o.url);
 }catch(e){o.fail(e)}
};
function read(v,i){
 const id=key(v.id,i);
 if(cache.has(id))return cache.get(id).promise;
 let accept,fail;
 const promise=new Promise((yes,no)=>{accept=yes;fail=no});
 cache.set(id,{promise,accept,fail});
 const page=document.createElement('script');
 page.async=true;page.src=v.negs[i].preview;
 page.onload=()=>page.remove();
 page.onerror=()=>fail(Error('Local preview failed to load'));
 document.head.append(page);
 return promise;
}
window.BissenGate=({deck,queue,clear})=>{
 const media=document.createElement('video');media.playsInline=true;media.muted=true;
 media.preload='none';media.controls=false;media.tabIndex=-1;
 media.setAttribute('aria-hidden','true');media.setAttribute('playsinline','');
 media.muted=true;media.setAttribute('muted','');media.className='emulsion-video';
 const light=document.querySelector('.magnified-edge');
 document.querySelector('.physical-negative').appendChild(media);
 const smooth=v=>{v=Math.max(0,Math.min(v,1));return v*v*(3.-2*v)};
 let ticket=0,live=null,position=null,request=null,started=-1,delay=0,version=0,permit=true,history='',showing=null;
 const valid=()=>!document.hidden&&!document.querySelector('dialog[open]');
 function report(s){
  if(deck.dataset.preview!==s)deck.dataset.preview=s
 }
 function finish(){
  clearTimeout(delay);if(started>=0)media.cancelVideoFrameCallback?.(started);
  media.pause();started=-1;request=null;ticket++;live=null;
  light.style.setProperty('--first','0');light.style.setProperty('--on','0');
  if(deck.dataset.preview!=='off'){clear();report('off');queue()}
 }
 function expose(){
  if(!showing||!valid())return;
  const {name,v,i,id}=showing;
  if(id!==ticket||!permit||!request)return;
  read(v,i).then(url=>{
   if(id!==ticket||!valid())return;
   media.src=url;media.muted=true;
   media.play().then(()=>{
    if(id!==ticket)return;
    const animate=(_,clock)=>{
     if(!valid()){finish();return}
     if(id!==ticket)return;
     const t=clock.mediaTime,d=v.negs[i].frames/25;
     const weight=smooth(t/Math.min(.37,d*.24))*smooth((d-t)/Math.min(.46,d*.27));
     live={video:media,index:i,weight,revision:++version,position:t};
     light.style.setProperty('--first',t/d);light.style.setProperty('--on',weight);
     report('playing');queue();
     if(!media.ended&&!media.paused)started=media.requestVideoFrameCallback(animate)
    };
    started=media.requestVideoFrameCallback(animate);
   }).catch(e=>{if(id===ticket){finish();report(e.name==='NotAllowedError'?'quiet':'off')}})
  }).catch(()=>{if(id===ticket)finish()});
 }
 media.addEventListener('ended',()=>{finish();report('complete')});
 media.addEventListener('error',()=>{if(media.getAttribute('src')){finish();report('unavailable')}});
 const allow=()=>typeof media.requestVideoFrameCallback==='function'&&media.canPlayType('video/mp4; codecs="avc1.640029"')!=='';
 const schedule=(v,i,p,possible)=>{
  if(!permit||!v.negs[i].preview||!allow())return null;
  if(!possible||!valid()||Math.abs(i-p)>.468){
   if(request||live)finish();
   if(!possible||Math.abs(i-p)>.468)history='';
   return null;
  }
  const name=key(v.id,i);
  if(name===history&&!request&&!live)return null;
  if(name!==request||Math.abs(p-position)>.037){
   finish();
   history=name;request=name;position=p;showing={v,i,name,id:ticket};
   delay=setTimeout(expose,526);report('arming')
  }
  return live;
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden)finish();else{history='';queue()}});
 window.addEventListener('pagehide',finish);
 document.querySelectorAll('dialog').forEach(box=>{
  box.addEventListener('beforetoggle',e=>{if(e.newState==='open')finish()});
  box.addEventListener('close',()=>{clear();queue()})
 });
 return {schedule,disable(){finish();permit=false;report('quiet')},finish}
};
})();
