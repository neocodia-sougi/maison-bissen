/* W01 | studio — originals, camera space, opaque metal, three clear sheets and a quiet line drawing. */
(()=>{
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const sum=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(v,w)=>v[0]*w[0]+v[1]*w[1]+v[2]*w[2];
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const glass=a=>a.part===2||a.part===4||a.part===6;
function framing(items,p,spin,W,H,small){
 const f=DetailFilm.camera(items,p,spin,1920,1080,false);
 // Refit the unchanged projection to the stage. Preserve the rays, including the final lens.
 let l=Infinity,r=-l,t=l,b=-l;
 for(const a of items){
  const u=a.bounds,z=a.movement;
  for(let i=0;i<8;i++){
   const h=[u[i&1?3:0]+z[0],u[i&2?4:1]+z[1],u[i&4?5:2]+z[2]];
   const xy=DetailFilm.project(h,f);
   l=Math.min(l,xy[0]);r=Math.max(r,xy[0]);t=Math.min(t,xy[1]);b=Math.max(b,xy[1])
  }
 }
 const zoom=Math.min(W*(small?.905:.921)/(r-l),H*(small?.882:.896)/(b-t));
 const shift=[W*.5+zoom*(f.shift[0]-(r+l)*.5),H*.489+zoom*(f.shift[1]-(t+b)*.5)];
 const pixels=f.pixels*zoom;
 return {...f,shift,pixels,ratio:[2*pixels/W,2*pixels/H],delta:[2*shift[0]/W-1,1-2*shift[1]/H],fit:zoom}
}
const vs=`#version 300 es
precision highp float;
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
uniform vec3 moved,centre,forward,up,right,origin;
uniform vec2 ratio,delta;
uniform float lensK;
uniform bool shadow;
out vec3 local,N,pos,shadowUV;
const vec3 light=vec3(-.529999,.74642,-.40398);
void main(){
 local=point-origin;pos=local+moved;N=normal;
 vec3 axis=normalize(light), side=normalize(cross(vec3(0.,1.,0.),axis)), vertical=cross(axis,side);
 vec3 lamp=vec3(dot(pos,side),dot(pos,vertical),-dot(pos,axis))*vec3(.556,.574,.409);
 shadowUV=lamp*.5+.5;
 if(shadow){gl_Position=vec4(lamp,1.);return;}
 vec3 v=point+moved-centre;float dep=dot(v,forward);
 float w=1.+lensK*dep;
 gl_Position=vec4(ratio*vec2(dot(v,right),dot(v,up))+delta*w,dep*.114,w);
}`;
const fs=`#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 local,N,pos,shadowUV;
uniform vec3 eye;
uniform float pulse,lit,travel;
uniform int piece;
uniform bool shadow,ink;
uniform sampler2DShadow lamp;
out vec4 colour;
float cloud(vec2 v){
 vec3 p=fract(vec3(v.xyx)*.1031);p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float spec(float a,float b,float w){
 a=abs(a-b)/w;return exp(-a*a);
}
float block(float x,float l,float r,float q){return smoothstep(l-q,l+q,x)*(1.-smoothstep(r-q,r+q,x));}
const vec3 copper=vec3(1.,.55,.276),honey=vec3(1.,.827,.583),steel=vec3(.494,.719,.865),ice=vec3(.54,.867,.94);
const vec3 key=vec3(-.529999,.74642,-.40398);
float visibility(){
 vec3 st=shadowUV;st.z-=.000894;
 if(any(greaterThan(abs(st-.5),vec3(.499))))return 1.;
 vec2 d=1./vec2(textureSize(lamp,0))*.768;
 float v=0.;
 for(int i=-1;i<2;++i)for(int j=-1;j<2;++j)v+=texture(lamp,st+vec3(vec2(float(i),float(j))*d,0));
 return v/9.;
}
void main(){
 if(shadow){colour=vec4(0.);return;}
 bool pane=piece==2||piece==4||piece==6;
 bool trim=piece>=9;
 float blaze=clamp(lit,0.,1.);
 vec3 ember=pane?mix(honey,ice,.13):copper;
 if(ink){
  vec3 c=pane?vec3(.728,.914,.947):trim?vec3(.966,.681,.488):vec3(.638,.771,.791);
  colour=vec4(mix(c,honey,blaze),mix(pane?.58:trim?.38:.252,.97,blaze));
  return;
 }
 vec3 n=normalize(N),v=normalize(eye-pos);
 if(dot(v,n)<0.)n=-n;
 vec3 r=reflect(-v,n);
 float a=abs(dot(n,v)),f=pow(1.-a,3.);
 float ao=visibility(),q=clamp(dot(n,key),0.,1.);
 float visible=mix(.312,1.,ao);
 float axis=r.x-.392*r.y+pos.x*.176-pos.y*.122;
 float scrim=spec(axis,-.046,.168)+.8*spec(axis,.797,.146)+.86*spec(axis,-.846,.049);
 float bounce=block(r.y,-.32,-.078,.056)*.532+.368*block(r.x,.31,.89,.24);
 float pool=smoothstep(-.8,.82,local.y+.127);
 float grain=cloud(floor(gl_FragCoord.xy));
 float stripe=spec(local.x+local.y*.47,-1.47+3.06*travel,.348);
 float rim=pow(1.-abs(n.y),3.);
 if(pane){
  float layer=float(piece-2)*.25;
  float slant=local.x+local.y*.52+(.42+r.x)*2.1-.24*layer;
  float frost=block(slant,-.65,.147,.052)+.76*block(slant,.35,.92,.17);
  float caustic=.6*spec(slant,-.642,.017)+.3*spec(slant,.31,.022)+spec(slant,.924,.025);
  float ground=spec(local.y+.068*layer,-.54,.132);
  vec3 c=mix(vec3(.073,.242,.303),vec3(.319,.611,.705),layer);
  c=mix(c,ice,.12+.17*pool);
  c+=vec3(.382,.503,.624)*scrim*.296+vec3(.204,.35,.416)*bounce*.34;
  c+=honey*(.53*caustic+.287*ground)+vec3(.227,.284,.422)*frost*.26;
  c=mix(c,ember*(.746+stripe*.345)+.187*ice,blaze*.91);
  c+=pulse*(.15+.29*stripe)*copper;
  c=mix(c,vec3(.968,.827,.584),.27*f);
  float alpha=.124+.126*layer+.081*pool+.091*frost+.052*scrim+.19*f+.338*caustic+.084*bounce+.319*blaze+.269*ground;
  float border=1.-smoothstep(.77,.98,abs(n.z));
  colour=vec4((.62+.38*ao)*c+(grain-.5)*.021,mix(clamp(alpha,.135,.82),.851,border));
 }else{
  vec3 base=trim?vec3(.361,.27,.189):piece==7?vec3(.034,.083,.101):piece==0?vec3(.119,.224,.28):vec3(.206,.316,.376);
  float light=dot(n,normalize(vec3(.532,.289,.811)));
  vec3 c=base*(.38+.45*pool+.84*q*visible+.34*max(0.,light));
  c+=.053*ice*pool+.032*vec3(.113,.623,.765)*(1.-ao);
  c+=(trim?honey:ice)*(.23*scrim+.132*bounce+.118*f)*(.6+.4*visible);
  c+=copper*(.20*spec(axis,.786,.057)+.08*(1.-pool)+.184*pow(max(0.,light),8.));
  c+=(trim?honey:ice)*rim*.040;
  c*=mix(.729,1.,visible);
  c=mix(c,ember*(.701+.244*pool+.187*stripe),.9*blaze);
  c+=pulse*(.083+stripe*.283)*honey;
  colour=vec4(c+(grain-.5)*.021,1.);
 }
}`;
function shaders(gl,items){
 const program=gl.createProgram();
 function shader(k,code){
  const s=gl.createShader(k);gl.shaderSource(s,code);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(program,s);gl.deleteShader(s)
 }
 shader(gl.VERTEX_SHADER,vs);shader(gl.FRAGMENT_SHADER,fs);gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const names='moved centre forward up right origin ratio delta lensK shadow lamp eye pulse lit travel piece ink'.split(' ');
 const u=Object.fromEntries(names.map(k=>[k,gl.getUniformLocation(program,k)]));
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);
 const bytes=new Uint8Array(items.reduce((s,a)=>s+a.v.length*4,0));
 const idx=new Uint16Array(items.reduce((s,a)=>s+a.indices.length+a.edges.length,0));
 let j=0,k=0;
 for(const a of items){
  bytes.set(a.raw.subarray(0,a.v.length*4),k*20);
  a.fillIndex=j*2;for(let i of a.indices)idx[j++]=i+k;
  a.lineIndex=j*2;for(let i of a.edges)idx[j++]=i+k;
  k+=a.v.length/5;
 }
 if(k!==6980||j!==idx.length)throw Error('Vertex count');
 for(const [a,d]of [[gl.ARRAY_BUFFER,bytes],[gl.ELEMENT_ARRAY_BUFFER,idx]]){
  gl.bindBuffer(a,gl.createBuffer());gl.bufferData(a,d,gl.STATIC_DRAW)
 }
 gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.vertexAttribPointer(1,3,gl.SHORT,true,20,12);
 gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);
 const side=1536,face=gl.FRAMEBUFFER,t=gl.TEXTURE_2D;
 const fb=gl.createFramebuffer();
 function depth(n){
  const a=gl.createTexture();gl.bindTexture(t,a);
  gl.texStorage2D(t,1,gl.DEPTH_COMPONENT24,n,n);
  for(const [i,v]of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(t,i,v);
  return a
 }
 const dummy=depth(1),map=depth(side);
 gl.bindFramebuffer(face,fb);gl.framebufferTexture2D(face,gl.DEPTH_ATTACHMENT,t,map,0);
 gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
 if(gl.checkFramebufferStatus(face)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Lighting setup');
 const solid=items.filter(a=>!glass(a)),panes=items.filter(glass);
 const render=(a,lines=false)=>{
  gl.uniform3fv(u.moved,a.movement);gl.uniform1i(u.piece,a.part);
  gl.uniform1f(u.lit,a.level);gl.uniform1f(u.pulse,a.flare);
  if(lines)gl.drawElements(gl.LINES,a.edges.length,gl.UNSIGNED_SHORT,a.lineIndex);
  else gl.drawElements(gl.TRIANGLES,a.indices.length,gl.UNSIGNED_SHORT,a.fillIndex);
 };
 let last='';
 return (f,p,x)=>{
  const width=gl.drawingBufferWidth,height=gl.drawingBufferHeight;
  gl.useProgram(program);gl.bindVertexArray(vao);
  for(const k of ['centre','origin','right','up','forward'])gl.uniform3fv(u[k],f[k]);
  gl.uniform3fv(u.eye,sub(f.eye,f.origin));
  gl.uniform2fv(u.ratio,f.ratio);gl.uniform2fv(u.delta,f.delta);gl.uniform1f(u.lensK,f.lensK);
  gl.uniform1i(u.lamp,0);gl.uniform1f(u.travel,x);gl.uniform1i(u.ink,0);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.disable(gl.BLEND);
  gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.,1.);
  if(last!==p){
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(t,dummy);gl.bindFramebuffer(face,fb);gl.viewport(0,0,side,side);
   gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniform1i(u.shadow,1);
   for(const a of solid)render(a);
   last=p
  }
  gl.bindTexture(t,map);gl.bindFramebuffer(face,null);gl.viewport(0,0,width,height);
  gl.clearColor(0,0,0,0);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
  gl.uniform1i(u.shadow,0);
  for(const a of solid)render(a);
  gl.depthMask(false);gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.disable(gl.POLYGON_OFFSET_FILL);gl.uniform1i(u.ink,1);
  for(const a of solid)render(a,true);
  gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);
  for(const a of panes.sort((a,b)=>b.depth-a.depth)){
   gl.uniform1i(u.ink,0);render(a);gl.uniform1i(u.ink,1);render(a,true)
  }
  gl.disable(gl.CULL_FACE);gl.depthMask(true);
 }
}
function vertices(a,f){
 const v=a.v,pts=a.pts||new Float32Array(v.length/5*3);a.pts=pts;
 const o=sub(a.movement,f.centre);let index=0;
 for(let i=0;i<v.length;i+=5){
  const x=v[i]+o[0],y=v[i+1]+o[1],z=v[i+2]+o[2];
  const d=x*f.forward[0]+y*f.forward[1]+z*f.forward[2],s=f.pixels/(1+f.lensK*d);
  pts[index++]=f.shift[0]+(x*f.right[0]+y*f.right[1]+z*f.right[2])*s;
  pts[index++]=f.shift[1]-(x*f.up[0]+y*f.up[1]+z*f.up[2])*s;
  pts[index++]=d
 }
 return pts
}
function paper(canvas,items){
 const c=canvas.getContext('2d');
 return (f,p,w,h)=>{
  c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);c.clearRect(0,0,w,h);
  c.lineJoin='round';
  for(const a of [...items].sort((a,b)=>b.depth-a.depth)){
   const v=vertices(a,f),idx=a.edges;
   if(glass(a)){
    const o=a.bounds;c.beginPath();
    for(let i of [0,1,3,2]){
     const pt=[o[i&1?3:0],o[i&2?4:1],a.mid[2]];
     c.lineTo(...DetailFilm.project(sum(a.movement,pt),f))
    }
    c.closePath();
    const d=c.createLinearGradient(0,0,w,.29*h);
    d.addColorStop(0,'rgba(215,232,208,.26)');d.addColorStop(.31,'rgba(64,156,182,.42)');
    d.addColorStop(.6,'rgba(196,226,217,.25)');d.addColorStop(.86,'rgba(90,141,143,.17)');d.addColorStop(1,'#e6b68421');
    c.globalAlpha=1;c.fillStyle=d;c.fill();
   }
   c.globalAlpha=.72+a.level*.28;
   c.strokeStyle=a.level>.1?'#ffd4a2':glass(a)?'#98e7e6':a.part>=9?'#d5a77f':'#a2c6c6';
   c.lineWidth=.639+a.level*1.14;
   c.beginPath();
   for(let j=0;j<idx.length;j+=2){
    let u=idx[j]*3,b=idx[j+1]*3;
    c.moveTo(v[u],v[u+1]);c.lineTo(v[b],v[b+1])
   }
   c.stroke()
  }
  c.globalAlpha=1
 }
}
function hits(items,f,x,y,pixels){
 const results=[];
 for(const a of items){
  const v=vertices(a,f),q=a.indices;let best=1e10,dist=pixels*pixels,center=0;
  for(let i=0;i<q.length;i+=3){
   const ia=q[i]*3,ib=q[i+1]*3,ic=q[i+2]*3,ax=v[ia]-x,ay=v[ia+1]-y,bx=v[ib]-x,by=v[ib+1]-y,cx=v[ic]-x,cy=v[ic+1]-y;
   const h0=bx*cy-cx*by,h1=cx*ay-ax*cy,h2=ax*by-bx*ay,k=h0+h1+h2;
   if(Math.abs(k)<1e-10||h0/k<0||h1/k<0||h2/k<0)continue;
   const d=(h0*v[ia+2]+h1*v[ib+2]+h2*v[ic+2])/k;
   best=Math.min(best,d)
  }
  if(best<1e10){results.push({key:a.key,d:best,radius:0});continue}
  for(let j=0;j<a.edges.length;j+=2){
   const i=a.edges[j]*3,k=a.edges[j+1]*3;
   const dx=v[k]-v[i],dy=v[k+1]-v[i+1],fx=x-v[i],fy=y-v[i+1];
   const p=clamp((dx*fx+dy*fy)/(dx*dx+dy*dy+.000001),0,1);
   const s=(fx-p*dx)**2+(fy-p*dy)**2;
   if(s<dist){dist=s;center=v[i+2]*(1-p)+v[k+2]*p}
  }
  if(dist<pixels*pixels)results.push({key:a.key,d:center,radius:Math.sqrt(dist)})
 }
 return results.sort((a,b)=>(a.radius-b.radius)||(a.d-b.d))
}
function mount(canvas,items,changed){
 let gl,gpu,pen,f,w=0,h=0,mode='loading',lost=false;
 const holder=canvas.parentElement;
 function switchMode(k){mode=k;holder.dataset.renderer=k}
 function ink(){
  if(gl){const old=canvas;canvas=old.cloneNode(false);old.replaceWith(canvas);gl=null}
  pen=paper(canvas,items);gpu=null;switchMode('paper')
 }
 try{
  gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'});
  if(gl){
   gpu=shaders(gl,items);switchMode('metal');
   canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;switchMode('lost');changed()});
   canvas.addEventListener('webglcontextrestored',()=>{
    try{gpu=shaders(gl,items);switchMode('metal')}catch(e){ink()}
    lost=false;changed()
   })
  }else ink()
 }catch(e){holder.dataset.problem=String(e);ink()}
 function paint(p,spin,travel){
  w=holder.clientWidth;h=holder.clientHeight;
  if(!w||!h||lost)return;
  const density=Math.min(2.5,Math.max(1.76,devicePixelRatio),Math.sqrt(5530000/(w*h)));
  const x=Math.round(w*density),y=Math.round(h*density);
  if(canvas.width!==x||canvas.height!==y){canvas.width=x;canvas.height=y}
  f=framing(items,p,spin,w,h,w/h<1.244);
  if(gpu)gpu(f,p,travel);else pen(f,p,w,h);
  return f
 }
 return {paint,locate:(x,y,r)=>f?hits(items,f,x,y,r):[],measure:a=>DetailFilm.project(sum(a.mid,a.movement),f),frame:()=>f,engine:()=>mode}
}
window.W01Light={framing,mount,hits};
})();