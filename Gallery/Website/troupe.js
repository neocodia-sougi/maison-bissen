/* Metric playback of the four ensembles from A day on the slope.
   World X runs along the facade, Y points up and Z runs uphill.
   Interpolate a rotation on the unit sphere. Reflect the two port wings after interpolation. */
(()=>{
'use strict';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b));
const sum=(v,w)=>v.map((a,i)=>a+w[i]),diff=(v,w)=>v.map((a,i)=>a-w[i]);
const scale=(v,s)=>v.map(a=>a*s),dot=(v,w)=>v.reduce((q,a,i)=>q+a*w[i],0);
const norm=v=>Math.hypot(...v),unit=v=>scale(v,1/Math.max(1.e-12,norm(v)));
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const mix=(x,y,t)=>x+(y-x)*t,blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const ease=t=>t*t*(3-2*t),smooth=(a,b,t)=>ease(clamp((t-a)/(b-a)));
const up=[0,1,0];
const rot=(m,v)=>[0,1,2].map(j=>m[j]*v[0]+m[4+j]*v[1]+m[8+j]*v[2]);
const point=(m,v)=>sum(rot(m,v),m.slice(12,15));
function slerp(a,b,u){
 const t=clamp(dot(a,b),-1,1);
 if(t<0)return slerp(a,scale(b,-1),u);
 if(t>.99995)return unit(blend(a,b,u));
 const angle=Math.acos(t),s=1/Math.sin(angle);
 return sum(scale(a,s*Math.sin(angle*(1-u))),scale(b,s*Math.sin(angle*u)))
}
function matrix([x,y,z,w],p,flip){
 const k=flip?-1:1;
 return [1.-2*y*y-2*z*z,2*x*y+2*z*w,2*x*z-2*y*w,0,
  2*x*y-2*z*w,1.-2*x*x-2*z*z,2*y*z+2*x*w,0,
  k*(2*x*z+2*y*w),k*(2*y*z-2*x*w),k*(1.-2*x*x-2*y*y),0,
  p[0],p[1],p[2],1]
}
function decode(m,bytes){
 const b=bytes instanceof ArrayBuffer?bytes:bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
 if(b.byteLength!==m.byteLength)throw Error('Ensemble length / '+m.id);
 const vertices=new Uint8Array(b,0,m.vertices*32),index=new Uint32Array(b,m.vertices*32,m.idx);
 const layer={...m,index,vertices};
 if(m.id!=='stage'){
  const pos=m.vertices*32+m.idx*4;
  layer.transforms=new Float32Array(b,pos,((m.frames-1)*(m.tempo||1)+1)*m.mats*7);
  layer.camera=new Float32Array(b,pos+layer.transforms.byteLength,m.frames*14);
  if(layer.camera.byteOffset+layer.camera.byteLength!==m.byteLength)throw Error('Pose count / '+m.id)
 }
 return layer
}
const requests=new Map(),assets=new Map();
window.BissenPlayerModel=(m,raw)=>{
 const r=requests.get(m.id);if(!r)return;
 (async()=>{
  const text=atob(raw),buf=new Uint8Array(text.length);
  for(let i=0;i<buf.length;i++)buf[i]=text.charCodeAt(i);
  if(typeof DecompressionStream==='undefined')throw Error('Web decompression unavailable');
  const stream=new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
  const model=decode(m,await new Response(stream).arrayBuffer());
  assets.set(m.id,model);r.resolve(model)
 })().catch(r.reject)
};
function load(k){
 if(assets.has(k))return Promise.resolve(assets.get(k));
 if(requests.has(k))return requests.get(k).task;
 const r={};
 r.task=new Promise((resolve,reject)=>{r.resolve=resolve;r.reject=reject});
 requests.set(k,r);
 const s=document.createElement('script');
 s.src='./Gallery/Website/media/company-'+k+'.js';s.onload=()=>s.remove();s.onerror=()=>r.reject(Error('Offstage / '+k));document.head.appendChild(s);
 r.task.then(()=>requests.delete(k),()=>requests.delete(k));return r.task
}
function body(model,frame){
 const f=clamp(frame,0,model.frames-1),i=Math.min(model.frames-2,Math.floor(f)),u=f-i;
 const tempo=model.tempo||1,t=f*tempo,j=Math.min((model.frames-1)*tempo-1,Math.floor(t)),b=t-j;
 const local=(k,reflect=false)=>{
  const a=model.transforms,li=(j*model.mats+k)*7,ri=li+model.mats*7;
  const qa=unit(Array.from(a.subarray(li,li+4))),qb=unit(Array.from(a.subarray(ri,ri+4)));
  const p=[4,5,6].map(c=>mix(a[li+c],a[ri+c],b));
  return matrix(slerp(qa,qb,b),p,reflect)
 };
 const cam=v=>mix(model.camera[i*14+v],model.camera[(i+1)*14+v],u);
 const eye=[cam(0),cam(1),cam(2)],forward=unit([cam(3),cam(4),cam(5)]),right=unit(cross(forward,up)),above=cross(right,forward);
 const lens={eye,forward,right,above,mm:model.lens,shift:[cam(12),cam(13)]};
 const members=model.items.map(p=>({...p,placement:local(p.base,p.mirrored),limbs:p.leg?[local(p.base+1),local(p.base+2)]:null}));
 return {members,lens,frame:f,key:model.id}
}
function filmUV(lens,world){
 const p=diff(world,lens.eye),z=dot(p,lens.forward),f=lens.mm/(36*z);
 return [.5+dot(p,lens.right)*f-lens.shift[0],.5-(dot(p,lens.above)*f-lens.shift[1])*16/9,z]
}
function flex(limbs,v,n){
 const [thigh,calf]=limbs,dist=v[0]-.441,t=smooth(-.043,.043,dist);
 const a=thigh.slice(0,3),b=calf.slice(0,3),x=unit(blend(a,b,t));
 const side=unit(blend(thigh.slice(8,11),calf.slice(8,11),t));
 const y=unit(cross(side,x)),z=cross(x,y);
 const base=sum(calf.slice(12,15),scale(dist<0?a:b,dist));
 const p=sum(base,sum(scale(y,v[1]),scale(z,v[2])));
 return [p,n?sum(scale(x,n[0]),sum(scale(y,n[1]),scale(z,n[2]))):null]
}
const subjects={
 '01':{first:'Swallow 1',offset:[-.015,0,0],width:.532,yaw:25,pitch:52},
 '02':{first:'Estate car',offset:[0,.786,0],width:5.86,yaw:34,pitch:14},
 '04':{first:'Frame',offset:[-.029,.889,0],width:2.34,yaw:17,pitch:5},
 '11':{first:'Diesel',offset:[-6.66,1.96,0],width:30.02,yaw:31,pitch:17}
};
function studio(g,params={}){
 const chosen=subjects[g.key];
 const leader=g.members.find(e=>e.key===chosen.first),m=leader.placement;
 const vx=unit(m.slice(0,3)),side=unit(cross(vx,up)),x=unit(cross(up,side));
 const north=sum(scale(x,params.dx||0),sum(scale(side,params.dz||0),scale(up,params.dy||0)));
 const aim=params.aim||sum(point(m,params.offset||chosen.offset),north);
 const width=params.width||chosen.width,yaw=(params.yaw??chosen.yaw)*Math.PI/180,pitch=(params.pitch??chosen.pitch)*Math.PI/180;
 const radial=sum(scale(x,Math.sin(yaw)),scale(side,Math.cos(yaw)));
 const view=sum(scale(radial,-Math.cos(pitch)),scale(up,-Math.sin(pitch)));
 const right=unit(cross(view,up)),above=cross(right,view);
 const range=width*(params.distance||1.69);
 return {aim,view,right,above,width,eye:diff(aim,scale(view,range)),range,tilt:yaw,z:side,x,unit:chosen.width,leader}
}
window.BissenCompany={load,decode,body,filmUV,flex,studio,subjects,calc:{clamp,sum,diff,scale,dot,norm,unit,cross,mix,blend,ease,smooth,rot,point,matrix}};
})();
