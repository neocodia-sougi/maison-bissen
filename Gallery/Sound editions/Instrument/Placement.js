(()=>{
'use strict';
const cap=(t,a=0,b=1)=>Math.max(a,Math.min(b,t)),mix=(a,b,t)=>a+(b-a)*t;
function keyAt(f,marks){
 let i=0;while(i<marks.length-2&&f>marks[i+1][0])i++;
 const a=marks[i],b=marks[i+1],k=cap((f-a[0])/(b[0]-a[0]));
 const slope=n=>{
  if(!n||n===marks.length-1)return 0;
  let l=marks[n-1],m=marks[n],r=marks[n+1];
  let p=(m[1]-l[1])/(m[0]-l[0]),q=(r[1]-m[1])/(r[0]-m[0]);return p*q>0?2*p*q/(p+q):0;
 };
 return mix(a[1],b[1],k*k*(3-2*k))+(b[0]-a[0])*(k*(1-k)*(1-k)*slope(i)+k*k*(k-1)*slope(i+1));
}

window.W01Pose=f=>keyAt(f,[[676,0],[720,.999],[759,1.993],[785,2.284],[813,3.015],[859,4],[894,5],[907,5]]);
})();
