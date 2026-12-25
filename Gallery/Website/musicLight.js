/* A miniature in a velvet photographic sweep. The same geometry is reused in the depth and colour passes. */
(()=>{
'use strict';
const shared=`#version 300 es
precision highp float;
precision highp int;
uniform vec3 focus,A,R,U,eye,key,kr,ku;
uniform float span,range,drawer,angle;
uniform vec2 viewport,shift,drum;
uniform vec4 channels[31];
uniform int pass;
uniform float shadeStep,quality;
const float PI=3.141592653589793;
const float near=.38,far=115.0;
vec3 shadePoint(vec3 p){
 vec3 v=p-vec3(0.,2.34,2.13);
 return vec3(dot(v,kr)*.102,dot(v,ku)*.102,-.075*dot(v,key));
}
float hash(vec2 p){
 vec3 c=fract(p.xyx*vec3(.1031,.1030,.0973));
 c+=dot(c,c.yxz+33.33);
 return fract((c.x+c.y)*c.z);
}
float noise2(vec2 pos){
 vec2 a=floor(pos),b=fract(pos);b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1.,0.)),b.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),b.x),b.y);
}
`;
const vMain=shared+`
layout(location=0) in vec3 position;
layout(location=1) in vec3 norm;
layout(location=2) in vec2 data;
layout(location=3) in float lane;
out vec3 P,N,raw,react;
flat out int mat;
flat out int group;
mat2 swivel(float a){
 float c=cos(a),s=sin(a);
 return mat2(c,s,-s,c);
}
void main(){
 mat=int(data.x+.5);group=int(data.y+.5);
 raw=position;vec3 p=position,n=norm;react=vec3(0.);
 if(group==2||group==3||group==7){
  vec2 root=drum+vec2(0.,group==7?1.05:0.);
  mat2 q=swivel(group==7?-2.*angle:angle);
  p.yz=q*(p.yz-root)+root;
  n.yz=q*n.yz;
 }
 if(group==3||group==4){
  vec4 note=channels[clamp(int(lane+.5),0,30)];
  react=note.yzw;
  if(group==4){
   float t=clamp((1.677-position.z)/(1.677-.094),0.,1.);
   p.y+=note.x*t*t*(3.-2.*t);
   n.z+=n.y*note.x*6.*t*(1.-t)/(1.677-.094);
  }
  if(group==3){
   float at=1.-smoothstep(.082,.304,length(p.yz-drum-vec2(.31,.78)));
   react.xy*=at;
  }
 }
 if(group!=0)p.z+=drawer*(group==5?.5:1.);
 P=p;N=n;
 if(pass==1)gl_Position=vec4(shadePoint(p),1.);
 else{
  vec3 delta=p-focus;
  float w=range-dot(delta,A);
  vec2 xy=vec2(dot(delta,R),dot(delta,U)*viewport.x/viewport.y);
  gl_Position=vec4(xy*2.*range/span+shift*w,(w*(far+near)-2.*far*near)/(far-near),w);
 }
}
`;
const fShadow=`#version 300 es
precision highp float;
void main(){}
`;
const fMain=shared+`
uniform highp sampler2DShadow plate;
in vec3 P,N,raw,react;
flat in int mat;
flat in int group;
out vec4 colour;
float shadow(vec3 position,vec3 n){
 float bias=(.00012+.00036*(1.-clamp(dot(n,key),0.,1.)));
 vec3 s=shadePoint(position+n*.0023)*.5+.5;
 if(any(greaterThan(abs(s-.5),vec3(.5))))return 1.;
 s.z-=bias;
 float light=0.;
 float phase=hash(gl_FragCoord.xy)*2.*PI;
 vec2 dir=vec2(cos(phase),sin(phase));
 for(int i=0;i<9;i++){
  float r=sqrt((float(i)+.4)/9.)*shadeStep*1.84;
  light+=texture(plate,s+vec3(r*dir,0.));
  dir=mat2(-.73737,.675491,-.675491,-.73737)*dir;
 }
 return light/9.;
}
float soft(vec3 v,vec3 light,float inner,float size,float rough){
 float x=dot(v,normalize(light));
 return smoothstep(1.-size*(1.+rough*2.),1.-inner+min(inner*.98,rough*.05),x);
}
vec3 environment(vec3 v,float r){
 float f=.5+.5*v.y;
 vec3 room=mix(vec3(.32,.147,.068),vec3(.044,.018,.021),smoothstep(.03,.46,f));
 room=mix(room,vec3(.503,.435,.346),smoothstep(.33,1.,f));
 room+=vec3(.41,.19,.09)*smoothstep(.35,1.,-v.x)*smoothstep(-.7,.1,v.y);
 vec3 rim=normalize(vec3(.57,.4,-.675));
 float rimLight=soft(v,rim,.03,.18,r);
 float width=abs(dot(v,normalize(cross(rim,vec3(0.,1.,0.)))));
 float strip=1.-smoothstep(.071+.06*r,.09+.49*r,width);
 float cut=1.-smoothstep(.68-.55*r,.8+min(.19,r),abs(dot(v,vec3(0.,1.,0.))));
 float left=soft(v,vec3(-1.,.55,.62),.1,.255,r);
 float hi=soft(v,vec3(-.2,.92,-.38),.052,.137,r);
 float top=1.-smoothstep(.18,.22+.54*r,abs(v.z+.352));
 float seam=smoothstep(.021,.043+.13*r,abs(v.x+.11));
 float silk=1.-smoothstep(.03,.055+.33*r,abs(v.x-.94));
 float edge=soft(v,vec3(-.64,.15,-.76),.008,.044,r);
 float foot=soft(v,vec3(.45,-.57,.60),.04,.24,r);
 return room+vec3(1.,.861,.635)*(2.68*left*cut+1.47*foot)
    +vec3(.774,.896,1.)*(hi*top*(1.79+1.76*seam)+silk*cut*1.73+edge*4.62)
    +vec3(1.,.78,.52)*(rimLight*(1.04+strip*4.75));
}
void material(int i,out vec3 c,out float m,out float r){
 m=.9;r=.284;
 if(i==0){c=vec3(.128,.011,.014);m=.055;r=.155;}
 if(i==1){c=vec3(.414,.196,.073);m=.19;r=.38;}
 if(i==2){c=vec3(.72,.413,.154);r=.28;}
 if(i==3){c=vec3(.98,.658,.245);r=.198;}
 if(i==4){c=vec3(.49,.491,.501);r=.328;}
 if(i==5){c=vec3(.053,.046,.039);r=.361;m=.56;}
 if(i==6){c=vec3(.022,.016,.009);r=.36;m=.2;}
 if(i==7){c=vec3(.795,.492,.201);m=.23;r=.353;}
 if(i==8){c=vec3(.012,.049,.048);m=.45;r=.274;}
 if(i==9){c=vec3(.026,.029,.028);m=.31;r=.287;}
 if(i==10){c=vec3(.95,.63,.355);m=.08;r=.437;}
 if(i==11){c=vec3(.92,.298,.118);m=.88;r=.275;}
 if(i==12){c=vec3(.685,.522,.339);m=.13;r=.445;}
 if(i==13){c=vec3(.238,.124,.038);r=.369;}
 if(i==14){c=vec3(.072,.115,.155);r=.233;}
 if(i==15){c=vec3(.018,.034,.052);m=.545;r=.135;}
}
vec3 brdf(vec3 L,vec3 n,vec3 V,vec3 albedo,float rough,float metal,vec3 f0){
 vec3 h=normalize(L+V);
 float k=pow(rough+1.,2.)*.125;
 float nh=clamp(dot(n,h),0.,1.);
 float nv=max(dot(n,V),.0001),nl=max(dot(n,L),.0001);
 float a=rough*rough;
 float f=nh*nh*(a*a-1.)+1.;
 float D=a*a/(PI*f*f);
 float G=1./(4.*mix(nv,1.,k)*mix(nl,1.,k));
 vec3 F=f0+(1.-f0)*pow(1.-max(0.,dot(V,h)),5.);
 return ((1.-metal)*albedo/PI*(1.-F)+D*G*F)*nl;
}
void main(){
 vec3 n=normalize(N),V=normalize(eye-P);
 if(dot(V,n)<0.)n=-n;
 vec3 c;float m,r;material(mat,c,m,r);
 float micro=hash(gl_FragCoord.xy)-.5;
 if(mat==1||mat==7||mat==0){
  vec2 h=vec2(raw.x+raw.z*.94,raw.y);
  if(mat==0||group!=0)h=h.yx;
  h.x+=.033*sin(h.y*1.3+h.x*.86)+.044*noise2(h*vec2(1.7,.8));
  float heart=noise2(h*vec2(8.,.61))-.5;
  float grain=noise2(h*vec2(142.,4.1))-.5;
  float fibre=sin(h.x*168.+heart*21.+h.y*.87);
  float q=.34*heart+.22*grain+.036*fibre;
  c*=1.+q;r+=q*.229;
 }else if(m>.69){
  vec2 h=group==2?vec2(raw.x,atan(raw.y-drum.x,raw.z-drum.y)):vec2(raw.x,raw.z+raw.y);
  float brush=noise2(h*vec2(206.,4.4))-.5;
  if(group==4)brush=noise2(h*vec2(162.,8.55))-.5;
  c*=1.+.117*brush+.045*micro;
  r=clamp(r+.071*brush+.026*micro,.09,.55);
 }
 vec3 mirror=reflect(-V,n);
 vec3 F=mix(vec3(.041),c,m);
 vec3 fresnel=mix(F,max(F,vec3(1.-r)),pow(1.-max(0.,dot(V,n)),5.));
 float vis=shadow(P,n);
 float cup=1.-smoothstep(-.04,.36,dot(n,V));
 float caseOpen=smoothstep(2.05,3.54,P.z);
 float hidden=group==0?1.:mix(.056,1.,caseOpen);
 if(group==0&&P.y<2.1&&abs(P.x)<5.983&&P.z<2.64)hidden*=.074+.225*smoothstep(.88,2.65,P.z);
 if(group==1&&abs(P.x)<5.7&&P.y<1.46)hidden*=.39+.61*smoothstep(.32,1.42,P.y);
 float sky=.26+.74*max(n.y*.52+.48,0.);
 vec3 room=environment(mirror,r);
 if(group==2||group==4||group==7){
  float lean=smoothstep(.08,.74,mirror.y);
  float card=1.-smoothstep(.043,.21,abs(mirror.z-.267*mirror.x+.38));
  float fall=1.-smoothstep(.215,.47,abs(mirror.z+.31*mirror.x+.571));
  float b=1.-smoothstep(.11,.29,abs(mirror.z-.225*mirror.x-.605));
  float inlay=.76-.64*card-.172*fall-.287*b;
  room*=max(.08,inlay)*(.47+.53*lean);
  if(group==4){
   room*=.63+.29*cos(raw.z*4.77-.2);
   room+=vec3(.152,.136,.11)*smoothstep(.24,1.,raw.z);
  }
  if(group==2)room*=.76+.18*sin(P.x*1.32);
 }
 vec3 col=(1.-m)*c*vec3(.46,.395,.313)*sky;
 col+=fresnel*room*(.82-.32*r)*(.49+.51*sky);
 col*=hidden*(1.-.116*cup);
 col+=brdf(key,n,V,c,r,m,F)*vec3(3.1,2.68,2.31)*vis*sqrt(hidden);
 col+=brdf(normalize(vec3(.6,.65,-.421)),n,V,c,max(.3,r),m,F)*vec3(1.21,.93,.697)*hidden;
 col+=vec3(.627,.402,.242)*pow(1.-max(0.,dot(n,V)),4.)*max(0.,-.59*n.z+.37*n.x)*hidden;
 if(mat==10)col+=vec3(.87,.41,.13);
 if(mat==15){
  float window=1.-smoothstep(.09,.23,abs(mirror.x*.845+.545*mirror.y-.256));
  vec3 desk=mix(vec3(.002,.011,.018),vec3(.119,.072,.036),smoothstep(.17,.61,-mirror.y));
  col=desk+vec3(.023,.037,.045)*window+col*vec3(.045,.078,.152);
  col+=vec3(.025,.013,.008)*smoothstep(3.,3.84,P.y);
 }
 if(group==3||group==4){
  vec3 color=mix(vec3(1.,.144,.021),vec3(1.,.722,.206),react.z);
  float voice=react.y;
  float accent=group==3?1.:mix(.067,.81,1.-smoothstep(.04,1.66,raw.z));
  if(mat==11||mat==3)accent+=1.13;
  col+=color*(1.72*react.x+.568*voice)*accent*hidden;
 }
 // Shoulder before the intermediate, leaving headroom for the contact pass.
 colour=vec4(sqrt(clamp(col/(col+vec3(1.)),0.,1.)),1.);
}
`;


const vFinal=`#version 300 es
precision highp float;
out vec2 uv;
void main(){
 uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 gl_Position=vec4(uv*2.-1.,0.,1.);
}
`;
const fFinal=shared+`
in vec2 uv;
uniform highp sampler2D skin,depth;
out vec4 colour;
float zAt(vec2 t){
 float z=texture(depth,t).r;
 return near*far/(far+z*(near-far));
}
vec3 silk(vec2 pos){
 vec2 n=(pos*2.-1.-shift);
 n.y*=viewport.y/viewport.x;
 float facing=dot(n*vec2(.71,1.),n*vec2(.71,1.));
 float glow=exp(-3.2*facing);
 vec3 c=mix(vec3(.0068,.0029,.0085),vec3(.09,.025,.028),glow);
 c+=vec3(.092,.044,.014)*exp(-4.11*dot(n-vec2(.38,.063),n-vec2(.38,.063)));
 vec3 ray=-A+(n.x*R+n.y*U)*(.5*span/range);
 if(ray.y<-.001){
  vec3 p=eye+(-.225-eye.y)/ray.y*ray;
  float under=max(abs(p.x)-5.49,abs(p.z)-1.96);
  float nearEdge=length(max(abs(p.xz)-vec2(5.36,1.78),0.));
  float tray=length(max(abs(p.xz-vec2(-.37,drawer-.213))-vec2(5.48,1.91),0.));
  float foot=length(abs(p.xz)-vec2(5.64,2.15));
  float v=.56*(1.-smoothstep(.0,2.61,nearEdge));
  float shadow=1.-v;
  shadow*=.254+.746*smoothstep(.03,1.58,nearEdge);
  shadow*=.62+.38*smoothstep(.08,1.04,tray);
  shadow*=.25+.75*smoothstep(.12,.79,foot);
  float reflected=smoothstep(0.,2.85,p.z-drawer)*exp(-.15*pow(abs(p.z-drawer-3.1),2.))*exp(-.024*p.x*p.x);
  c=(c+vec3(.052,.009,.006)*reflected)*shadow;
  c+=vec3(.023,.002,.001)*shadow*exp(-.45*abs(under-2.));
 }
 return c;
}
float occlusion(vec2 st,float z){
 float d=span*z/(viewport.x*range),angle=hash(gl_FragCoord.xy)*PI*2.;
 vec2 slope=vec2(dFdx(z),dFdy(z));
 if(length(slope)>d*3.)slope=vec2(0.);
 vec2 r=vec2(cos(angle),sin(angle));
 float sum=0.;
 for(int i=0;i<13;i++){
  float t=(float(i)+1.08)/13.08;
  float rad=min(.434/d,55.)*t*t+1.;
  vec2 step0=r*rad;
  float reach=d*rad,z0=zAt(st+step0/viewport)-z;
  float h0=dot(step0,slope)-z0-.00044;
  float q=sqrt(reach*reach+z0*z0);
  sum+=clamp((h0-.021*q)/q,0.,1.)*(1.-smoothstep(.0,.53,q));
  r=mat2(-.73737,.675491,-.675491,-.73737)*r;
 }
 return max(.21,1.-sum*.119);
}
vec3 curve(vec3 x){
 // Neutral photographic curve with a restrained shoulder.
 x=max(x,.0);
 vec3 q=x*(2.18*x+.113)/(x*(2.04*x+.576)+.17);
 return pow(max(vec3(.0),q),vec3(.465));
}
void main(){
 float z=zAt(uv);
 float ao=occlusion(uv,z);
 vec3 sheet=silk(uv),v=sheet;
 if(z<113.){
  vec3 p=texture(skin,uv).rgb;p*=p;
  v=p/max(1.-p,vec3(.015))*ao*ao;
 }
 float vig=dot(uv-.5,uv-.5);
 vec3 c=curve(v*(1.025-.44*vig));
 float g=hash(gl_FragCoord.xy*vec2(4.,1.))-.5;
 c+=.011*g;
 colour=vec4(c,1.);
}
`;
const clamp=(t,a=0,b=1)=>Math.max(a,Math.min(t,b));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>a.map(v=>v/Math.hypot(...a));
const up=[0,1,0];
function optics(t,width,height,yaw=0,rise=0,zoom=1,phone=false){
 const q=window.BissenMovement.course(t);
 const az=q[2]+yaw,el=clamp(q[3]+rise,.165,1.553);
 const A=[Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)];
 const R=unit(cross(up,A)),U=cross(A,R);
 const aspect=width/height;
 const last=clamp((t-.49)/.124),end=clamp((t-.84)/.09);
 const full=last*(1-end);
 const wider=phone?1:Math.max(1,aspect/1.84);
 const smooth=n=>{n=clamp(n);return n*n*(3-2*n)};
 const widePose=smooth((t-.05)/.288)*(1-smooth((t-.39)/.194));
 const margin=(1-smooth((t-.34)/.19))*(.044+smooth((t-.03)/.156)*.106);
 const span=q[7]*wider*(phone?.992-.227*full+.066*widePose:1.17-.17*last+.076*end+.133*widePose+margin)/zoom;
 const range=span*(1.6497-.415*full);
 const focus=q.slice(4,7);
 const eye=focus.map((v,i)=>v+A[i]*range);
 const shift=[phone?0:(q[8]-.5)*2+.041*(1-last)+.026*widePose,phone?-.029+.04*last:.028+.057*last-.065*end];
 const key=unit([-.42,.79,.445]),kr=unit(cross(up,key)),ku=cross(key,kr);
 return {focus,A,R,U,eye,key,kr,ku,span,range,shift,drawer:q[1],az,el}
}
function bench(canvas,data,blob,options={}){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:!!options.capture,depth:true,powerPreference:'high-performance'});
 if(!gl)return null;
 function compile(v,f){
  const prog=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
   const shader=gl.createShader(type);
   gl.shaderSource(shader,src);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(prog,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
  const map=[];
  for(let i=0;i<gl.getProgramParameter(prog,gl.ACTIVE_UNIFORMS);i++){
   const ref=gl.getActiveUniform(prog,i),loc=gl.getUniformLocation(prog,ref.name);
   const name=ref.name.split('[')[0];
   let send;
   switch(ref.type){
    case gl.FLOAT_VEC4:send=v=>gl.uniform4fv(loc,v);break;
    case gl.FLOAT_VEC3:send=v=>gl.uniform3fv(loc,v);break;
    case gl.FLOAT_VEC2:send=v=>gl.uniform2fv(loc,v);break;
    case gl.FLOAT:send=v=>gl.uniform1f(loc,v);break;
    default:send=v=>gl.uniform1i(loc,v)
   }
   map.push([name,send]);
  }
  return vars=>{gl.useProgram(prog);for(const [k,fn]of map)fn(vars[k])}
 }
 const bright=compile(vMain,fMain),shadow=compile(vMain,fShadow),tone=compile(vFinal,fFinal);
 const geo=gl.createVertexArray();gl.bindVertexArray(geo);
 const length=data.vertices*24;
 if(length+data.triangles*12!==blob.byteLength)throw Error('Incorrect score geometry');
 const verts=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,verts);
 gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(blob,0,length),gl.STATIC_DRAW);
 const indices=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(blob,length),gl.STATIC_DRAW);
 for(const [i,n,type,norm,offset]of [[0,3,gl.FLOAT,false,0],[1,3,gl.SHORT,true,12],[2,2,gl.UNSIGNED_BYTE,false,18],[3,1,gl.SHORT,false,20]]){
  gl.enableVertexAttribArray(i);
  gl.vertexAttribPointer(i,n,type,norm,24,offset)
 }
 const fill=gl.createVertexArray();gl.bindVertexArray(fill);
 const attach=(slot,img)=>{gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(gl.TEXTURE_2D,img)};
 function target(w,h,light){
  const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);
  const texture=(format,slot,type=gl.NEAREST)=>{
   const tex=gl.createTexture();attach(3,tex);
   gl.texStorage2D(gl.TEXTURE_2D,1,format,w,h);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,type);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,type);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,slot,gl.TEXTURE_2D,tex,0);
   return tex;
  };
  let rgb=null;
  if(!light)rgb=texture(gl.RGBA8,gl.COLOR_ATTACHMENT0,gl.LINEAR);
  const z=texture(gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT,light?gl.LINEAR:gl.NEAREST);
  if(light){
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
   gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)
  }
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Music box frame unavailable');
  attach(3,null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  return {rgb,z,open(){gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.viewport(0,0,w,h)},
   free(){gl.deleteFramebuffer(f);if(rgb)gl.deleteTexture(rgb);gl.deleteTexture(z)}};
 }
 const shadowSide=options.size||(window.innerWidth<650?1424:2048);
 const lamp=target(shadowSide,shadowSide,true);
 const timing=window.BissenMovement.mechanism(data);
 let buffer,last,previous=null;
 function resize(w,h){
  if(buffer&&canvas.width===w&&canvas.height===h)return;
  if(buffer)buffer.free();canvas.width=w;canvas.height=h;
  buffer=target(w,h,false);
 }
 function shoot(params){
  const {t,time=0,yaw=0,rise=0,zoom=1,phone=false,width,height}=params;
  resize(width,height);
  const frame=timing.at(time),set=optics(t,width,height,yaw,rise,zoom,phone);
  const {channels,rev,sample,count,chosen,active}=frame;
  const u={...set,drawer:set.drawer*data.travel,angle:rev,viewport:[width,height],drum:data.axis,
    shadeStep:1/shadowSide,channels,pass:1,plate:0,depth:2,skin:1,quality:1};
  gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
  gl.bindVertexArray(geo);
  if(!previous||previous[0]!==u.drawer||previous[1]!==sample){
   attach(0,null);lamp.open();shadow(u);
   gl.clear(gl.DEPTH_BUFFER_BIT);gl.drawElements(gl.TRIANGLES,data.triangles*3,gl.UNSIGNED_INT,0);
   previous=[u.drawer,sample]
  }
  u.pass=0;
  attach(1,null);attach(2,null);buffer.open();attach(0,lamp.z);bright(u);
  gl.clearColor(0,0,0,1);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
  gl.drawElements(gl.TRIANGLES,data.triangles*3,gl.UNSIGNED_INT,0);
  gl.bindVertexArray(fill);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);
  gl.viewport(0,0,width,height);attach(1,buffer.rgb);attach(2,buffer.z);
  tone(u);gl.drawArrays(gl.TRIANGLES,0,3);
  last={...set,t,rev,count,sample,chosen,active,width,height,span:set.span,body:data.miniature.meshes,faces:data.triangles};
  return last
 }
 return {shoot,gl,get state(){return last}}
}
let resolve,reject,pending;
window.bissenChime=async(data,b64)=>{
 try{
  const b=atob(b64),bytes=new Uint8Array(b.length);
  for(let i=0;i<b.length;i++)bytes[i]=b.charCodeAt(i);
  const blob=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  resolve({data,blob})
 }catch(e){reject(e)}
};
function load(src='./Gallery/Website/media/instrument.js'){
 if(pending)return pending;
 pending=new Promise((yes,no)=>{
  resolve=yes;reject=no;
  const script=document.createElement('script');
  script.src=src;script.async=true;script.onerror=()=>no(Error('Music box geometry unavailable'));
  document.head.append(script)
 });
 return pending
}
window.BissenMusical={load,bench,optics}
})();

