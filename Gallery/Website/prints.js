/* Interior photographs      /      A scroll-operated rack in perspective. */
window.BissenPrints=config=>{
'use strict';
const {queue,reduced,pressed}=config;
const by=id=>document.getElementById(id);
const rack=by('portraits'),page=rack.firstElementChild,room=page.firstElementChild;
const all=s=>Array.from(rack.querySelectorAll(s));
const prints=all('[data-print]'),directions=all('[data-portrait]'),written=all('.sitting');
const poses=window.BissenData.photographs;
const dial=by('viewPoint'),cone=by('viewSector'),until=by('portraitAngle'),number=by('portraitCounter'),announcer=by('portraitAlert');
const end=poses.length-1,span=end+1.23;
const clamp=t=>Math.max(0,Math.min(1,t)),blend=(s,t,u)=>s+(t-s)*u;
const ramp=(t,a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
const set=(el,key,val)=>el.style.setProperty(key,val);
const tall=matchMedia('(max-width:680px),(max-aspect-ratio:4/5)');
let frame=-1,selected=0,compact=false,init=false;
function reset(){
 compact=reduced()||innerHeight<(tall.matches?634:547);
 rack.classList.toggle('compact',compact);frame=-1;
}
function focused(){
 const b=rack.getBoundingClientRect();
 return compact?selected:clamp(-b.top/Math.max(1,b.height-page.offsetHeight))*span-.36;
}
function position(j){
 const height=rack.offsetHeight-page.offsetHeight;
 return Math.round(rack.getBoundingClientRect().top+scrollY+(compact?0:(j+.36)/span*height));
}
function pick(index){
 const k=Math.max(0,Math.min(index,end));
 if(compact){selected=k;frame=-1;queue()}
 else window.scrollTo({top:position(k),behavior:'smooth'});
 announcer.textContent=(k+1)+' of '+poses.length+'. '+poses[k].title;
}
function view(t){
 const i=Math.floor(t),u=t-i,first=poses[i],last=poses[Math.min(end,i+1)];
 const alpha=first.view===last.view?1:Math.min(1,Math.abs(.5-u)*3.1);
 const side=u<.5?first:last,amount=first.view===last.view?ramp(u,.18,.88):Math.round(u);
 const h=first.heading+((last.heading-first.heading+540)%360-180)*amount;
 const a=blend(first.aperture,last.aperture,amount)*.5*Math.PI/180;
 const p=blend(first.pitch,last.pitch,amount)*Math.PI/180;
 // A tilted lens has a slightly wider footprint on the plan through the central image row.
 const r=Math.atan(Math.tan(a)/Math.cos(p)),x=222*Math.sin(r),y=-222*Math.cos(r);
 dial.setAttribute('transform','translate('+side.x+' '+side.y+') rotate('+h+')');
 dial.setAttribute('opacity',alpha);
 cone.setAttribute('d','M0 0L'+(-x)+' '+y+'A222 222 0 0 1 '+x+' '+y+'Z');
 until.textContent=side.aperture+'°';
 by('fromHere').textContent=side.view==='P05'?'From the hall':'Living room';
}
function draw(){
 const bounds=rack.getBoundingClientRect(),atTop=bounds.top<=2&&bounds.bottom>=page.offsetHeight-2;
 if(bounds.top>innerHeight*1.4||bounds.bottom<-innerHeight*.41)return false;
 const raw=focused();
 if(frame===raw)return !compact&&atTop;
 frame=raw;
 const a=Math.max(0,Math.min(end,raw)),j=Math.floor(a),r=a-j;
 const t=j+.14*r+.86*ramp(r,.09,.91),curr=Math.round(t);
 const finish=compact?0:ramp(raw,end+.09,end+.805),enter=compact?0:ramp(raw,.05,-.56);
 const small=tall.matches,w=page.clientWidth,h=page.clientHeight;
 const mid=small?.5:.543;
 const plane=small?.403:.477;
 const depth=w*1.28;
 room.style.perspective=depth+'px';
 set(rack,'--plate',t.toFixed(5));set(rack,'--opening',ramp(finish,0,.62).toFixed(5));
 rack.dataset.view=String(curr);rack.dataset.opened=finish.toFixed(3);
 if(!init||selected!==curr||compact){
  selected=curr;
  number.textContent=String(curr+1).padStart(2,'0');
  directions.forEach((v,i)=>pressed(v,i===curr));
  init=true;
 }
 view(t);
 const mobileBox=small?Math.min(h*.46,w*.99):Math.min(h*.702,w*.466);
 for(let i=0;i<prints.length;i++){
  const el=prints[i],sheet=written[i],d=i-t;
  const cut=ramp(Math.abs(d),.1,.52),dir=Math.sign(d);
  sheet.style.visibility=Math.abs(d)>.53?'hidden':'visible';
  if(Math.abs(d)<=.53){
   set(sheet,'--ex-lift',(dir*116*ramp(Math.abs(d),d>0?.15:.04,.488))+'%');
   set(sheet,'--ex-lift2',(dir*116*ramp(Math.abs(d),d>0?.03:.125,.51))+'%');
   set(sheet,'--cap-lift',(dir*cut*17)+'px');
   set(sheet,'--text-fade',1-ramp(Math.abs(d),.05,.44));
  }
  if(d<-.991||d>2.6){el.style.visibility='hidden';continue}
  const out=clamp(-d),ahead=Math.max(0,d),first=clamp(ahead),more=clamp(ahead-1);
  const leaving=out**1.53,roll=enter*(i===0?1:.15);
  const aspect=poses[i].px[0]/poses[i].px[1],last=i===end;
  const fullW=small?w*(last?.87:.772):w*(last?.53:.383);
  const wide=Math.min(fullW,aspect*mobileBox);
  const shrink=1-first*(small?.25:.193)-more*.2;
  const hover=1+.14*leaving;
  const baseWidth=wide*shrink*hover;
  const delta=small?.65:.377;
  const ay=plane+(small?.061:.073)*first-.129*more-(small?.83:1.04)*leaving+.165*roll;
  const ax=mid+delta*(first+.69*more)-out*(small?.205:.056)+.107*roll+(last&&!small?.066:0);
  const ww=blend(baseWidth,w+.64,finish),hh=blend(baseWidth/aspect,h+.64,finish);
  const px=blend(ax*w,w/2,finish)-ww*.5,py=blend(ay*h,h/2,finish)-hh*.5;
  const yaw=-(small?39:28)*first-19*more+31*out-19*roll;
  const pitch=9*first-15*more+31*leaving-16*roll,angle=6*first+.69*more-14*out+12*roll;
  const bright=.203*first+.17*more+.99*ramp(leaving,.53,.994);
  el.style.visibility='visible';el.style.width=ww.toFixed(2)+'px';el.style.height=hh.toFixed(2)+'px';
  el.style.zIndex=String(10-i);
  el.style.opacity=String(1-Math.min(.997,bright));
  const xy='translate3d('+px.toFixed(2)+'px,'+py.toFixed(2)+'px,0)';
  el.style.transform=xy+' rotateZ('+angle+'deg) rotateY('+yaw+'deg) rotateX('+pitch+'deg)';
  set(el,'--glint',Math.min(1,(first+out+.4*roll)*.87));
 }
 return !compact&&atTop;
}
for(const [i,t] of directions.entries())t.addEventListener('click',()=>pick(i));
rack.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
 const i={ArrowLeft:selected-1,ArrowRight:selected+1,Home:0,End:end}[e.key];
 if(i===undefined)return;
 e.preventDefault();pick(i);
 if(e.target.matches('[data-portrait]'))directions[Math.max(0,Math.min(i,end))].focus({preventScroll:true});
});
reset();
return {draw,reset,preserve(){reset();return position(selected)}};
};
