/* Passing through  /  coordinates for the four travelling detail studies.
   In the film gate, use the actual lens and camera shift. Move the lens away from the contact
   sheet on a helical track. The subject's scale remains metric, including on a phone. */
(()=>{
'use strict';
const {body,studio,subjects,calc}=window.BissenCompany;
const {sum,diff,scale,dot,norm,unit,point,mix,blend,smooth,clamp}=calc,rad=180/Math.PI;
const looks={
 '01':{stamp:69,rate:.16,corner:[.044,.126,.184],halo:[.62,.75,.812],size:1.04,
  road:[.18,.21,.23],axis:[185,46,124,39,49,60],lamp:[.64,.77,.431],aim:[-.031,.006,0]},
 '02':{stamp:33,rate:.31,corner:[.044,.094,.084],halo:[.337,.525,.397],size:1.21,
  road:[.109,.158,.115],axis:[201,9,142,14,54,24],lamp:[.57,.82,.59],aim:[-.07,.77,0]},
 '04':{stamp:37,rate:.33,corner:[.171,.051,.035],halo:[.825,.356,.148],size:.949,
  road:[.32,.167,.123],axis:[155,7,212,16,351,7],lamp:[.36,.74,.72],aim:[-.016,.842,0]},
 '11':{stamp:54,rate:.45,corner:[.045,.067,.111],halo:[.415,.446,.575],size:1.04,
  road:[.24,.24,.21],axis:[162,10,124,22,25,11],lamp:[.61,.71,.67],aim:[-6.64,1.96,0]}
};
const entries=Object.keys(looks).sort();
// The deck keeps a hard 16:9 aperture on all screens. The margin under it belongs to the controls.
function page(w,h){
 const tall=w/h<1.064,small=h<577;
 const cx=tall?.5:small?.671:.645,cy=tall?.535:small?.493:.489;
 const width=tall?Math.min(w*.902,h*.655):Math.min(w*(small?.551:.589),h*(small?.908:1.035));
 return {w,h,tall,small,centre:[cx,cy],plate:[cx*w-width*.5,cy*h-width*9/32,width,width*9/16]}
}
function register(pose,deck){
 const v=studio(pose,{offset:looks[pose.key].aim}),lens=pose.lens;
 const off=diff(v.aim,lens.eye),depth=dot(off,lens.forward);
 const [x,y,w,h]=deck.plate,ppu=w*lens.mm/36;
 const initial=[((.5-lens.shift[0])*w+x)/deck.w,((.5+lens.shift[1]*16/9)*h+y)/deck.h];
 const yaw=rad*Math.atan2(-dot(v.x,lens.forward),-dot(v.z,lens.forward));
 const pitch=rad*Math.asin(-lens.forward[1]);
 return {frame:pose.frame,pose:v,aim:sum(lens.eye,scale(lens.forward,depth)),yaw:yaw<0?yaw+360:yaw,pitch,
   distance:depth/v.width,area:ppu*v.width/depth,centre:initial}
}
const travel=(a,b,t)=>a*Math.pow(b/a,t);
function roadshow(model,frame,deck,params={}){
 const key=model.id,index=entries.indexOf(key),look=looks[key],p=params.p??.44;
 const {w,h,centre,tall,small}=deck;
 const film=clamp(params.match??0);
 const anchor=body(model,frame),st=studio(anchor,{offset:look.aim});
 const q=look.axis,join=smooth(.03,.54,p),second=smooth(.57,.96,p);
 const pitch=clamp(mix(mix(q[1],q[3],join),q[5],second)+(params.pitch||0),key==='01'?-64:1.6,76);
 const yaw=mix(mix(q[0],q[2],join),q[4],second)+(params.yaw||0);
 const isBird=index===0,train=index===3,rider=index===2,auto=index===1;
 const lean=clamp(Math.abs(Math.sin(yaw/rad)));
 const spread=tall?
   Math.min(w*(isBird?1.074:rider?1.01:.986),h*(isBird?.511:rider?.48:train?.687:.605)):
   Math.min(w*(isBird?.632:rider?.574:train?.617:.635),
     h*(isBird?.979:rider?.837:train?1.39:1.151));
 const follow=lean*lean;
 // Avoid shrinking end-on views to a distant speck. A tighter lens can follow the cab.
 const rack=auto?1.+follow*.121:train?1.+follow*.257:isBird?1.+.037*follow:1.;
 const distance=auto?1.471:train?1.356:rider?1.536:1.41;
 const magnify=params.magnify||1;
 const c=[centre[0]-(rider?.019:0)*(tall?0:1),centre[1]+(train?.003:0)];
 const out={w,h,frame,distance,centre:c,aim:st.aim,yaw,pitch,area:spread*rack*magnify,
   halo:look.halo,corner:look.corner,lamp:look.lamp,road:look.road,
   street:false,bounds:1.,veil:1.-film,track:params.track??1,stroke:params.stroke||1};
 if(film>1.e-6){
  const init=register(anchor,deck);
  if(init.distance<.05||!isFinite(init.area))throw Error('The exposure must face the film camera');
  const yaw0=init.yaw+360*Math.round((yaw-init.yaw)/360);
  out.distance=travel(distance,init.distance,film);
  out.yaw=mix(yaw,yaw0,film);out.pitch=mix(pitch,init.pitch,film);
  out.area=travel(out.area,init.area,film);
  out.centre=blend(c,init.centre,film);
  // Express the offset in the current camera plane so the aperture opens around its own subject.
  const rel=diff(init.aim,st.aim);
  const lens=studio(anchor,out);
  const fraction=film*init.area/out.area;
  out.aim=sum(st.aim,scale(sum(scale(lens.right,dot(rel,anchor.lens.right)),scale(lens.above,dot(rel,anchor.lens.above))),fraction))
 }
 return out
}
function project(v,settings,camera){
 const q=diff(v,camera.aim),d=1.+dot(q,camera.view)/camera.range;
 const z=settings.area/(camera.width*d);
 return [settings.centre[0]*settings.w+z*dot(q,camera.right),settings.centre[1]*settings.h-z*dot(q,camera.above),d]
}
window.BissenFocus={looks,entries,page,register,roadshow,project};
})();
