/* A split-flap viewer, modelled about the horizontal axle.
   The 256 × 144 mm aperture is divided between two fixed leaves and the two faces of a third one.
   Dimensions expressed in tenths of a metre. Museum prop, independent of the building design. */
(()=>{
'use strict';
const {sin,cos,PI,atan2,abs,hypot}=Math;
const metal=0,brass=1,nickel=2,black=3,satin=4,wood=5,bright=6,teal=7,mark=8;
window.RotaryParts=()=>{
 const payload=[],index=[];
 const counts={};
 const vertex=(p,n,m,k,u=0,v=0)=>{
   let length=hypot(...n);if(length<.0000001)throw Error('Undefined surface normal');
   const j=payload.length/10;
   payload.push(...p,n[0]/length,n[1]/length,n[2]/length,m,k,u,v);
   counts[m]=(counts[m]||0)+1;
   return j
 };
 const quad=(a,b,c,d,flip=false)=>{
   if(flip)index.push(a,c,b,c,a,d);
   else index.push(a,b,c,c,d,a)
 };
 const strip=(a,b,flip)=>{
   if(a.length!==b.length)throw Error('Open profile');
   for(let j=1;j<a.length;j++)quad(a[j-1],a[j],b[j],b[j-1],flip)
 };
 // Constant-section frame. Every curve and chamfer is part of the silhouette.
 function band(width,height,radius,profile,n=13){
  const w=width*.5,h=height*.5;
  for(let j=1;j<profile.length;j++){
   const left=profile[j-1],right=profile[j],m=left[2];
   const p=[],q=[];
   const dz=right[1]-left[1],dr=right[0]-left[0];
   for(let c=0;c<4;c++){
    const sx=(c===0||c===3)?1:-1,sy=c<2?1:-1;
    for(let i=0;i<=n;i++){
     const a=(c+i/n)*PI*.5,l=cos(a),k=sin(a);
     const make=e=>vertex([sx*(w-radius)+(radius+e[0])*l,sy*(h-radius)+(radius+e[0])*k,e[1]],[-l*dz,-k*dz,dr],m,0);
     p.push(make(left));q.push(make(right));
    }
   }
   p.push(p[0]);q.push(q[0]);strip(p,q,true)
  }
 }
 // Turned features. Profiles run from the inner face to the front of the cap.
 function turn(axis,x,y,z,profile,m,count=64,part=0,sign=1,facets=0){
  const pt=(s,r,ca,sa)=>axis===0?[x+s*sign,y+r*ca,z+r*sa]:[x+r*ca,y+r*sa,z+s*sign];
  const normal=(u,v,w)=>axis===0?[sign*u,v,w]:[v,w,sign*u];
  for(let t=1;t<profile.length;t++){
   const a=profile[t-1],b=profile[t],ds=b[0]-a[0],dr=b[1]-a[1],row=[],end=[];
   const tone=a[2]??m,th=2*PI/count;
   for(let j=0;j<=count;j++){
    const angle=j*th,amp=facets?facets*(((j+1)%4)>1?1:-1):0;
    const c=cos(angle),s=sin(angle),radial=amp*.5;
    const da=angle+(facets?(j%4>1?.43:-.43):0.);
    const nor=normal(-dr,ds*cos(da),ds*sin(da));
    row.push(vertex(pt(a[0],Math.max(a[1]+radial,0),c,s),nor,tone,part,j/count,t));
    end.push(vertex(pt(b[0],Math.max(b[1]+radial,0),c,s),nor,tone,part,j/count,t));
   }
   strip(row,end,sign<0);
  }
 }
 // A rounded corner on a solid block is swept over all six faces.
 function billet(x,y,z,w,h,d,r,m,k=0,segments=4){
  const pos=[x,y,z],ext=[w*.5,h*.5,d*.5];r=Math.min(r,...ext.map(v=>.96*v));
  const coords=e=>Array.from({length:2*(segments+1)},(_,i)=>i<=segments?-e+r*i/segments:e-r*(2*segments+1-i)/segments);
  for(let a=0;a<3;a++)for(let sign of [-1,1]){
   const b=(a+1)%3,c=(a+2)%3,list=coords(ext[b]),second=coords(ext[c]);
   let last=null;
   for(let v of second){
    const row=[];
    for(let u of list){
     const t=[0,0,0];t[a]=ext[a]*sign;t[b]=u;t[c]=v;
     const center=t.map((val,i)=>Math.min(ext[i]-r,Math.max(-ext[i]+r,val)));
     const n=t.map((val,i)=>val-center[i]),radius=hypot(...n);
     const p=center.map((val,i)=>val+pos[i]+n[i]*r/radius);
     row.push(vertex(p,n,m,k));
    }
    if(last)strip(last,row,sign<0);last=row
   }
  }
 }
 function flat(x,y,z,w,h,m,k,u0=0,v0=0,u1=1,v1=1){
  const l=x-w*.5,r=x+w*.5,b=y-h*.5,t=y+h*.5,N=[0,0,1];
  quad(vertex([l,b,z],N,m,k,u0,v1),vertex([r,b,z],N,m,k,u1,v1),vertex([r,t,z],N,m,k,u1,v0),vertex([l,t,z],N,m,k,u0,v0))
 }
 // Back and the two steps of the lens shade.
 billet(0,0,-.214,2.788,1.668,.246,.086,teal);
 band(2.815,1.685,.102,[
  [-.076,.01,black],[-.074,.039,black],[-.068,.052,nickel],[-.063,.055,brass],[-.058,.057,satin],[-.05,.058,satin],
  [-.041,.056,metal],[-.032,.053,metal],[-.029,.056,bright],[-.027,.058,bright],[-.024,.059,metal],[-.009,.059,teal],
  [0,.054,teal],[.008,.046,teal],[.012,.03,teal],[.012,-.04,black],[.01,-.047,black],[.012,-.052,teal],
  [.012,-.157,metal],[.009,-.173,black],[.002,-.178,black],[-.035,-.181]
 ],15);
 band(2.592,1.472,.053,[
  [-.02,-.05,black],[-.02,-.008,black],[-.016,.005,metal],[-.014,.011,satin],[-.009,.018,black],
  [-.002,.021,teal],[.008,.024,teal],[.019,.032,metal],[.03,.044,black],[.038,.052,metal],[.05,.053,black],[.053,-.048]
 ],12);
 band(2.771,1.651,.092,[[-.024,-.298,satin],[-.018,-.302,brass],[-.005,-.289,brass],[.006,-.27,satin],[.006,-.245,black],[.006,-.211]],11);
 flat(0,0,-.015,2.666,1.504,black,0);
 // Backing top and bottom, then falling upper half. Flipped texture is chosen from the reverse face.
 flat(0,.3607,0,2.56,.7186,9,1,0,0,1,.49903);
 flat(0,-.3607,0,2.56,.7186,9,1,0,.50097,1,1);
 flat(0,.3607,.0025,2.56,.7186,9,2,0,0,1,.49903);
 for(const sign of [-1,1]){
  // Counterweighted axle and a grooved, finger-operated wheel.
  turn(0,sign*1.38,0,0,[[-.12,.034],[.095,.035],[.102,.032],[.102,0]],brass,48,0,sign);
  const x=sign*1.403;
  turn(0,x,0,0,[[0,.127],[.012,.129],[.022,.123],[.034,.112],[.034,.084],[.048,.084],[.057,.069],[.064,.069]],metal,72,0,sign);
  turn(0,x,0,0,[[.025,.123],[.031,.126],[.037,.123],[.04,.117],[.04,.086]],brass,72,0,sign);
  turn(0,x,0,0,[[.053,.052],[.056,.127],[.067,.168],[.078,.174],[.082,.182],[.12,.182],[.12,.161],[.137,.153]],black,96,0,sign);
  turn(0,x,0,0,[[.077,.185],[.081,.192],[.086,.196],[.093,.197],[.096,.195],[.098,.177]],brass,96,0,sign);
  turn(0,x,0,0,[[.093,.166],[.103,.183],[.149,.186],[.156,.191],[.16,.19],[.179,.191]],black,96,0,sign);
  turn(0,x,0,0,[[.105,.195],[.111,.198],[.143,.198],[.149,.195]],satin,248,3,sign,.0041);
  turn(0,x,0,0,[[.151,.18],[.155,.187],[.158,.196],[.167,.198],[.171,.194],[.171,.151],[.175,.146],[.18,.096],[.175,.09],[.175,0]],brass,96,3,sign);
  turn(0,x,0,0,[[.179,.12],[.182,.12],[.187,.11],[.187,.074],[.18,.056],[.18,0]],teal,80,3,sign);
  turn(0,x,0,0,[[.178,.054],[.185,.063],[.19,.065],[.195,.06],[.196,0]],nickel,56,3,sign);
  // Dial indices and a pair of brass retaining fingers.
  for(let j=0;j<24;j++){
   const a=2*PI*j/24;
   turn(0,sign*(1.403+.17),.173*cos(a),.173*sin(a),[[0,.0045],[.0021,j%6===0?.0088:.0043],[.0027,0]],j%6===0?bright:metal,10,3,sign)
  }
  billet(1.335*sign,0,.032,.134,.112,.082,.025,black,0,3);
  billet(1.321*sign,0,.068,.126,.069,.028,.011,satin,0,3);
  turn(2,1.333*sign,0,.079,[[0,.024],[.006,.025],[.011,.0198],[.0114,0]],brass,39);
  for(const ys of [-1,1]){
   const xx=1.337*sign,yy=.77*ys;
   turn(2,xx,yy,.052,[[0,.029],[.004,.028],[.008,.025],[.011,.021],[.011,0]],black,36);
   turn(2,xx,yy,.062,[[0,.022],[.001,.021],[.004,.019],[.005,.014],[.005,0]],satin,36);
   billet(xx,yy,.067,.024,.004,.001,.00026,black,0,1);
  }
  billet(.985*sign,-.889,-.104,.356,.104,.261,.027,black,0,3);
  billet(.985*sign,-.852,-.102,.381,.036,.271,.011,brass,0,3);
  billet(.985*sign,-.94,-.103,.325,.025,.245,.01,teal,0,3);
 }
 // Pivot and the wafer-thin polished edge which becomes visible during the exchange.
 flat(0,0,-.001,2.56,.004,black,0);
 billet(0,.71995,0,2.557,.0023,.005,.00091,brass,2,1);
 for(const sign of [-1,1])billet(1.2792*sign,.3592,0,.0036,.715,.005,.001,black,2,1);
 // The imprint on the bottom lip is transparent where unengraved.
 flat(0,-.791,.0602,.866,.0475,mark,0);
 return {vertices:new Float32Array(payload),indices:new Uint32Array(index),counts}
}
})();