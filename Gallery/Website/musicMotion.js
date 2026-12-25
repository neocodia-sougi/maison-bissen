/* Seuil. One revolution in eighty seconds. At the end of a brass pin's travel
   the end of the comb springs free precisely at the attack in the score. */
((host)=>{
'use strict';
const tau=2*Math.PI,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(n,b)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t);
function mechanism(data){
 const {arm,cap,rest,edge,contact,voices,notes,seconds,hz,total}=data;
 const per=tau/seconds,peak=arm*Math.cos(contact)-rest;
 const liftStart=(Math.acos((rest-cap)/arm)-contact)/per;
 const hits=voices.map(v=>notes.filter(q=>q.lane===v.lane));
 const channels=new Float32Array(voices.length*4);
 const deflect=(delta,voice=0)=>{
  // Positive time follows release. The other half rotation is well below the comb.
  if(delta>=0){
   if(delta>.69)return 0;
   const h=voice?36.5:28.2;
   return peak*Math.cos(delta*h)*Math.exp(-delta*(voice?10.3:9.1))*(1-ease(clamp((delta-.51)/.18)))
  }
  if(delta < -liftStart)return 0;
  const angle=contact-per*delta;
  const approx=arm*Math.cos(angle)-rest,limit=Math.max(0,edge-arm*Math.sin(angle));
  return Math.max(0,approx+Math.sqrt(Math.max(0,cap*cap-limit*limit)))
 };
 function at(t){
  t=clamp(t,0,seconds);
  let sample=Math.round(t*hz),chosen=null,active=0,count=0;
  for(let i=0;i<voices.length;i++){
   let lift=0,light=0,latch=0;
   for(const hit of hits[i]){
    const real=(sample-hit.on)/hz,delta=real<-seconds*.5?real+seconds:real>seconds*.5?real-seconds:real;
    if(Math.abs(delta)<1.9){
     const u=deflect(delta,hit.instrument);
     if(u!==0)lift=u;
    }
    if(sample<hit.on)continue;
    count++;if(!chosen||hit.on>chosen.on)chosen=hit;
    if(real<1.6)light=Math.max(light,Math.exp(-real*4.85)*(.62+.57*hit.level));
    if(sample<hit.off){latch=Math.max(latch,hit.level*clamp((hit.off-sample)/(hz*.72)));active++}
   }
   channels[i*4]=lift;channels[i*4+1]=light;channels[i*4+2]=latch;
   channels[i*4+3]=voices[i].instrument;
  }
  return {sample,rev:-tau*t/seconds,chosen,count,active,channels};
 }
 return {at,deflect,peak,liftStart}
}
const pos=[
 // Scroll, drawer, orbit, elevation, centre, span and horizontal framing.
 [0,0,-.61,.434,   0,2.50,.2,16.75,.598],
 [.11,0,-.3,.276,  0,2.34,.4,15.2,.613],
 [.26,.64,-.16,.52,0,2.0,2.31,15.94,.604],
 [.42,1,-.38,.83,  0,1.98,3.83,15.59,.615],
 [.53,1,-.54,1.05, -.74,1.54,4.59,11.88,.586],
 [.66,1,-.92,.59, -.91,1.52,4.36,6.6,.47],
 [.8,1,.54,.67, 1.07,1.55,4.18,7.63,.466],
 [.94,1,.019,1.34,  0,1.44,4.85,13.4,.51],
 [1,1,0,1.495,  0,1.44,4.82,13.98,.5]
];
function course(t){
 const j=clamp(pos.findLastIndex(d=>d[0]<=t),0,pos.length-2);
 const a=pos[j],b=pos[j+1],m=pos[Math.max(0,j-1)],p=pos[Math.min(j+2,pos.length-1)];
 const u=clamp((t-a[0])/(b[0]-a[0]));
 return a.map((v,k)=>{
  if(k===1||k===0)return mix(v,b[k],ease(u));
  const dv=.78*(b[k]-m[k])/(b[0]-m[0])*(b[0]-a[0]);
  const dw=.78*(p[k]-v)/(p[0]-a[0])*(b[0]-a[0]);
  return mix(v,b[k],ease(u))+u*(1-u)*((1-u)*dv-u*dw)
 })
}
function clock(t){return 80*clamp((t-.38)/.586)}
function position(t){return .38+.586*clamp(t/80)}
host.BissenMovement={mechanism,course,clock,position}
})(typeof window==='undefined'?module.exports:window);

