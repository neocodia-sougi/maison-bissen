/* Eight leaves. Each cross-section follows a cylinder of changing radius.
   The integration parameter runs along the paper rather than across the screen. */
(()=>{
'use strict';
const divisions=112,N=8,count=2*(divisions+1),stride=8;
const sinc=v=>Math.abs(v)<.00001?1-v*v/6:Math.sin(v)/v;
function hinge(i,values,fan=1){
 const turn=values[i],a=turn*Math.PI,cover=i===0||i===7,depth=values.reduce((s,n,j)=>s+(j===i?0:Math.max(0,Math.cos(n*Math.PI)*(j<i?1:-1))),0);
 const b=(.095*Math.cos(a)+.673*Math.sin(a))*fan;
 return {a,b,cx:.0047*(i-3.5),cz:.044-.00465*depth,w:1,h:cover?.635:.625}
}
function surface(h,u){
 const t=h.a+h.b*(1-u),normal=h.a+h.b*(1-2*u),r=h.w*u*sinc(h.b*u);
 return [h.cx+r*Math.cos(t),h.cz+r*Math.sin(t),-Math.sin(normal),Math.cos(normal)]
}
function make(v,data,fan){
 for(let i=0,k=0;i<N;i++){
  const h=hinge(i,v,fan);
  for(let col=0;col<=divisions;col++){
   const u=col/divisions,[x,z,nx,nz]=surface(h,u);
   for(let j=0;j<2;j++){
    data[k++]=x;data[k++]=j?-h.h:h.h;data[k++]=z;data[k++]=nx;data[k++]=0;data[k++]=nz;data[k++]=u;data[k++]=j;
   }
  }
 }
}
window.LeafGeometry={divisions,hinge,surface,make,stride,count};
const vertex=`#version 300 es
layout(location=0) in vec3 p;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 st;
uniform vec3 angle;
uniform vec2 extent;
uniform vec2 origin;
uniform float lens;
uniform int pass;
out vec3 P,N;
out vec2 uv;
mat2 rot(float w){return mat2(cos(w),sin(w),-sin(w),cos(w));}
vec3 project(vec3 v){return vec3((v.x+.48*v.z)/1.69,(v.y-.43*v.z)/1.36,.74-1.42*v.z);}
void main(){
 P=p;N=normal;uv=st;
 if(pass==1){gl_Position=vec4(project(p),1.);return;}
 vec3 q=p;
 q.xy-=origin;
 q.yz=rot(angle.x)*q.yz;
 q.xz=rot(angle.y)*q.xz;
 q.xy=rot(angle.z)*q.xy;
 float w=1.-q.z/lens;
 gl_Position=vec4(q.xy/extent,-q.z*.38,w);
}`;
const fragment=`#version 300 es
precision highp float;
precision highp int;
uniform sampler2D face1,face2;
uniform highp sampler2D rays;
uniform vec3 angle;
uniform int pass;
uniform float codex,turns,shade,centre;
uniform vec2 dims;
in vec3 P,N;
in vec2 uv;
out vec4 outPixel;
float hash(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
vec3 project(vec3 v){return .5+.5*vec3((v.x+.48*v.z)/1.69,(v.y-.43*v.z)/1.36,.74-1.42*v.z);}
float sampleBlock(vec3 sc,float phase,float distance){
 float bias=.0028;
 float r=distance*(pass==2?.115:.064)+.0015;
 float value=0.;
 vec2 a=vec2(cos(phase),sin(phase))*r;
 for(int n=0;n<12;n++){
  vec2 u=sc.xy+a*(sqrt((float(n)+.5)/12.));
  float d=sc.z-texture(rays,u).r;
  value+=smoothstep(bias+r*.42,bias+r*1.52,d);
  a=mat2(-.73737,.67549,-.67549,-.73737)*a;
 }
 return value/12.;
}
float shadow(vec3 pt){
 vec3 sc=project(pt);float centreDepth=sc.z-texture(rays,sc.xy).r;
 float dl=max(centreDepth,.0);
 vec2 radius=vec2(.019,.024);
 for(int j=0;j<4;j++){
  float d=sc.z-texture(rays,sc.xy+radius).r;
  dl=max(dl,d*.65); radius=vec2(-radius.y,radius.x);
 }
 return sampleBlock(sc,hash(floor(gl_FragCoord.xy))*6.283185,dl);
}
float rectDist(vec2 p,vec2 a,vec2 b){
 vec2 q=abs(p-(a+b)*.5)-.5*(b-a);
 return length(max(q,0.))+min(max(q.x,q.y),0.);
}
void main(){
 if(pass==1){outPixel=vec4(0.);return;}
 float occlusion=shadow(P);
 if(pass==2){
  float left=smoothstep(.57,1.,turns),right=smoothstep(.57,1.,8.-turns);
  float nearL=rectDist(P.xy,vec2(-1.019,-.633),vec2(.009,.63));
  float nearR=rectDist(P.xy,vec2(-.009,-.633),vec2(1.019,.63));
  float penumbra=max(exp(-max(0.,nearL)*19.)*left,exp(-max(0.,nearR)*19.)*right);
  float fade=smoothstep(0.,.07,min(min(gl_FragCoord.x/dims.x,1.-gl_FragCoord.x/dims.x),min(gl_FragCoord.y/dims.y,1.-gl_FragCoord.y/dims.y)));
  float a=fade*(.204*penumbra+occlusion*.27);
  outPixel=vec4(vec3(.074,.042,.026),a);return;
 }
 vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
 vec3 rgb=gl_FrontFacing?texture(face1,uv).rgb:texture(face2,vec2(1.-uv.x,uv.y)).rgb;
 vec3 light=normalize(vec3(-.48,.43,1.));
 vec3 eye=normalize(vec3(-angle.y,-angle.x,1.));
 float lambert=max(0.,dot(n,light));
 float spec=pow(max(0.,dot(n,normalize(eye+light))),23.);
 float shine=pow(1.-abs(n.z),2.6);
 float grain=(hash(gl_FragCoord.xy*2.7)-.5)*.017;
 float inside=codex==0.&&gl_FrontFacing||codex==7.&&!gl_FrontFacing?0.:1.;
 float fold=exp(-uv.x*24.)*inside*smoothstep(.05,.75,turns)*smoothstep(.05,.75,8.-turns);
 float ambient=1.0-.267*fold-.036*uv.y;
 float shineEdge=exp(-abs(.072-uv.x)*36.)*inside;
 float value=(.643+.427*lambert)*ambient*(1.-occlusion*.34);
 float gloss=(.028*spec+.019*shineEdge+.035*shine)*(1.-occlusion);
 vec3 paint=rgb*mix(1.,value,shade)+gloss*shade*vec3(1.,.959,.887)+grain*shade;
 float edge=smoothstep(.9988,1.,uv.x);
 outPixel=vec4(mix(paint,paint*.62,edge),1.);
}`;
function makeGL(canvas){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:false,powerPreference:'low-power'});
 if(!gl)return null;
 const program=gl.createProgram();
 function compile(type,src){
  const k=gl.createShader(type);gl.shaderSource(k,src);gl.compileShader(k);
  if(!gl.getShaderParameter(k,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(k));
  gl.attachShader(program,k);gl.deleteShader(k)
 }
 compile(gl.VERTEX_SHADER,vertex);compile(gl.FRAGMENT_SHADER,fragment);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const loc=Object.fromEntries('angle extent origin lens pass turns rays face1 face2 codex shade dims'.split(' ').map(k=>[k,gl.getUniformLocation(program,k)]));
 gl.uniform1i(loc.face1,0);gl.uniform1i(loc.face2,1);gl.uniform1i(loc.rays,2);
 const buf=gl.createBuffer(),arr=new Float32Array((N*count+4)*stride);
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);
 gl.bufferData(gl.ARRAY_BUFFER,arr.byteLength,gl.DYNAMIC_DRAW);
 for(const [a,q,d]of [[0,3,0],[1,3,3],[2,2,6]]){
  gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,q,gl.FLOAT,false,stride*4,d*4)
 }
 const off=N*count;
 for(let j=0;j<4;j++)arr.set([j>=2?3:-3,(j%2)?-3:3,-.022,0,0,1,0,0],(off+j)*stride);
 const book=new Map(),big=new Map(),aniso=gl.getExtension('EXT_texture_filter_anisotropic');
 const tex=(mip=false)=>{
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  const p=(n,k)=>gl.texParameteri(gl.TEXTURE_2D,n,k);
  p(gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);p(gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  p(gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.NEAREST);p(gl.TEXTURE_MAG_FILTER,mip?gl.LINEAR:gl.NEAREST);
  if(mip&&aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  return t
 };
 const side=1280,rays=tex();
 gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,side,side,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
 const fbo=gl.createFramebuffer();
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,rays,0);
 gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Leaf shadow buffer');
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 function bind(k,t){gl.activeTexture(gl.TEXTURE0+k);gl.bindTexture(gl.TEXTURE_2D,t)}
 function put(page,im,large=false){
  if(gl.isContextLost())return;
  const list=large?big:book;
  if(list.has(page))return;
  gl.activeTexture(gl.TEXTURE0);
  const t=tex(true);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);
  list.set(page,t)
 }
 function trim(pages){for(const [k,v]of big)if(!pages.includes(k)){gl.deleteTexture(v);big.delete(k)}}
 gl.clearColor(0,0,0,0);
 gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.depthFunc(gl.LESS);
 function paint({turn,place,open,single,tilt,dimensions,pages,zoom,pan}){
  if(!book.size||gl.isContextLost())return null;
  const [ww,hh]=dimensions;
  const rate=Math.min(2.45,devicePixelRatio*(open?1.62:1.55),2816/Math.max(ww,hh));
  const w=Math.round(ww*rate),h=Math.round(hh*rate);
  if(!w||!h)return null;
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const sum=turn.reduce((s,v)=>s+v,0),peak=Math.max(...turn.map(t=>Math.sin(t*Math.PI)));
  make(turn,arr,1);
  gl.bufferSubData(gl.ARRAY_BUFFER,0,arr);
  const ex=single?.555:open?1.08:1.121,ey=single?.701:open?.709:.893+peak*.032;
  const unit=Math.min(w/(2*ex),h/(2*ey));
  const pitch=open?-.0065:-.145+tilt[1]*.059,yaw=open?0:.039+tilt[0]*.059,roll=open?0:.076+tilt[0]*.032;
  gl.uniform3f(loc.angle,pitch,yaw,roll);
  gl.uniform1f(loc.lens,open?14:7.85);
  gl.uniform2f(loc.extent,w/(2*unit*zoom),h/(2*unit*zoom));
  gl.uniform2f(loc.origin,place-pan[0]*rate/(unit*zoom),open?pan[1]*rate/(unit*zoom):.004+.055*peak);
  gl.uniform1f(loc.turns,sum);gl.uniform1f(loc.shade,open?.695:1);
  gl.uniform2f(loc.dims,w,h);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.viewport(0,0,side,side);gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.uniform1i(loc.pass,1);
  const fallback=book.get(1);
  bind(0,fallback);bind(1,fallback);bind(2,fallback);
  for(let i=0;i<N;i++)gl.drawArrays(gl.TRIANGLE_STRIP,count*i,count);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);bind(2,rays);
  gl.uniform1i(loc.pass,0);
  const image=n=>big.get(n)||book.get(n)||fallback;
  // Draw the two visible faces first so the depth buffer discards the inner sheets.
  const sorted=[0,1,2,3,4,5,6,7].sort((a,b)=>Math.abs(a+.5-sum)-Math.abs(b+.5-sum));
  for(const i of sorted){
   bind(0,image(2*i+1));bind(1,image(2*i+2));gl.uniform1f(loc.codex,i);
   gl.drawArrays(gl.TRIANGLE_STRIP,i*count,count)
  }
  gl.uniform1i(loc.pass,2);gl.drawArrays(gl.TRIANGLE_STRIP,off,4);
  return {size:[w,h],turn:turn.map(t=>+t.toFixed(5)),angle:[pitch,yaw,roll],unit:unit/rate,centre:place,zoom,pan,sheets:book.size,large:pages.filter(n=>big.has(n)),triangles:N*2*divisions}
 }
 return {put,paint,trim,error:()=>gl.getError(),lost:()=>gl.isContextLost()}
}
window.VellumGL=makeGL;
})();
