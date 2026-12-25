/* Bissen    /    A measured assembly in WebGL 2
   Positions live in the GLB coordinate system. Each component moves as a rigid piece about a local pivot.
   The final camera uses the actual Blender lens and sensor shift. */
(()=>{
'use strict';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const mix=(x,y,t)=>x+(y-x)*t;
const add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,n)=>a.map(v=>v*n);
const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
const lerp=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
function curve(s,p){
 const i=clamp(Math.floor(p),0,s.length-2),t=clamp(p-i),t2=t*t,t3=t*t2;
 const a=s[Math.max(0,i-1)],b=s[i],c=s[i+1],d=s[Math.min(i+2,s.length-1)];
 return b+(c-a)*.5*t+(2*a-5*b+4*c-d)*.5*t2+(-a+3*b-3*c+d)*.5*t3;
}
const tau=2*Math.PI;
const vMain=`#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in float surface;
layout(location=3) in float part;
uniform highp sampler2D poses;
uniform vec3 moveBy;
uniform int exhibit;
flat out float arrival;
uniform vec3 pivot,side,up,forward;
uniform vec2 pixel,offset;
uniform float lensK;
uniform vec3 sun,lightX,lightY;
uniform int drawMode;
uniform vec4 crop;
out vec3 n;
out vec3 local;
out vec3 pos;
out vec3 lightCoord;
out vec2 limit;
flat out int mat;
void main(){
  int id=int(part+.5);
  vec4 a=texelFetch(poses,ivec2(id&255,id>>8),0);
  vec4 b=texelFetch(poses,ivec2(id&255,(id>>8)+4),0);
  arrival=a.w;
  local=position;mat=int(surface+.5);
  if(a.w<-.01){gl_Position=vec4(3.,3.,1.,1.);return;}
  mat2 R=mat2(b.x,-b.y,b.y,b.x);
  pos=position;pos.xz=R*pos.xz;pos+=a.xyz+moveBy;
  n=normal;n.xz=R*n.xz;
  vec3 world=pos-vec3(5.7,1.3,1.7);
  vec3 shade=vec3(dot(world,lightX)/11.0,dot(world,lightY)/11.0,-dot(world,sun)/19.0);
  if(exhibit==3){
    vec3 plate=pos-vec3(7.84,1.8,8.94);
    shade=vec3(dot(plate,lightX)/28.0,dot(plate,lightY)/28.0,-dot(plate,sun)/40.);
  }
  lightCoord=.5+.5*shade;
  float r0=clamp(1.068-a.w,0.,.26)*3.8461538;
  float mask=mix(b.z,b.w,r0)+.009-local.y;
  limit=vec2((mat>=80||exhibit==3)?99.:mask,crop.y-local.y);
  if(drawMode==1){gl_Position=vec4(shade,1.);return;}
  vec3 relative=pos-pivot;
  float z=dot(relative,forward);
  float q=1.+lensK*z;
  gl_Position=vec4(vec2(dot(relative,side),dot(relative,up))*pixel+q*offset,z*.034,q);
  if(drawMode>=2)gl_Position.z-=.00012*q;
}`;
const fMain=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DShadow;
in vec3 n;
in vec3 local;
in vec3 pos;
in vec3 lightCoord;
in vec2 limit;
flat in int mat;
flat in float arrival;
uniform vec3 forward,sun;
uniform sampler2DShadow shadow;
uniform int drawMode;
uniform sampler2D planDrawing;
uniform float darken,ink,tone,showLine,sketch,blueprint;
uniform int slab,exhibit;
uniform vec3 field;
uniform float lamps;
uniform vec4 crop;
out vec4 frag;
float sampleShade(vec3 n0){
  vec3 coord=lightCoord;
  coord.z-=.00025+.00073*(1.-max(0.,dot(n0,sun)));
  vec2 step0=vec2(1./float(textureSize(shadow,0).x))*1.18;
  float w=0.;
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++) w+=texture(shadow,coord+vec3(vec2(x,y)*step0,0.));
  return w/9.;
}
float hash(float n){return fract(sin(n)*343.151);}
vec3 swatch(int m,vec3 norm){
  vec3 white=vec3(.946,.936,.889);
  if(m==81)return vec3(.401,.414,.378);
  if(m==82)return vec3(.738,.668,.565);
  if(m==83)return vec3(.855,.826,.763);
  if(m==84)return vec3(.545,.533,.521);
  if(exhibit==1){
   if(m==69&&norm.y>0.)return vec3(.907,.839,.756)*(.966+.021*hash(floor(local.z*6.32)));
   if(m==13||m==27||m==74)return vec3(.961,.93,.89);
   if(m==19||m==53||m==14||m==23)return vec3(.862,.768,.657);
   if(m==24||m==25||m==21||m==22||m==41||m==42)return vec3(.924,.873,.813);
   if(m==15||m==40||m==52)return vec3(.187,.181,.166);
  }
  if(m==31||m==32||m==12){
    float angle=1.-abs(dot(norm,forward));
    return mix(vec3(.30,.39,.39),vec3(.65,.75,.73),smoothstep(.2,.8,angle))+.052*local.y;
  }
  if(m==29||m==28||m==50){
    float along=abs(norm.x)>.62?local.z:local.x;
    float fibre=hash(floor(along*341.+.68*cos(local.y*1.72+along*7.)));
    float panel=hash(floor(along/.155));
    return vec3(.794,.661,.505)*(.927+.051*panel+.039*fibre);
  }
  if(m==49||m==37||m==20||m==35)return vec3(.39,.424,.419);
  if(m==3||m==33||m==26||m==15||m==34||m==40||m==6||m==17)return vec3(.285,.319,.313);
  if(m==69||m==53||m==14)return vec3(.756,.675,.528);
  if(m==55||m==0)return vec3(.777,.767,.703);
  if(m==23||m==21||m==25||m==24)return vec3(.843,.767,.672);
  if(m==18||m==30||m==8)return vec3(.64,.673,.654);
  return white;
}
float earth(vec2 p){
 vec2 a=floor(p),u=fract(p);u*=u*(3.-2.*u);
 float seed=dot(a,vec2(71.11,14.54));
 return mix(mix(hash(seed),hash(seed+71.11),u.x),mix(hash(seed+14.54),hash(seed+85.65),u.x),u.y);
}
float glow(float x,float y) {
  float reach=max(0.,abs(y-1.6)-.09);
  float cone=.54*reach;
  float edge=1.-smoothstep(.002+cone*.42,.056+cone*1.17,abs(x));
  float fall=1.-smoothstep(.41,1.23,reach);
  return exp(-1.64*reach)*edge*fall;
}
vec3 season(vec3 N,float direct,float opening){
 float h=sun.y;
 float high=smoothstep(.006,.54,h);
 float light=smoothstep(-.072,.218,h);
 float fire=lamps*(1.-smoothstep(.0,.185,h));
 vec3 base=swatch(mat,N);
 float here=length(pos.xz-field.xy);
 if(mat==90||mat==91){
  float turf=.48*earth(local.xz*2.38)+.295*earth(local.xz*13.4)+.225*earth(local.xz*41.);
  float slope=smoothstep(3.,7.,local.z);
  base=mix(vec3(.264,.342,.218),vec3(.668,.711,.523),.201+.641*turf);
  base+=slope*vec3(.079,.045,.009);
  if(mat==91)base*=.785;
 }
 if(mat==99||mat==100)base=mat==99?vec3(.432,.521,.341):vec3(.655,.66,.389);
 if(mat==101)base=vec3(.769,.729,.492);
 if(mat==102)base=vec3(1.,.992,.947);
 if(mat==92||mat==94)base=vec3(.726,.724,.678);
 if(mat==93)base=vec3(.376,.371,.36);
 if(mat==95)base=vec3(.348,.332,.292);
 if(mat==96){
  float line=abs(fract(local.y*1.94)-.5);
  base=vec3(.274,.27,.25)+.028*local.y;
  base*=.88+.12*smoothstep(.001,.036,line);
 }
 if(mat==97)return vec3(.828,.621,.355)*(.89+.13*N.x);
 if(mat==98)base=vec3(.267,.236,.195);
 if(mat==49||mat==37||mat==35)base*=.709;
 if(mat==3||mat==33)base=vec3(.212,.249,.259);
 if(mat==50||mat==29||mat==28)base+=vec3(.035,.045,.068);
 vec3 air=mix(vec3(.364,.439,.628),vec3(.755,.778,.82),light);
 vec3 rays=mix(vec3(1.,.51,.188),vec3(1.,.981,.911),high);
 vec3 sky=air*(.542+.14*max(N.y,0.)-.053*N.x-.076*N.z);
 vec3 reflected=vec3(.247,.138,.096)*mix(1.,.35,high)*light*(1.-abs(N.y));
 float energy=direct*opening*smoothstep(-.006,.095,h)*(.66-.145*high);
 vec3 col=base*(sky+rays*energy+reflected);
 if(mat==31||mat==32||mat==12){
  float shine=pow(max(0.,dot(reflect(-sun,N),-forward)),15.);
  col+=rays*.52*shine*light*opening;
  float slats=(local.z<.48&&local.x>7.)?.854+.053*cos(160.*local.x):.96;
  float fall=1.-.19*smoothstep(1.7,2.77,pos.y);
  col=mix(col,vec3(1.,.783,.579)*slats*fall,fire*.97);
 }
 if(mat==39)col+=vec3(1.,.89,.57)*fire;
 if(mat<81&&fire>.005){
  float dx=pos.z<2.?min(abs(pos.x-2.55),abs(pos.x-4.55)):min(abs(pos.x-.54),abs(pos.x-6.62));
  float dist=min(abs(pos.z),abs(pos.z-4.53));
  float cone=glow(dx,pos.y)*(1.-smoothstep(.015,.205,dist));
  float nimbus=.45*exp(-3.21*length(vec3(dx,pos.y-1.6,dist)));
  float pave=.175*exp(-.864*(dx+dist))*(1.-smoothstep(.03,.38,abs(pos.y)));
  float board=(mat==50||mat==29||mat==28||mat==3||mat==33)?1.:.09;
  col+=fire*vec3(1.,.687,.398)*((cone*.634+nimbus*.694)*board+pave);
 }
 if(mat<=95)col*=1.-.033*max(0.,1.-pos.y);
 return col;
}
vec3 lithograph(vec3 N,float incidence,float opening){
 // A split maquette in lime, printed plywood edges and oxide pigment.
 float air=.762+.143*N.y-.044*N.x-.033*N.z;
 vec3 window=vec3(1.,.945,.851)*(.484*incidence*opening);
 vec3 skylight=vec3(.967,.986,1.05)*air;
 float a=earth(local.xz*1.93);
 float fine=earth(local.xz*38.);
 vec3 clay=vec3(.915,.888,.779);
 vec3 stone=vec3(.801,.764,.698);
 vec3 charcoal=vec3(.246,.293,.276);
 vec3 dye=vec3(.766,.245,.112);
 vec3 raw=mix(clay,swatch(mat,N),.47);
 if(mat<80){
  if(mat==29||mat==28||mat==50)raw=mix(vec3(.922,.763,.505),swatch(mat,N),.72);
  if(mat==31||mat==12||mat==32)raw=vec3(.34,.495,.497)+.08*(1.-abs(dot(N,forward)));
  if(mat==49||mat==37||mat==20||mat==35)raw=vec3(.436,.475,.455);
  if(mat==3||mat==33)raw=vec3(.374,.402,.36);
 }
 if(mat==110||mat==111){
  float organic=.57*a+.19*fine+.24*earth(local.xz*8.6);
  float rule=abs(fract(local.y*2.+.5)-.5);
  float width=clamp(fwidth(local.y)*1.28,.001,.079);
  raw=mix(vec3(.485,.521,.38),vec3(.705,.722,.538),.31+.442*organic);
  raw*=.97+.052*fine;
  if(mat==111)raw*=.86;
  else raw*=.873+.127*smoothstep(width*.18,width*1.8,rule);
 }
 if(mat==112||mat==114)raw=stone;
 if(mat==113)raw=vec3(.356,.396,.384);
 if(mat==118)raw=mix(vec3(.397,.383,.339),vec3(.62,.61,.552),earth(local.xz*53.));
 if(mat==115)raw=mix(vec3(.584,.529,.456),charcoal,.29*earth(local.xz*41.));
 if(mat==116)raw=vec3(.303,.278,.244);
 if(mat==117)raw=vec3(.832,.554,.302);
 if(mat>=120&&mat<130){
  float rub=earth(local.zy*81.);
  vec3 colour=dye;
  if(mat==121)colour=vec3(.785,.268,.122);
  if(mat==122||mat==124)colour=vec3(.339,.309,.282);
  if(mat==123||mat==125)colour=vec3(.18,.273,.242);
  return colour*(.94+.08*rub)*(.82+.18*opening);
 }
 if(mat>=140){
  vec3 tone0=mat==140?vec3(.692,.459,.246):mat==141?vec3(.578,.586,.401):mat==142?vec3(.346,.444,.284):vec3(.471,.522,.311);
  float tissue=.972+.028*earth(local.zy*39.);
  return tone0*tissue*(vec3(.792,.80,.795)+.068*N.x+.153*N.y+(.206+.239*opening)*abs(dot(N,sun)));
 }
 if(mat>=130){
  float s=abs(N.x)>.8?local.z:local.x;
  vec2 paper=vec2(s,local.y);
  float wood=.62*earth(paper*vec2(1.7,30.))+.38*earth(paper*vec2(6.7,72.));
  float line=abs(fract((local.y+2.32+.004*wood)*3.125+.5)-.5);
  float px=clamp(fwidth(local.y)*3.1,.003,.4);
  float rib=1.-smoothstep(.007,.013+px,line);
  float grain=earth(paper*43.);
  vec3 ply=mix(vec3(.566,.374,.254),vec3(.842,.636,.439),wood*.74+.26*grain);
  if(mat==131){
    ply=mix(ply,vec3(.838,.513,.268),.36);
    float datum=(1.-smoothstep(.006,.011+px*.26,abs(local.y)));
    if(s>-.42&&s<6.82)ply=mix(ply,vec3(.992,.856,.677),datum);
  }
  return ply*(.96-.132*rib+.066*grain)*(.88+.09*incidence+.075*opening-.073*N.z);
 }
 return raw*(window+skylight)*(.98+.02*fine);
}
void main(){
  if(exhibit==3){
   if(min(min(local.x-crop.x,crop.z-local.x),min(local.z-field.x,field.y-local.z))<-.00001)discard;
   if(mat>=120&&mat<=131&&abs(local.x-crop.x)>.00008&&abs(local.x-crop.z)>.00008&&mat!=130)discard;
  }
  if(min(limit.x,limit.y)<-.0001)discard;
  if((mat>=90&&mat<96||mat>=99)&&length(pos.xz-field.xy)>field.z)discard;
  if(drawMode==1){frag=vec4(0.);return;}
  if(drawMode>=2){
    vec3 tint=mix(vec3(.173,.237,.202),vec3(.521,.184,.073),showLine);
    float alpha=drawMode==2?ink:drawMode==3?.27:.115;
    tint=mix(tint,mix(vec3(.985,.936,.801),vec3(.984,.485,.209),showLine),blueprint);
    tint=mix(tint,vec3(.69,.236,.092),arrival);
    frag=vec4(tint,mix(alpha,.81,arrival));return;
  }
  vec3 N=normalize(n);
  if(dot(N,forward)>.015)N=-N;
  float sunlight=sampleShade(N),lambert=max(0.,dot(N,sun));
  if(exhibit==4){
   float beyond=max(abs(lightCoord.x-.5),abs(lightCoord.y-.5));
   sunlight=mix(sunlight,1.,smoothstep(.451,.496,beyond));
  }
  if(exhibit==3){frag=vec4(lithograph(N,lambert,sunlight),1.);return;}
  if(exhibit==2){frag=vec4(season(N,lambert,sunlight),1.);return;}
  vec3 day=vec3(.992,.969,.916)*(lambert*.32*sunlight);
  float sky=.705+.079*N.y-.044*N.x-.033*N.z;
  vec3 fill=vec3(.987,1.,1.02)*sky;
  float bounce=1.-.078*exp(-4.2*max(0.,pos.y));
  vec3 plaster=vec3(.949,.942,.905);
  vec3 col=mix(plaster,swatch(mat,N),tone)*(day+fill)*bounce;
  col=mix(col,vec3(.927,.919,.873),darken);
  col=mix(col,vec3(.923,.666,.411),arrival*.38);
  if(slab==1&&sketch>.001&&N.y>.93&&local.y>-.005){
    vec2 samplePlan=vec2(1280.-100.*local.x,556.5-100.*local.z)/vec2(1400.,660.);
    float a=texture(planDrawing,samplePlan).a;
    col=mix(col,vec3(.132,.223,.171),a*sketch);
  }
  float leading=1.-smoothstep(.004,.045,limit.x);
  col=mix(col,vec3(.68,.28,.14),.74*leading*smoothstep(.71,.95,arrival));
  col=mix(col,vec3(.092,.20,.205)*(.96+.32*max(0.,dot(N,sun))-.17*N.z),blueprint);
  if(exhibit==4){
    vec3 pearl=mix(vec3(.44,.505,.487),vec3(.85,.913,.894),N.y*.5+.5);
    float face=max(0.,dot(N,-forward));
    float low=1.-smoothstep(-.26,1.63,local.y);
    float rim=pow(1.-clamp(face,0.,1.),4.);
    vec3 warm=vec3(1.,.792,.533);
    vec3 v=normalize(sun-forward);
    float spec=pow(max(0.,dot(normalize(N),v)),18.)*sunlight;
    float fibre=hash(floor(local.x*241.)+19.*floor(local.z*179.)+floor(local.y*123.));
    vec3 lacquer=swatch(mat,N);
    bool seam=mat==3||mat==33||mat==26||mat==34||mat==49||mat==37;
    bool pane=mat==31||mat==32||mat==12;
    if(pane){
     float high=smoothstep(.22,2.7,local.y+.23*local.x);
     lacquer=mix(vec3(.137,.168,.182),vec3(.483,.602,.623),high);
     lacquer+=warm*.16*smoothstep(1.47,1.56,local.y+.198*local.x-.33*local.z);
    }
    vec3 incident=pearl*.64+vec3(.94,.912,.78)*(.76*lambert*sunlight)+warm*.087*(1.-N.y);
    lacquer=pow(max(lacquer,vec3(.001)),vec3(1.07))*incident;
    lacquer+=warm*(spec*(seam?.36:.172)+rim*.091)+vec3(.031,.035,.038);
    lacquer*=1.-.048*low+.017*(fibre-.5);
    col=mix(lacquer,col,blueprint);
  }
  if(exhibit==1&&mat<80&&crop.y>1.2001&&crop.y<3.64){
   float glow=1.-smoothstep(.0,.075,abs(limit.y));
   col=mix(col,vec3(1.,.452,.171),.9*glow);
  }
  frag=vec4(col,1.);
}`;
const vQuad=`#version 300 es
precision highp float;
precision highp int;
out vec2 uv;
void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}`;
const fQuad=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DShadow;
in vec2 uv;
out vec4 frag;
uniform sampler2D colorTex,depthTex;
uniform sampler2DShadow shadow;
uniform vec2 offset,pixel,invSize;
uniform vec3 sun,lightX,lightY,pivot,side,up,forward;
uniform float lensK,amount,pxSize,flatness,blueprint,studio;
uniform int exhibit;
float eyeDepth(float depth){
 float z=depth*2.-1.;return z/(.034-lensK*z);
}
vec3 world(vec2 tc,float z){
 vec2 p=(tc*2.-1.-offset)/pixel;
 return pivot+z*forward+(side*p.x+up*p.y)*(1.+lensK*z);
}
float silhouette(vec2 s,float z,float deg){
 vec2 d=vec2(cos(deg),sin(deg));
 float z1=texture(depthTex,s+d*invSize).r;
 return z1>=.9999?1.:abs(eyeDepth(z1)-z)>.28?1.:0.;
}
float stroke(float v,float w){
 float d=abs(fract(v+.5)-.5);
 float px=clamp(fwidth(v),.0001,.49);
 return (1.-smoothstep(px*(w-.47),px*(w+.47),d))*(1.-smoothstep(.20,.33,px));
}
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 aa(vec2 st,vec3 c){
 vec3 l=texture(colorTex,st-invSize*vec2(1.,0.)).rgb;
 vec3 r=texture(colorTex,st+invSize*vec2(1.,0.)).rgb;
 vec3 t=texture(colorTex,st+invSize*vec2(0.,1.)).rgb;
 vec3 b=texture(colorTex,st-invSize*vec2(0.,1.)).rgb;
 float C=lum(c),L=lum(l),R=lum(r),T=lum(t),B=lum(b);
 float diff=max(max(C,max(T,B)),max(L,R))-min(min(C,min(T,B)),min(L,R));
 if(diff<.053)return c;
 vec2 v=vec2(T-B,L-R);v/=max(max(abs(v.x),abs(v.y)),.025);
 vec3 a=(texture(colorTex,st+v*invSize*.56).rgb+texture(colorTex,st-v*invSize*.56).rgb)*.5;
 return mix(c,mix(a,(t+b+l+r)*.25,.25),.62);
}
void main(){
 float depth=texture(depthTex,uv).r;
 vec3 paper=vec3(.91,.906,.867);
 if(depth>.99997){
   if(exhibit==1||exhibit==2||exhibit==3||exhibit==4){frag=vec4(0.);return;}
   float base=0.;
   vec3 grid=vec3(0.);
   if((flatness<.997||blueprint>.1)&&forward.y<-.09){
     vec2 e=(uv*2.-1.-offset)/pixel;
     vec3 xy=side*e.x+up*e.y;
     float denom=forward.y+lensK*xy.y;
     float z=(-.99-pivot.y-xy.y)/min(denom,-.005);
     vec3 r=world(uv,z)-vec3(5.7,1.3,1.7);
     vec2 ground=r.xz+vec2(-.1,-.565);
     float radial=length(ground);
     float contour=1.-smoothstep(8.5,15.,radial);
     float field=max(stroke(ground.x,.44),stroke(ground.y,.44));
     float major=stroke(radial-7.82,.81)*(1.-smoothstep(.13,.41,abs(radial-7.82)));
     float polar=atan(ground.y,ground.x)*.159154943;
     float compass=(1.-smoothstep(.14,.26,abs(radial-7.82)))*stroke(polar*36.,.78);
     float compassFine=(1.-smoothstep(.04,.12,abs(radial-7.82)))*stroke(polar*180.,.6);
     float wave=stroke(radial-8.135,.49)*(1.-smoothstep(.07,.22,abs(radial-8.135)));
     grid=vec3(field*contour,max(major,max(wave*.58,compass+compassFine*.76)),0.)*studio;
     vec3 coord=vec3(dot(r,lightX)/11.,dot(r,lightY)/11.,-dot(r,sun)/19.)*.5+.5;
     if(all(greaterThan(coord.xy,vec2(.02)))&&all(lessThan(coord.xy,vec2(.98)))){
       for(int i=0;i<16;++i){
        float fi=float(i)+.5;vec2 v=vec2(cos(2.39996*fi),sin(2.39996*fi))*sqrt(fi)*.00165;
        base+=1.-texture(shadow,coord+vec3(v,-.00054));
       }
       base*=(1.-flatness)*.0065;
     }
   }
   vec4 layer=texture(colorTex,uv);
   vec3 col=layer.rgb*(1.-base);
   vec3 pigment=mix(vec3(.275,.314,.295),vec3(.598,.792,.705),blueprint);
   col=mix(col,pigment,.097*grid.x);
   col=mix(col,mix(vec3(.57,.247,.111),vec3(1.,.624,.264),blueprint),.53*grid.y);
   col*=1.-.023*min(1.,dot(uv-.5,uv-.5)*2.5)*studio;
   frag=vec4(mix(col,paper,.0),smoothstep(0.,.9,amount));return;
 }
 float z=eyeDepth(depth);
 vec3 c=aa(uv,texture(colorTex,uv).rgb);
 vec3 p=world(uv,z);
 vec3 N=normalize(cross(dFdx(p),dFdy(p)));
 if(dot(N,forward)>0.)N=-N;
 float radius=clamp(.24*pxSize/(1.+lensK*z),3.,58.);
 float ao=0.;
 for(int i=0;i<12;++i){
   float a=float(i)*2.399963;float len=(float(i)+1.)/12.;
   vec2 tc=uv+vec2(cos(a),sin(a))*invSize*radius*len*len;
   float od=texture(depthTex,tc).r;
   if(od>.9999)continue;
   vec3 r=world(tc,eyeDepth(od))-p;float rho=length(r);
   float norm=dot(N,r)/max(.002,rho);
   ao+=max(0.,norm-.09)*(1.-smoothstep(.015,.38,rho));
 }
 c*=1.-min(ao*.061,.305)*(1.-flatness);
 float hard=silhouette(uv,z,0.)+silhouette(uv,z,1.5708)+silhouette(uv,z,3.1416)+silhouette(uv,z,4.7124);
 c*=1.-min(hard,.95)*(.13+.19*flatness);
 frag=vec4(c,1.);
}`;


