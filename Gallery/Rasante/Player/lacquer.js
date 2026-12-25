/* Studio lighting for the split-flap viewer. The images use the colour of the graded film. */
(()=>{
'use strict';
const vs=`#version 300 es
precision highp float;
layout(location=0) in vec3 point;
layout(location=1) in vec3 n;
layout(location=2) in vec2 id;
layout(location=3) in vec2 uv0;
uniform mat3 camera;
uniform vec3 frustum;
uniform vec2 mount;
uniform float angle;
uniform float dial;
out vec3 local;
out vec3 world;
out vec3 normal;
out vec2 uv;
flat out int surface;
flat out int part;
void main(){
 surface=int(id.x+0.5);part=int(id.y+0.5);
 float t=part==2?angle:part==3?dial:0.;
 float c=cos(t),s=sin(t);
 mat3 rot=mat3(1.,0.,0.,0.,c,s,0.,-s,c);
 normal=rot*n;
 local=point;world=rot*point;
 vec3 projected=camera*world;
 float depth=frustum.z-projected.z;
 gl_Position=vec4(projected.xy*frustum.xy+mount*depth,depth*1.03-1.,depth);
 uv=uv0;
}`;
const fs=`#version 300 es
precision highp float;
in vec3 local;
in vec3 world;
in vec3 normal;
in vec2 uv;
flat in int surface;
flat in int part;
uniform vec3 position;
uniform float angle;
uniform float director;
uniform sampler2D past;
uniform sampler2D future;
uniform sampler2D etch;
out vec4 colour;
float hash(vec2 p){
 vec3 x=fract(p.xyx*vec3(.1031,.103,.0973));
 x+=dot(x,x.yxz+33.33);
 return fract((x.x+x.y)*x.z);
}
float panel(vec3 r,vec3 target,vec2 size,float softness){
 vec3 aim=normalize(target);
 vec3 a=normalize(cross(aim,vec3(0.,1.,0.))),b=cross(aim,a);
 float near=dot(r,aim);
 vec2 p=abs(vec2(dot(r,a),dot(r,b)))/max(.0001,near);
 return (1.-smoothstep(-softness,softness,max(p.x-size.x,p.y-size.y)))*step(.02,near);
}
vec3 environment(vec3 r,float rough){
 float scatter=rough*.45+.009;
 vec3 env=vec3(.065,.083,.086)*(.4+1.6*smoothstep(-.86,.89,r.y));
 env+=panel(r,vec3(-.72,.79,1.),vec2(.93,.26),scatter)*vec3(1.9,1.81,1.5);
 env+=panel(r,vec3(.88,.23,.54),vec2(.062,1.7),scatter+.03)*vec3(2.2,1.77,1.1);
 env+=panel(r,vec3(.49,-.59,.78),vec2(.78,.146),scatter+.09)*vec3(.18,.26,.23);
 env+=panel(r,vec3(-.68,-.08,.29),vec2(.19,.81),scatter)*vec3(.85,.96,1.1);
 env+=panel(r,vec3(.16,.76,-.55),vec2(1.34,.145),scatter+.045)*vec3(2.3,1.7,1.21);
 env+=panel(r,vec3(-.08,.42,-.9),vec2(.33,.9),scatter)*vec3(.7,.82,.97);
 env+=panel(r,vec3(.20,.03,.87),vec2(.14,.46),scatter+.07)*vec3(.22,.24,.21);
 env+=exp(-pow(abs(r.y-.30)*7.,2.))*vec3(.72,.58,.36)*smoothstep(-.3,.77,r.z);
 return env;
}
float slot(float a,float b,float w,float h){
 vec2 p=abs(vec2(a,b))-vec2(w,h)+.027;
 return length(max(p,0.))+min(max(p.x,p.y),0.)-.027;
}
void main(){
 vec3 N=normalize(normal),V=normalize(position-world),L=normalize(vec3(-.73,.91,1.));
 float view=dot(N,V);
 if(surface==8){
  float a=texture(etch,uv).a;if(a<.03)discard;
  colour=vec4(mix(vec3(.092,.127,.123),vec3(.94,.77,.53),a*.91),1.);
  return;
 }
 if(surface==9){
  bool moving=part==2;
  bool nextPicture=moving?view<0.:local.y>0.;
  vec2 texcoord=uv;
  if(moving&&view<0.)texcoord.y=1.-texcoord.y;
  vec3 former=texture(past,texcoord).rgb,later=texture(future,texcoord).rgb;
  vec3 paper=nextPicture?later:former;
  vec3 face=view<0.?-N:N;
  float slotLight=1.-smoothstep(-.02,.002,slot(world.x,world.y,1.279,.72));
  float degree=sin(angle);
  if(!moving&&angle>.0&&angle<3.14159){
   // Cast the moving leaf onto the two backing halves, with a soft studio penumbra.
   float test=sin(angle)*L.y-cos(angle)*L.z;
   float t=-world.y*sin(angle)/(abs(test)>.0001?test:.0001);
   vec3 touch=world+t*L;
   float along=touch.z*sin(angle)+touch.y*cos(angle);
   float softness=.025+.18*degree;
   float shadow=smoothstep(.0,.08,t)*(1.-smoothstep(.72-softness,.72+softness,along))*
     smoothstep(-.012,.025,along)*(1.-smoothstep(1.27-softness,1.27+softness,abs(touch.x)));
   paper*=1.-.55*shadow;
   paper*=1.-.24*exp(-abs(world.y)*14.)*degree;
  }
  if(moving){
   float energy=clamp(dot(face,L),0.,1.);
   paper*=1.+degree*(.49*energy-.43);
   vec3 reflected=reflect(-V,face);
   float bar=panel(reflected,vec3(-.22,.84,.73),vec2(1.3,.31),.28);
   paper+=degree*bar*vec3(.105,.092,.068);
   paper+=pow(1.-abs(view),4.)*.062;
  }
  float edge=smoothstep(.0,.061,min(.72-abs(world.y),1.28-abs(world.x)));
  if(!moving||degree<.3)paper*=mix(.72,1.,edge);
  float tooth=hash(floor(texcoord*vec2(1640.,986.)))-.5;
  float hinge=1.-.084*exp(-abs(local.y)*130.);
  colour=vec4((paper+.010*tooth)*hinge,1.);
  return;
 }
 vec3 R=reflect(-V,N);
 float incidence=max(dot(N,L),0.);
 float metal=0.;vec3 F=vec3(.053,.081,.078);vec3 base=vec3(.012,.029,.026);float spread=.45;
 if(surface==1||surface==4||surface==6){
   F=vec3(.89,.531,.234);base=vec3(.16,.079,.031);metal=.98;spread=.206;
   if(surface==4){F*=.595;base*=.63;spread=.42;}
   if(surface==6){F=vec3(.99,.74,.385);spread=.094;}
 }else if(surface==2){
   F=vec3(.72,.74,.71);base=vec3(.067,.063,.049);metal=.94;spread=.29;
 }else if(surface==3){F=vec3(.039);base=vec3(.004,.006,.005);spread=.63;}
 else if(surface==7){F=vec3(.046,.068,.064);base=vec3(.008,.025,.018);spread=.27;}
 float grit=hash(floor(local.xy*1678.+local.z*62.))-.5;
 float ring=hash(vec2(floor(3380.*length(local.yz)),floor(565.*local.x)))-.5;
 float stripe=sin(local.x*1201.+local.z*360.)*.6+grit*.35;
 float brush=abs(local.x)>1.39?ring:stripe;
 vec3 sheen=environment(R,spread);
 float fresnel=pow(1.-clamp(abs(view),0.,1.),5.);
 vec3 spec=mix(F,vec3(.95),fresnel*.87)*sheen;
 vec3 body=base*(.32+.81*incidence)*(1.-metal*.4)+spec*(.66-.18*spread);
 body*=1.+brush*.098*metal+grit*.075;
 float e=clamp(.015+local.z+.001,.0,.13);
 float light=smoothstep(-.2,.086,local.z);
 float occ=.74+.26*light;
 if(abs(world.x)>1.387)occ*=.67+.33*smoothstep(1.40,1.56,abs(world.x));
 if(world.y<-.854)occ*=.39+.40*light;
 if(surface==0&&part==0&&world.z>.043)occ*=.84;
 body*=occ;
 body+=pow(max(0.,dot(normalize(V+L),N)),80.)*.06*vec3(.92,.74,.45);
 vec3 raised=pow(max(body,vec3(0.)),vec3(.4545));
 raised=raised/(1.+max(raised-.68,0.)*.63);
 raised+=(hash(gl_FragCoord.xy)-.5)/255.;
 colour=vec4(raised,1.);
}`;
function paintMark(title){
 const t=document.createElement('canvas');t.width=1600;t.height=90;
 const ctx=t.getContext('2d',{alpha:true});ctx.fillStyle='#fff';ctx.textBaseline='middle';
 ctx.textAlign='center';ctx.font='500 43px "Avenir Next",Arial,sans-serif';
 let size=0;const letters=Array.from(title),kern=12;
 let widths=letters.map(c=>ctx.measureText(c).width);size=widths.reduce((x,y)=>x+y,0)+kern*(letters.length-1);
 let x=(t.width-size)*.5;
 for(let j=0;j<letters.length;j++){ctx.fillText(letters[j],x+widths[j]*.5,45);x+=kern+widths[j]}
 return t
}
window.TurnCinema=(canvas,book,redraw,broken)=>{
 const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:true,depth:true,stencil:false,powerPreference:'low-power',preserveDrawingBuffer:false});
 if(!gl)return;
 const C=gl;
 const shader=(type,s)=>{
  let f=C.createShader(type);C.shaderSource(f,s);C.compileShader(f);
  if(!C.getShaderParameter(f,C.COMPILE_STATUS))throw Error(C.getShaderInfoLog(f));
  return f
 };
 const program=C.createProgram();
 C.attachShader(program,shader(C.VERTEX_SHADER,vs));C.attachShader(program,shader(C.FRAGMENT_SHADER,fs));C.linkProgram(program);
 if(!C.getProgramParameter(program,C.LINK_STATUS))throw Error(C.getProgramInfoLog(program));
 C.useProgram(program);
 const loc=name=>C.getUniformLocation(program,name);
 const uniforms=Object.fromEntries(['frustum','mount','angle','dial','camera','position','past','future','etch'].map(n=>[n,loc(n)]));
 const shape=window.RotaryParts(),vao=C.createVertexArray();C.bindVertexArray(vao);
 function buffer(type,values){const q=C.createBuffer();C.bindBuffer(type,q);C.bufferData(type,values,C.STATIC_DRAW)}
 buffer(C.ARRAY_BUFFER,shape.vertices);buffer(C.ELEMENT_ARRAY_BUFFER,shape.indices);
 for(let [i,k,j]of [[0,3,0],[1,3,12],[2,2,24],[3,2,32]]){C.enableVertexAttribArray(i);C.vertexAttribPointer(i,k,C.FLOAT,false,40,j)}
 C.disable(C.CULL_FACE);C.enable(C.DEPTH_TEST);C.depthFunc(C.LEQUAL);C.disable(C.BLEND);
 const ext=C.getExtension('EXT_texture_filter_anisotropic');
 C.uniform1i(uniforms.past,0);C.uniform1i(uniforms.future,1);C.uniform1i(uniforms.etch,2);
 const pool=new Map();
 function tex(image){
   const t=C.createTexture();C.activeTexture(C.TEXTURE0);C.bindTexture(C.TEXTURE_2D,t);
   C.pixelStorei(C.UNPACK_FLIP_Y_WEBGL,false);C.pixelStorei(C.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
   C.texImage2D(C.TEXTURE_2D,0,C.RGBA,C.RGBA,C.UNSIGNED_BYTE,image);
   C.texParameteri(C.TEXTURE_2D,C.TEXTURE_MIN_FILTER,C.LINEAR_MIPMAP_LINEAR);C.texParameteri(C.TEXTURE_2D,C.TEXTURE_MAG_FILTER,C.LINEAR);
   C.texParameteri(C.TEXTURE_2D,C.TEXTURE_WRAP_S,C.CLAMP_TO_EDGE);C.texParameteri(C.TEXTURE_2D,C.TEXTURE_WRAP_T,C.CLAMP_TO_EDGE);
   if(ext)C.texParameterf(C.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(6,C.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
   C.generateMipmap(C.TEXTURE_2D);return t
 }
 const inscription=tex(paintMark('MAISON BISSEN     /     Nº 00'+(book.beats===32?'1':'2')+'     /     125 BPM'));
 C.activeTexture(C.TEXTURE2);C.bindTexture(C.TEXTURE_2D,inscription);
 function fetch(key,image){
  let t=pool.get(key);
  if(t){pool.delete(key);pool.set(key,t);return t}
  t=tex(image);pool.set(key,t);
  while(pool.size>6){const first=pool.keys().next().value;C.deleteTexture(pool.get(first));pool.delete(first)}
  return t
 }
 let visible=true;
 canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();visible=false;broken()});
 canvas.addEventListener('webglcontextrestored',redraw,{once:true});
 function size(){
  const w=Math.max(2,canvas.clientWidth),h=Math.max(2,canvas.clientHeight);
  const dpr=Math.min(2.6,Math.max(1.52,devicePixelRatio||1),Math.sqrt(3276800/(w*h)));
  const x=Math.round(w*dpr),y=Math.round(h*dpr);
  if(canvas.width!==x||canvas.height!==y){canvas.width=x;canvas.height=y;C.viewport(0,0,x,y)}
 }
 function draw(a,b,t,number,pose,light){
  if(!visible)return;
  size();
  const texA=fetch(a.id,a.im),texB=fetch(b.id,b.im);
  C.activeTexture(C.TEXTURE0);C.bindTexture(C.TEXTURE_2D,texA);
  C.activeTexture(C.TEXTURE1);C.bindTexture(C.TEXTURE_2D,texB);
  const {sin,cos}=Math;
  const {yaw:y,pitch:p,distance:D}=pose,co=cos(y),si=sin(y),v=cos(p),w=sin(p);
  C.uniformMatrix3fv(uniforms.camera,false,[co,-w*si,v*si,0,v,w,-si,-w*co,v*co]);
  C.uniform3f(uniforms.position,v*si*D,w*D,v*co*D);
  let aspect=canvas.width/canvas.height,range=Math.min(.906,.574*aspect)*pose.zoom;
  C.uniform3f(uniforms.frustum,range*D/aspect,range*D,D);
  C.uniform2f(uniforms.mount,pose.x,pose.y);
  C.uniform1f(uniforms.angle,t*Math.PI);
  C.uniform1f(uniforms.dial,Math.PI*2*number/6);
  C.clearColor(0,0,0,0);C.clear(C.COLOR_BUFFER_BIT|C.DEPTH_BUFFER_BIT);
  C.drawElements(C.TRIANGLES,shape.indices.length,C.UNSIGNED_INT,0);
  if(!canvas.dataset.checked){const error=C.getError();if(error!==C.NO_ERROR)throw Error('Display error '+error);canvas.dataset.checked=shape.indices.length/3}
 }
 return {draw,prepare:(a)=>{if(visible)fetch(a.id,a.im)}}
}
})();