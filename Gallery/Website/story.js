/* Bissen     /     Interactions remain local. The native page scroll drives the model. */
(()=>{
'use strict';
const by=id=>document.getElementById(id);
const one=(s,r=document)=>r.querySelector(s),many=(s,r=document)=>Array.from(r.querySelectorAll(s));
const attr=(el,k,v)=>{if(el.getAttribute(k)!==String(v))el.setAttribute(k,String(v))};
const pressed=(el,v)=>attr(el,'aria-pressed',v);
const css=(el,k,v)=>{if(el.style.getPropertyValue(k)!==String(v))el.style.setProperty(k,String(v))};
const txt=(el,v)=>{if(el.textContent!==String(v))el.textContent=String(v)};
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b)),lerp=(x,y,t)=>x+(y-x)*t;
const ease=(x,a=0,b=1)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
const two=q=>String(q).padStart(2,'0');
const data=window.BissenData,root=document.documentElement;
const phone=()=>matchMedia('(max-width:680px)').matches,reduceMedia=matchMedia('(prefers-reduced-motion: reduce)');
let reduced=reduceMedia.matches,customMotion=false;
const topOf=el=>el.getBoundingClientRect().top+scrollY;
const easeMotion=()=>reduced?'instant':'smooth';
const mast=by('mast'),menu=by('menu'),cover=by('bissen'),land=by('land'),build=by('making'),sticky=one('.build-sticky');
const chapters=many('[data-chapter]');
const transition=(el,keyframes,duration=530)=>{if(!reduced&&el.animate)el.animate(keyframes,{duration,easing:'cubic-bezier(.17,.8,.29,1)',fill:'none'})};
function appear(el){transition(el,[{opacity:.04,translate:'0 10px'},{opacity:1,translate:'0 0'}])}
let activeLayer=null,focusOwner=null;
function modal(el){
 if(activeLayer)activeLayer.close();
 focusOwner=document.activeElement;activeLayer=el;
 el.showModal();el.scrollTop=0;one('.close',el).focus({preventScroll:true});
}
for(const dlg of many('dialog')){
 one('.close',dlg).onclick=()=>dlg.close();
 dlg.addEventListener('close',()=>{
  if(dlg===activeLayer){activeLayer=null;focusOwner?.focus({preventScroll:true});focusOwner=null}
  if(dlg===by('lightbox'))setZoom(false);
  queue();
 });
}
const library=window.BissenLibrary({reduced:()=>reduced,menu,jump,modal,changeStage});
by('menuToggle').onclick=()=>library.index();
by('notesToggle').onclick=()=>modal(by('notes'));
function jump(node,href){
 if(!node)return;
 if(activeLayer)activeLayer.close();
 if(node===cover)showTrace(false);
 if(href&&location.hash!==href)history.pushState(null,'',href);
 const top=node===cover?0:Math.round(topOf(node));
 window.scrollTo({top,behavior:easeMotion()});
 if(!node.hasAttribute('tabindex'))node.tabIndex=-1;
 node.focus({preventScroll:true});
}
for(const link of many('a[href^="#"]')){
 link.addEventListener('click',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.defaultPrevented)return;
  const href=link.getAttribute('href'),target=by(href.slice(1));if(!target)return;
  e.preventDefault();jump(target,href);
 });
}
let tracing=false;
function showTrace(v){
 tracing=v;pressed(by('trace'),v);
 attr(by('trace'),'aria-label',v?'Show rendered view':'Show architectural drawing');
 txt(one('span',by('trace')),v?'Render':'Drawing');
 cover.classList.toggle('trace',v);
 queue();
}
by('trace').onclick=()=>showTrace(!tracing);
function motionPref(v){
 if(reduced===v)return;
 // Keep the part being read in view when several pinned chapters change their length.
 const watched=many('main>section, .introduction,#sectionTrack,.foundation,.plan-wrap,.interior-plates,.book-head,.folio,footer,[data-anchor]');
 const centre=innerHeight*.41;
 const active=watched.filter(el=>{const box=el.getBoundingClientRect();return box.top<centre&&box.bottom>centre}).at(-1)||cover;
 const before=active.getBoundingClientRect(),stageAt=Math.round(prog),stable=before.height<innerHeight*1.6;
 const ratio=clamp((centre-before.top)/before.height),oldPosition=scrollY;
 reduced=v;root.classList.toggle('reduced',v);root.classList.toggle('allow-motion',!v);
 pressed(by('motion'),v);txt(by('motion'),v?'Restore motion':'Reduce motion');
 library.adjust();
 // Reflow the two JS-driven chapters before measuring any bookmarks farther down the page.
 prints.reset();glazier.reset();
 const top=topOf(active);
 let dest=top+(stable&&Math.abs(active.offsetHeight-before.height)<1?-before.top:ratio*active.offsetHeight-centre);
 if(active===cover)dest=oldPosition===0||reduced?0:ratio*Math.max(1,cover.offsetHeight-innerHeight);
 if(active===by('strata'))dest=throughStudy.place();
 if(active===by('day'))dest=dayStudio.preserve(v);
 if(active===by('cinema'))dest=auditorium.keep();
 if(active===by('passing'))dest=passing.keep();
 if(active===by('hearing'))dest=concert.keep();
 if(active===by('window'))dest=glazier.preserve();
 if(active===by('portraits'))dest=prints.preserve();
 if(active===by('atlas'))dest=roomsStudio.preserve(v);
 if(active===build)dest=top+(v?0:stageAt/6*(build.offsetHeight-sticky.offsetHeight));
 if(active===sectionTrack){
  dest=top-(v?mast.offsetHeight:parseFloat(getComputedStyle(panel).top))+(v?0:landMix*(active.offsetHeight-panel.offsetHeight));
  manualSlice=null;
  if(v)goSlice(rangeAt(landMix));
 }
 manual=stageAt;
 window.scrollTo({top:Math.max(0,dest),behavior:'instant'});
 layout();renderRequired();
}
by('motion').onclick=()=>{customMotion=true;motionPref(!reduced)};
reduceMedia.addEventListener?.('change',()=>{if(!customMotion)motionPref(reduceMedia.matches)});
const io=new IntersectionObserver(entries=>{
 for(const e of entries)if(e.isIntersecting){
  e.target.classList.remove('wait');io.unobserve(e.target);
 }
},{rootMargin:'0px 0px -3% 0px',threshold:.015});
for(const el of many('.appear')){
 if(!reduced&&el.getBoundingClientRect().y>innerHeight*.87)el.classList.add('wait');
 io.observe(el);
}
// Ground. Local metres become SVG coordinates in a fixed, undistorted section.
const profile=by('profile'),sectionBox=by('sectionView'),panel=by('cutaway'),pins=one('.pins',panel);
const sectionTrack=by('sectionTrack'),rangeButtons=many('[data-range]'),rangeNames=many('.slice-title>span');
const kinetic=many('.kinetic');
let indexCut=2,contextLand=false,landMix=0,landRaf=0,sliceActive=-1,manualSlice=null;
function pinnedSection(){return !reduced&&innerHeight>570}
function headingMotion(){
 for(const el of kinetic){
  const pos=el.getBoundingClientRect();
  if(Math.abs(pos.y)>innerHeight*1.41)continue;
  const z=(innerHeight-pos.y)/innerHeight;
  css(el,'--rise',reduced?1:ease(z,.028,.314));
  css(el,'--rise2',reduced?1:ease(z,.101,.419));
 }
}
const rangeAt=x=>x<.231?0:x<.684?1:2;
function sliceLabels(i){
 if(sliceActive===i)return;
 sliceActive=i;contextLand=i===2;
 pressed(by('wideLand'),contextLand);txt(one('span',by('wideLand')),contextLand?'Return to house':'Show railway');
 rangeButtons.forEach((b,j)=>pressed(b,i===j));
 txt(by('reading'),i===2?'Rail height indicative':'Terrace depth  '+data.cuts[indexCut].terrace_depth.toFixed(2)+' m');
}
function drawLand(){
 const station=data.cuts[indexCut],place=sectionBox.getBoundingClientRect(),width=place.width,height=place.height;
 if(!width||!height)return;
 const small=phone(),p=landMix,into=ease(p,.08,.37),away=ease(p,.512,.895),detail=into*(1-away);
 const face=453+station.terrace_depth*100;
 // Scale is logarithmic so the terrace and the railway share a single, steady camera move.
 const oldW=small?854:1250,oldH=small?565:564;
 const w0=Math.min(width/oldW,height/oldH),w1=Math.min(width/(face-453+(small?308:247)),height/193);
 const w2=Math.min(width/(small?3044:3310),height/(small?1030:1120));
 const pixels=Math.exp(lerp(lerp(Math.log(w0),Math.log(w1),into),Math.log(w2),away));
 const centreX=lerp(lerp(small?243:271,(face+453)/2+1,into),924,away);
 const centreY=lerp(lerp(-153,-17,into),-250,away);
 const x0=centreX-width/(pixels*2),y0=centreY-height/(pixels*2);
 attr(profile,'viewBox',[x0,y0,width/pixels,height/pixels].join(' '));
 css(panel,'--metre',(pixels*100)+'px');css(panel,'--zero',(-y0*pixels)+'px');
 css(panel,'--amount',p);css(panel,'--wide',away);css(panel,'--enlarged',detail);css(sectionBox,'--zoom',1/pixels);
 const glint=clamp((p-.522)/.38);
 css(panel,'--scan',lerp(-5,105,glint)+'%');
 css(panel,'--lead',(ease(glint,.04,.16)-ease(glint,.79,.98))*.84);
 const names=[1-ease(p,.135,.224),ease(p,.218,.308)*(1-ease(p,.566,.659)),ease(p,.657,.786)];
 rangeNames.forEach((el,i)=>{
  const vis=names[i],sign=i<rangeAt(p)?-1:1;
  css(el,'opacity',vis);css(el,'transform','translate3d(0,'+((1-vis)*sign*.41)+'em,0)');
  attr(el,'aria-hidden',i!==rangeAt(p));
 });
 const frag=document.createDocumentFragment(),stroke=(x,y,X,Y)=>'M'+x+' '+y+'L'+X+' '+Y;
 function mark(x,y,size=6){return stroke(x-size,y+size,x+size,y-size)}
 let markings='',weight=1;
 const tag=(x,y,html,what,offset='',rise=28)=>{
  const t=document.createElement('span');t.className='cut-tag '+what;
  t.style.left=(x-x0)*pixels+'px';t.style.top=(y-y0)*pixels+'px';t.innerHTML=html;
  if(offset)t.style.transform=offset;t.style.setProperty('--h',rise+'px');
  frag.append(t);
 };
 const pt=(x,y,str,r=26,style='')=>tag(x,y,'<strong>'+str+'</strong>','point '+style,'',r);
 if(p<.19){
  weight=1-ease(p,.074,.137);
  if(!small){
   tag(-163,0,'<b>222.220 m</b>','datum','translate(-100%,-50%)');
   tag(-163,-354,'<b>225.760 m</b>','datum','translate(-100%,-50%)');
   pt(face+10,-70,'Retaining wall',clamp(height*.163,50,184));
   pt((face+453)/2,-3,'Terrace',20);
   tag(-163,30,'<b>221.920 m</b>','datum underside','translate(-100%,18%)');
   markings=stroke(-144,0,-13,0)+stroke(-144,-354,202,-354)+stroke(-144,30,0,30)+stroke(-144,-354,-144,67)+mark(-144,-354)+mark(-144,0)+mark(-144,30);
  }else{
   pt(226.5,-354,'Ridge',14);
   pt(face+10,-70,'Wall',26);
   tag(10,30,'<b>222.220 m &nbsp; / &nbsp; Floor</b>','datum','translate(0,30%)');
  }
 }else if(p<.686){
  weight=ease(p,.29,.357)*(1-ease(p,.536,.608));
  const l=420,r=face+48;
  markings=stroke(l,-8,l,39)+stroke(l-7,0,464,0)+stroke(l-7,30,453,30)+mark(l,0,3.8)+mark(l,30,3.8);
  markings+=stroke(r,-77,r,9)+stroke(face,-70,r+8,-70)+stroke(face,0,r+8,0)+mark(r,-70,3.8)+mark(r,0,3.8);
  markings+=stroke(453,22,453,64)+stroke(face,23,face,64)+stroke(444,53,face+8,53)+mark(453,53,4)+mark(face,53,4);
  tag(l-5,15,'<b>300 mm</b>','measure','translate(-100%,-50%)');
  tag(r+5,-35,'<b>700 mm</b>','measure','translate(0,-50%)');
  tag((face+453)/2,53,'<b>'+station.terrace_depth.toFixed(2)+' m</b>','measure oblique','translate(-50%,-50%)');
  pt((face+453)/2,-3,'Terrace',small?17:clamp(height*.113,14,100),'over');
  if(!small)pt(face+10,-70,'L-element',clamp(((-70-y0)*pixels-46)*.51,7,48),'over');
 }else{
  weight=ease(p,.797,.905);
  pt(station.rail[0]*100,-station.rail[1]*100,'Railway',small?14:32);
  pt(226.5,-354,'House',small?21:40);
  if(!small){pt(-540,60,'Street',44);pt(1260,-162,'Hillside',31)}
 }
 pins.replaceChildren(frag);
 const measures=one('.cut-measure');
 measures.innerHTML=markings?'<path d="'+markings+'"/>':'';
 css(pins,'opacity',weight);css(measures,'opacity',weight);
}
function setCut(i){
 indexCut=i;
 const s=data.cuts[i];txt(by('station'),'Section '+s.section);
 attr(profile,'aria-label','A measured section through the '+s.room+' from the street into the hillside');
 txt(by('slice-letter'),s.section);sliceActive=-1;sliceLabels(rangeAt(landMix));
 many('.section-profile',panel).forEach((el,k)=>{el.classList.toggle('revealed',i===k);el.classList.toggle('unset',i!==k)});
 many('#cuts button').forEach((el,k)=>pressed(el,i===k));
 drawLand();
}
many('#cuts button').forEach((el,i)=>el.onclick=()=>setCut(i));
function goSlice(n){
 if(landRaf)cancelAnimationFrame(landRaf);
 sliceLabels(n);
 const now=performance.now(),from=landMix,to=[0,.42,1][n];
 manualSlice={pos:scrollY,q:to};
 const fly=time=>{
  const u=reduced?1:clamp((time-now)/(820+345*Math.abs(to-from)));
  landMix=lerp(from,to,ease(u));drawLand();
  landRaf=u<1?requestAnimationFrame(fly):0;
 };
 fly(now);
}
function sectionCamera(){
 const box=sectionTrack.getBoundingClientRect();
 if(!pinnedSection())return;
 if(box.bottom<0||box.top>innerHeight){manualSlice=null;return}
 const stickyY=parseFloat(getComputedStyle(panel).top)||0;
 const track=Math.max(1,box.height-panel.offsetHeight);
 let v=clamp((stickyY-box.top)/track);
 if(manualSlice){
  const dist=Math.abs(scrollY-manualSlice.pos),interval=clamp(innerHeight*.44,180,480);
  if(dist<45)return;
  if(landRaf){cancelAnimationFrame(landRaf);landRaf=0;manualSlice.q=landMix}
  v=lerp(manualSlice.q,v,ease(dist,45,interval));
  if(dist>=interval)manualSlice=null;
 }
 if(Math.abs(landMix-v)<.0001)return;
 landMix=v;sliceLabels(rangeAt(v));drawLand();
}
by('wideLand').onclick=()=>goSlice(contextLand?0:2);
rangeButtons.forEach((b,i)=>b.onclick=()=>goSlice(i));
// The plan has the same handedness as the street elevation.
const roomControls=one('.room-controls');
const spot=document.createElementNS('http://www.w3.org/2000/svg','rect');one('.plan-paint').append(spot);
function selectRoom(i,quiet=false){
 const r=data.rooms[i],bb=r[5];
 for(const [a,v]of Object.entries({x:1280-bb[2]*100,y:556.5-bb[3]*100,width:(bb[2]-bb[0])*100,height:(bb[3]-bb[1])*100}))attr(spot,a,v);
 for(const b of many('button[data-room]'))pressed(b,+b.dataset.room===i);
 txt(by('roomTitle'),r[1]);txt(by('roomText'),r[2]);txt(by('roomNumber'),two(i+1));
 if(!quiet)appear(one('.room-copy'));
}
data.rooms.forEach((s,i)=>{
 const b=document.createElement('button');b.type='button';b.dataset.room=i;txt(b,two(i+1));
 attr(b,'aria-label','Locate '+s[0]);
 b.style.left=(1280-s[3]*100)/14+'%';b.style.top=(556.5-s[4]*100)/6.6+'%';roomControls.append(b);
});
many('button[data-room]').forEach(b=>b.onclick=()=>selectRoom(+b.dataset.room));
selectRoom(0,true);
const mixBar=by('planMix'),planPaper=by('roomSheet');
let customPlan=false,planLast=-1;
function planBlend(value){
 const t=Math.round(clamp(value)*100);
 if(t===planLast)return;
 planLast=t;
 css(planPaper,'--furnished',t*.01);
 mixBar.value=t;attr(mixBar,'aria-valuetext',t+' percent rendered');
 pressed(by('planInk'),t===0);pressed(by('planPrint'),t===100);
}
mixBar.oninput=()=>{customPlan=true;planBlend(+mixBar.value*.01)};
by('planInk').onclick=()=>{customPlan=true;planBlend(0)};
by('planPrint').onclick=()=>{customPlan=true;planBlend(1)};
function planShift(){
 if(customPlan)return;
 const b=planPaper.getBoundingClientRect();
 if(b.top<innerHeight*1.1&&b.bottom>0)planBlend(reduced?0:1.-ease(1-b.top/innerHeight,.24,.715));
}
planBlend(0);


