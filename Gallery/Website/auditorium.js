/* A reel of printed frames and a local player. The scroll view never starts video or changes speed. */
(()=>{
'use strict';
const by=n=>document.getElementById(n),one=(s,e=document)=>e.querySelector(s),all=(s,e=document)=>Array.from(e.querySelectorAll(s));
const text=(e,v)=>{if(e.textContent!==String(v))e.textContent=String(v)};
const active=(e,v)=>{if(e.getAttribute('aria-pressed')!==String(v))e.setAttribute('aria-pressed',String(v))};
const css=(e,k,v)=>{if(e.style.getPropertyValue(k)!==String(v))e.style.setProperty(k,String(v))};
const title=(el,v)=>{el.title=v;el.setAttribute('aria-label',v)};
const clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t);
const two=v=>String(Math.floor(v)).padStart(2,'0'),time=i=>[i/1500,(i%1500)/25].map(two).join(':'),tc=n=>time(n)+':'+two(n%25);
const runtime=i=>time(i)+(i%25?'.'+two((i%25)*4):'');
const idx=(m,i)=>Math.max(0,m.negs.findLastIndex(c=>c.start<=i));
const dress=(a,n,id,tip)=>{
 const b=document.createElement('button');b.type='button';b.dataset[id]=n;if(tip)title(b,tip);a.appendChild(b);return b
};
const {reels}=window.BissenFilms;
const deck=by('cinema'),surface=one('.auditorium',deck),screen=by('rushStrip'),canvas=by('ribbon'),off=one('.paper-stock',deck);
const choices=all('[data-roll]'),prev=by('windLeft'),next=by('windRight'),scale=by('negativeScale');
const loadings=new Map(),assets=new Map();
window.screenNegative=async(id,sources)=>{
 const load=loadings.get(id);
 if(!load)return;
 try{
  const pictures=await Promise.all(sources.map(async src=>{const img=new Image();img.src=src;await img.decode();return img}));
  if(pictures.some(p=>p.naturalWidth!==1344||p.naturalHeight!==756))throw Error('Incorrect negative size');
  assets.set(id,pictures);load.accept(pictures);
 }catch(e){load.fail(e)}
};
function getFilm(v){
 if(assets.has(v.id))return Promise.resolve(assets.get(v.id));
 if(loadings.has(v.id))return loadings.get(v.id).promise;
 let accept,fail;
 const promise=new Promise((yes,no)=>{accept=yes;fail=no});
 loadings.set(v.id,{promise,accept,fail});
 const script=document.createElement('script');script.async=true;script.src=v.source;
 script.onerror=()=>fail(Error('Film artwork unavailable'));
 script.onload=()=>script.remove();document.head.appendChild(script);
 return promise;
}
window.BissenCinema=({queue,modal,reduced})=>{
 const player=makePlayer({modal,reduced});
 let selected=0,movie=reels[0],roll=0,steps=[],spiral=null,paper=false;
 let fx=0,fy=0,aimX=0,aimY=0,picked=-1,previous=null,asked=null,drawState=null,moved=false,down=null;
 const gate=window.BissenGate({deck,queue,clear:()=>{previous=null}});
 const pinned=()=>!reduced()&&innerHeight>=580&&(innerHeight>640||innerWidth>710);
 const count=()=>movie.negs.length-1,span=()=>Math.max(1,deck.offsetHeight-surface.offsetHeight);
 const start=()=>deck.getBoundingClientRect().top+scrollY;
 const shape=raw=>{
  const k=clamp((raw-.03)/.928)*count();
  const t=k-Math.floor(k);
  return Math.floor(k)+mix(t,ease(t),.67);
 };
 const rawAt=i=>{
  const n=clamp(i,0,count());
  if(n<=0)return 0;if(n===count())return 1;
  let a=0,b=1;
  for(let j=0;j<20;j++){const v=(a+b)*.5;if(shape(v)>n)b=v;else a=v}
  return (a+b)*.5;
 };
 const aimAt=i=>start()+span()*rawAt(i);
 function fallback(k){
  if(!paper)return;
  const stock=assets.get(movie.id);if(!stock)return;
  if(off.dataset.id===movie.id&&+off.dataset.n===k)return;
  off.dataset.id=movie.id;off.dataset.n=k;
  off.replaceChildren(...[-1,0,1].map(j=>{
   const i=(k+j+stock.length)%stock.length;
   return Celluloid.emulsion(stock[i],i,896,movie);
  }));
 }
 function cue(i){
  if(picked===i)return;
  const a=movie.negs[i];picked=i;
  const detail=one('.cinema-menu .film-clips',deck);
  if(detail){
   const paths=movie.cameraMap;
   let label=detail.firstChild;
   if(label&&label.nodeType===3)label.textContent=paths?'Camera paths ':'All clips ';
   detail.href=paths?paths+'/'+(i+1):window.BissenFilms.clips;
   title(detail,paths?'Follow the camera in 3D for '+a.label+' (opens a new tab)':'Browse all clips');
   if(paths){detail.target='_blank';detail.rel='noopener'}
   else{detail.removeAttribute('target');detail.removeAttribute('rel')}
  }
  text(by('actName'),a.label);text(by('reelCode'),two(i+1)+'   /   '+runtime(a.start));
  title(by('playScene'),'Play from '+a.label+' at '+runtime(a.start));
  steps.forEach((v,n)=>active(v,n===i));prev.disabled=i===0;next.disabled=i===count();
  fallback(i);
 }
 async function load(){
  const show=movie;
  if(asked===show.id)return;
  asked=show.id;deck.dataset.stock='loading';previous=null;
  try{
   const frames=await getFilm(show);if(asked!==show.id)return;
   if(!paper)try{
    if(!spiral)spiral=Celluloid.project(canvas);
    spiral.mount(show,frames,innerWidth<660);
   }catch(e){
    paper=true;if(e.message!=='Use flat stock')deck.dataset.problem=String(e).slice(0,396);
   }
   deck.dataset.stock=paper?'flat':'negative';if(paper)fallback(Math.max(0,picked));
  }catch(e){deck.dataset.stock='standby';deck.dataset.problem=String(e).slice(0,320)}
  previous=null;queue();
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();paper=true;deck.dataset.stock='flat';spiral=null;fallback(Math.max(0,picked));queue()});
 canvas.addEventListener('webglcontextrestored',()=>{asked=null;paper=false;load()});
 function seek(i,smooth=true){
  i=clamp(i,0,count());
  if(!pinned()){roll=i;cue(Math.round(i));previous=null;queue();return}
  const dest=aimAt(i);
  window.scrollTo({top:dest,behavior:smooth?'smooth':'instant'});queue();
 }
 const shelf=one('.reel-choice',deck);
 let tickets,farLeft,farRight,shiftList=()=>{},alignList=()=>{};
 if(choices.length>3){
  tickets=document.createElement('div');tickets.className='screen-series';
  shelf.before(tickets);tickets.appendChild(shelf);deck.dataset.expanded='true';
  choices.forEach(b=>one('.fine',b).dataset.of=' / '+two(choices.length));
  const arrow=(tip,c,d)=>{
   const b=document.createElement('button');b.type='button';b.className='series-end '+c;
   b.innerHTML='<svg class="'+(d<0?'left':'')+'" aria-hidden="true"><use href="#arrow"/></svg>';
   title(b,tip);
   b.onclick=()=>rename((selected+choices.length+d)%choices.length);
   if(d<0)tickets.prepend(b);else tickets.appendChild(b);
   return b
  };
  farLeft=arrow('Previous film','series-left',-1);farRight=arrow('Next film','series-right',1);
  alignList=()=>{
   const limit=shelf.scrollWidth-shelf.clientWidth;
   tickets.toggleAttribute('data-over',limit>2);
   tickets.toggleAttribute('data-left',shelf.scrollLeft>6);
   tickets.toggleAttribute('data-right',limit-shelf.scrollLeft>6)
  };
  shiftList=(animate=true)=>{
   const button=choices[selected],b=button.getBoundingClientRect(),r=shelf.getBoundingClientRect();
   const pos=shelf.scrollLeft+b.left-r.left-(r.width-b.width)*.5;
   shelf.scrollTo({left:pos,behavior:!animate||reduced()?'instant':'smooth'});
   alignList()
  };
  const measure=()=>{requestAnimationFrame(()=>shiftList(false))};
  if(typeof ResizeObserver==='function'){
   const watch=new ResizeObserver(measure);watch.observe(tickets);watch.observe(shelf)
  }else window.addEventListener('resize',measure);
  let hand=false,finishScroll=0;
  shelf.addEventListener('pointerdown',()=>{hand=true;clearTimeout(finishScroll)},{passive:true});
  shelf.addEventListener('wheel',e=>{if(Math.abs(e.deltaX)>Math.abs(e.deltaY))hand=true},{passive:true});
  shelf.addEventListener('scroll',()=>{
   alignList();clearTimeout(finishScroll);
   if(!hand||!matchMedia('(max-width:710px)').matches)return;
   finishScroll=setTimeout(()=>{
    const to=clamp(Math.round(shelf.scrollLeft/Math.max(1,shelf.clientWidth)),0,choices.length-1);
    hand=false;if(selected!==to)rename(to)
   },164)
  },{passive:true});
  const stopSwipe=()=>{hand=false;clearTimeout(finishScroll)};
  shelf.addEventListener('click',stopSwipe,true);tickets.addEventListener('click',stopSwipe,true);
  shelf.addEventListener('keydown',stopSwipe,true);
  shelf.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
   e.stopPropagation();e.preventDefault();
   const i=Math.max(0,choices.indexOf(document.activeElement));
   const opt=e.key==='Home'?0:e.key==='End'?choices.length-1:(i+choices.length+(e.key==='ArrowRight'?1:-1))%choices.length;
   if(opt!==selected)rename(opt);choices[opt].focus({preventScroll:true})
  });
 }
 function rename(i,liveSwap=true){
  movie=reels[i];selected=i;
  choices.forEach((b,j)=>active(b,i===j));shiftList(liveSwap);
  const hero=by('storyTitle');
  text(one('span',hero),movie.word);text(one('em',hero),movie.name);
  text(by('reelText'),movie.pitch);
  text(by('negativeName'),movie.caption);
  text(by('filmLength'),runtime(movie.runtime)+'  /  '+movie.keyline);
  by('openPrint').href=movie.formats.at(-1).url;
  const book=by('beatViewer');
  if(movie.viewer){
   book.hidden=false;book.href=movie.viewer;
   text(one('.fine',book),movie.beats+' beats');
   title(book,'Open the interactive flip book, '+movie.beats+' beats, in a new tab');
  }else{book.hidden=true;book.removeAttribute('href')}
  deck.dataset.programme=movie.id;
  scale.replaceChildren();
  steps=movie.negs.map((q,j)=>{
   const b=dress(scale,j,'negative',q.label+' · '+runtime(q.start));
   b.className='fine';text(b,two(j+1));b.onclick=()=>seek(j);return b
  });
  const locate=Math.round(pinned()?shape(clamp(-deck.getBoundingClientRect().top/span())):0);
  picked=-1;previous=null;roll=locate;cue(locate);
  if(liveSwap){
   if(!reduced()&&surface.animate)one('.film-card',surface).animate([{opacity:0,translate:'0 30px'},{opacity:1,translate:'0 0'}],{duration:568,easing:'cubic-bezier(.15,.83,.4,1)'});
   load();seek(locate,false);
  }
  queue();
 }
 function draw(){
  const rect=deck.getBoundingClientRect();
  if(rect.bottom<-380||rect.top>innerHeight+440){if(deck.dataset.preview==='playing'||deck.dataset.preview==='arming')gate.finish();return false}
  load();
  const moving=pinned();
  const raw=clamp(-rect.y/span());
  const t=moving?shape(raw):roll;
  const progress=moving?raw:roll/count();
  const i=Math.round(t);cue(i);
  const w=surface.clientWidth,h=surface.clientHeight,portrait=w<=710||w/h<.875;
  if(!moving)aimX=aimY=0;
  fx=mix(fx,aimX,.15);fy=mix(fy,aimY,.15);
  if(!moving)fx=fy=0;
  css(deck,'--travelling',(t/count()).toFixed(5));
  const filmlet=gate.schedule(movie,i,t,!!spiral&&moving&&!paper&&deck.dataset.stock==='negative'&&rect.top<h*.414&&rect.bottom>h*.55);
  const stamp=[filmlet?.revision||0,t.toFixed(5),fx.toFixed(3),fy.toFixed(3),w,h,progress.toFixed(4),movie.id,deck.dataset.stock].join(',');
  if(stamp!==previous){
   previous=stamp;
   const pose={w,h,fx,fy,progress,at:t,portrait};
   if(spiral&&deck.dataset.stock==='negative')drawState=spiral.draw(pose,filmlet);
   if(drawState?.bad)gate.disable();
   if(paper)fallback(i);
   deck.dataset.position=JSON.stringify({...pose,index:i,pinned:moving,render:paper?null:drawState});
   css(surface,'--light-x',((portrait?.48:.644)+.091*Math.sin(progress*8)+fx*.05)*100+'%');
   css(surface,'--light-y',(.453+.077*Math.cos(progress*8)+fy*.06)*100+'%');
   css(surface,'--tilt',((progress-.5)*8+fx*2)+'deg');
   if(Math.max(Math.abs(fx-aimX),Math.abs(fy-aimY))>.002)queue();
  }
  return rect.y<=90&&rect.bottom>=h*.81;
 }
 function keep(){
  const t=picked<0?0:picked;
  previous=null;
  if(!pinned()){roll=t;return start()}
  return aimAt(t)
 }
 function reset(){previous=null;queue()}
 choices.forEach((b,i)=>b.onclick=()=>{if(selected!==i)rename(i)});
 prev.onclick=()=>seek(picked-1);next.onclick=()=>seek(picked+1);
 const front=reels[reels.length-1];
 title(by('mastPlay'),'Play '+front.label);
 by('mastPlay').onclick=()=>player.open(front,0);
 const shortFilm=reels.find(m=>m.id==='rasante'&&!m.excerpt&&m.runtime===768);
 if(shortFilm&&by('mastShort'))by('mastShort').onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button>0)return;
  e.preventDefault();player.open(shortFilm,0);
 };
 by('storyPlay').onclick=()=>player.open(movie,0);
 by('playScene').onclick=()=>player.open(movie,Math.max(0,picked));
 screen.addEventListener('pointerdown',e=>{
  if(e.button||!e.isPrimary)return;
  down={id:e.pointerId,x:e.clientX,y:e.clientY,start:JSON.parse(deck.dataset.position||'{}').at||0};
  moved=false;screen.setPointerCapture(e.pointerId);
 });
 screen.addEventListener('pointermove',e=>{
  if(!e.isPrimary)return;
  const r=surface.getBoundingClientRect();
  if(pinned()){
   aimX=clamp((e.clientX-r.left)/r.width*2-1,-1,1);
   aimY=clamp((e.clientY-r.top)/r.height*2-1,-1,1);queue()
  }
  if(!down||down.id!==e.pointerId)return;
  const dx=down.x-e.clientX,dy=e.clientY-down.y;
  if(!moved&&(Math.abs(dx)<9||Math.abs(dx)<Math.abs(dy)))return;
  moved=true;surface.classList.add('spooling');
  seek(down.start+dx/Math.min(innerWidth*.46,innerHeight*.65),false)
 });
 screen.addEventListener('pointerleave',()=>{aimX=aimY=0;queue()});
 const up=e=>{
  if(!down||e.pointerId!==down.id)return;
  const dx=down.x-e.clientX,dy=e.clientY-down.y;
  if(moved)seek(Math.round(down.start+dx/Math.min(innerWidth*.46,innerHeight*.65)));
  else if(e.type==='pointerup'&&Math.hypot(dx,dy)<10)player.open(movie,Math.max(0,picked));
  down=null;moved=false;surface.classList.remove('spooling')
 };
 screen.addEventListener('pointerup',up);
 screen.addEventListener('pointercancel',e=>{down=null;moved=false;surface.classList.remove('spooling')});
 deck.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  const delta=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
  if(delta){e.preventDefault();seek(picked+delta)}
  if(e.target===deck&&e.key==='Enter'){e.preventDefault();player.open(movie,Math.max(0,picked))}
 });
 const anchor=()=>reels.findIndex(r=>location.hash==='#film-'+r.id);
 rename(Math.max(0,anchor()),false);
 window.addEventListener('hashchange',()=>{const j=anchor();if(j>=0&&j!==selected)rename(j)});
 function take(q,portrayal=false){
  if(portrayal){
   const k=['01','02','04','11'].indexOf(q.k),edition=reels.find(m=>m.id==='passing');
   if(edition&&k!==-1)player.open(edition,k+1);
   return
  }
  if(!q.film)return;
  const id='take-'+q.k;
  const img=new Image();img.src=q.picture;assets.set(id,[img]);
  const clip={id,label:q.title+' · '+q.k,audio:false,formats:[{label:'HD',url:q.film}],
    negs:[{label:q.name,description:q.title,start:0,end:q.count,key:q.frame}],runtime:q.count};
  player.open(clip,0)
 }
 function playWindow(){
  const r=reels.find(m=>m.id==='section');
  if(!r)return;
  const i=r.negs.findIndex(q=>q.start===676&&q.end===907);
  if(i>=0)player.open(r,i)
 }
 return {draw,reset,keep,take,playWindow};
};

