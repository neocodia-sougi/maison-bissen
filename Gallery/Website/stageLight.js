/* Passing through  /  light and movement studies on the house camera negatives */
(()=>{
'use strict';
const base=`#version 300 es
precision highp float;
precision highp int;
uniform int mode;
uniform vec3 focus,A,R,U,lum,lr,lu,eye;
uniform float span,range,sourceScale,clockFrame;
uniform vec2 pixels,scale,centre;
vec4 shadePosition(vec3 p){
 vec3 v=(p-focus)/sourceScale;
 return vec4(vec3(dot(v,lr),dot(v,lu),-.723*dot(v,lum)),1.);
}
float hash(vec2 p){
 vec3 s=fract(p.xyx*vec3(.1031,.103,.0973));
 s+=dot(s,s.yxz+33.33);return fract((s.x+s.y)*s.z);
}
float grain(vec3 p){
 vec3 i=floor(p),u=fract(p);u*=u*(3.-2.*u);
 vec2 f=i.xy+i.z*vec2(71.,57.);
 vec2 d=f+vec2(71.,57.);
 return mix(mix(mix(hash(f),hash(f+vec2(1.,0.)),u.x),mix(hash(f+vec2(0.,1.)),hash(f+1.),u.x),u.y),
 mix(mix(hash(d),hash(d+vec2(1.,0.)),u.x),mix(hash(d+vec2(0.,1.)),hash(d+1.),u.x),u.y),u.z);
}
`;
const vMain=base+`
layout(location=0) in vec3 position;
layout(location=1) in vec4 normal;
layout(location=2) in vec2 spec;
layout(location=3) in vec4 dye;
uniform mat4 place,hip,knee;
uniform int skin,pass;
out vec3 P,N,local,ink;
out vec2 surface;
void main(){
 vec3 p=position,n=normal.xyz;
 if(skin==1){
  float d=p.x-.441,t=smoothstep(-.043,.043,d);
  vec3 x=normalize(mix(hip[0].xyz,knee[0].xyz,t));
  vec3 side=normalize(mix(hip[2].xyz,knee[2].xyz,t));
  vec3 y=normalize(cross(side,x)),z=cross(x,y);
  vec3 root=knee[3].xyz+hip[0].xyz*min(d,.0)+knee[0].xyz*max(d,.0);
  p=root+y*p.y+z*p.z;
  n=mat3(x,y,z)*n;
 }
 if(skin==2){
  // The upper and outer wing share sixteen exact seam vertices at Z = 88 mm.
  // Feather the two rotations over that seam for the magnified studio view.
  float w=smoothstep(.071,.105,p.z);
  P=mix((hip*vec4(p,1.)).xyz,(knee*vec4(p,1.)).xyz,w);
  N=normalize(mix(mat3(hip)*n,mat3(knee)*n,w));
 }else{
  P=(place*vec4(p,1.)).xyz;
  N=mat3(place)*n;
 }
 local=position;ink=dye.rgb;surface=spec;
 if(pass==1){gl_Position=shadePosition(P);return;}
 vec3 v=P-focus;
 float z=1.+dot(v,A)/range;
 gl_Position=vec4(centre*z+scale*vec2(dot(v,R),dot(v,U))/span,.97*z-.52,z);
}`;
const fLight=base+`
in vec3 P,N,local,ink;
in vec2 surface;
uniform int ground,pass,skin;
uniform highp sampler2D occluders;
uniform vec3 groundTone;
uniform float bounds;
layout(location=0) out vec4 paint;
layout(location=1) out vec4 vector;
const float pi=3.1415926536;
float visibility(vec3 p,vec3 n,float cosine){
 vec3 s=shadePosition(p+n*.00086*sourceScale).xyz*.5+.5;
 if(any(greaterThan(abs(s.xy-.5),vec2(.495))))return 1.;
 float bias=.00026+.00057*(1.-cosine);
 vec2 q=vec2(1.,0.);
 const mat2 rotor=mat2(-.73737,.67549,-.67549,-.73737);
 float occ=0.,block=0.;
 for(int i=0;i<6;i++){
  float b=s.z-texture(occluders,s.xy+q*.0041).r;
  if(b>bias){occ+=1.;block+=max(.0,b-.001);}
  q=rotor*q;
 }
 float r=clamp(.00088+.102*block/max(1.,occ),.00088,.017);
 float v=0.;
 float angle=hash(floor(gl_FragCoord.xy))*(2.*pi);
 q=vec2(cos(angle),sin(angle));
 for(int i=0;i<13;i++){
  float l=sqrt((float(i)+.5)/13.);
  float b=s.z-texture(occluders,s.xy+r*l*q).r;
  v+=smoothstep(bias+l*r*.84,bias*2.+l*r*1.25,b);
  q=rotor*q;
 }
 return 1.-v/13.;
}
vec3 sky(vec3 d,float r){
 float top=smoothstep(-.055-r*.26,.16+r*.42,d.y);
 vec3 h=mix(vec3(.172,.127,.106),vec3(.79,.852,.895),top);
 h=mix(h,vec3(.37,.546,.68),max(0.,d.y));
 float a=dot(d,normalize(.81*R-.43*A+vec3(.0,.56,.0)));
 float key=pow(max(0.,a),14./(.21+r*r));
 float card=1.-smoothstep(.15,.16+r*.38,abs(dot(d,normalize(-A-.46*R))-.72));
 float box=1.-smoothstep(.04,.05+r*.42,abs(d.y-.418));
 float row=smoothstep(.35,.8,dot(d,normalize(-A+.61*R)));
 float bounce=1.-smoothstep(.1,.135+r*.7,abs(d.y+.19));
 vec3 strips=vec3(3.2,2.73,2.2)*card*box+vec3(1.7,1.98,2.3)*key+
 vec3(.43,.39,.33)*bounce*row;
 return h+strips*(1.-r);
}
vec3 mapLight(vec3 x){
 return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);
}
void main(){
 if(pass==1){paint=vec4(0.);vector=vec4(0.);return;}
 vec3 v=normalize(eye-P),n=normalize(N);
 float fade=1.;
 if(ground>0){
  if(dot(n,v)<0.)n=-n;
  vec3 rel=(P-focus)/sourceScale;
  float radius=length(rel.xz);
  float nearEdge=mode==3?.638:mode==1?.658:.694;
  fade=(1.-smoothstep(nearEdge,bounds,radius))*(1.-smoothstep(.86,1.,abs(rel.y)));
  if(mode==3){
   vec2 st=gl_FragCoord.xy/pixels;
   bool tall=pixels.x<1.064*pixels.y;
   float bed=smoothstep(tall?.224:.154,tall?.302:.296,st.y)*(1.-smoothstep(.73,.86,st.y));
   if(!tall)bed*=smoothstep(.226,.381,st.x);
   fade*=bed;
  }
  if(fade<.003)discard;
 }else if(dot(n,v)<-.028)n=-n;
 vec3 colour=ink*ink;
 float rough=clamp(surface.x,.062,.97),metal=clamp(surface.y,0.,1.);
 float coat=0.,glow=0.;
 bool glass=surface.y<0.;
 vec3 hv=normalize(v+lum),d=reflect(-v,n);
 float nl=max(0.,dot(n,lum)),nv=max(.012,dot(n,v)),nh=clamp(dot(n,hv),.0001,1.),vh=max(.0,dot(v,hv));
 float side=max(.0,dot(n,normalize(vec3(.06,.32,-.88))));
 float sh=visibility(P,n,nl);
 if(surface.y>8.){
  rough=.208;metal=.59;colour=vec3(.049,.141,.129);coat=.112;
 }else if(glass){
  colour=vec3(.01,.023,.032);rough=.103;metal=.06;coat=.061;
 }else if(surface.y>1.){
  glow=surface.y>1.6?1.:.36;metal=.34;rough=.154;
 }else if(mode==3&&ground==0){
  vec3 p=local*vec3(1.,.207,1.);
  float f=grain(p*9.+5.7)+grain(local*24.1)*.43;
  colour*=.75+.282*f;
  if(colour.r>.19&&colour.g<.13){coat=.038;rough*=.73;}
 }else if(mode==0){
  colour*=.86+.25*grain(local*153.);
  rough=.53;
  if(skin==2){
   float q=local.z-.088;
   float t=local.z+local.x*(.318+smoothstep(-.037,.048,q)*.606);
   float thread=t*90.+.42*grain(local*31.);
   float v=abs(fract(thread)-.5)*2.;
   float shaft=(1.-smoothstep(.07,.1+fwidth(thread),v))*(1.-smoothstep(.056,.076,local.x));
   float teeth=.5+.5*cos((local.x+local.z*.149-v*.003)*2781.);
   float barbs=mix(teeth,.5,smoothstep(.03,.31,fwidth(local.x*442.6)));
   float split=smoothstep(.78,.97,v)*(1.-smoothstep(.035,.067,local.x));
   colour*=mix(vec3(.64,.769,.874),vec3(1.,1.095,1.235),clamp(.19+.293*barbs+.406*shaft+.156*v-.34*split,0.,1.));
   colour+=vec3(.001,.008,.015)*shaft;
   rough=.51+.034*split-.028*barbs;
  }
 }
 if(ground>0){
  float val=grain(P*23.4)*.3+grain(P*5.)*.32+grain(P*85.)*.38;
  if(ground==1){colour=groundTone*(.66+.565*val);metal=.01;}
  else if(ground==2)colour*=.47+val;
  else if(ground==3)colour*=.78+.37*val;
  rough=clamp(rough*(.88+.23*val),.1,.98);
 }
 vec3 spec0=mix(vec3(.036),colour,metal);
 vec3 F=mix(spec0,vec3(1.),pow(1.-vh,5.));
 float b=rough*rough,a=b*b,bb=nh*nh*(a-1.)+1.;
 float D=a/(pi*bb*bb+.0000001);
 float k=(rough+1.)*(rough+1.)*.125;
 float G=nv/(nv*(1.-k)+k)*nl/(nl*(1.-k)+k);
 vec3 lamp=vec3(1.13,.983,.791)*(mode==0?1.09:1.);
 vec3 skyFill=mix(vec3(.201,.145,.115),vec3(.295,.342,.389),n.y*.5+.5);
 vec3 lit=colour*(1.-metal*.65)*(skyFill+lamp*nl*sh+.105*side);
 lit+=lamp*min(8.,D*G/(4.*nv+.0001))*F*sh;
 vec3 Fr=mix(spec0,vec3(1.),pow(1.-nv,5.));
 lit+=sky(d,rough)*(Fr+coat)*(.98-.86*rough)*(.59+.41*sh);
 float rim=pow(1.-nv,2.94)*(.375+.625*max(.0,dot(n,R)));
 lit+=vec3(.64,.735,.851)*rim*(mode==0?.33:.079)+colour*glow;
 if(glass)lit=mix(lit,vec3(.044,.075,.09),.126);
 vec3 srgb=pow(mapLight(lit*1.07),vec3(.4545));
 if(ground==1)srgb=vec3(sh,grain(P*52.)*.43+grain(P*9.)*.34+grain(P*125.)*.23,smoothstep(.46,.79,nl));
 paint=vec4(srgb,fade);
 vector=vec4(vec3(dot(n,R),dot(n,U),-dot(n,A))*.5+.5,ground==0?.2:ground==1?.485:.8);
}`;
const vQuad=`#version 300 es
precision highp float;
out vec2 uv;
void main(){
 uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
 gl_Position=vec4(uv*2.-1.,0.,1.);
}`;

const fDevelop=base+`
in vec2 uv;
uniform highp sampler2D image,atlas,zmap;
uniform vec3 corner,halo;
uniform float time;
uniform int sky;
out vec4 outPixel;
float depth(vec2 p){
 return .26/max(.0001,.985-texture(zmap,p).r);
}
vec3 xyz(vec2 s,float w){
 return vec3((s*2.-1.-centre)*w/scale,(1.-w)*range/span);
}
float shade(vec2 s,float w,vec3 n,bool isFloor){
 if(w>66.)return 1.;
 vec3 point=xyz(s,w);
 float a=hash(floor(gl_FragCoord.xy*.5))*6.283185;
 float radius=.087;
 vec2 v=vec2(cos(a),sin(a))*scale*.5*radius/max(.3,w);
 float value=0.,weight=0.;
 for(int i=0;i<16;i++){
  float t=(float(i)+1.)/16.;
  vec2 q=s+t*v;
  float wd=depth(q);
  vec3 ray=xyz(q,wd)-point;
  float d=length(ray),contrast=(dot(n,ray)-.00044)/max(.000001,d);
  float mask=max(0.,1.-d/radius);
  value+=max(.0,contrast-.047)*mask;
  weight+=mask;
  v=mat2(-.73737,.67549,-.67549,-.73737)*v;
 }
 float occ=min(.49,value/(9.+.12*weight));
 return 1.-occ*(isFloor?1.06:.93);
}
vec3 horizon(vec2 st){
 vec2 x=st-(.5+centre*.5);
 x.x*=pixels.x/pixels.y;
 float bleach=exp(-dot(x,x)*1.61);
 float wash=exp(-dot(x*vec2(.729,1.032),x*vec2(.729,1.032))*2.1);
 vec3 background=mix(corner,halo,clamp(bleach*.683+.066*st.y+.233*wash,0.,1.));
 if(sky==1){
  vec3 v=vec3((st.x-.5)*pixels.x/pixels.y,st.y,.21);
  v.x+=time*.04;
  float q=.523*grain(v*vec3(2.,5.,1.))+.246*grain(v*vec3(4.,12.,1.))+.132*grain(v*vec3(7.,23.,1.))+.099*grain(v*vec3(16.,40.,1.));
  float cloud=smoothstep(.35,.76,q)*(1.-smoothstep(.16,.88,st.y));
  background=mix(background,vec3(1.,.945,.849),.224*cloud);
 }
 if(sky==0){
  // The travelling figures stand on the same continuous sweep as the photographic ground.
  float z=1.-st.y;
  float pool=exp(-dot(vec2(x.x-.096,x.y+.246)*vec2(1.43,3.8),vec2(x.x-.096,x.y+.246)*vec2(1.43,3.8)));
  background=background*(1.-.139*smoothstep(.437,.967,z))+mix(halo,vec3(.962,.92,.755),.53)*(.071*pool);
 }
 float vignette=dot(st-.5,st-.5);
 return background*(1.-.103*vignette);
}
void main(){
 vec3 paper=horizon(uv);
 vec4 colour=texture(image,uv);
 if(colour.a>.001){
  float w=depth(uv);
  vec4 prop=texture(atlas,uv);
  vec3 n=normalize(prop.rgb*2.-1.);
  float ao=shade(uv,w,n,prop.a>.34);
  vec3 scene=colour.rgb*ao;
  if(prop.a>.34&&prop.a<.62){
   float sh=colour.r;
   float freckle=colour.g;
   float factor=.359+.641*sh;
   scene=paper*(.973+freckle*.054)*factor*ao*ao;
  }
  if(prop.a>.34)scene=mix(scene,paper,pow(1.-colour.a,.75)*.37);
  paper=mix(paper,scene,colour.a);
 }
 float noise=(hash(gl_FragCoord.xy)-.5)*.021;
 outPixel=vec4(paper+noise,1.);
}`;
const vTail=base+`
layout(location=0) in vec4 points;
layout(location=1) in vec3 energy;
out vec3 pulse;
void main(){
 pulse=energy;gl_Position=points;
}`;
const fTail=base+`
in vec3 pulse;
uniform vec3 glow;
uniform float burn;
uniform highp sampler2D zmap;
out vec4 outPixel;
void main(){
 ivec2 uv=ivec2(gl_FragCoord.xy);
 float surface=texelFetch(zmap,uv,0).r;
 if(gl_FragCoord.z>surface+.00032)discard;
 float d=abs(pulse.y);
 float core=1.-smoothstep(max(.0,burn*.47-.36),.49+burn*.56,d);
 float spill=.315*exp(-d*d/(5.*burn*burn+.004));
 float tone=clamp(pulse.x*((.906*core+spill)*(.91+.09*cos(pulse.z*1.52))),.0,.94);
 vec2 st=gl_FragCoord.xy/vec2(textureSize(zmap,0));
 bool tall=textureSize(zmap,0).x*1000<1064*textureSize(zmap,0).y;
 tone*=smoothstep(tall?.228:.155,tall?.323:.263,st.y)*(1.-smoothstep(tall?.651:.796,tall?.727:.916,st.y));
 if(!tall)tone*=smoothstep(.231,.413,st.x);
 vec3 light=mix(glow,vec3(1.,.971,.851),.22*core);
 outPixel=vec4(light,tone);
}`;
const identity=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
function build(canvas,settings={}){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:!!settings.capture,depth:true,powerPreference:'high-performance'});
 if(!gl)return null;
 const {body,studio,calc}=window.BissenCompany;
 const {clamp,sum,scale,unit,point,cross,diff}=calc,lib=new Map();
 function program(v,f){
  const prog=gl.createProgram();
  for(const [kind,text] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
   const shader=gl.createShader(kind);gl.shaderSource(shader,text);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(prog,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
  const uniforms={};
  for(let i=0;i<gl.getProgramParameter(prog,gl.ACTIVE_UNIFORMS);i++){
   const h=gl.getActiveUniform(prog,i),loc=gl.getUniformLocation(prog,h.name);
   uniforms[h.name]=value=>{
    switch(h.type){
     case gl.FLOAT_MAT4:gl.uniformMatrix4fv(loc,false,value);break;
     case gl.FLOAT_VEC3:gl.uniform3fv(loc,value);break;
     case gl.FLOAT_VEC2:gl.uniform2fv(loc,value);break;
     case gl.FLOAT:gl.uniform1f(loc,value);break;
     case gl.SAMPLER_2D:
     case gl.INT:gl.uniform1i(loc,value);break;
     default:throw Error('Uniform '+h.name)
    }
   }
  }
  function bind(key){gl.useProgram(prog);for(const n in key)uniforms[n]?.(key[n])}
  return {prog,bind,set:uniforms}
 }
 const surface=program(vMain,fLight),finish=program(vQuad,fDevelop),ink=program(vTail,fTail);
 const pen=window.BissenWake.light(gl,ink);
 function layer(model){
  if(lib.has(model.id))return lib.get(model.id);
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  const data=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,data);gl.bufferData(gl.ARRAY_BUFFER,model.vertices,gl.STATIC_DRAW);
  for(const [i,n,type,norm,offset] of [[0,3,gl.FLOAT,false,0],[1,4,gl.SHORT,true,12],[2,2,gl.FLOAT,false,20],[3,4,gl.UNSIGNED_BYTE,true,28]]){
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,type,norm,32,offset)
  }
  const ix=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ix);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,model.index,gl.STATIC_DRAW);
  gl.bindVertexArray(null);const dataSet={vao,ix,data};lib.set(model.id,dataSet);return dataSet
 }
 function texture(w,h,depth=false){
  const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);
  const param=(n,p)=>gl.texParameteri(gl.TEXTURE_2D,n,p);
  param(gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);param(gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  param(gl.TEXTURE_MIN_FILTER,gl.NEAREST);param(gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D,0,depth?gl.DEPTH_COMPONENT24:gl.RGBA8,w,h,0,depth?gl.DEPTH_COMPONENT:gl.RGBA,depth?gl.UNSIGNED_INT:gl.UNSIGNED_BYTE,null);
  gl.bindTexture(gl.TEXTURE_2D,null);return t
 }
 function framebuffer(w,h,depth=false){
  const fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
  const mask=texture(w,h,true);
  const add=(name,t)=>gl.framebufferTexture2D(gl.FRAMEBUFFER,name,gl.TEXTURE_2D,t,0);
  add(gl.DEPTH_ATTACHMENT,mask);
  const img=[];
  if(depth){gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}
  else{
   for(let j=0;j<2;j++){img.push(texture(w,h));add(gl.COLOR_ATTACHMENT0+j,img[j])}
   gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);
  }
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Stage buffer');
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  return {fbo,img,mask,clear(){gl.deleteFramebuffer(fbo);gl.deleteTexture(mask);for(const t of img)gl.deleteTexture(t)}}
 }

 const dim=settings.shadow||1536;
 const shade=framebuffer(dim,dim,true);
 let frame=null,last=null;
 function bind(i,t){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)}
 function clear(w,h,target){
  gl.bindFramebuffer(gl.FRAMEBUFFER,target);
  gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT)
 }
 function render(model,platform,params={}){
  const k=model.id;
  const mode=['01','02','04','11'].indexOf(k);
  if(gl.isContextLost())return;
  const {w,h}=params;
  if(w<1||h<1)return;
  if(w!==canvas.width||h!==canvas.height||!frame){
   canvas.width=w;canvas.height=h;
   if(frame)frame.clear();
   frame=framebuffer(w,h)
  }
  const time=clamp(params.frame,0,model.frames-1),result=body(model,time);
  const c=studio(result,params);
  const base=layer(model),table=platform&&layer(platform);
  const lamp=params.lamp||[.48,.78,.31];
  const direct=unit(sum(sum(scale(c.right,lamp[0]),scale(c.above,lamp[1])),scale(c.view,-lamp[2])));
  const lum=unit([direct[0],Math.max(.43,direct[1]),direct[2]]);
  const lr=unit(cross(lum,[0,1,0])),lu=cross(lr,lum);
  const area=params.area||Math.min(w,h*1.35);
  const centre=params.centre||[.5,.5];
  const frameSet={
    focus:c.aim,A:c.view,R:c.right,U:c.above,eye:c.eye,span:c.width,range:c.range,
    lum,lr,lu,sourceScale:params.sourceScale||c.unit*.858,clockFrame:time,
    pixels:[w,h],scale:[2*area/w,2*area/h],centre:[2*centre[0]-1,1-2*centre[1]],mode
  };
  const draws=([i,n])=>gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_INT,4*i);
  const set=surface.set;
  const shown=mode===0&&!params.both?result.members.slice(0,5):result.members;
  function geometry(depth){
   surface.bind({...frameSet,occluders:0,pass:depth?1:0,groundTone:params.road||[.255,.268,.252],bounds:params.bounds||1.02});
   gl.bindVertexArray(base.vao);set.ground(0);
   for(const part of shown){
    const piece=model.models[part.mesh];
    const joined=part.mesh==='upperWing'||part.mesh==='outerWing';
    set.skin(joined?2:part.leg?1:0);set.place(part.placement);
    if(joined){
     const root=part.key.slice(0,part.key.lastIndexOf(' '));
     set.hip(result.members.find(o=>o.key===root+' humerus').placement);set.knee(result.members.find(o=>o.key===root+' hand').placement)
    }
    if(part.leg){set.hip(part.limbs[0]);set.knee(part.limbs[1])}
    draws(piece.solid);
    if(piece.trans)draws(piece.trans)
   }
   if(mode!==0&&platform){
    gl.bindVertexArray(table.vao);set.skin(0);set.place(identity);
    for(const lane of platform.items){
     if(lane.rail!==(mode===3))continue;
     if(!params.street&&mode<3&&lane.key!=='asphalt')continue;
     set.ground(lane.key==='asphalt'?1:lane.key==='ballast'?2:3);
     draws(lane.index)
    }
   }
   gl.bindVertexArray(null)
  }
  gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
  gl.depthFunc(gl.LESS);
  for(let i=0;i<3;i++)bind(i,null);
  clear(dim,dim,shade.fbo);geometry(true);
  clear(w,h,frame.fbo);bind(0,shade.mask);geometry(false);
  gl.disable(gl.DEPTH_TEST);
  clear(w,h,null);
  bind(0,frame.img[0]);bind(1,frame.img[1]);bind(2,frame.mask);
  finish.bind({...frameSet,image:0,atlas:1,zmap:2,
    corner:params.corner||[.16,.205,.211],halo:params.halo||[.37,.42,.394],
    sky:mode===0?1:0,time:time/25});
  gl.drawArrays(gl.TRIANGLES,0,3);
  const lines=pen.draw(model,result,c,frameSet,{...params,area});
  last={lines,frame:time,index:k,faces:model.triangles,drawn:shown.length,camera:frameSet,reference:result.lens};
  return last
 }
 return {render,code:()=>gl.getError(),report:()=>last,free(){
  for(const record of lib.values()){
   gl.deleteVertexArray(record.vao);gl.deleteBuffer(record.data);gl.deleteBuffer(record.ix)
  }
  for(const z of [surface,finish,ink])gl.deleteProgram(z.prog);
  pen.free();frame?.clear();shade.clear()
 }}
}
window.BissenSpot=build;
})();
