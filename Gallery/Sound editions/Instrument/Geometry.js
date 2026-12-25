/* A window in 35 pieces. Geometry stays in the source coordinate system.
   Each part has one translation. A second, measured perspective matches the evening photograph. */
(()=>{
'use strict';
const add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,m)=>a.map(v=>v*m),sub=(a,b)=>add(a,mul(b,-1));
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),unit=a=>mul(a,1/Math.hypot(...a));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const clamp=(t,a=0,b=1)=>Math.min(b,Math.max(a,t)),lerp=(a,b,t)=>a+(b-a)*t;
const blend=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
function curve(t,a=0,b=1){const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
const key=(p,v)=>{const a=Math.floor(p);return lerp(v[a],v[Math.min(v.length-1,a+1)],curve(p-a))};
const source=window.BissenGlass;
const origin=source.origin;
const light=unit([.43,.79,-.56]),lx=unit(cross([0,1,0],light)),ly=cross(light,lx);
const vs=`#version 300 es
precision highp float;
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
uniform vec3 moved,centre,forward,up,right,origin,lx,ly,light;
uniform vec2 ratio,delta;
uniform float lensK;
uniform bool shadowPass;
out vec3 local,N,pos,shadeCoord;
void main(){
 local=point;N=normal;pos=point+moved;
 vec3 p=pos-origin;
 vec3 lamp=vec3(dot(p,lx),dot(p,ly),-dot(p,light))*.422;
 shadeCoord=lamp*.5+.5;
 if(shadowPass){gl_Position=vec4(lamp,1.);return;}
 vec3 v=pos-centre;
 float dep=dot(v,forward);
 float w=1.+lensK*dep;
 gl_Position=vec4(ratio*vec2(dot(v,right),dot(v,up))+delta*w,dep*.147,w);
}`;
const fs=`#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 local,N,pos,shadeCoord;
uniform vec3 light,eye;
uniform sampler2DShadow depth;
uniform float spread,wall,warmth;
uniform int piece;
uniform bool shadowPass;
out vec4 colour;
float cloud(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float illuminated(vec3 n){
 float bias=.00022+.00072*(1.-abs(dot(n,light)));
 float a=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  a+=texture(depth,vec3(shadeCoord.xy+vec2(float(i),float(j))*.000926,shadeCoord.z-bias));
 }
 return a/9.;
}
float band(float x,float w,float softness){return 1.-smoothstep(w,w+softness,abs(x));}
vec3 environment(vec3 r,float gloss){
 float sky=smoothstep(-.49,.36,r.y);
 vec3 c=mix(vec3(.085,.136,.154),vec3(.69,.789,.853),sky);
 float soft=gloss*.43+.018;
 float spot=band(r.x-.2*r.y+.38,.034,soft);
 float horizon=band(r.y+.04*r.x+.037,.061,.16);
 float ribbon=band(r.y-.23*r.x-.46,.14,soft);
 float strip=band(.78*r.x-.41*r.y+.076*r.z-.36,.035,soft);
 vec3 reflected=.45*c+ribbon*vec3(.76,.876,.97)*(.55+.45*r.z)+strip*vec3(.78,.537,.282);
 reflected+=vec3(.57,.74,.83)*spot*.42-horizon*vec3(.072,.086,.092);
 return max(vec3(.012),reflected);
}
void main(){
 if(shadowPass){colour=vec4(0.);return;}
 vec3 n=normalize(N),v=normalize(eye-pos),r=reflect(-v,n);
 float a=dot(v,n);
 float fr=pow(1.-clamp(abs(a),0.,1.),4.);
 float key=max(.0,dot(n,light));
 float edge=pow(1.-clamp(abs(a),0.,1.),1.81);
 bool pane=piece==2||piece==4||piece==6;
 float lit=illuminated(n);
 if(pane){
  if(a<.0)discard;
  vec3 tint=mix(vec3(.21,.60,.63),vec3(.44,.67,.67),float(piece)/6.);
  float px=min(min(abs(local.x-8.898),abs(local.x-10.742)),min(abs(local.y-1.078),abs(local.y-1.922)));
  float border=1.-smoothstep(.0008,.0028+fwidth(px)*1.23,px);
  float shear=(local.x-9.82)*.37-(local.y-1.5)*.24;
  float bar=band(shear+.079+v.x*.379,.011,.032);
  float wash=band(shear+v.x*.22-.135,.13,.076);
  vec3 sky=environment(r,.032)+vec3(.27,.29,.26)*bar;
  vec3 clear=mix(tint,sky,.35+.51*fr)+wash*vec3(.17,.18,.156);
  float gloss=.139+.48*fr+.117*wash+.1*bar+.026*float(piece)/6.;
  clear=mix(clear,vec3(.77,.958,.93),border*.68);
  colour=vec4(clear*(.842+.158*lit),min(.969,gloss+.74*border));
  return;
 }
 if(a<.0)n=-n;
 float rim=pow(clamp(dot(n,normalize(vec3(-.72,.44,.53))),.0,1.),2.);
 float halfLight=pow(max(.0,dot(n,normalize(v+light))),44.);
 float grazing=pow(max(.0,dot(n,normalize(v+normalize(vec3(-.8,.24,.31))))),18.);
 vec3 pewter=vec3(.167,.207,.225);
 if(piece==1||piece==8)pewter=vec3(.196,.213,.217);
 if(piece==3||piece==5)pewter=vec3(.579,.636,.614);
 if(piece==7)pewter=vec3(.082,.091,.092);
 if(piece==9||piece==10)pewter=vec3(.275,.314,.332);
 float metal=piece==7?.05:piece==0?.33:piece<6?.54:.49;
 vec3 tint=vec3(1.,.699,.451);
 vec3 c=pewter*(.486+.146*n.y+.6*key*lit)+vec3(.33,.51,.63)*rim*.19;
 c+=(metal*.42+fr*.39)*environment(r,.46)*(.63+.37*lit);
 c+=vec3(.91,.935,.96)*halfLight*lit*.67+grazing*tint*(.27+.32*warmth);
 c+=edge*vec3(.28,.306,.316)*(.81+.19*lit);
 c+=tint*warmth*max(0.,-.7*n.x+.51*n.y)*.092;
 c*=1.-.088*(1.-spread);
 c+=(cloud(floor(gl_FragCoord.xy))-.5)*.012;
 colour=vec4(c,1.);
}`;
function decode(data){
 return data.parts.map(g=>{
  const raw=Uint8Array.from(atob(g.buffer),s=>s.charCodeAt(0));
  const indices=new Uint16Array(raw.buffer,g.v*20,g.tri*3);
  const edges=new Uint16Array(raw.buffer,g.v*20+g.tri*6,g.line*2);
  const v=new Float32Array(raw.buffer,0,g.v*5),mid=blend(g.bounds.slice(0,3),g.bounds.slice(3),.5);
  return {...g,raw,v,indices,edges,mid};
 });
}
function studio(gl,actors){
 const program=gl.createProgram();
 for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
  const shader=gl.createShader(type);
  gl.shaderSource(shader,src);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const names=['forward','right','up','ratio','delta','lensK','eye','origin','centre','lx','ly','light','shadowPass','depth','piece','moved','spread','warmth'];
 const u=Object.fromEntries(names.map(k=>[k,gl.getUniformLocation(program,k)]));
 gl.uniform3fv(u.origin,origin);gl.uniform3fv(u.light,light);gl.uniform3fv(u.lx,lx);gl.uniform3fv(u.ly,ly);
 gl.uniform1i(u.depth,0);
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);
 const nv=actors.reduce((a,g)=>a+g.v.length/5,0),ni=actors.reduce((a,g)=>a+g.tri*3,0);
 const bytes=new Uint8Array(20*nv),idx=new Uint16Array(ni);
 let cursor=0,base=0;
 for(const g of actors){
  bytes.set(g.raw.subarray(0,g.v.length*4),base*20);g.offset=cursor*2;
  for(let i=0;i<g.indices.length;i++)idx[cursor++]=g.indices[i]+base;
  base+=g.v.length/5;
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,bytes,gl.STATIC_DRAW);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);
 gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.vertexAttribPointer(1,3,gl.SHORT,true,20,12);
 gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);
 const tex=gl.TEXTURE_2D,fb=gl.FRAMEBUFFER,shadow=gl.createFramebuffer(),side=window.rushShadow||4096;
 const depth=(s)=>{
  const o=gl.createTexture();gl.bindTexture(tex,o);
  gl.texStorage2D(tex,1,gl.DEPTH_COMPONENT24,s,s);
  gl.texParameteri(tex,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(tex,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(tex,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(tex,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(tex,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(tex,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
  return o;
 };
 const spare=depth(1),map=depth(side);gl.bindFramebuffer(fb,shadow);gl.framebufferTexture2D(fb,gl.DEPTH_ATTACHMENT,tex,map,0);
 gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
 if(gl.checkFramebufferStatus(fb)!==gl.FRAMEBUFFER_COMPLETE)throw Error('window depth');
 const solids=actors.filter(g=>![2,4,6].includes(g.part)),panes=actors.filter(g=>[2,4,6].includes(g.part));
 function render(g){
  gl.uniform3fv(u.moved,g.movement);gl.uniform1i(u.piece,g.part);
  gl.drawElements(gl.TRIANGLES,g.tri*3,gl.UNSIGNED_SHORT,g.offset);
 }
 gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
 return (f,p)=>{
  gl.useProgram(program);gl.bindVertexArray(vao);
  gl.bindTexture(tex,spare);gl.bindFramebuffer(fb,shadow);gl.viewport(0,0,side,side);gl.clear(gl.DEPTH_BUFFER_BIT);
  for(const name of ['centre','forward','eye','right','up'])gl.uniform3fv(u[name],f[name]);
  for(const name of ['ratio','delta'])gl.uniform2fv(u[name],f[name]);
  gl.uniform1f(u.lensK,f.lensK);gl.uniform1f(u.spread,f.spread);gl.uniform1f(u.warmth,curve(p,1.98,3.8));
  gl.uniform1i(u.shadowPass,1);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.05,1.24);
  solids.forEach(render);gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.bindFramebuffer(fb,null);gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.bindTexture(tex,map);gl.uniform1i(u.shadowPass,0);solids.forEach(render);
  gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  panes.sort((a,b)=>b.depth-a.depth).forEach(render);
  gl.disable(gl.BLEND);gl.depthMask(true);
 };
}

function motions(actors,p){
 const spread=curve(p,.37,1.94)*(1.-curve(p,2.38,3.98));
 for(const a of actors){
  const m=a.part;
  // Each successive carrier starts after the one farther out and seats before it.
  const delayed=.214*(1.-Math.abs(a.d[2])/.952);
  const drift=curve(p,.216+delayed,1.51+delayed)*(1.-curve(p,2.763-delayed,3.61-delayed));
  const surround=m>=9;
  const frame=m===0;
  let amount=surround?curve(p,.08,.897)*(1.-curve(p,3.23,3.928)):drift;
  if(frame)amount=curve(p,.33,1.6)*(1.-curve(p,2.66,3.64));

  if(m===10)amount*=1.+.198*curve(p,2.22,2.966)*(1.-curve(p,3.05,3.698));
  a.movement=mul(a.d,amount);
  if(surround){
   if(a.mid[1]<1.13)a.movement[1]-=.129*curve(p,2.4,2.997)*(1.-curve(p,3.09,3.76));
   if(a.mid[1]>1.8)a.movement[1]+=.077*amount;
  }
 }
 return spread;
}
function camera(actors,p,spin,W,H,portrait){
 const spread=motions(actors,p);
 const end=curve(p,3.704,3.98);
 const aim=unit(source.dir),eyeToAxis=sub(origin,source.eye),dist=dot(eyeToAxis,aim);
 const yawEnd=Math.atan2(-aim[0],aim[2]),tiltEnd=-Math.asin(aim[1]);
 const orbit=curve(p,2.067,3.803);
 const angle=(p<=2?key(p,[0,-.644,-1.167]):lerp(-1.167,-2*Math.PI+yawEnd,orbit**1.46))+spin;
 const tilt=p<3?key(p,[0,.314,.273,-.228]):lerp(-.228,tiltEnd,curve(p,3.1,3.802));
 const forward=[-Math.sin(angle)*Math.cos(tilt),-Math.sin(tilt),Math.cos(angle)*Math.cos(tilt)];
 const right=unit(cross(forward,[0,1,0])),up=unit(cross(right,forward));
 const fw=portrait||W/H<=1.49?W:Math.max(W,H*16/9);
 const lensK=lerp(key(p,[.00001,.105,.113,.154,.132,.132]),1/dist,end);
 // Interpolate to a pivot on the optical axis. Principal-point shifts are applied after perspective division.
 const centre=blend(origin,add(source.eye,mul(aim,dist)),end);
 let xmin=1e4,xmax=-1e4,ymin=1e4,ymax=-1e4;
 for(const a of actors){
  const shift=sub(a.movement,centre);
  a.depth=dot(add(shift,a.mid),forward);
  const c=a.bounds;
  for(let i=0;i<8;i++){
   const point=[c[i&1?3:0]+shift[0],c[i&2?4:1]+shift[1],c[i&4?5:2]+shift[2]];
   const s=1/(1+dot(point,forward)*lensK);
   const x=dot(point,right)*s,y=dot(point,up)*s;
   xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);
  }
 }
 const even=key(p,[.841,.944,1.,1.,.823,.83]);
 const width=W*(portrait?.888:.59),height=H*(portrait?.414:.584);
 const s=even*Math.min(width/(xmax-xmin),height/(ymax-ymin));
 const matched=fw*(source.lens/source.sensor)/dist;
 const pixels=lerp(s,matched,end);
 const cutOrigin=portrait?[W*.5,H*.529]:[W*lerp(.639,.465,curve(p,3.21,3.695)),H*.464];
 const px=lerp(cutOrigin[0]-(xmin+xmax)*s/2,W/2-fw*source.shift[0],end);
 const py=lerp(cutOrigin[1]+(ymin+ymax)*s/2,H/2+fw*source.shift[1],end);
 const eye=blend(sub(centre,mul(forward,1/Math.max(.00001,lensK))),source.eye,end);
 return {origin,centre,forward,right,up,eye,lensK,pixels,shift:[px,py],ratio:[2*pixels/W,2*pixels/H],delta:[2*px/W-1,1-2*py/H],spread,angle,tilt,end};
}
function project(point,f){
 const v=sub(point,f.centre),k=f.pixels/(1+dot(v,f.forward)*f.lensK);
 return [f.shift[0]+dot(v,f.right)*k,f.shift[1]-dot(v,f.up)*k];
}
// A 2D pen remains available when the browser has no 3D context.
function pen(canvas){
 const ctx=canvas.getContext('2d');
 return (actors,f,w,h)=>{
  ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);ctx.clearRect(0,0,w,h);
  const parts=[...actors].sort((a,b)=>b.depth-a.depth);
  ctx.lineWidth=.85;
  for(const a of parts){
   const proj=i=>project(add(Array.from(a.v.subarray(i*5,i*5+3)),a.movement),f);
   ctx.beginPath();
   if([2,4,6].includes(a.part)){
    const c=a.bounds;
    for(const i of [0,1,3,2]){
     const p=project(add([c[i&1?3:0],c[i&2?4:1],a.mid[2]],a.movement),f);
     if(!i)ctx.moveTo(...p);else ctx.lineTo(...p);
    }
    ctx.closePath();ctx.fillStyle='#9acddd42';ctx.fill();ctx.strokeStyle='#e3fafecc';ctx.stroke();continue;
   }
   for(let i=0;i<a.edges.length;i+=2){
    ctx.moveTo(...proj(a.edges[i]));ctx.lineTo(...proj(a.edges[i+1]));
   }
   ctx.strokeStyle=a.part===9?'#ffbf90ad':'#d7e8eccc';ctx.stroke();
  }
 };
}
const round=x=>Number(x.toFixed(2));
function guide(actors,f,p,portrait,w,h){
 const offset=portrait?18:32;
 const digits=v=>v.map(round).join(' ');
 const at=(x,y,z)=>project([x,y,z],f);
 const target=(m,anchor)=>project(add(anchor,actors.find(a=>a.name===m).movement),f);
 const rule=(a,b,c,dir)=>{
  const flat=dir==='x';
  const shift=flat?[0,-offset]:[-offset,0],sn=flat?[.3,.17]:[.3,-.17];
  const d=add(a,shift),e=add(b,shift),avg=blend(d,e,.5);
  const marker=flat?[-5,4]:[4,5];
  const xy=add(avg,flat?[0,-9]:[-10,0]);
  const line=v=>'M'+digits(sub(v,marker))+'L'+digits(add(v,marker));
  const A=b=>add(b,mul(shift,1.28));
  return '<path d="M'+digits(d)+'L'+digits(e)+'M'+digits(a)+'L'+digits(A(a))+'M'+digits(b)+'L'+digits(A(b))+line(d)+line(e)+'"/><text text-anchor="middle" transform="translate('+digits(xy)+')'+(flat?'':' rotate(-90)')+'">'+c+'</text>';
 };
 let result='';
 if(p<.65){
  const a=at(10.82,2,.245);
  result='<g opacity="'+(1-curve(p,.07,.45))+'">'+rule(a,at(8.82,2,.245),'2 000 mm','x')+rule(a,at(10.82,1,.245),'1 000','y')+'</g>';
 }
 if(p>.48&&p<3.6){
  const label=(pt,s,align,above,increment=0)=>{
   const [x,y]=pt,k=portrait?15:23,dy=(above?-1:1)*k;
   const box=portrait?13:24,len=portrait?61:94;
   const corner=x+align*len;
   const tx=clamp(corner,box+len*.6,w-box-len*.6),ty=y+dy*1.25+increment;
   return '<path d="M'+digits(pt)+'L'+digits([x+align*k,ty])+'H'+round(tx)+'"/><circle cx="'+round(x)+'" cy="'+round(y)+'" r="2.9"/><text x="'+round(tx)+'" y="'+round(ty-7)+'" text-anchor="'+(align>0?'end':'start')+'">'+s+'</text>';
  };
  if(p<1.6)result+='<g opacity="'+curve(p,.5,.9)*(1-curve(p,1.14,1.55))+'">'+label(target('Reveal head',[10.21,2,.074]),'Head',1,true)+label(target('Foot',[9.63,1.028,.255]),'Frame',-1,false)+'</g>';
  if(p>1.35&&p<2.63){
   let positions=[2,4,6].map(m=>target('Fixed glass '+(m/2),[8.91,1.921,m===2?.3:m===4?.284:.268]));
   result+='<g opacity="'+curve(p,1.48,1.9)*(1.-curve(p,2.06,2.47))+'">'+positions.map(([x,y],j)=>'<path d="M'+round(x)+' '+round(y)+'v-'+(portrait?19:31)+'"/><circle cx="'+round(x)+'" cy="'+round(y)+'" r="2.9"/><text x="'+round(x)+'" y="'+round(y-(portrait?27:40))+'" text-anchor="middle">0'+(j+1)+'</text>').join('')+'</g>';
  }
  if(p>2.42)result+='<g opacity="'+curve(p,2.46,2.87)*(1.-curve(p,3.09,3.34))+'">'+label(target('Sill',[9.34,1.013,.11]),'Sill',-1,false)+label(target('Sill drip',[10.32,.985,-.03]),'Drip',1,false)+'</g>';
 }
 return result;
}

window.DetailFilm={decode,studio,camera,project,guide};window.BissenGlazier=opts=>{
 const {reduced,pressed,queue}=opts;
 const by=id=>document.getElementById(id);
 const target=by('window'),stage=target.firstElementChild,negative=by('glassNegative'),mark=by('glassLines');
 const caption=target.querySelector('.glass-title'),buttons=Array.from(target.querySelectorAll('[data-pane]'));
 const dial=target.querySelector('.glass-turn'),field=target.querySelector('.touchglass');
 const tall=matchMedia('(max-width:680px),(max-aspect-ratio:4/5)');
 const details=['2 000 × 1 000 mm','Outer frame','Inside → outside','Sill & drip','45 mm lens','18:05   /   June'];
 let canvas=by('glassStage'),actors=null,gpu=null,penDraw=null,gl=null;
 let ready=false,small=false,plain=false,current=-1,fixed=0,spin=0,last='',pointer=null,spinAt=0,prev=-10;
 const n=5,pad=.25,span=n+pad*2;
 function updateSize(){
  small=tall.matches;plain=reduced()||innerHeight<(small?625:532);
  target.classList.toggle('compact',plain);
  last='';
 }
 function setup(){
  if(ready)return;
  if(!actors)actors=decode(source);
  try{
   gl=canvas.getContext('webgl2',{alpha:true,antialias:true,depth:true,premultipliedAlpha:true,powerPreference:'low-power'});
   if(gl)gpu=studio(gl,actors);
  }catch(e){target.dataset.issue=String(e);gpu=null}
  if(!gpu){
   if(gl){const old=canvas;canvas=old.cloneNode(false);old.replaceWith(canvas);gl=null}
   penDraw=pen(canvas);
  }else{
   canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();target.classList.add('lost')});
   canvas.addEventListener('webglcontextrestored',()=>{
    gpu=studio(gl,actors);target.classList.remove('lost');last='';queue();
   });
  }
  ready=true;
  target.dataset.engine=gpu?'glass':'ink';
 }
 function pos(j){
  return Math.round(target.getBoundingClientRect().top+scrollY+(plain?0:((j+pad)/span)*(target.offsetHeight-stage.offsetHeight)));
 }
 function move(j){
  fixed=clamp(j,0,n);spin=0;last='';pointer=null;
  by('glassMessage').textContent=source.labels[fixed].slice(1,3).join(' ');
  if(plain)queue();
  else window.scrollTo({top:pos(fixed),behavior:'smooth'});
 }
 function turn(d){spin=d===0?0:spin+d;last='';queue()}
 function draw(){
  const b=target.getBoundingClientRect(),width=stage.clientWidth,height=stage.clientHeight;
  const locked=!plain&&b.top<=1&&b.bottom>=height-1;
  if(b.top>innerHeight*1.35||b.bottom<-innerHeight*.41)return false;
  setup();
  const raw=plain?fixed:clamp(-b.top/Math.max(1,b.height-height)*span-pad,0,n);
  const x=Math.floor(raw),t=raw-x;
  const p=x+t*.265+curve(t,.095,.905)*.735;
  if(Math.abs(prev-p)>.0005&&!pointer)spin=0;
  prev=p;
  const key=p.toFixed(5)+' / '+spin.toFixed(5)+' / '+width+' / '+height;
  if(last===key)return locked;
  last=key;
  const j=Math.round(p);
  const photo=curve(p,4.14,4.847);
  const fade=curve(p,3.48,3.94);
  stage.classList.toggle('glass-right',j>3);
  if(current!==j){
   current=j;
   const [label,a,b,c]=source.labels[j];
   caption.querySelector('h3 span').textContent=a;
   caption.querySelector('em').textContent=b;
   caption.querySelector('p').textContent=c;
   by('materialFact').textContent=details[j];
   buttons.forEach((v,i)=>pressed(v,i===j));
   const photo=j===5;
   by('glassPrint').firstChild.nodeValue=photo?'Back to glass ':'Detail 07 ';
   by('glassPrint').querySelector('svg').classList.toggle('left',photo);
   fixed=j;
  }
  dial.inert=p>3.32;
  field.style.pointerEvents=p>3.32?'none':'auto';
  for(const [k,v] of Object.entries({'--plate':p,'--photo':photo,'--shade':fade,'--recede':1-curve(p,3.04,3.47),'--vitreTone':curve(p,.02,1.98)*(1-curve(p,2.4,4)),'--fading':curve(Math.abs(p-j),.233,.512)})){
   stage.style.setProperty(k,v.toFixed(5));
  }
  const f=camera(actors,p,spin,width,height,small);
  const scale=Math.min(2.5,Math.max(1.46,devicePixelRatio),Math.sqrt(4.02e6/(width*height)));
  const ww=Math.round(scale*width),hh=Math.round(scale*height);
  if(canvas.width!==ww||canvas.height!==hh){canvas.width=ww;canvas.height=hh}
  if(photo<1){
   if(gpu)gpu(f,p);
   else penDraw(actors,f,width,height);
  }
  mark.setAttribute('viewBox','0 0 '+width+' '+height);
  mark.innerHTML=Math.abs(spin)<.06?guide(actors,f,p,small,width,height):'';
  target.dataset.frame=JSON.stringify({p,selected:j,spin,camera:f,count:actors.length,engine:target.dataset.engine,pixels:[ww,hh],photo,
   moved:actors.map(a=>a.movement),max:Math.max(...actors.map(a=>Math.hypot(...a.movement)))});
  return locked;
 }
 for(const [i,v]of buttons.entries())v.addEventListener('click',()=>move(i));
 by('glassMinus').onclick=()=>turn(-.37);by('glassPlus').onclick=()=>turn(.37);by('glassHome').onclick=()=>turn(0);
 by('glassPrint').onclick=()=>move(current===5?2:5);
 field.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  pointer=e.clientX;spinAt=spin;field.setPointerCapture(e.pointerId);
 };
 field.onpointermove=e=>{if(pointer!=null){spin=spinAt+(e.clientX-pointer)*Math.PI*1.98/field.clientWidth;queue()}};
 field.onlostpointercapture=field.onpointercancel=field.onpointerup=()=>{pointer=null};
 target.onkeydown=e=>{
  if(e.ctrlKey||e.altKey||e.shiftKey||e.metaKey)return;
  const id={ArrowLeft:current-1,ArrowRight:current+1,Home:0,End:5}[e.key];if(id==null)return;
  e.preventDefault();move(id);
  if(e.target.matches('[data-pane]'))buttons[clamp(id,0,5)].focus({preventScroll:true});
 };
 updateSize();
 return {draw,reset:updateSize,preserve(){updateSize();return pos(clamp(current,0,n))}};
};
})();