// Finishes. Look through a second, registered view at the original local image.
const win=by('sampleWindow'),material=by('sampleImage'),closeup=by('sampleDetail'),glass=one('.loupe');
let selection=0,mag=false,locus=[.51,.49],layoutMat=null;
function sizeSample(){
 const a=data.materials[selection],w=win.clientWidth,h=win.clientHeight;
 if(!w||!h)return;
 const sc=Math.max(w/2880,h/1620)*a[6],W=2880*sc,H=1620*sc;
 const x=clamp(w/2-W*a[4],w-W,0),y=clamp(h/2-H*a[5],h-H,0);
 layoutMat={w,h,W,H,x,y};
 material.style.width=W+'px';material.style.height=H+'px';
 material.style.left=x+'px';material.style.top=y+'px';
 updateLens();
}
function updateLens(){
 if(!layoutMat)return;
 const {w,h,W,H,x,y}=layoutMat,d=glass.offsetWidth,pow=2.16;
 const a=w*locus[0],b=h*locus[1];
 const u=clamp(a-d/2,1,w-d-1),v=clamp(b-d/2,1,h-d-1);
 css(glass,'--x',u+'px');css(glass,'--y',v+'px');
 closeup.style.width=W*pow+'px';closeup.style.height=H*pow+'px';
 closeup.style.left=((x-a)*pow+a-u)+'px';closeup.style.top=((y-b)*pow+b-v)+'px';
}
function setLens(state){
 mag=state;pressed(win,mag);
 txt(one('.zoom-label span'),mag?'Close lens':'Magnify');
 attr(win,'aria-label',mag?'Close magnifier. Arrow keys move the lens.':'Magnify the material. Use arrow keys to explore.');
 updateLens();
}
function setMaterial(i,initial=false){
 selection=i;
 const v=data.materials[i];
 txt(by('sampleTitle'),v[1]);txt(by('sampleText'),v[2]);txt(by('specimenName'),v[7]);txt(by('specimenNo'),'Detail '+two(i+1));
 many('button[data-mat]').forEach((el,k)=>pressed(el,i===k));
 const url='./Gallery/Website/media/'+v[3]+'.jpg';material.src=url;closeup.src=url;
 attr(material,'alt',v[1]+' at the '+v[7].toLowerCase());
 locus=[.51,.49];setLens(false);sizeSample();
 if(!initial){
  appear(by('sampleNotes'));
  transition(material,[{opacity:.08,translate:'12px 0'},{opacity:1,translate:'0 0'}],650);
 }
}
many('button[data-mat]').forEach(b=>b.onclick=()=>setMaterial(+b.dataset.mat));
function local(el,e){
 const b=el.getBoundingClientRect();return[clamp((e.clientX-b.left)/b.width),clamp((e.clientY-b.top)/b.height)];
}
let lensStart=null,movedLens=false;
win.onpointerdown=e=>{
 lensStart=[e.clientX,e.clientY];movedLens=false;if(mag)win.setPointerCapture(e.pointerId);
};
win.onpointermove=e=>{
 if(!mag)return;
 if(lensStart&&Math.hypot(e.clientX-lensStart[0],e.clientY-lensStart[1])>5)movedLens=true;
 locus=local(win,e);updateLens();
};
win.onpointerup=win.onpointercancel=()=>{lensStart=null};
win.onclick=e=>{
 if(e.detail&&movedLens){movedLens=false;return}
 if(!mag)locus=e.detail?local(win,e):[.5,.5];setLens(!mag);
};
function arrowPoint(key,xy,step=.063){
 let [x,y]=xy;
 if(key==='ArrowUp')y-=step;else if(key==='ArrowDown')y+=step;else if(key==='ArrowLeft')x-=step;else if(key==='ArrowRight')x+=step;else return null;
 return [clamp(x),clamp(y)];
}
win.addEventListener('keydown',e=>{
 if(e.key==='Escape'){setLens(false);return}
 const a=arrowPoint(e.key,locus);if(a){e.preventDefault();locus=a;setLens(true)}
});
setMaterial(0,true);
// Gallery. The 8K print is only requested on a deliberate zoom.
const lb=by('lightbox'),hi=by('largeImage'),frame=by('imageZoom'),folio=by('folioImage'),gallery=data.gallery;
let slide=0,zoom=false,hot=[.5,.5],dragged=false,origin=null,waitForFull=0;
function zoomed(){
 let iw=frame.clientWidth,ih=frame.clientHeight;
 const w=Math.min(iw,ih*16/9),h=w*9/16;
 const s=zoom?Math.max(2.5,Math.min(4.5,ih/h*1.35)):1;
 const dx=(.5-hot[0])*Math.max(w*s-iw,0);
 const dy=(.5-hot[1])*Math.max(h*s-ih,0);
 hi.style.transform='translate3d('+dx+'px,'+dy+'px,0) scale('+s+')';
 attr(frame,'aria-label',zoom?'Zoom out of the selected image':'Zoom into the selected image');
}
function setZoom(wanted,focus=[.5,.5]){
 zoom=wanted;hot=focus;pressed(frame,wanted);txt(by('largeZoom'),wanted?'Fit image':'Zoom');
 const url=gallery[slide].k;
 ++waitForFull;
 if(wanted){
  const token=waitForFull;
  const full=new Image();full.src='./Gallery/Stills/'+url+'.webp';
  full.decode().then(()=>{if(token===waitForFull&&zoom)hi.src=full.src}).catch(()=>{});
 }else if(hi.src.includes('/Stills/'))hi.src='./Gallery/Website/media/'+url+'.jpg';
 zoomed();
}
function turn(k,animated=true){
 slide=(k+gallery.length)%gallery.length;const im=gallery[slide];
 const id=two(slide+1)+' / '+two(gallery.length),src='./Gallery/Website/media/'+im.k+'.jpg';
 folio.src=src;folio.alt=im.description;
 attr(by('galleryExpand'),'aria-label','Open '+im.title+' in the image viewer');
 txt(by('imageCount'),id);txt(by('imageTitle'),im.title);txt(by('lightTime'),im.time+'  /  '+im.lens+' mm');
 if(animated&&!lb.open)transition(folio,[{clipPath:'inset(0 100% 0 0)',opacity:.35},{clipPath:'inset(0)',opacity:1}],690);
 many('[data-plate]').forEach((el,i)=>{
  pressed(el,i===slide);
  if(i===slide&&phone()&&animated)el.parentNode.scrollTo({left:el.offsetLeft-el.parentNode.offsetLeft-el.parentNode.clientWidth*.44,behavior:easeMotion()});
 });
 if(lb.open){
  hi.src=src;hi.alt=im.description;setZoom(false);
  by('openSource').href='./Gallery/Stills/'+im.k+'.webp';txt(by('largeIndex'),id+'   /   '+im.time);txt(by('largeTitle'),im.title);
  if(animated)transition(hi,[{opacity:.38},{opacity:1}],450);
 }
}
many('[data-plate]').forEach(b=>b.onclick=()=>turn(+b.dataset.plate));
many('.next').forEach(b=>b.onclick=()=>turn(slide+1));many('.prev').forEach(b=>b.onclick=()=>turn(slide-1));
by('galleryExpand').onclick=e=>{
 if(e.detail&&dragged){dragged=false;return}
 modal(lb);turn(slide,false);
};
by('largeZoom').onclick=()=>{setZoom(!zoom);frame.focus({preventScroll:true})};
for(const el of [by('gallery'),lb])el.addEventListener('keydown',e=>{
 if(zoom&&lb.open){
  const v=arrowPoint(e.key,hot);
  if(v){e.preventDefault();hot=v;zoomed()}
  return;
 }
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();turn(slide+(e.key==='ArrowRight'?1:-1))}
 if(e.key==='Home'||e.key==='End'){e.preventDefault();turn(e.key==='Home'?0:gallery.length-1)}
});
for(const el of [frame,by('galleryExpand')]){
 el.ondragstart=e=>e.preventDefault();
 el.onpointerdown=e=>{if(!e.isPrimary)return;dragged=false;origin=[e.clientX,e.clientY,...hot];el.setPointerCapture(e.pointerId)};
 el.onpointermove=e=>{
  if(!origin)return;
  const [x,y,a,b]=origin,dx=e.clientX-x,dy=e.clientY-y;
  if(Math.abs(dx)+Math.abs(dy)>7)dragged=true;
  if(zoom&&el===frame){hot=[clamp(a-dx/(innerWidth*1.32)),clamp(b-dy/(innerWidth*.7))];zoomed()}
 };
 el.onpointercancel=()=>{origin=null;dragged=false};
 el.onpointerup=e=>{
  if(!origin)return;
  const dx=e.clientX-origin[0],dy=e.clientY-origin[1];
  if(!zoom&&Math.abs(dx)>32&&Math.abs(dx)>1.24*Math.abs(dy)){turn(slide+(dx<0?1:-1));dragged=true}
  origin=null;
 };
}
frame.onclick=e=>{
 if(e.detail&&dragged){dragged=false;return}
 const b=frame.getBoundingClientRect(),width=Math.min(b.width,b.height*16/9),height=width*9/16;
 const pt=e.detail?[clamp(.5+(e.clientX-b.left-b.width*.5)/width),clamp(.5+(e.clientY-b.top-b.height*.5)/height)]:[.5,.5];
 setZoom(!zoom,pt);
};
turn(0,false);


