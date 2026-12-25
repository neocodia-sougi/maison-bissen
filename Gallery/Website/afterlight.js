/* Time traces in the moving reference frame of a tracking camera. Measurements are
   from the film objects, including the rotation at each axle, pedal and wingtip. */
(()=>{
'use strict';
const {body,subjects,calc}=window.BissenCompany,{sum,diff,scale,dot,norm,unit,point,mix,blend,clamp,smooth}=calc;
const paper=[1.,.945,.768],pearl=[.893,.968,1.],gold=[1.,.633,.239],coral=[1.,.306,.118],ice=[.74,.94,.88];
const stripes={
 '01':{track:.818,frames:18,lines:[
   ['Swallow 1 L hand',[-.078,-.012,.206],paper,1.11,.96],
   ['Swallow 1 R hand',[-.078,-.012,.206],pearl,1.17,.92],
   ['Swallow 1 L hand',[-.033,-.006,.17],gold,.64,.65],
   ['Swallow 1 R hand',[-.033,-.006,.17],paper,.71,.64],
   ['Swallow 1',[-.151,-.005,-.032],pearl,.66,.46],
   ['Swallow 1',[-.151,-.005,.032],pearl,.66,.44]
 ]},
 '02':{track:.419,frames:42,lines:[
   ['Estate car',[-2.385,.855,-.741],coral,1.99,.951],
   ['Estate car',[-2.385,.855,.741],coral,1.82,.9],
   ['Estate car',[-2.402,.80,-.71],gold,.613,.689],
   ['Estate car',[-2.402,.80,.71],gold,.613,.658],
   ['Estate car',[-1.956,1.478,0],coral,.908,.713],
   ['Road wheel 4',[0.,.236,-.12],ice,.93,.58],
   ['Road wheel 3',[0.,.236,.12],ice,.93,.58]
 ]},
 '04':{track:.692,frames:32,lines:[
   ['Rear wheel',[0.,.295,-.009],paper,1.14,.873],
   ['Rear wheel',[.226,0.,.011],gold,.88,.703],
   ['Pedals',[.17,0,.137],gold,.89,.64],
   ['Pedals',[-.17,0,-.137],pearl,1.03,.82],
   ['Frame',[-.296,.921,0],coral,1.59,.92]
 ]},
 '11':{track:0.,frames:110,lines:[
   ['Loaded wagon',[-6.153,1.417,-1.131],coral,1.72,.903],
   ['Loaded wagon',[-6.153,1.417,1.131],coral,1.69,.872],
   ['Diesel',[.358,3.98,0],paper,.824,.53],
   ['Diesel',[5.58,1.71,.901],gold,1.315,.73],
   ['Diesel',[5.58,1.71,-.901],gold,1.315,.728]
 ]}
};
const memo=new WeakMap();
function positions(g){
 const files=g.members,part=key=>files.find(q=>q.key===key).placement;
 const at=part(subjects[g.key].first).slice(12,15);
 const marks=stripes[g.key].lines.map(([s,v])=>point(part(s),v));
 return {at,marks}
}
function prepare(model){
 if(memo.has(model))return memo.get(model);
 const key=model.id,line=stripes[key],tempo=model.tempo>1?model.tempo:2;
 const seq=Array.from({length:tempo*(model.frames-1)+1},(_,j)=>positions(body(model,j/tempo)));
 const val={seq,line,tempo};memo.set(model,val);return val
}
function spline(a,b,c,d,k){
 const u=k*k,v=u*k,t=[];
 for(let i=0;i<3;i++){
  const p=b[i],q=c[i],s=(q-a[i])*.5,r=(d[i]-p)*.5;
  t.push(p+s*k+(3*(q-p)-2*s-r)*u+(2*(p-q)+s+r)*v)
 }
 return t
}
function snapshot(model,g){
 const track=prepare(model),{seq,line,tempo}=track;
 const f=Math.min(g.frame,line.frames),step=tempo===8?20:g.key==='11'?1.5:8;
 const n=Math.ceil(f*step),base=positions(g),result=[];
 const lines=line.lines.map(()=>[]);
 for(let i=0;i<=n;i++){
  const delta=Math.min(i/step,f),t=(g.frame-delta)*tempo;
  const prior=Math.floor(t),u=t-prior;
  const a=seq[prior],b=seq[Math.min(prior+1,seq.length-1)];
  const prev=seq[Math.max(0,prior-1)],next=seq[Math.min(prior+2,seq.length-1)];
  const motion=scale(diff(base.at,spline(prev.at,a.at,b.at,next.at,u)),line.track);
  const energy=1.-smooth(.038,line.frames,delta);
  for(let k=0;k<lines.length;k++){
   const where=i===0?base.marks[k]:sum(spline(prev.marks[k],a.marks[k],b.marks[k],next.marks[k],u),motion);
   lines[k].push([where,energy,delta])
  }
 }
 return lines.map((knots,i)=>({knots,colour:line.lines[i][2],width:line.lines[i][3],intensity:line.lines[i][4]}))
}
function light(gl,ink){
 const geometry=gl.createVertexArray();gl.bindVertexArray(geometry);
 const data=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,data);
 const part=440*2*7+200;
 const spool=new Float32Array(part);
 gl.bufferData(gl.ARRAY_BUFFER,spool.byteLength,gl.DYNAMIC_DRAW);
 for(const [i,n,start] of [[0,4,0],[1,3,4]]){
  gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,7*4,start*4)
 }
 gl.bindVertexArray(null);
 function draw(model,g,c,camera,params){
  const carry=(params.track??1)*smooth(.18,.93,params.veil??1);
  if(carry<=.006||g.frame<.073)return 0;
  const trails=snapshot(model,g);
  const [w,h]=camera.pixels,f=params.area/camera.span;
  const px=params.stroke||1;
  ink.bind({zmap:2});
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.bindVertexArray(geometry);gl.bindBuffer(gl.ARRAY_BUFFER,data);
  let length=0;
  for(const trail of trails){
   let last=null;
   const curve=[];
   for(const [p,energy,t] of trail.knots){
    const rel=diff(p,c.aim),d=1.+dot(rel,c.view)/c.range;
    if(d<.27||d>6.)break;
    const x=dot(rel,c.right)*f/d,y=dot(rel,c.above)*f/d;
    if(last&&Math.hypot(x-last[0],y-last[1])<.009)continue;
    curve.push([x,y,.985-.26/d,energy,t]);last=[x,y]
   }
   if(curve.length<2)continue;
   const intensity=trail.intensity*carry;
   const burn=trail.width*px;
   const size=Math.max(2.83,6.6*burn);
   let pos=0;
   for(let j=0;j<curve.length;j++){
    const [x,y,z,fade,t]=curve[j];
    const a=curve[Math.max(0,j-1)],b=curve[Math.min(curve.length-1,j+1)];
    const ax=b[1]-a[1],ay=a[0]-b[0],m=size/Math.max(.00001,Math.hypot(ax,ay));
    for(const dir of [-1,1]){
     spool[pos++]=camera.centre[0]+(x+dir*m*ax)*2/w;
     spool[pos++]=camera.centre[1]+(y+dir*m*ay)*2/h;
     spool[pos++]=z*2.-1.;spool[pos++]=1.;
     spool[pos++]=fade*intensity;spool[pos++]=dir*size;spool[pos++]=t
    }
   }
   if(pos>spool.length)throw Error('Stroke allocation');
   ink.set.glow(trail.colour);ink.set.burn(burn);
   gl.bufferSubData(gl.ARRAY_BUFFER,0,spool,0,pos);
   gl.drawArrays(gl.TRIANGLE_STRIP,0,pos/7);length+=pos/14
  }
  gl.disable(gl.BLEND);gl.bindVertexArray(null);return length
 }
 return {draw,free(){gl.deleteVertexArray(geometry);gl.deleteBuffer(data)}}
}
window.BissenWake={prepare,snapshot,light};
})();
