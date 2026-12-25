/* From the street lens to the terrain. The landscape and the house share the same world coordinates. */
(()=>{
'use strict';
const clamp=x=>Math.max(0,Math.min(1,x)),mix=(x,y,t)=>x+(y-x)*t;
const ease=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
const lerp=(a,b,t)=>a.map((v,k)=>mix(v,b[k],t));
const diff=(a,b)=>a.map((v,k)=>v-b[k]);
const dot=(a,b)=>a.reduce((u,v,i)=>u+v*b[i],0);
const vertex=`#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec4 loc;
uniform vec3 centre,right,up,ahead;
uniform vec2 zoom,origin;
uniform float lensK,phase,scale,alphaTrees,scalePoint;
uniform int drawPass;
out vec3 local;
out float rad;
out float seed;
flat out int kind;
flat out int surface;
void main(){
 vec3 p=loc.xyz;
 float attribute0=loc.w;
 vec3 rel=p-centre;
 float z=dot(rel,ahead);
 seed=attribute0;
 kind=int(attribute0/128.);
 surface=int(attribute0+.001)-128*kind;
 local=p;
 rad=length((p.xz-vec2(5.8,2.1))*vec2(.91,1.));
 float q=1.+lensK*z;
 gl_Position=vec4(vec2(dot(rel,right),dot(rel,up))*zoom+q*origin,z*.0085,q);
 if(drawPass==1)gl_Position.z-=.000053*q;
 if(drawPass==2){
   float t=clamp(phase*1.52-attribute0*.42-.06*rad/10.,0.,1.);
   t=t*t*(3.-2.*t);
   gl_Position.xy+=(1.-t)*vec2(.17*fract(attribute0*224.)-.079,.081+.44*fract(attribute0*1371.))*q;
   gl_PointSize=clamp(scalePoint*scale*(.78+1.6*attribute0)/max(.4,q),.85,3.8*scale);
   gl_Position.z-=.00004*q;
 }
}`;
const fragment=`#version 300 es
precision highp float;
precision highp int;
in vec3 local;
in float rad;
in float seed;
flat in int kind;
flat in int surface;
uniform int drawPass;
uniform float phase,scale,alphaTrees,etch,expose;
uniform vec3 ahead;
out vec4 outColor;
float line(float f,float width){
 float d=abs(fract(f+.5)-.5);
 float w=clamp(fwidth(f),.000006,.57);
 return 1.-smoothstep(w*max(.001,width-.5),w*(width+.5),d);
}
void main(){
 vec3 dark=vec3(.047,.098,.093);
 vec3 ivory=vec3(.956,.932,.827);
 vec3 heat=vec3(1.,.565,.307);
 if(drawPass==2){
   vec2 r=gl_PointCoord*2.-1.;
   float d=length(r);
   float a=alphaTrees*(.16+.48*seed)*(1.-smoothstep(.42,1.,d))*(1.-smoothstep(27.,38.,rad));
   outColor=vec4(mix(vec3(.32,.44,.353),vec3(.826,.831,.587),seed*seed),a);return;
 }
 bool house=kind<10;
 float boundary=.45+phase*47.7;
 float paper=house?1.:1.-smoothstep(boundary-.84,boundary+1.05,rad);
 if(!house&&rad>boundary+1.05)discard;
 float trace=house?0.:(1.-smoothstep(.004,.076+fwidth(rad)*2.,abs(rad-boundary+.48)))*(1.-smoothstep(.77,1.,phase));
 float haze=house?0.:smoothstep(24.,43.,rad);
 if(drawPass==1){
   float amplitude=kind==16?.17:kind==15?.25:kind==14?.25:kind==13?.43:kind==11?.45:kind==12?.97:kind==5?.40:kind==6?.24:.74;
   vec3 tint=kind==12?mix(ivory,heat,.57):mix(vec3(.74,.816,.749),ivory,house?.96:.08);
   if(kind==5)tint=mix(tint,vec3(.65,.801,.812),.27);
   outColor=vec4(mix(tint,heat,trace),amplitude*(1.-.73*haze)*mix(.4,1.,paper)*mix(1.,.78,expose));return;
 }
 vec3 n=normalize(cross(dFdx(local),dFdy(local)));
 if(dot(n,ahead)>0.)n=-n;
 float daylight=max(0.,dot(n,normalize(vec3(.68,1.,-.51))));
 float faces=clamp(.39+n.y*.33+n.x*.085+.17*daylight,.06,1.);
 vec3 col=vec3(0.);
 if(house){
   vec3 base=ivory;
   if(kind==2){
    bool oak=surface==29||surface==28||surface==50;
    base=oak?vec3(.98,.77,.528):vec3(.55,.65,.59);
   }
   if(kind==3)base=vec3(.531,.63,.604);
   if(kind==5)base=(surface==31||surface==32||surface==12)?vec3(.163,.342,.335):vec3(.341,.412,.397);
   if(kind==6)base=vec3(.81,.758,.633);
   if(kind==4)base=vec3(.784,.756,.645);
   col=mix(vec3(.059,.121,.113)+faces*.036,base*faces*(1.17+.18*daylight),expose);
   float ink=line((local.y+.028*local.x)*25.,.19);
   col+=vec3(.039,.039,.025)*ink*(1.-expose);
 }else{
   col=mix(dark,vec3(.171,.258,.217),.225+.28*faces);
   if(kind==10){
     float grid=max(line(local.x*.5,.34),line(local.z*.5,.34));
     float g=line(local.y*4.,.40);
     float m=line(local.y,.58);
     float bold=line(local.y*2.,.42);
     col+=vec3(.046,.063,.056)*grid+vec3(.17,.18,.108)*(g*.41+bold*.44+m*.37);
     col+=vec3(.01,.024,.016)*smoothstep(0.,5.,local.y);
     float line0=line(local.y*2.+etch*.027,.61);
     col=mix(col,heat,.4*line0*exp(-abs(local.y-.7)*2.)); 
   }else if(kind==11)col=vec3(.183,.184,.146)*(.86+faces*.26);
   else if(kind==12)col=mix(ivory,heat,.55);
   else if(kind==13)col=dark*.78;
   else if(kind==14)col=vec3(.21,.261,.214)*(.65+.39*faces);
   else if(kind==15)col=mix(vec3(.091,.141,.129),vec3(.322,.376,.338),faces*.77);
   else if(kind==16)col=vec3(.282,.331,.274)*(.65+.35*faces);
   col=mix(dark,col,paper);
   col=mix(col,heat,.84*trace);
 }
 col=mix(col,dark,haze);
 outColor=vec4(col,1.);
}`;
function cameraFor(shot,w,h,top=0,H=h,phone=false,yAnchor=phone?.35:.53){
 const vec=diff(shot.aim,shot.point),dist=Math.hypot(...vec);
 const width=Math.max(w,H*16/9);
 const pixel=width*shot.lens/(36*dist);
 const az=Math.atan2(vec[0],vec[2]),el=Math.asin(-vec[1]/dist);
 return {az,el,centre:shot.aim,lensK:1/dist,pixel,ox:((w-width)*.49+width*.50)*2/w-1,oy:1.-(top+(H-width*9/16)*yAnchor+width*9/32+width*shot.shift)*2/h};
}
function interp(a,b,t){
 const v={centre:lerp(a.centre,b.centre,t)};
 for(const key of ['az','el','lensK','pixel','ox','oy'])v[key]=mix(a[key],b[key],t);
 return v;
}
function cameraPath(a,b,q,box){
 const {w,h,top,H,phone}=box;
 const start=cameraFor(a,w,h,top,H,phone,box.yAnchor),end=cameraFor(b,w,h,0,h,false);
 // An unbroken clockwise sweep. Slide from the measured perspective into a cabinet study.
 const up=ease(.165,.43,q);
 const swing=ease(.225,.745,q);
 const f=clamp((q-.148)/.719);
 const mid={
  az:mix(start.az,-.23,up)+1.36*swing-.57*ease(.646,.86,q),
  el:(.75+.16*Math.sin(f*3.1)+.46*swing),
  lensK:.014+.015*(1.-up),
  centre:[5.8+1.2*up-1.6*swing,1.35+.73*swing,2.06+5.73*swing],
  pixel:mix(Math.min(w/(phone?16.95:20.3),h/15.37),Math.min(w/(phone?30.9:47.55),h/36.6),ease(.371,.696,q)),
  ox:phone?.018+.087*swing:.099*up-.012*swing,oy:phone?.085:.113-.098*swing
 };
 let path=interp(start,mid,ease(.157,.363,q));
 path=interp(path,end,ease(.702,.886,q));
 // Lens angle interpolation takes place in world space. With the viewport returned to the
 // source fit the coordinates are identical to the native camera.
 const {centre,lensK,ox,oy,pixel,az,el}=path;
 const sn=Math.sin(az),cs=Math.cos(az),sp=Math.sin(el),cp=Math.cos(el);
 return {centre,lensK,origin:[ox,oy],zoom:[pixel*2/w,pixel*2/h],right:[-cs,0,sn],up:[sn*sp,cp,cs*sp],ahead:[sn*cp,-sp,cs*cp],pixel};
}
function project(frame,v){
 const r=diff(v,frame.centre),d=(1.+dot(r,frame.ahead)*frame.lensK);
 const x=dot(r,frame.right)*frame.zoom[0]/d+frame.origin[0];
 const y=dot(r,frame.up)*frame.zoom[1]/d+frame.origin[1];
 return [50+50*x,50-50*y];
}
function renderer(canvas,g,h,raw){
 const vao=g.createVertexArray();g.bindVertexArray(vao);
 function shader(type,src){
  const s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s);
  if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(s));
  return s;
 }
 const prog=g.createProgram();
 for(const s of [shader(g.VERTEX_SHADER,vertex),shader(g.FRAGMENT_SHADER,fragment)]){g.attachShader(prog,s);g.deleteShader(s)}
 g.linkProgram(prog);
 if(!g.getProgramParameter(prog,g.LINK_STATUS))throw new Error(g.getProgramInfoLog(prog));
 const flags={},n=g.getProgramParameter(prog,g.ACTIVE_UNIFORMS);
 for(let i=0;i<n;++i){const {name}=g.getActiveUniform(prog,i);flags[name]=g.getUniformLocation(prog,name)}
 const vertices=g.createBuffer(),elements=g.createBuffer();
 g.bindBuffer(g.ARRAY_BUFFER,vertices);g.bufferData(g.ARRAY_BUFFER,new Uint8Array(raw,0,(h.n+h.canopy)*16),g.STATIC_DRAW);
 g.vertexAttribPointer(0,4,g.FLOAT,false,16,0);g.enableVertexAttribArray(0);
 g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,elements);g.bufferData(g.ELEMENT_ARRAY_BUFFER,new Uint8Array(raw,(h.n+h.canopy)*16),g.STATIC_DRAW);
 const limit=g.getParameter(g.MAX_RENDERBUFFER_SIZE);
 return function paint(q,frame,box){
  const {w,H,phone}=box;
  if(g.isContextLost()||!w||!box.h)return;
  const scale=Math.min(Math.max(1.72,devicePixelRatio||1),Math.sqrt(8580000/(w*box.h)),limit/w,limit/box.h,2.5);
  const W=Math.round(w*scale),height=Math.round(box.h*scale);
  if(canvas.width!==W||canvas.height!==height){canvas.width=W;canvas.height=height}
  g.viewport(0,0,W,height);g.bindVertexArray(vao);g.useProgram(prog);
  g.depthMask(true);g.disable(g.BLEND);g.disable(g.CULL_FACE);g.depthFunc(g.LEQUAL);g.enable(g.DEPTH_TEST);
  g.clearColor(.047,.098,.093,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
  for(const a of ['origin','zoom'])g.uniform2fv(flags[a],frame[a]);
  for(const a of ['centre','right','up','ahead'])g.uniform3fv(flags[a],frame[a]);
  const phase=ease(.374,.716,q);
  const values={scale,lensK:frame.lensK,phase,etch:ease(.6,.89,q),expose:ease(.175,.336,q),alphaTrees:ease(.562,.726,q),scalePoint:clamp(frame.pixel/45)*.84+.54};
  for(const a in values)g.uniform1f(flags[a],values[a]);
  const house=h.groups.find(t=>t[0]===10);
  const solids=q<.379?house[1]:h.T,lines=q<.379?house[3]:h.L;
  g.uniform1i(flags.drawPass,0);
  g.enable(g.POLYGON_OFFSET_FILL);g.polygonOffset(.82,1.);
  g.drawElements(g.TRIANGLES,solids,g.UNSIGNED_INT,0);g.disable(g.POLYGON_OFFSET_FILL);
  g.depthMask(false);g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);
  g.uniform1i(flags.drawPass,1);g.drawElements(g.LINES,lines,g.UNSIGNED_INT,h.T*4);
  if(q>.562){
   g.uniform1i(flags.drawPass,2);
   g.drawArrays(g.POINTS,h.n,h.canopy);
  }
  g.bindVertexArray(null);g.depthMask(true);
  canvas.dataset.stats=JSON.stringify({q,frame,pixelSize:[W,height],solids,lines,trees:q>.562?h.canopy:0,fine:true,density:scale});
 };
}
async function loadSurface(canvas,redraw,off){
 let header,raw;
 try{
  if(!window.DecompressionStream||!window.WebGL2RenderingContext)return off();
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,depth:true,stencil:false,powerPreference:'high-performance'});
  if(!gl)return off();
  let src;
  await new Promise((ok,no)=>{
   const script=document.createElement('script');
   window.BissenRelief=(h,p)=>{header=h;src=p;ok()};
   script.onload=()=>{script.remove();delete window.BissenRelief};
   script.onerror=no;script.src='./Gallery/Website/media/relief.js';script.async=true;document.head.append(script);
  });
  const a=typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(src):(()=>{
   const x=atob(src),n=new Uint8Array(x.length);for(let i=0;i<n.length;++i)n[i]=x.charCodeAt(i);return n;
  })();src=null;
  raw=await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  if(raw.byteLength!==header.size)throw new Error('Bad surface table');
  if(crypto?.subtle){
   const sum=new Uint8Array(await crypto.subtle.digest('SHA-256',raw));
   if(Array.from(sum,x=>x.toString(16).padStart(2,'0')).join('')!==header.hash)throw new Error('Surface reference changed');
  }
  const compile=()=>{try{redraw(renderer(canvas,gl,header,raw))}catch(e){off(e)}};
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();off()});
  canvas.addEventListener('webglcontextrestored',compile);
  compile();
 }catch(e){off(e)}
}
window.BissenOverture=function(host,refresh){
 const el=s=>host.querySelector(s),all=s=>Array.from(host.querySelectorAll(s));
 const canvas=el('#surveySurface'),inside=el('.cover-in'),picture=el('.exposure'),aerial=el('.birds-eye');
 const a=window.BissenData.fromStreet,b=window.BissenData.fromAir;
 const c=el('.survey-scene'),v=el('.survey-lines');
 const cue=all('.land-caption');
 const paper=el('.cover-content'),names=all('.survey-pins b');
 
 const write=(e,k,value)=>{e.style.setProperty(k,value)};
 let loaded=false,paint=null,previous=-1,lastWidth=0,lastHeight=0,box;
 function init(){
  if(loaded)return;loaded=true;
  loadSurface(canvas,fn=>{paint=fn;previous=-1;host.dataset.survey='ready';refresh()},e=>{
   paint=null;host.dataset.survey='drawing';previous=-1;
   if(e)canvas.dataset.error=String(e);refresh()
  });
 }
 function resize(small){
  const w=inside.clientWidth,h=inside.clientHeight;
  const top=picture.offsetTop,H=picture.offsetHeight;
  box={w,h,top,H,phone:small,yAnchor:parseFloat(getComputedStyle(picture.querySelector(".cover-plate")).objectPosition.split(" ")[1])*.01};lastWidth=w;lastHeight=h;previous=-1;
 }
 function tick(y,quiet,tracing,small,runIn=0){
  if(quiet){
   previous=-1;return 0;
  }
  if(!loaded)init();
  if(y<-110||y>host.offsetHeight+50){return 1}
  if(!box||lastWidth!==inside.clientWidth||lastHeight!==inside.clientHeight)resize(small);
  const q=clamp(y/Math.max(1,host.offsetHeight-inside.offsetHeight-runIn));
  if(Math.abs(q-previous)<.00001)return q;
  previous=q;
  const {w,h}=box;
  const shutter=ease(.005,.151,q);
  const release=ease(.885,.999,q);
  const camera=cameraPath(a,b,q,box);
  const inkIn=ease(0,.086,q),inkOut=1.-ease(.106,.19,q);
  const cut=(shutter*123-13);
  const close=(release*124-12);
  host.classList.toggle('is-survey',q>.005);
  paper.inert=q>.11;
  write(host,'--blade',cut+'%');write(host,'--reveal',close+'%');
  write(host,'--drawing-ink',inkIn*inkOut);
  write(host,'--dissolve',1.-ease(.013,.109,q));
  write(host,'--lift',(-ease(.008,.22,q)*h*.16)+'px');
  write(host,'--swell',1.+ease(0,.18,q)*.43);
  write(host,'--meter',q);
  write(host,'--grid-up',ease(.15,.31,q)*(1.-ease(.59,.757,q)));
  write(host,'--set',ease(.116,.19,q)*(1.-ease(.851,.924,q)));
  write(host,'--exit',ease(.949,.998,q));
  c.style.visibility=q>.00002?'visible':'hidden';
  if(aerial)aerial.style.visibility=q>.884?'visible':'hidden';
  if(paint&&q>0&&q<1){
   paint(q,camera,box);
  }
  const [u,t]=[project(camera,[0,0,0]),project(camera,[11.6,0,0])];
  // Three measured corners become a continuous dimension string in the page plane.
  const path=(p,q)=>'M'+p.join(' ')+'L'+q.join(' ');
  const pos=a=>[a[0]*w/100,a[1]*h/100];
  const A=pos(u),B=pos(t),D=pos(project(camera,[11.6,0,4.53]));
  let lines='';
  [[A,B],[B,D]].forEach(([a,b],i)=>{
    const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1;
    const f=Math.min(w,h)*(small?.079:.095);
    const n=[-dy/d*f,dx/d*f];
    const add=(a,x)=>a.map((v,k)=>v-x*n[k]);
    const line=el('[data-dim="'+i+'"]');
    const p0=add(a,1),p1=add(b,1);
    const m=lerp(p0,p1,.5);
    lines+=path(add(a,.17),add(a,1.21))+path(add(b,.17),add(b,1.21))+path(p0,p1);
    for(const p of [p0,p1])lines+='M'+(p[0]-4)+' '+(p[1]+4)+'l8 -8';
    line.style.left=m[0]+'px';line.style.top=m[1]+'px';
    line.style.rotate=(((Math.atan2(dy,dx)*180/Math.PI+270)%180)-90)+'deg';
  });
  v.setAttribute('viewBox','0 0 '+w+' '+h);v.firstElementChild.setAttribute('d',lines);
  const dim=ease(.269,.328,q)*(1.-ease(.371,.435,q));
  write(host,'--dim',dim);
  const sites=[[6.1,.7,5.79],[7.529,5.877,18.985],[4.,-.72,-7.4]];
  const show=ease(.59,.67,q)*(1.-ease(.819,.893,q));
  write(host,'--markers',show);
  names.forEach((v,i)=>{
    const [x,y]=project(camera,sites[i]);
    v.style.left=x+'%';v.style.top=y+'%';
    const inFrame=x>(small?13:7)&&x<(small?87:92)&&y>(small?16:21)&&y<(small?78:83);
    v.style.visibility=(inFrame&&!(small&&i===2))?'visible':'hidden';
  });
  cue.forEach((n,i)=>{
   const [start,in0,out0,end]=[[.119,.21,.33,.447],[.401,.497,.574,.632],[.644,.699,.756,.835]][i];
   const k=ease(start,in0,q),l=ease(out0,end,q);
   n.style.opacity=k*(1.-l);
   n.style.transform='translate3d(0,'+((1-k-l)*62)+'%,0)';
  });
  return q;
 }
 return {tick,resize,init};
};
})();