// Seven pauses in a single camera and assembly sequence.
const stepButtons=many('[data-step]'),fallback=one('#fallback img'),can=by('construction'),drag=by('modelGrab');
const head=one('.build-title'),foot=one('.build-foot');let prog=0,stage=-1,manual=0,angle=0,wire=false,touch=null,ready=false,primed=false;
let metrics=null,lastY=scrollY,lastHeader=scrollY,raf=0,prev=-10,lastStageRequest=-1;
function renderRequired(){prev=-10;queue()}
const gpu=window.BissenRenderer?.(can,state=>{
 build.dataset.geometry=state;ready=state==='ready';renderRequired();
});
function prime(){
 if(primed)return;primed=true;
 build.dataset.geometry='illustrations';
 if(gpu)gpu.load();
}
function mount(){
 const w=sticky.clientWidth,h=sticky.clientHeight;
 const top=head.offsetTop+head.offsetHeight,bottom=foot.offsetTop;
 const area=Math.max(125,bottom-top);
 const centre=h*.5+(top+area*.5-h*.5)*.81;
 const planW=Math.min(w*(phone()?.82:.657),area*2.00);
 const planH=planW*4.53/11.6;
 css(build,'--under',((bottom-3)/h*100)+'%');css(build,'--limit',((bottom+Math.min(50,h*.067))/h*100)+'%');
 const props={planW,planH,planSize:planW*14/11.6,planY:(centre-h*.5)*2,cell:planW/11.6};
 for(const [k,v]of Object.entries(props))css(build,'--'+k,v+'px');
 metrics={w,h,centre,top,bottom,area,planW,small:phone()};
 prev=-10;
}
function chooseStage(p){
 if(!metrics)mount();
 p=clamp(p,0,6);prog=p;
 if(Math.abs(p-prev)<.00014)return;
 prev=p;
 const i=Math.round(p);
 if(stage!==i){
  stage=i;
  const [short,title,copy,plate]=data.stages[i];
  txt(by('buildHeading'),title);txt(by('buildDesc'),copy);txt(one('#stepInfo span'),two(i+1));
  stepButtons.forEach((b,j)=>pressed(b,i===j));
  fallback.src='./Gallery/Website/media/'+plate+'.svg';fallback.alt=short+' model study. '+copy;
  if(i!==lastStageRequest){appear(by('buildHeading'));appear(by('buildDesc'))}
  txt(by('stageAlert'),'Stage '+(i+1)+' of 7. '+title+' '+copy);
  const old=metrics.centre;mount();prev=p;
  if(i===0||i>4){
   angle=0;wire=false;pressed(by('wire'),false);
  }
 }
 const geo=ready;
 const fade=geo?ease(p,.04,.45):ease(p,.18,.62);
 const grey=ease(p,4.76,5),finish=ease(p,5.04,5.98);
 const framed=p>4.77;
 build.classList.toggle('xray',geo&&wire);
 const sweep=ease(p,5.04,5.95);
 css(build,'--light-circle',(100*sweep)+'%');
 css(build,'--light-cross',ease(p,5.036,5.14)*(1-ease(p,5.86,5.97)));
 css(build,'--edge-stop',(100*(1-sweep))+'%');
 css(build,'--clayCover',100*(1-ease(p,4.671,4.951))+'%');
 const source=geo?1:0;
 build.classList.toggle('framed',framed);build.classList.toggle('has-tools',geo&&p>=.48&&p<4.5);
 const vars={progress:p,drawing:1-fade,f0:source*(1-grey),f1:grey,f2:finish,f3:ease(p,4.66,4.99)};
 for(const [k,v]of Object.entries(vars))css(build,'--'+k,v);
 const showFlat=(!geo||p<.43)&&p<5;
 by('fallback').style.display=showFlat?'grid':'none';
 by('fallback').style.opacity=geo?1-ease(p,.02,.28):1-grey;
 if(ready&&p<5.02){
  if(can.parentNode!==by('modelSurface'))by('modelSurface').insertBefore(can,by('clay'));
  gpu.draw({p,angle,wire,box:metrics,reduced,lowMotion:reduced});
 }
}
function changeStage(i){
 prime();i=clamp(i,0,6);lastStageRequest=+i;
 if(reduced){manual=i;renderRequired();chooseStage(i);return}
 const y=topOf(build)+(build.offsetHeight-sticky.offsetHeight)*i/6;
 window.scrollTo({top:y,behavior:easeMotion()});
}
stepButtons.forEach((btn,i)=>{
 btn.onclick=()=>changeStage(i);
 btn.onkeydown=e=>{
  let j;
  if(e.key==='Home')j=0;else if(e.key==='End')j=6;
  else if(['ArrowRight','ArrowLeft'].includes(e.key))j=clamp(i+(e.key==='ArrowRight'?1:-1),0,6);
  else return;
  e.preventDefault();stepButtons[j].focus({preventScroll:true});changeStage(j);
 };
});
function rotate(a){angle=a%(Math.PI*2);renderRequired()}
by('rotateR').onclick=()=>rotate(angle+Math.PI/8);
by('rotateL').onclick=()=>rotate(angle-Math.PI/8);
by('reset').onclick=()=>{wire=false;pressed(by('wire'),false);rotate(0)};
by('wire').onclick=()=>{wire=!wire;pressed(by('wire'),wire);renderRequired()};
drag.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return;
 touch={x:e.clientX,y:e.clientY,a:angle};drag.setPointerCapture(e.pointerId);
};
drag.onpointermove=e=>{if(touch)rotate(touch.a+(e.clientX-touch.x)/Math.max(260,drag.clientWidth)*Math.PI*1.6)};
drag.onpointerup=drag.onpointercancel=drag.onlostpointercapture=()=>{touch=null};
const primeAt=new IntersectionObserver(entries=>{
 if(entries.some(s=>s.isIntersecting)){primeAt.disconnect();prime()}
},{rootMargin:'140% 0px 115% 0px'});
primeAt.observe(build);
function project(host,opts,visible){
 if(!ready)return;
 if(can.parentNode!==host){host.append(can);prev=-10}
 if(visible)gpu.draw(opts);
}
const throughStudy=window.BissenStrata({queue,prime,warm:()=>gpu?.prepareOutcrop(),ready:()=>ready,project,reduced:()=>reduced,pressed,cut:setCut});
const glazier=window.BissenGlazier({queue,reduced:()=>reduced,pressed});
const prints=window.BissenPrints({queue,reduced:()=>reduced,pressed});
const dayStudio=window.BissenSun({project,ready:()=>ready,queue,prime,reduced:()=>reduced,pressed});
const auditorium=window.BissenCinema({queue,modal,reduced:()=>reduced});
window.BissenResonance?.({modal,reduced:()=>reduced,playWindow:auditorium.playWindow});
const passing=window.BissenPassing({queue,reduced:()=>reduced,pressed,present:auditorium.take});
const concert=window.BissenSeuil({queue,reduced:()=>reduced,pressed});
const roomsStudio=window.BissenAtelier({project,ready:()=>ready,queue,prime,reduced:()=>reduced,pressed});
const traceButton=by('trace');
const overture=window.BissenOverture?.(cover,queue);
const air=window.BissenFlight?.(cover);
const premiere=window.BissenSuspension({host:cover,prime,ready:()=>ready,queue,project});
const heroSkip=one('.land-skip'),heroCta=one('.scroll-in');
function tick(){
 raf=0;
 const y=scrollY,vh=innerHeight,rect=build.getBoundingClientRect(),bmax=build.offsetHeight-sticky.offsetHeight;
 headingMotion();sectionCamera();planShift();
 const b=rect.top<=1&&rect.bottom>=Math.min(sticky.offsetHeight,vh)-1;
 const visible=rect.top<vh+2&&rect.bottom>0;
 if(visible){
  prime();
  let q=clamp(-rect.top/Math.max(1,bmax))*6;
  // Ease gently around each pause without trapping native scrolling.
  if(!reduced){const j=Math.floor(q),m=q-j;q=j+.48*m+.52*ease(m,.07,.93)}
  chooseStage(reduced?manual:q);
 }
 const renderingWindow=glazier.draw(),glassBox=by('window').getBoundingClientRect();
 const readingSun=dayStudio.draw(),printing=prints.draw(),rack=by('portraits').getBoundingClientRect();
 const atCinema=auditorium.draw(),atShoot=passing.draw(),atBox=concert.draw();
 const splitting=throughStudy.draw();
 const pinnedStudio=roomsStudio.draw()||splitting||atCinema||atShoot||atBox||readingSun||printing||renderingWindow;
 const inAtlas=by('atlas').getBoundingClientRect();
 const sundial=by('day').getBoundingClientRect();
 const overAtlas=(glassBox.top<=mast.offsetHeight*.47&&glassBox.bottom>mast.offsetHeight*.43)||(rack.top<=mast.offsetHeight*.47&&rack.bottom>mast.offsetHeight*.43)||(inAtlas.top<=mast.offsetHeight*.47&&inAtlas.bottom>mast.offsetHeight*.43)||(sundial.top<=mast.offsetHeight*.47&&sundial.bottom>mast.offsetHeight*.43);
 const current=chapters.filter(c=>c.getBoundingClientRect().top<=Math.min(vh*.25,104)).at(-1)||cover;
 const launch=premiere.tick(y,reduced,tracing,activeLayer);
 const atPlate=Math.max(0,y-launch.run);
 const fIntro=overture?.tick(atPlate,reduced,tracing,phone(),launch.run)||0;
 const heroOn=!reduced&&fIntro>.012&&current===cover;
 air?.(launch.q>.985&&atPlate<5&&!activeLayer&&!tracing,launch.q<.4||atPlate>innerHeight*.72||tracing,reduced);
 heroSkip.inert=!heroOn;
 const short=atPlate>Math.min(105,vh*.19)||heroOn;
 if(tracing&&atPlate>14)showTrace(false);
 mast.classList.toggle('intro-ink',tracing&&launch.q<.83);
 const onHero=!short;
 const night=onHero?(!tracing||launch.q<.83):(overAtlas||current.dataset.tone==='dark'||current===build&&(wire||build.classList.contains('framed')));
 mast.classList.toggle('on-night',night);mast.classList.toggle('short',short);
 mast.classList.toggle('float',atCinema||atShoot||atBox||overAtlas||heroOn||b&&(wire||build.classList.contains('framed')));
 if(short&&current!==cover){
  const down=y>lastY&&y-lastHeader>62;
  const cutPinned=current===land&&pinnedSection()&&sectionTrack.getBoundingClientRect().top<=mast.offsetHeight+32&&sectionTrack.getBoundingClientRect().bottom>=vh*.86;
  if(!b&&!pinnedStudio&&!cutPinned&&!reduced&&down){mast.classList.add('hide');lastHeader=y}
  else if(b||pinnedStudio||cutPinned||reduced||y<lastY-1||y<lastHeader-14){mast.classList.remove('hide');lastHeader=y}
 }else{mast.classList.remove('hide');lastHeader=y}
 const pageHeight=Math.max(1,document.documentElement.scrollHeight-vh);
 css(mast,'--read',clamp(y/pageHeight));
 txt(by('mastChapter'),current===cover?'':current.dataset.chapter);
 if(y<cover.offsetHeight+200){
  const move=0;
  css(cover,'--coverOffset',Math.max(0,move*.18)+'px');
  css(cover,'--titleOffset',(-move*.088)+'px');
 }

 const end=by('visit'),t=end.getBoundingClientRect();
 if(t.top<vh&&t.bottom>0)css(end,'--last-shift',(reduced?0:clamp((t.y+t.height*.5-vh*.5)/vh,-1,1)*-4.9)+'%');
 lastY=y;
}
function queue(){if(!raf)raf=requestAnimationFrame(tick)}
let prevW=innerWidth,prevH=innerHeight;
function layout(){
 mount();sizeSample();drawLand();glazier.reset();auditorium.reset();passing.reset();concert.reset();prints.reset();roomsStudio.reset();dayStudio.reset();overture?.resize(phone());premiere.layout();if(lb.open)zoomed();queue();
}
window.addEventListener('resize',()=>{prevW=innerWidth;prevH=innerHeight;layout()},{passive:true});
window.addEventListener('scroll',queue,{passive:true});
window.addEventListener('pageshow',layout);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){renderRequired();layout()}});
window.addEventListener('keydown',e=>{if(!activeLayer&&e.key==='Escape'&&tracing)showTrace(false)});
root.classList.toggle('reduced',reduced);pressed(by('motion'),reduced);
txt(by('motion'),reduced?'Restore motion':'Reduce motion');
setCut(indexCut);mount();tick();library.location();document.fonts.ready.then(layout);
})();

