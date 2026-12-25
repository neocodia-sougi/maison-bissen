/* Eight perforations per picture. The film is a ruled surface parameterised by distance along its centre.
   Each point is integrated at unit speed. Every strip carries its own local frame and emulsion texture. */
(()=>{
'use strict';
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const ease=t=>t*t*(3-2*t);
const soft=(v,a,b)=>ease(clamp((v-a)/(b-a)));
const mix=(a,b,t)=>a+(b-a)*t;
const tau=Math.PI*2;
const vertex=`#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 fuv;
uniform vec2 centre,scale;
uniform float lens;
out vec2 uv;
out vec3 N,P;
void main(){
 uv=fuv;
 N=normal;
 P=position;
 float depth=1.-position.z/lens;
 gl_Position=vec4(centre*depth+position.xy*scale,-position.z*.16,depth);
}`;
const fragment=`#version 300 es
precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray film;
uniform sampler2D focus;
uniform float selected,progress;
uniform vec3 lighting;
uniform float lens,roll;
uniform int frames;
in vec2 uv;
in vec3 N,P;
out vec4 frag;
float hash(vec2 p){
 vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float glint(vec3 v,vec3 p,float w){return exp(-w*(1.-clamp(dot(v,normalize(p)),-1.,1.)));}
void main(){
 vec2 place=vec2(fract(uv.x),uv.y);
 float frame=mod(floor(uv.x),float(frames));
 vec2 dx=dFdx(uv),dy=dFdy(uv);
 vec4 texel=textureGrad(film,vec3(place,frame),dx,dy);
 if(texel.a<.47)discard;
 vec3 n=normalize(N);
 vec3 eye=normalize(vec3(0.,0.,lens)-P);
 float t=dot(eye,n);
 if(t<0.)n=-n;
 float rim=pow(1.-abs(t),3.);
 vec3 ref=reflect(-eye,n);
 float spot=glint(ref,lighting,17.);
 float seam=glint(ref,vec3(-.84,.13,.61),29.);
 float lamp=glint(ref,vec3(.21,-1.47,.15),3.);
 float glass=glint(ref,vec3(.54,.18,.61),62.);
 float dark=smoothstep(.03,1.98,-P.z)*.59+.24*smoothstep(.46,2.1,abs(P.x));
 float tail=1.-smoothstep(2.07,3.54,abs(uv.x-roll));
 float mat=step(.02,place.x)*step(place.x,.98)*step(.14,place.y)*step(place.y,.86);
 vec3 rgb=texel.rgb/max(.001,texel.a);
 if(progress>.001&&abs(frame-selected)<.01&&mat>.5&&abs(uv.x-roll)<1.17){
  vec2 texcoord=clamp((place-vec2(.02,.14))/vec2(.96,.72),vec2(.0001),vec2(.9999));
  vec3 footage=textureLod(focus,texcoord,0.).rgb;
  rgb=mix(rgb,footage,progress);
 }
 float facing=t<0.?.61:1.;
 vec3 colour=rgb*mix(.81,1.052,abs(t))*facing;
 colour+=vec3(.83,.907,1.)*(lamp*.084+glass*.073+rim*.245);
 colour+=vec3(1.,.693,.442)*(spot*.192+seam*.106)*(1.-mat*.63);
 colour=mix(colour,vec3(.047,.054,.072),clamp(dark,0.,.76));
 float edge=1.-smoothstep(.0002,.0012,min(place.y,1.-place.y));
 colour+=vec3(.74,.50,.29)*.52*edge;
 colour+=(hash(floor(vec2(uv.x*1438.,uv.y*1084.)))-.5)*.021;
 frag=vec4(colour*tail,tail);
}`;
const number=(n,w=2)=>String(n).padStart(w,'0');
function emulsion(image,index,width,meta){
 const sheet=document.createElement('canvas'),s=sheet.getContext('2d',{alpha:true});
 sheet.width=width;sheet.height=width*3/4;
 const q=width/1600;
 s.scale(q,q);
 const film=s.createLinearGradient(0,0,0,1200);
 [ [0,'#604633'],[.01,'#231d18'],[.12,'#201711'],[.15,'#0e0e0c'],[.85,'#100d0b'],[.88,'#1c1612'],[.977,'#211914'],[1,'#674931']].forEach(([a,b])=>film.addColorStop(a,b));
 s.fillStyle=film;s.fillRect(0,0,1600,1200);
 const perf=(x,y,r)=>{
  s.beginPath();s.roundRect(x-39-r,y-26-r,78+2*r,52+2*r,9+r);
 };
 for(let i=0;i<8;i++){
  for(let y of [63,1137]){
   const x=100+200*i;
   perf(x,y,2);s.lineWidth=2;s.strokeStyle='#846644';s.stroke();
   s.save();s.globalCompositeOperation='destination-out';s.fillStyle='#000';perf(x,y,0);s.fill();s.restore();
  }
 }
 s.fillStyle='#f0a563';s.font='18px Menlo,monospace';s.letterSpacing='2.2px';
 s.fillText('BISSEN     '+number(index+1)+'   /   '+number(meta.negs.length),53,133);
 s.fillText('25    ·    '+meta.keyline,601,133);
 s.fillText('MAISON BISSEN     /     '+meta.label.toUpperCase(),938,133);
 s.fillText(number(index+1)+'A    '+meta.negs[index].label.toUpperCase(),52,1089);
 s.fillText('+ '+number(meta.negs[index].key,4),861,1089);
 s.fillText('LUXEMBOURG',1371,1089);
 s.fillStyle='#da8749';
 s.beginPath();s.moveTo(391,111);s.lineTo(422,122);s.lineTo(391,133);s.closePath();s.fill();
 for(let i=0;i<43;i++)if(i<4||((i*(index+7)+13)%9<4))s.fillRect(1120+i*4.3,1068,i%2?1.86:3,24);
 s.fillStyle='#110e0c';s.fillRect(26,158,1548,884);
 s.save();s.beginPath();s.roundRect(32,168,1536,864,7);s.clip();
 s.imageSmoothingQuality='high';
 s.drawImage(image,32,168,1536,864);s.restore();
 return sheet;
}
const size=784,axis=392,distance=1/96;
function path(pose,field){
 const {at,fx,fy,progress,portrait}=pose;
 const g=progress,phase=g*tau,lateral=at*tau;
 const dock=soft(g,.856,1),open=1.-soft(g,0,.124),reveal=1-dock;
 const sway=(.196*Math.sin(phase*1.94-.32)+.064*Math.sin(lateral)-.06+fx*.10)*reveal;
 const yaw0=(u)=>{
  let w=Math.sin(u*2.39+phase*1.78)*.336-.87*Math.tanh(1.63*u)+sway;
  w+=.138*Math.sin(phase*3.13-u*3.1);
  
  w=mix(w,-1.67*Math.tanh(u*1.22)-.37*Math.sin(u*2.03)+.19,open*.78);
  w=mix(w,-Math.sign(u)*soft(Math.abs(u),.361,1.42)*1.52,dock);
  w+=.27*Math.tanh(-u*2.)*soft(Math.abs(u),1.2,2.68);
  return w;
 };
 const angle=(-.108*Math.cos(phase*1.38)+.104*Math.sin(phase*2.71)+fx*.034)*reveal-.17*open;
 const dip=(.169*Math.sin(phase*1.756-.24)+fy*.162-.092)*reveal+.18*open;
 const a=Math.sin(angle),b=Math.cos(angle),c=Math.sin(dip),d=Math.cos(dip);
 const rotate=(x,y,z)=>[x*b-(y*d-z*c)*a,x*a+(y*d-z*c)*b,y*c+z*d];
 const edge=rotate(0,.375,0);
 let err=0,maxZ=0;
 function plot(i,x,z){
  const u=(i-axis)*distance,phi=yaw0(u);
  const pt=rotate(x,0,z),normal=rotate(-Math.sin(phi),0,Math.cos(phi));
  for(let j=0;j<2;j++){
   const k=i*16+j*8,side=j*2-1;
   for(let c0=0;c0<3;c0++)field[k+c0]=pt[c0]+edge[c0]*side;
   field.set(normal,k+3);field[k+6]=u+at+.5;field[k+7]=j;
   maxZ=Math.max(maxZ,field[k+2]);
   if(i!==axis){
    let h=i>axis?-16:16;
    err=Math.max(err,Math.abs(Math.hypot(field[k]-field[k+h],field[k+1]-field[k+h+1],field[k+2]-field[k+h+2])-distance));
   }
  }
 }
 plot(axis,0,0);
 for(let way of [-1,1]){
  let x=0,z=0;
  for(let v=1;v<=axis;v++){
   const yaw=yaw0(way*(v-.5)*distance);
   x+=Math.cos(yaw)*distance*way;z+=Math.sin(yaw)*distance*way;
   plot(axis+v*way,x,z);
  }
 }
 return {err,maxZ,dock};
}
function project(canvas){
 const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:true,powerPreference:'high-performance'});
 if(!gl)throw Error('Use flat stock');
 const program=gl.createProgram();
 function compile(code,type){
  const shader=gl.createShader(type);
  gl.shaderSource(shader,code);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader);
 }
 compile(vertex,gl.VERTEX_SHADER);compile(fragment,gl.FRAGMENT_SHADER);gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const vec=(name)=>gl.getUniformLocation(program,name);
 const start=gl.createBuffer(),field=new Float32Array((size+1)*16);
 const tex=gl.TEXTURE_2D_ARRAY;
 gl.bindBuffer(gl.ARRAY_BUFFER,start);gl.bufferData(gl.ARRAY_BUFFER,field.byteLength,gl.DYNAMIC_DRAW);
 for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===2?2:3,gl.FLOAT,false,32,i*12)}
 gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 let stock=null,loaded=-1;
 const screen=gl.createTexture();
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,screen);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.uniform1i(vec('focus'),1);gl.activeTexture(gl.TEXTURE0);
 function mount(film,frames,tiny){
  const width=tiny?896:1536,height=width*3/4;
  if(stock)gl.deleteTexture(stock);
  stock=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(tex,stock);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  gl.texStorage3D(tex,Math.floor(Math.log2(width))+1,gl.RGBA8,width,height,frames.length);
  for(let i=0;i<frames.length;i++){
   const art=emulsion(frames[i],i,width,film);
   gl.texSubImage3D(tex,0,0,0,i,width,height,1,gl.RGBA,gl.UNSIGNED_BYTE,art);
  }
  gl.texParameteri(tex,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(tex,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(tex,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(tex,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  const aniso=gl.getExtension('EXT_texture_filter_anisotropic');
  if(aniso)gl.texParameterf(tex,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(6,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  gl.generateMipmap(tex);gl.uniform1i(vec('film'),0);gl.uniform1i(vec('frames'),frames.length);
  if(gl.getError()!==0)throw Error('Stock upload failed');
 }
 function draw(pose,filmlet){
  const {w,h,fx,fy,progress,at,portrait}=pose;
  const {err,maxZ,dock}=path(pose,field);
  const ratio=Math.min(devicePixelRatio,portrait?2.16:1.75,2830/w);
  if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
   canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  }
  const swell=.966+.066*Math.sin(progress*tau*2.3)+.168*dock;
  const lens=mix(2.3,2.8,dock);
  const pitch=(portrait?Math.min(w*.832,h*.456):Math.min(w*.508,h*.846))*swell;
  const cx=portrait?.50:.648+Math.sin(progress*tau)*.025;
  const cy=portrait?.531:.461;
  gl.viewport(0,0,canvas.width,canvas.height);gl.useProgram(program);
  gl.uniform2f(vec('centre'),cx*2-1,1-cy*2);
  gl.uniform2f(vec('scale'),2*pitch/w,-2*pitch/h);
  gl.uniform1f(vec('lens'),lens);
  gl.uniform1f(vec('roll'),at+.5);
  let live=false,bad=false;
  if(filmlet&&filmlet.video.readyState>=2){
   if(filmlet.revision!==loaded){
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,screen);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    try{
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,filmlet.video);
     if(gl.getError()!==0)bad=true;else loaded=filmlet.revision
    }catch(e){bad=true}
    gl.activeTexture(gl.TEXTURE0)
   }
   live=loaded===filmlet.revision
  }
  gl.uniform1f(vec('selected'),live?filmlet.index:-1);
  gl.uniform1f(vec('progress'),live?filmlet.weight:0);
  gl.uniform3f(vec('lighting'),.08+.35*fx-.38*Math.sin(progress*tau*2),-.23+fy*.31,1.);
  gl.bindBuffer(gl.ARRAY_BUFFER,start);
  gl.bufferSubData(gl.ARRAY_BUFFER,0,field);
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.drawArrays(gl.TRIANGLE_STRIP,0,(size+1)*2);
  return {err,maxZ,dock,pitch,cx,cy,live,bad,stamp:live?filmlet.position:null,drawn:4*size/2,issue:gl.getError(),width:canvas.width};
 }
 return {mount,draw};
}
window.Celluloid={project,emulsion,path};
})();