function makePlayer({modal,reduced}){
 const pane=by('projection'),stage=by('screening'),vid=by('picture'),shutter=by('startStop'),run=by('projectorRun');
 const seek=by('filmSlider'),rate=by('pace'),quality=by('resolution'),more=by('sceneList'),options=by('reelIndex');
 const prev=by('sceneBack'),next=by('sceneNext'),clock=by('projectionClock'),label=by('sceneName'),no=by('sceneNumber'),timeline=by('spliceBar');
 const resize=by('cinemaFull'),direct=by('nativePrint'),err=by('projectionError'),preview=by('reelHover');
 let show=null,fmt=0,now=-1,frame=0,dest=null,prior=0,idle=0,raf=0,enabled=false,speed=0,menu=[],intended=true,lock=false,attempt=0;
 const audible=by('audible'),mixbox=by('listeningOptions'),mute=by('soundMute'),volume=by('soundFader'),choices=all('[data-mix]',mixbox);
 let soundIndex=0,quiet=false,level=1,portrait=false;
 const phoneFrame=matchMedia('(max-aspect-ratio:4/5)');
 const levels=[1,1.5,.5,.75],space=()=>show?.runtime||0;
 const current=()=>clamp(Math.floor(vid.currentTime*25+.0001),0,space()-1);
 const clockFmt=i=>tc(i)+'   /   '+runtime(space());
 const comparison=window.BissenCompare?.({stage,vid,wake,switchMode:()=>{
  if(!pane.open||!show?.ink)return;
  list(false);soundList(false);
  const position=dest??(vid.paused?current():frame),keepPlaying=dest===null?!vid.paused:intended;
  feed(position,keepPlaying,true);
 }});
 function paintAt(i){
  if(!pane.open)return;
  frame=clamp(i,0,space()-1);
  comparison?.sample(frame);
  if(!lock)seek.value=String(frame);
  css(timeline,'--spliced',frame/(space()-1)*100+'%');
  text(clock,clockFmt(frame));
  seek.setAttribute('aria-valuetext',tc(frame)+' of '+runtime(space()));
  const pick=idx(show,frame);
  prev.disabled=pick===0&&frame===0;if(now===pick)return;
  now=pick;const m=show.negs[pick];
  text(label,m.label);text(no,two(pick+1)+' / '+two(show.negs.length));
  prev.disabled=pick===0&&frame===0;next.disabled=pick===show.negs.length-1;
  menu.forEach((v,j)=>active(v,pick===j));
  pane.dataset.act=String(pick);
 }
 // Burnish each chapter label as its first frame enters the presentation queue.
 // Older browsers use the transport clock when no frame callback is available.
 let lastPresentation=-Infinity;
 function present(now,sample){
  if(pane.open&&show&&!lock&&dest===null&&!vid.seeking&&!vid.paused&&vid.readyState>=2){
   lastPresentation=performance.now();
   const k=clamp(Math.round(sample.mediaTime*25),0,space()-1);
   if(k!==frame)paintAt(k)
  }
  vid.requestVideoFrameCallback(present);
 }
 vid.requestVideoFrameCallback?.(present);
 function tick(){
  raf=0;if(!pane.open||vid.paused||vid.ended)return;
  if(!lock&&dest===null&&!vid.seeking&&performance.now()-lastPresentation>220&&frame!==current())paintAt(current());
  raf=requestAnimationFrame(tick);
 }
 function resume(){
  intended=true;
  const n=attempt;
  const p=vid.play();if(p)p.catch(e=>{if(pane.open&&n===attempt&&e.name!=='AbortError'){refresh();wake()}})
 }
 function go(i,play=false){
  const k=clamp(i,0,space()-1);paintAt(k);
  if(vid.readyState<1){dest=k;intended=play;return}
  dest=null;
  // A fresh reel is already on its first frame. Avoid a second presentation before playback.
  if(k!==0||vid.currentTime!==0||vid.seeking)vid.currentTime=(k+.04)/25;
  if(play)resume();else vid.pause();
 }
 function wake(){
  pane.classList.remove('unlit');clearTimeout(idle);
  if(document.fullscreenElement===stage&&!vid.paused&&pane.open&&options.hidden&&mixbox.hidden&&!lock&&bill.hidden)idle=setTimeout(()=>{
   if(!vid.paused&&!vid.ended&&options.hidden&&!pane.querySelector('button:focus-visible, input:focus-visible, a:focus-visible')&&!lock)pane.classList.add('unlit')
  },2580);
 }
 function refresh(){
  enabled=!vid.paused&&!vid.ended;pane.classList.toggle('running',enabled);
  title(run,enabled?'Pause':'Play');shutter.hidden=enabled||!err.hidden;
  if(enabled&&!raf)raf=requestAnimationFrame(tick);
  if(!enabled)cancelAnimationFrame(raf),raf=0;
  wake();
 }
 function list(open){
  if(open)soundList(false);
  options.hidden=!open;more.setAttribute('aria-expanded',String(open));
  if(open){
   const el=menu[now];if(!el)return;
   el.focus({preventScroll:true});
   const r=el.getBoundingClientRect(),t=options.getBoundingClientRect();
   options.scrollTo({left:options.scrollLeft+r.left-t.left-(t.width-r.width)/2,behavior:reduced()?'instant':'smooth'});
  }
  wake();
 }
 function toggle(){
  if(!err.hidden)return;list(false);wake();
  if(vid.paused||vid.ended){if(vid.ended||current()>=space()-1)go(0,true);else resume()}
  else{intended=false;vid.pause();if(!lock&&dest===null&&!vid.seeking)paintAt(current())}
 }
 function jump(i,play=true){
  list(false);go(show.negs[clamp(i,0,show.negs.length-1)].start,play)
 }
 // A printed trace is made from the audio in the selected master. Keep the native
 // slider in charge of all dragging, keyboard controls and accessibility.
 let profile=null,profileWidth=-1;
 function engrave(){
  if(!profile||!pane.open||!show)return;
  const w=Math.round(timeline.clientWidth);
  if(w<16||w===profileWidth)return;
  profileWidth=w;
  const raw=atob(profile),len=raw.length;
  const count=Math.max(50,Math.min(len,Math.round(w/(w<600?2.45:3))));
  const spots=show.negs.slice(1).map(r=>r.start/space()*w);
  let d='',cuts='';
  for(let i=0;i<count;i++){
   const x=(i+.5)*w/count;
   if(spots.some(at=>Math.abs(x-at)<(w<600?1.95:2.9)))continue;
   const a=Math.floor(i*len/count),b=Math.floor((i+1)*len/count);let pk=0,sum=0;
   for(let j=a;j<b;j++){const v=raw.charCodeAt(j);pk=Math.max(pk,v);sum+=v}
   const h=Math.round(10*Math.max(.76,8.48*(.43*pk+.57*sum/(b-a))/255))/10;
   d+='M'+x.toFixed(2)+' '+(11-h).toFixed(1)+'v'+(2*h).toFixed(1);
  }
  for(const x of spots)cuts+='M'+x.toFixed(2)+' 2v3M'+x.toFixed(2)+' 17v3';
  const ns='http://www.w3.org/2000/svg';
  function draw(name,ink,stroke){
   let svg=timeline.querySelector('svg.'+name);
   if(!svg){
    svg=document.createElementNS(ns,'svg');svg.classList.add(name);svg.setAttribute('aria-hidden','true');
    svg.setAttribute('preserveAspectRatio','none');svg.appendChild(document.createElementNS(ns,'path'));timeline.appendChild(svg);
   }
   svg.setAttribute('viewBox','0 0 '+w+' 22');svg.firstChild.setAttribute('d',ink);
   svg.firstChild.setAttribute('stroke-width',stroke);
  }
  const pen=Math.min(2.5,w/count*.57).toFixed(2);
  draw('etched',d,pen);draw('played',d,pen);draw('divisions',cuts,'1');
 }
 function wave(){
  const key=show?.id+'-'+soundIndex;
  const next=window.BissenFilms.trace?.[key]||null;
  if(next!==profile||!timeline.querySelector('svg')){
   profile=next;profileWidth=-1;
   timeline.classList.toggle('has-track',!!profile);timeline.dataset.track=profile?key:'';
   if(!profile)timeline.querySelectorAll('svg').forEach(e=>e.remove());
   else engrave();
  }
 }
 if(typeof ResizeObserver==='function')new ResizeObserver(engrave).observe(timeline);
 else window.addEventListener('resize',engrave);
 function updateSound(){
  wave();
  const choice=show?.mixes?.[soundIndex],off=!choice?.sound;
  const has=!!show?.audio&&!!choice;
  quality.hidden=has&&!show.portrait&&show.formats.length<2;audible.hidden=!has;
  vid.muted=off||quiet||!has;
  try {vid.volume=level}catch{volume.hidden=true}
  if(Math.abs(vid.volume-level)>.01)volume.hidden=true;
  volume.value=String(level);volume.disabled=off;
  volume.setAttribute('aria-valuetext',Math.round(level*100)+' percent');
  const muted=vid.muted||level<.001;
  audible.toggleAttribute('data-quiet',muted);
  title(audible,'Sound options'+(choice?' · '+choice.name:'')+(muted?' · Muted':''));
  mute.disabled=off;active(mute,muted);text(mute,off?'Silent':muted?'Unmute':'Mute');
  for(const [j,key]of choices.entries()){
   const mix=show?.mixes?.[j];key.hidden=!mix;
   if(mix){text(key,mix.name);active(key,j===soundIndex)}
  }
  const link=one('.listen-more',mixbox);
  link.href=show?.listen||'./Gallery/Film/Mix/index.html';
  link.firstChild.nodeValue=(show?.listenLabel||'Listening room')+' ';
  if(show?.duet&&/\.wav$/i.test(show.listen||''))link.setAttribute('download',show.duet+'.wav');
  else if(show?.id==='rasante'&&/\.wav$/i.test(show.listen||''))link.setAttribute('download','Music.wav');
  else link.removeAttribute('download');
  text(by('filmRate'),'Bissen   /   25 fps   /   '+(has?choice.name:'Silent'));
 }
 function soundList(open,focus=false){
  if(open&&(!show?.audio||!show.mixes?.length))return;
  if(open)list(false);
  mixbox.hidden=!open;audible.setAttribute('aria-expanded',String(open));
  if(focus)(open?choices[soundIndex]:audible).focus({preventScroll:true});
  if(pane.open)wake();
 }
 audible.onclick=()=>soundList(mixbox.hidden,true);
 one('.sound-close',mixbox).onclick=()=>soundList(false,true);
 mute.onclick=()=>{
  if(mute.disabled)return;
  if(level<=0){quiet=false;level=.8}else quiet=!quiet;
  updateSound();wake();
 };
 volume.oninput=()=>{level=+volume.value;quiet=level<.001;updateSound();wake()};
 for(const [j,button]of choices.entries())button.onclick=()=>{
  if(!show?.mixes?.[j])return;
  const at=dest??current(),was=dest===null?!vid.paused:intended;
  if(j!==soundIndex){
   soundIndex=j;feed(at,was,true);
  }
  soundList(false,true);
 };
 pane.addEventListener('pointerdown',e=>{if(!mixbox.hidden&&!mixbox.contains(e.target)&&!audible.contains(e.target))soundList(false)});
 // While the decoder opens another edition, keep the last displayed picture in the gate.
 // The local video is drawn once and never read out or sent anywhere.
 const held=by('holdFrame');
 let unlock=0;
 function lift(){
  clearTimeout(unlock);
  if(!held.hidden){held.hidden=true;held.width=held.height=1}
 }
 function wind(){
  if(held.hidden||vid.readyState<2||vid.seeking||dest!==null)return;
  const job=attempt;
  requestAnimationFrame(()=>{if(job===attempt&&!vid.seeking&&dest===null&&vid.readyState>=2)lift()})
 }
 function hold(){
  if(held.hidden&&vid.videoWidth&&vid.readyState>=2){
   const image=comparison?.freeze()||vid;
   const sourceWidth=image.videoWidth||image.width,sourceHeight=image.videoHeight||image.height;
   const ratio=Math.min(1,Math.max(1,devicePixelRatio)*Math.min(stage.clientWidth/sourceWidth,stage.clientHeight/sourceHeight));
   const sides=sourceHeight>sourceWidth?[9,16]:[16,9],unit=Math.max(1,Math.round(sourceWidth*ratio/sides[0]));
   held.width=sides[0]*unit;held.height=sides[1]*unit;
   try{held.getContext('2d',{alpha:false}).drawImage(image,0,0,held.width,held.height);held.hidden=false}catch{lift()}
  }
  clearTimeout(unlock);
  if(!held.hidden)unlock=setTimeout(lift,2200)
 }
 vid.addEventListener('seeked',wind);vid.addEventListener('canplay',wind);vid.addEventListener('loadeddata',wind);
 function feed(i,play,keep=false){
  if(keep)hold();else lift();
  const edition=show.formats[fmt],choice=show.mixes?.[soundIndex];
  const film=portrait?show.portrait.screens[soundIndex]:(fmt===1?choice?.uhd:choice?.url)||edition.url;
  if(show.portrait){
   if(portrait)vid.poster=show.portrait.cards[idx(show,i)];
   else if(assets.has(show.id))vid.poster=assets.get(show.id)[idx(show,i)].src;
   else vid.removeAttribute('poster');
  }
  pane.dataset.frame=show.portrait?(portrait?'portrait':'wide'):'standard';
  attempt++;
  dest=i;intended=play;
  err.hidden=true;shutter.hidden=false;
  if(show.portrait){
   title(quality,portrait?'Portrait 9:16. Switch to widescreen (V)':'Widescreen 16:9. Switch to portrait (V)');
   text(quality,portrait?'9:16':'16:9');quality.disabled=false
  }else{
   title(quality,'Resolution '+edition.label+(show.formats.length>1?'. Switch to '+show.formats[(fmt+1)%show.formats.length].label:''));
   text(quality,edition.label);quality.disabled=show.formats.length<2
  }
  direct.href=by('savePrint').href=film;
  const url=comparison?.configure(show,film,soundIndex)||film;
  pane.dataset.print=edition.label;vid.src=url;vid.playbackRate=levels[speed];
  updateSound();
  paintAt(i);wake();
  if(play)resume()
 }
 async function screenToggle(){
  try{
   if(document.fullscreenElement)await document.exitFullscreen();
   else if(stage.requestFullscreen)await stage.requestFullscreen();
   else if(vid.webkitEnterFullscreen&&!comparison?.metrics().mode)vid.webkitEnterFullscreen();
  }catch(e){if(vid.webkitEnterFullscreen)vid.webkitEnterFullscreen()}
 }
 document.addEventListener('fullscreenchange',()=>{title(resize,document.fullscreenElement?'Leave full screen':'Full screen');if(pane.open)wake()});
 const open=(movie,a)=>{
  if(!bill.hidden)leave(false,false);
  if(pane.open){vid.pause();dest=null}
  comparison?.reset();
  show=movie;portrait=!!movie.portrait&&phoneFrame.matches;fmt=0;speed=0;now=-1;lock=false;
  if(!pane.open)modal(pane);list(false);preview.hidden=true;
  pane.dataset.show=show.id;
  if(!portrait&&assets.has(show.id))vid.poster=assets.get(show.id)[a].src;else vid.removeAttribute('poster');
  text(by('pictureName'),show.label);text(rate,'1×');
  title(rate,'Speed 1×. Change speed');timebar();
  seek.max=String(space()-1);
  soundIndex=0;soundList(false);
  resize.hidden=!stage.requestFullscreen&&!vid.webkitEnterFullscreen;
  feed(movie.negs[a].start,true);
  vid.focus({preventScroll:true});
 };
 function timebar(){
  profile=null;profileWidth=-1;timeline.classList.remove('has-track');
  timeline.replaceChildren();options.replaceChildren();
  const id=show.id;
  menu=show.negs.map((q,i)=>{
   const m=document.createElement('i');m.style.width=(q.end-q.start)/space()*100+'%';timeline.appendChild(m);
   const item=dress(options,i,'mark',q.label+' · '+runtime(q.start));
   let span=document.createElement('span');span.textContent=two(i+1)+'   /   '+runtime(q.start);span.className='fine';
   const thumb=document.createElement('img');thumb.width=256;thumb.height=144;thumb.alt='';
   const tag=document.createElement('span');tag.textContent=q.label;
   item.append(thumb,span,tag);item.onclick=()=>{jump(i);vid.focus({preventScroll:true})};
   item.onkeydown=e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
     e.stopPropagation();e.preventDefault();
     const index=clamp(i+(e.key==='ArrowRight'?1:-1),0,menu.length-1);
     menu[index].focus();
    }
   };return item
  });
  getFilm(show).then(art=>{if(show?.id===id)menu.forEach((v,i)=>one('img',v).src=art[i].src)}).catch(()=>{});
 }
 vid.addEventListener('loadedmetadata',()=>{
  if(!pane.open)return;
  vid.playbackRate=levels[speed];
  const k=dest??0;dest=null;
  go(k,intended)
 });
 vid.onplay=vid.onpause=vid.onplaying=refresh;
 vid.onended=()=>{paintAt(space()-1);refresh();if(pane.open&&reels.length>1&&reels.includes(show)&&bill.hidden)programme(true)};
 vid.ontimeupdate=()=>{if(pane.open&&!lock&&dest===null&&!vid.seeking&&(vid.paused||performance.now()-lastPresentation>220))paintAt(current())};
 vid.onerror=()=>{
  if(!pane.open||!vid.getAttribute('src'))return;
  if(comparison?.fail()){feed(Math.max(0,frame),intended);return}
  if(portrait){portrait=false;feed(dest??Math.max(0,frame),intended);return}
  if(fmt!==0&&show.formats.length>1){fmt=0;feed(Math.max(0,frame),true);return}
  lift();err.hidden=false;refresh()
 };
 vid.onclick=run.onclick=shutter.onclick=toggle;
 prev.onclick=()=>jump(now-1,!vid.paused);next.onclick=()=>jump(now+1,!vid.paused);
 rate.onclick=()=>{speed=(speed+1)%levels.length;vid.playbackRate=levels[speed];text(rate,levels[speed]+'×');title(rate,'Speed '+levels[speed]+'×. Change speed')};
 quality.onclick=()=>{
  if(!show.portrait&&show.formats.length<2)return;
  const q=dest??current(),p=dest===null?!vid.paused:intended;
  if(show.portrait)portrait=!portrait;
  else fmt=(fmt+1)%show.formats.length;
  list(false);soundList(false);
  feed(q,p,true)
 };
 more.onclick=()=>list(options.hidden);resize.onclick=screenToggle;
 seek.onpointerdown=()=>{lock=true;prior=!vid.paused;vid.pause();wake()};
 seek.onpointerup=seek.onpointercancel=()=>{
  if(!lock)return;
  lock=false;go(+seek.value,prior);preview.hidden=true;
 };
 seek.addEventListener('lostpointercapture',()=>{if(lock)seek.onpointerup()});
 seek.oninput=()=>go(+seek.value,lock?false:!vid.paused);
 seek.onpointermove=e=>{
  if(e.pointerType==='touch'||!assets.has(show.id))return;
  const rect=seek.getBoundingClientRect(),at=clamp((e.clientX-rect.x)/rect.width);
  const position=Math.floor((space()-1)*at),index=idx(show,position);
  preview.hidden=false;const w=preview.clientWidth;
  preview.style.left=clamp(at*rect.width,w*.52,rect.width-w*.52)+'px';
  text(one('span',preview),tc(position)+'  /  '+show.negs[index].label);
  if(preview.dataset.index!==show.id+index){
   one('img',preview).src=assets.get(show.id)[index].src;preview.dataset.index=show.id+index
  }
 };
 seek.onpointerleave=()=>preview.hidden=true;
 pane.oncancel=e=>{if(!mixbox.hidden){e.preventDefault();soundList(false,true);return}if(!bill.hidden){e.preventDefault();leave(true);return}if(!options.hidden){e.preventDefault();list(false);more.focus({preventScroll:true})}};
 pane.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||!pane.open)return;wake();
  if(!bill.hidden){navigateBill(e);return}
  if(e.key==='m'&&show.audio){e.preventDefault();mute.click();return}
  if(e.target===volume)return;
  if(e.key==='v'&&show?.portrait){e.preventDefault();quality.click();return}
  if(e.key==='p'&&reels.length>1){e.preventDefault();programme();return}
  if(e.key==='d'&&show?.ink&&comparison){e.preventDefault();comparison.set();return}
  if(e.target===seek&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
  if((e.target.closest('button,a'))&&[' ','Enter'].includes(e.key))return;
  if(e.key===' '||e.key==='k'||e.key==='Enter')toggle();
  else if(e.key==='ArrowLeft'||e.key==='ArrowRight')go(current()+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?250:125),!vid.paused);
  else if(e.key===','||e.key==='.')go(current()+(e.key===','?-1:1),false);
  else if(e.key==='Home')go(0,!vid.paused);
  else if(e.key==='End')go(space()-1,false);
  else if(e.key==='f')screenToggle();
  else if(e.key==='c')list(options.hidden);
  else return;
  e.preventDefault();
 });
 pane.addEventListener('pointermove',wake,{passive:true});
 pane.addEventListener('pointerdown',wake,{passive:true});
 pane.addEventListener('focusin',wake);
 pane.addEventListener('close',()=>{
  if(!bill.hidden)leave(false,false);
  soundList(false);
  comparison?.reset();lift();clearTimeout(idle);attempt++;
  if(document.fullscreenElement===stage)document.exitFullscreen().catch(()=>{});
  vid.pause();vid.removeAttribute('src');vid.removeAttribute('poster');vid.load();options.hidden=true;pane.classList.remove('unlit');
  cancelAnimationFrame(raf);raf=0;dest=null;now=-1;portrait=false;delete pane.dataset.frame;
 });
 // A handbill inside the projector. The film remains at its exact frame while the programme is open.
 const toggleBill=by('programmeToggle'),bill=by('playbill'),coupons=by('stubs'),returnTo=by('billReturn');
 let priorFilm=false,priorFocus=null,showing=false,stubs=[],coverMotion=null;
 const backdrops=Array.from(stage.children).filter(el=>el!==bill),beforeInert=new Map();
 function leave(restore,focus=true){
  if(bill.hidden)return;
  bill.hidden=true;
  coverMotion?.cancel();coverMotion=null;
  for(const [el,value]of beforeInert)el.inert=value;
  beforeInert.clear();
  toggleBill.setAttribute('aria-expanded','false');
  if(focus)(priorFocus?.isConnected?priorFocus:toggleBill).focus({preventScroll:true});
  if(restore&&priorFilm&&pane.open&&!vid.ended)resume();
  priorFilm=false;showing=false;wake()
 }
 function animateCard(stub,x,y){
  if(reduced())return;
  css(stub,'--dx',((x-.5)*8.72).toFixed(2)+'deg');
  css(stub,'--dy',((.5-y)*7.2).toFixed(2)+'deg');
  css(stub,'--sheen',(x*100).toFixed(1)+'%');
  css(stub,'--raise',(y*100).toFixed(1)+'%')
 }
 function ticket(movie,i){
  const button=document.createElement('button');
  coupons.appendChild(button);button.type='button';button.className='bill-ticket';button.dataset.film=movie.id;
  const node=(el,tag,c,label)=>{
   const q=document.createElement(tag);q.className=c;
   if(label)text(q,label);
   el.appendChild(q);return q
  };
  const page=node(button,'span','bill-page'),top=node(page,'span','bill-seal fine');
  node(top,'span','','Nº '+movie.no);node(top,'span','bill-machine');node(top,'span','',movie.keyline);
  const titleRow=node(page,'span','bill-title');
  node(titleRow,'span','',movie.word);node(titleRow,'em','',movie.name);
  const art=node(page,'span','bill-art');
  const fill=node(art,'img','');
  fill.alt='';fill.width=1344;fill.height=756;
  const rule=node(page,'span','bill-rule');
  const label=node(page,'span','bill-note fine'),spot=node(label,'span','bill-chapter');
  node(label,'span','',runtime(movie.runtime));
  const entry=node(page,'span','bill-entry');
  const action=node(entry,'span','');
  const symbol=node(entry,'span','bill-arrow');
  symbol.innerHTML='<svg class="up-right" aria-hidden="true"><use href="#arrow"/></svg>';
  const fn=movie.poster??(movie.id==='section'?3:movie.id==='slope'?0:1);
  let m=-1,ready=false,artwork=null,lever=0;
  function showStill(index=fn){
   if(!artwork||m===index)return;
   m=index;
   fill.src=artwork[index].src;
   text(spot,movie.negs[index].label);
   css(rule,'--end',100*(index+1)/movie.negs.length+'%')
  }
  function prepare(){
   const current=movie===show,ended=current&&vid.ended;
   const call=current?(ended?'Replay':'Resume'):'Play film';
   text(action,call);button.dataset.active=current?'true':'false';
   title(button,call+' · '+movie.label+' · '+runtime(movie.runtime));
   if(!ready){
    ready=true;
    getFilm(movie).then(q=>{artwork=q;showStill()}).catch(()=>{ready=false;fill.hidden=true})
   }
   showStill();animateCard(button,.5,.5);
   if(!reduced()&&button.animate)button.animate([
    {opacity:0,translate:'0 13%',transform:'rotate('+(i%2===0?-8:7)+'deg)'},
    {opacity:1,translate:'0 0',transform:'rotate(0deg)'}],
    {duration:735,delay:i*82,easing:'cubic-bezier(.15,.83,.14,1)',fill:'backwards'})
  }
  button.onpointermove=e=>{
   if(e.pointerType==='touch'||reduced())return;
   const r=button.getBoundingClientRect();
   const x=clamp((e.clientX-r.left)/r.width,0,.999999),y=clamp((e.clientY-r.top)/r.height);
   animateCard(button,x,y);
   clearTimeout(lever);
   lever=setTimeout(()=>{if(!bill.hidden)showStill(Math.floor(x*movie.negs.length))},42)
  };
  button.onpointerleave=()=>{clearTimeout(lever);animateCard(button,.5,.5);showStill()};
  button.onclick=()=>{
   const same=show===movie;
   leave(false,false);
   if(same){
    if(vid.ended||current()>=space()-1)go(0,true);
    else resume();
    vid.focus({preventScroll:true})
   }else open(movie,0)
  };
  return {button,prepare}
 }
 function programme(ended=false){
  soundList(false);
  if(!pane.open||reels.length<2||showing||!bill.hidden)return;
  showing=true;priorFilm=!vid.paused&&!vid.ended;priorFocus=document.activeElement;
  vid.pause();preview.hidden=true;list(false);wake();
  if(!stubs.length){
   stubs=reels.map(ticket);coupons.dataset.count=String(stubs.length);
   text(by('billCount'),two(stubs.length)+' films    /    '+runtime(reels.reduce((s,v)=>s+v.runtime,0))+' total')
  }
  for(const el of backdrops){beforeInert.set(el,el.inert);el.inert=true}
  bill.hidden=false;toggleBill.setAttribute('aria-expanded','true');
  for(const stub of stubs)stub.prepare();
  if(!reduced()&&bill.animate)coverMotion=bill.animate([{opacity:0},{opacity:1}],{duration:ended?585:375,easing:'ease-out'});
  const i=Math.max(0,reels.indexOf(show));
  requestAnimationFrame(()=>{if(!bill.hidden)stubs[i].button.focus({preventScroll:true})})
 }
 function navigateBill(e){
  if(e.key==='p'){e.preventDefault();leave(true);return}
  if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  e.preventDefault();
  const i=stubs.findIndex(q=>q.button===document.activeElement),N=stubs.length;
  const columns=stubs.filter(({button})=>Math.abs(button.offsetTop-stubs[0].button.offsetTop)<3).length;
  const step=e.key==='ArrowUp'||e.key==='ArrowDown'?(columns>=N?1:columns):1;
  let n=e.key==='Home'?0:e.key==='End'?N-1:(Math.max(0,i)+(e.key==='ArrowLeft'||e.key==='ArrowUp'?-step:step)+N)%N;
  if(step>1&&n%columns!==i%columns)n=i<columns?i+columns:Math.max(0,i-columns);n=clamp(n,0,N-1);
  stubs[n].button.focus({preventScroll:true})
 }
 toggleBill.hidden=reels.length<2;
 toggleBill.onclick=()=>programme();
 returnTo.onclick=()=>leave(true);
 return {open};
}
})();