// The fitted study camera is orthographic. The last approach is a change to the
// measured lens, then to the identically framed grey render and final image.
function grace(seq,p){
 // A monotone Hermite curve lets the orbit slow as it comes back to the street.
 const n=seq.length-1,i=clamp(Math.floor(p),0,n-1),k=clamp(p-i),r=k*k;
 const slope=t=>{
  if(t===0||t===n)return 0;
  let a=seq[t]-seq[t-1],b=seq[t+1]-seq[t];
  return a*b>0?2*a*b/(a+b):0;
 };
 return mix(seq[i],seq[i+1],r*(3.-2*k))+k*(1-k)*(1-k)*slope(i)+r*(k-1)*slope(i+1);
}
function framing(p,yaw,box,shot){
 const {w,h,centre,area,planW,small}=box;
 const focus=shot.aim,sight=shot.point.map((x,i)=>focus[i]-x),sd=Math.hypot(...sight);
 const end=Math.atan2(sight[0],sight[2]);
 const dock=smooth(4.41,4.76,p),tilt=smooth(4.19,4.76,p);
 const bearing=mix(grace([0,.669,2.724,5.646,5.775,6.12],p)+yaw*(1-smooth(4,4.65,p)),end+tau,tilt);
 const el=mix(curve([90,32,29,53,24,16],p)*Math.PI/180,Math.asin(-sight[1]/sd),tilt);
 const sn=Math.sin(bearing),cs=Math.cos(bearing),se=Math.sin(el),ce=Math.cos(el);
 const forward=[sn*ce,-se,cs*ce],up=[sn*se,ce,cs*se],side=[-cs,0,sn];
 const centreModel=[curve([5.8,6.12,6.0,5.97,6.0,6.05],p),curve([0,.16,.96,.8,2.52,1.67],p),curve([2.265,1.48,1.78,1.91,2.07,2.13],p)];
 const pivot=lerp(centreModel,focus,dock);
 let left=-.05,right=.05,low=-.05,high=.05;
 // Frame the swept corners before a new component enters. Margin grows smoothly
 // across the next fifth of a stage, then follows the actual landing.
 const section=smooth(2,2.567,p)*(1-smooth(3.045,3.376,p));
 for(const part of window.BissenData.movement.actors){
  const [a,b,c,d,x,y,z,dx,dy,dz,r,kind,sx,sy,sz]=part;
  if(p<a-.255)continue;
  const enter=kind===1?1:smooth(a-.255,a-.006,p);
  const drop=1-smooth(a,b,p),resolve=d>0?1-smooth(c,d,p):0;
  let amount=d?resolve+drop*(kind===9?.34:.27):drop;
  let rise=drop*(kind===9?.66:kind===10?1.06:kind===11?1.63:0);
  if(kind===9)rise+=.29*Math.sin(Math.PI*resolve);
  const u=x+dx*amount-pivot[0],v=y+dy*amount+rise-pivot[1],t=z+dz*amount-pivot[2];
  const yaw0=r*drop;
  const len=sn*Math.cos(yaw0)-cs*Math.sin(yaw0),dep=cs*Math.cos(yaw0)+sn*Math.sin(yaw0);
  const w=Math.abs(dep)*sx+Math.abs(len)*sz;
  const h0=(Math.abs(len)*sx+Math.abs(dep)*sz)*se;
  const limit=section>0&&[4,5,6].includes(kind)?mix(3.73,1.32,section)+dy*amount-pivot[1]:200.;
  const midX=side[0]*u+side[2]*t;
  const upper=up[0]*u+up[2]*t;
  left=Math.min(left,(midX-w)*enter);right=Math.max(right,(midX+w)*enter);
  high=Math.max(high,(upper+h0+Math.min(limit,v+sy)*ce)*enter);
  low=Math.min(low,(upper-h0+(v-sy)*ce)*enter);
 }
 const modelW=w*(small?.902:.844),modelH=area*(small?.914:.904);
 const shift=smooth(.04,.323,p);
 const fit=Math.min(modelW/(right-left),modelH/(high-low));
 const px=mix(planW/11.6,fit,shift);
 const frameW=small?w:Math.max(w,h*16/9);
 const pixPer=frameW*shot.lens/(36*sd);
 const pxSize=mix(px,pixPer,dock);
 const midY=mix(centre,(box.top+box.bottom)/2+(high+low)*.5*px,shift);
 const cy=mix(midY,h*.5+(small?(h-frameW*9/16)*.04:0)+frameW*shot.shift,dock);
 const cx=-(right+left)*px/w*shift*(1.-dock);
 return {side,up,forward,pivot,bearing,el,pixel:[2*pxSize/w,2*pxSize/h],offset:[cx,1.-cy*2/h],lensK:dock/sd,pxSize};
}
const lift={
 floor:[0,.49,0,0,0],path:[.53,.968,0,.54,0],landing:[.49,.88,.36,.15,0],terrace:[.495,.91,0,.41,.5],wallL:[.57,.98,0,.54,.39],
 wallStreet:[1.15,1.89,0,1.,-.51],wallRear:[1.,1.62,0,.85,.58],
 wallBedroom:[1.31,1.98,-.53,.54,0],wallGlazed:[1.3,1.94,.53,.54,0],
 divisions:[1.09,1.93,0,.6,0],frames:[2.,2.74,0,1.06,0],furnish:[2.15,2.99,0,.79,0],
 shades:[2.47,2.95,0,.46,0],electrical:[2.46,2.97,0,.46,0],lights:[3.03,3.54,0,1.,0],
 outside:[3.29,3.87,0,.12,-.2],boardsBedroom:[3.11,4.47,-2.16,0,0],boardsGlazed:[3.17,4.47,2.16,0,0],
 boardsRear:[3.15,4.47,0,0,1.96],boardsStreet:[3.27,4.47,0,0,-1.96],
 roof:[3.46,4.52,0,3.55,0],seams:[3.68,4.53,0,3.55,0],rain:[3.8,4.61,.12,1.,0]
};
function motionTable(gl,vertices){
 const {actors,spans}=window.BissenData.movement;
 const ids=new Uint16Array(vertices);
 let a=0;
 for(const [b,index]of spans){
   if(b<=a||b>vertices||index>=actors.length||index>=1024)throw new Error('Part registration');
   ids.fill(index,a,b);a=b;
 }
 if(a!==vertices)throw new Error('Unbound assembly');
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 gl.bufferData(gl.ARRAY_BUFFER,ids,gl.STATIC_DRAW);
 gl.vertexAttribPointer(3,1,gl.UNSIGNED_SHORT,false,2,0);gl.enableVertexAttribArray(3);
 const poses=new Float32Array(256*8*4);
 const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,tex);
 for(const k of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
 gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32F,256,8);gl.activeTexture(gl.TEXTURE0);
 return function solve(p,flight){
  let seated=0,moved=0,hidden=0,active=0,drift=0,rotError=0;
  for(let i=0;i<actors.length;i++){
   const [start,arrive,close,seal,x,y,z,dx,dy,dz,r,kind]=actors[i],j=i*4;
   if(p<=start){poses[j+3]=-1;hidden++;continue}
   const drop=1-smooth(start,arrive,p);
   const resolve=seal>0?1-smooth(close,seal,p):0;
   const distance=seal?resolve+drop*(kind===9?.34:.27):drop;
   let rise=drop*(kind===9?.66:kind===10?1.06:kind===11?1.63:0);
   let turn=r*drop;
   if(kind===9)rise+=.29*Math.sin(Math.PI*resolve);
   let guide=flight?flight(actors[i],i):null;
   if(guide)turn=guide[3];
   const C=Math.cos(turn),S=Math.sin(turn);
   poses[j]=(guide?guide[0]:dx*distance)+x*(1-C)-z*S;
   poses[j+1]=guide?guide[1]:dy*distance+rise;
   poses[j+2]=(guide?guide[2]:dz*distance)+z*(1-C)+x*S;
   poses[j+3]=drop;
   poses[j+4096]=C;poses[j+4097]=S;poses[j+4098]=y-actors[i][13];poses[j+4099]=y+actors[i][13];
   if(guide?guide.some(a=>Math.abs(a)>.00001):distance>.00001)moved++;
   else seated++;
   if(drop>0||resolve>0&&resolve<1)active++;
   drift=Math.max(drift,Math.abs(poses[j]),Math.abs(poses[j+1]),Math.abs(poses[j+2]));
   rotError=Math.max(rotError,Math.abs(poses[j+4096]*poses[j+4096]+poses[j+4097]*poses[j+4097]-1));
  }
  gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,256,8,gl.RGBA,gl.FLOAT,poses);
  gl.activeTexture(gl.TEXTURE0);
  return {seated,moved,active,hidden,drift,rotError,parts:actors.length};
 };
}
function stateFor(key,p,g){
 // Only the drawing cut line clips a room. Each moving object arrives whole.
 let cutY=99;
 if(key.startsWith('wall')&&key!=='wallL'||['divisions','frames','shades','electrical','outside'].includes(key)){
  const section=smooth(2,2.567,p)*(1.-smooth(3.045,3.376,p));
  cutY=mix(3.73,1.32,section);
  if(p<2||p>3.4)cutY=99;
 }
 return {moveBy:[0,0,0],crop:[88,cutY,0,0],slab:key==='floor'?1:0};
}
function buildShader(gl,type,source){
 const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));
 return s;
}
function program(gl,vert,frag){
 const p=gl.createProgram();
 for(const [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
  const s=buildShader(gl,type,src);gl.attachShader(p,s);gl.deleteShader(s)
 }
 gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
 const details={};
 for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
  const u=gl.getActiveUniform(p,i);details[u.name]=[gl.getUniformLocation(p,u.name),u.type]
 }
 return function bind(props){
  gl.useProgram(p);
  for(const name in props){
   if(!details[name])continue;
   const val=props[name],[loc,type]=details[name];
   switch(type){
    case gl.FLOAT:gl.uniform1f(loc,val);break;
    case gl.FLOAT_VEC2:gl.uniform2fv(loc,val);break;
    case gl.FLOAT_VEC3:gl.uniform3fv(loc,val);break;
    case gl.FLOAT_VEC4:gl.uniform4fv(loc,val);break;
    default:gl.uniform1i(loc,val);
   }
  }
 };
}
// Both VAOs reuse the exact packed positions. Only index buffers change between pieces.
function reliefParts(gl,header,cache,vbo,site){
 const info=window.BissenData.outcrop,limits=info.x;
 const geom=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,geom);
 gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(site,0,20*info.vertices),gl.STATIC_DRAW);
 const a={buf:vbo,v:new Float32Array(cache,0,header.vertices*5),f:new Uint32Array(cache,header.vertices*20),groups:Object.values(header.groups).map(v=>v.solid)};
 const b={buf:geom,v:new Float32Array(site,0,info.vertices*5),f:new Uint32Array(site,info.vertices*20),groups:[[0,info.elements]]};
 function split(d,mobile){
  const v=d.v,F=d.f;
  const counts=new Int32Array(4),p=new Int32Array(4);
  let miss=0,source=0;
  let sections=null;
  for(let pass=0;pass<=1;pass++){
   for(const [first,n] of d.groups){
    for(let i=first,end=first+n;i<end;i+=3){
     const x=v[F[i]*5],y=v[F[i+1]*5],z=v[F[i+2]*5];
     const lo=Math.min(x,y,z),hi=Math.max(x,y,z);
     let used=false;
     for(let j=0;j<4;j++){
      if(lo>limits[j+1]+.000003||hi<limits[j]-.000003)continue;
      used=true;
      if(!pass)counts[j]+=3;
      else {
       const data=sections[j],k=p[j];data[k]=F[i];data[k+1]=F[i+1];data[k+2]=F[i+2];p[j]+=3;
      }
     }
     if(!pass){source++;if(!used)miss++}
    }
   }
   if(!pass)sections=Array.from(counts,n=>new Uint32Array(n));
  }
  if(miss||counts.some((n,i)=>n!==p[i]))throw Error('Missing triangles in relief');
  return sections.map(data=>{
   const piece=gl.createVertexArray();gl.bindVertexArray(piece);gl.bindBuffer(gl.ARRAY_BUFFER,d.buf);
   for(const [a,count,type,norm,offset]of [[0,3,gl.FLOAT,false,0],[1,3,gl.SHORT,true,12],[2,1,gl.UNSIGNED_SHORT,false,18]]){
    gl.vertexAttribPointer(a,count,type,norm,20,offset);gl.enableVertexAttribArray(a);
   }
   gl.disableVertexAttribArray(3);
   const triangles=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,triangles);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,data,gl.STATIC_DRAW);
   gl.bindVertexArray(null);return [piece,data.length];
  });
 }
 const house=split(a,false),earth=split(b,true);
 return function render(shift,vs){
   for(let j=0;j<4;j++){
    const moveBy=shift[j];if(!moveBy)continue;
    vs({slab:0,crop:[limits[j],99,limits[j+1],0],moveBy});
    for(const [vao,n]of [house[j],earth[j]]){
     gl.bindVertexArray(vao);gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_INT,0);
    }
   }
 };
}
let xcache=null;
function getSections(){
 if(xcache)return xcache;
 xcache=new Promise((ok,fail)=>{
   const file=document.createElement('script');
   const done=()=>{file.remove();delete window.OutcropBuffer};
   window.OutcropBuffer=src=>{done();ok(unpack(window.BissenData.outcrop,src))};
   file.src='./Gallery/Website/media/outcrop.js';file.async=true;file.onerror=()=>{done();fail(Error('Relief file unavailable'))};
   document.head.append(file);
 });
 return xcache;
}
function pipeline(canvas,header,raw,planImage,site){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
 if(!gl)throw new Error('No WebGL 2 context');
 const vs=program(gl,vMain,fMain),post=program(gl,vQuad,fQuad);
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);
 const vertex=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vertex);
 gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(raw,0,header.vertices*20),gl.STATIC_DRAW);
 for(const [a,count,type,norm,offset]of [[0,3,gl.FLOAT,false,0],[1,3,gl.SHORT,true,12],[2,1,gl.UNSIGNED_SHORT,false,18]]){
  gl.vertexAttribPointer(a,count,type,norm,20,offset);gl.enableVertexAttribArray(a);
 }
 const advance=motionTable(gl,header.vertices);
 const indexBuffer=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);
 const indices=new Uint32Array(raw,header.vertices*20),floats=new Float32Array(raw,0,header.vertices*5);
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
 for(const [key,g]of Object.entries(header.groups)){
  if(!lift[key])throw new Error('Unscheduled group '+key);
  let minX=99,maxX=-99;const [k,n]=g.solid;
  for(let i=k;i<k+n;i+=1){
   const x=floats[indices[i]*5];minX=Math.min(minX,x);maxX=Math.max(maxX,x);
  }
  g.minX=minX;g.maxX=maxX;g.firstVisible=({path:.36,terrace:.31,wallL:.45,landing:.32,wallStreet:1.10,wallRear:1.27,wallBedroom:1.16,wallGlazed:1.25,divisions:1.085,frames:2.04,furnish:2.13,electrical:2.41,shades:2.414,lights:3.021,roof:3.43,seams:3.55,rain:3.58,outside:3.12})[key]??(key.startsWith("boards")?3.09:-2);
 }
 const quads=gl.createVertexArray();gl.bindVertexArray(null);
 const plate=gl.createVertexArray();gl.bindVertexArray(plate);
 const capInfo=window.BissenInterior.sectionCaps;
 const capBuffer=new Float32Array(capInfo.length/3*7);
 for(let i=0,n=0;i<capInfo.length;i+=3,n+=7){
  capBuffer[n]=capInfo[i];capBuffer[n+1]=1.20;capBuffer[n+2]=capInfo[i+1];
  capBuffer[n+4]=1;capBuffer[n+6]=80+capInfo[i+2];
 }
 const capGPU=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,capGPU);gl.bufferData(gl.ARRAY_BUFFER,capBuffer,gl.STATIC_DRAW);
 for(const [i,n,start]of [[0,3,0],[1,3,12],[2,1,24]]){
  gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,28,start);
 }
 gl.disableVertexAttribArray(3);
 gl.vertexAttrib1f(3,window.BissenData.movement.actors.findIndex(a=>a[11]===1));
 gl.bindVertexArray(null);
 const land=gl.createVertexArray();gl.bindVertexArray(land);
 const siteInfo=window.SolarGround;
 const terrain=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,terrain);
 gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(site,0,siteInfo.vertices*20),gl.STATIC_DRAW);
 for(const [a,count,type,norm,offset]of [[0,3,gl.FLOAT,false,0],[1,3,gl.SHORT,true,12],[2,1,gl.UNSIGNED_SHORT,false,18]]){
  gl.vertexAttribPointer(a,count,type,norm,20,offset);gl.enableVertexAttribArray(a);
 }
 const terrainIndex=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,terrainIndex);
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(site,20*siteInfo.vertices,siteInfo.elements),gl.STATIC_DRAW);
 gl.disableVertexAttribArray(3);gl.bindVertexArray(null);
 const tex=gl.TEXTURE_2D,depth=gl.DEPTH_COMPONENT24,colour=gl.RGBA8;
 const fixedSun=normalise([-.596,.94,-.63]);
 function normalise(a){return mul(a,1/Math.hypot(...a))}
 function sunBasis(sun){
  const lightX=normalise([-sun[2],0,sun[0]]);
  const lightY=[-sun[1]*lightX[2],sun[0]*lightX[2]-sun[2]*lightX[0],sun[1]*lightX[0]];
  return {sun,lightX,lightY};
 }
 const fb=gl.FRAMEBUFFER;
 function surface(w,h,type,sh=false){
  const t=gl.createTexture();gl.bindTexture(tex,t);
  const sampling=type===colour||sh?gl.LINEAR:gl.NEAREST;
  gl.texParameteri(tex,gl.TEXTURE_MIN_FILTER,sampling);gl.texParameteri(tex,gl.TEXTURE_MAG_FILTER,sampling);
  gl.texParameteri(tex,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(tex,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  if(sh){
   gl.texParameteri(tex,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
   gl.texParameteri(tex,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
  }
  gl.texStorage2D(tex,1,type,w,h);
  return t;
 }
 const diagram=gl.createTexture();gl.bindTexture(tex,diagram);
 gl.texParameteri(tex,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(tex,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texImage2D(tex,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,planImage);gl.generateMipmap(tex);
 const sunTarget=gl.createFramebuffer(),sunSize=matchMedia('(pointer:coarse)').matches?1536:2048;
 const sunMap=surface(sunSize,sunSize,depth,true),dummy=surface(1,1,depth,true);
 function check(){
  if(gl.checkFramebufferStatus(fb)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('Incomplete offscreen buffer');
 }
 gl.bindFramebuffer(fb,sunTarget);gl.framebufferTexture2D(fb,gl.DEPTH_ATTACHMENT,tex,sunMap,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);check();
 const target=gl.createFramebuffer();let cTex=null,dTex=null,width=0,height=0;
 function size(w,h){
  if(w===width&&h===height)return;
  width=canvas.width=w;height=canvas.height=h;
  gl.bindFramebuffer(fb,target);
  if(cTex)gl.deleteTexture(cTex);if(dTex)gl.deleteTexture(dTex);
  cTex=surface(w,h,colour);dTex=surface(w,h,depth);
  gl.framebufferTexture2D(fb,gl.COLOR_ATTACHMENT0,tex,cTex,0);
  gl.framebufferTexture2D(fb,gl.DEPTH_ATTACHMENT,tex,dTex,0);gl.drawBuffers([gl.COLOR_ATTACHMENT0]);check();
 }
 function bind(slot,object){gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(tex,object)}

 const bufferLimit=Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),gl.getParameter(gl.MAX_TEXTURE_SIZE));
 let latest=null,stats={};
 let through=null,pendingOutcrop=false;
 function prepareOutcrop(){
  if(through||pendingOutcrop)return;
  pendingOutcrop=true;
  getSections().then(bytes=>{
    through=reliefParts(gl,header,raw,vertex,bytes);
    canvas.dataset.strata='ready';
    if(latest?.exhibit===3)draw(latest);
    dispatchEvent(new Event('strata-composed'));
  }).catch(reason=>{canvas.dataset.strata='unavailable';canvas.dataset.cutProblem=String(reason).slice(0,200);dispatchEvent(new Event('strata-composed'))});
 }
 function paint(o){
  const {p,angle,wire,box}=o;
  const exhibit=o.exhibit||0,inside=exhibit===1;
  if(exhibit===3&&!through){prepareOutcrop();return}
  if(gl.isContextLost()||!box.w||!box.h)return;
  // Paint once per display update. Keep exactly the same sampling rate while in motion.
  const scale=Math.min(Math.max(1.72,devicePixelRatio||1),2.5,Math.sqrt(8580000/(box.w*box.h)),bufferLimit/box.w,bufferLimit/box.h);
  gl.activeTexture(gl.TEXTURE0);size(Math.round(box.w*scale),Math.round(box.h*scale));
  const frame=o.frame||framing(p,angle,box,header.shot);
  const motion=advance(p,o.flight);
  const chalk=smooth(3.13,3.93,p)*(1.-smooth(4.486,4.76,p));
  const drawStyle=Math.max(1.-smooth(.28,1.04,p),wire?1:0);
  const actual=sunBasis(o.sun||fixedSun);
  const base={...frame,exhibit,...actual,field:exhibit===3?[...window.BissenData.outcrop.z,1000]:[...siteInfo.centre,siteInfo.radius],lamps:o.lamps||0,pxSize:frame.pxSize*scale,shadow:2,poses:4,blueprint:wire?1:0,studio:smooth(.49,1.14,p)*(1-smooth(4.23,4.728,p))};
  const primitives=[];let triangles=0;
  for(const [key,g]of Object.entries(header.groups)){
   if(p<g.firstVisible)continue;
   if(inside&&['path','terrace','wallL','landing','outside','rain'].includes(key))continue;
   const state=stateFor(key,p,g);
   if(inside)state.crop[1]=o.clip;
   if(state){primitives.push([g,state]);triangles+=g.solid[1]/3}
  }
  function geometry(mode,type){
   vs({drawMode:mode});
   if(exhibit===3){
    if(type==='solid'){through(o.shift,vs);gl.bindVertexArray(vao)}
    return;
   }
   for(const [g,state]of primitives){
    const [offset,length]=g[type];if(!length)continue;
    vs(state);gl.drawElements(type==='solid'?gl.TRIANGLES:gl.LINES,length,gl.UNSIGNED_INT,4*offset);
   }
   if(exhibit===2&&type==='solid'){
    gl.bindVertexArray(land);
    vs({slab:0,crop:[88,120,0,0],moveBy:[0,0,0]});
    gl.drawElements(gl.TRIANGLES,siteInfo.elements,gl.UNSIGNED_INT,0);
    gl.bindVertexArray(vao);
   }
   if(inside&&o.clip<=1.2001&&type==='solid'){
    gl.bindVertexArray(plate);
    vs({slab:0,crop:[88,1.205,0,0],moveBy:[0,0,0]});
    gl.drawArrays(gl.TRIANGLES,0,capInfo.length/3);
    gl.bindVertexArray(vao);
   }
  }
  gl.bindVertexArray(vao);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.clearDepth(1.);
  bind(0,null);bind(1,null);bind(3,diagram);bind(2,dummy);
  gl.viewport(0,0,sunSize,sunSize);gl.bindFramebuffer(fb,sunTarget);gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.1,1.55);
  vs({...base,planDrawing:3,sketch:1.-smooth(.64,1.66,p),showLine:0,darken:.74*drawStyle,ink:wire?.75:exhibit===2?.143:exhibit===4?.195:mix(.24,.76,drawStyle),tone:wire?0:exhibit===4?.987:inside?1:mix(.17,.8,chalk)});
  geometry(1,'solid');
  gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.bindFramebuffer(fb,target);bind(2,sunMap);gl.viewport(0,0,width,height);
  if(wire)gl.clearColor(.044,.109,.115,1);else gl.clearColor(.91,.906,.867,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  geometry(0,'solid');
  gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  geometry(2,'lines');
  if(wire||p<.74){
   gl.disable(gl.DEPTH_TEST);vs({showLine:wire?.83:.4});geometry(4,'lines');
   gl.enable(gl.DEPTH_TEST);geometry(3,'wire');
  }
  gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.bindFramebuffer(fb,null);gl.depthMask(true);
  gl.bindVertexArray(quads);bind(0,cTex);bind(1,dTex);bind(2,sunMap);
  post({...base,invSize:[1/width,1/height],colorTex:0,depthTex:1,flatness:drawStyle,amount:p*3.22});
  gl.drawArrays(gl.TRIANGLES,0,3);
  gl.bindVertexArray(null);gl.activeTexture(gl.TEXTURE0);
  stats={p,exhibit,outcrop:exhibit===3?{shift:o.shift,triangles:window.BissenData.outcrop.triangles}:null,solar:exhibit===2?{sun:actual.sun,lamps:o.lamps,terrain:siteInfo.elements/3}:null,clipped:inside?o.clip:null,triangles,groups:primitives.length,motion,frame,wire,angle,quality:'high',density:scale,pixels:[width,height]};
  canvas.dataset.stats=JSON.stringify(stats);
 }
 function draw(o){
  latest=o;
  paint(o);
 }
 // A draw is requested only when the stage, camera or viewport changes.
 return {draw,paint,prepareOutcrop};
}
function dialCollection(){
 return new Promise((ok,fail)=>{
   const file=document.createElement('script');
   const done=()=>{file.remove();delete window.MeridianData};
   window.MeridianData=bytes=>{done();ok(unpack(window.SolarGround,bytes))};
   file.src='./Gallery/Website/media/sunsite.js';file.async=true;file.onerror=()=>{done();fail(Error('Terrain file missing'))};
   document.head.append(file);
 });
}
async function unpack(h,blob){
 const compressed=typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(blob):(()=>{
  const s=atob(blob),r=new Uint8Array(s.length);
  for(let i=0;i<s.length;++i)r[i]=s.charCodeAt(i);return r
 })();
 const bytes=await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 if(bytes.byteLength!==h.vertices*20+4*h.elements)throw new Error('Incomplete geometry');
 if(window.crypto?.subtle){
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  const check=Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('');
  if(check!==h.geometry)throw new Error('Geometry mismatch');
 }
 return bytes;
}
window.BissenRenderer=function(canvas,status){
 let handle=null,header=null,cache=null,planImage=null,site=null;
 function fail(reason){
  canvas.dataset.problem=String(reason).slice(0,511);
  status('illustrations');
 }
 function init(){
  try{handle=pipeline(canvas,header,cache,planImage,site);status('ready')}catch(e){fail(e)}
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();handle=null;status('illustrations')});
 canvas.addEventListener('webglcontextrestored',()=>{if(header&&cache)init()});
 function load(){
  if(!('WebGL2RenderingContext'in window)||!('DecompressionStream'in window))return status('illustrations');
  if(!canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:false,powerPreference:'high-performance'}))return status('illustrations');
  const script=document.createElement('script'),terrainData=dialCollection();
  window.BissenAssembly=async(h,source)=>{
   try{
    header=h;
    planImage=new Image();planImage.src='data:image/svg+xml;base64,'+window.BissenData.sketch;
    const [expanded,ground]=await Promise.all([unpack(h,source),terrainData,planImage.decode()]);
    cache=expanded;site=ground;init();
   }catch(e){fail(e)}
   finally{script.remove();delete window.BissenAssembly}
  };
  script.src='./Gallery/Website/media/assembly.js';script.async=true;script.onerror=()=>fail('Assembly unavailable');
  document.head.append(script);
 }
 return {load,prepareOutcrop:()=>handle?.prepareOutcrop(),draw:o=>handle?.draw(o)};
};
})();

