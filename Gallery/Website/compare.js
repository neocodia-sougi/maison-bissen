/* A single video decoder supplies both synchronized views and the selected audio.
   The comparison only allocates a drawing surface while it is in use. */
(()=>{
 'use strict';
 window.BissenCompare=({stage,vid,switchMode,wake})=>{
  const by=k=>document.getElementById(k),button=by('matchLine'),box=by('comparisonSurface'),canvas=by('matchedFrame'),control=by('movingBorder');
  if(!button||!box||!canvas||!control)return null;
  let mode=false,rack=false,x=960,job=0,hand=null,context=null,lastFrame=null,draws=0,ok=false,now=0;
  const bound=v=>Math.max(0,Math.min(1920,Math.round(v)));
  function size(){
   if(!mode)return;
   const a=vid.getBoundingClientRect(),b=stage.getBoundingClientRect();
   const w=Math.min(a.width,a.height*16/9),h=w*9/16;
   Object.assign(box.style,{width:w+'px',height:h+'px',top:(a.y-b.y+(a.height-h)/2)+'px',left:(a.x-b.x+(a.width-w)/2)+'px'});
  }
  function draw(n){
   if(!mode||!context||vid.seeking||vid.readyState<2||vid.videoWidth!==3840||vid.videoHeight!==1080)return;
   if(x>0)context.drawImage(vid,0,0,x,1080,0,0,x,1080);
   if(x<1920)context.drawImage(vid,1920+x,0,1920-x,1080,x,0,1920-x,1080);
   lastFrame=n??Math.floor(vid.currentTime*25+.00001);draws++;
   if(!ok){ok=true;box.dataset.ready='true'}
  }
  function sample(n){
   now=n;if(!mode||n===lastFrame)return;
   draw(n);
  }
  function reveal(v){
   x=bound(v);const q=Math.round(x*100/1920);
   box.style.setProperty('--at-ink',(100*x/1920)+'%');
   control.setAttribute('aria-valuenow',q);
   control.setAttribute('aria-valuetext',q+'% drawing, '+(100-q)+'% render');
   draw(lastFrame);wake();
  }
  function touched(e){
   const b=box.getBoundingClientRect();if(!b.width)return;
   reveal(1920*(e.clientX-b.x)/b.width);
  }
  control.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0||!mode||!ok)return;
   hand=e.pointerId;control.setPointerCapture(hand);touched(e);
  });
  control.addEventListener('pointermove',e=>{if(hand===e.pointerId)touched(e)});
  for(const type of ['pointerup','lostpointercapture','pointercancel'])control.addEventListener(type,e=>{if(hand===e.pointerId)hand=null});
  control.ondblclick=e=>{e.preventDefault();reveal(960)};
  control.addEventListener('keydown',e=>{
   const dx=e.shiftKey?192:19.2;
   if(e.key==='Home')reveal(0);
   else if(e.key==='End')reveal(1920);
   else if(e.key==='ArrowLeft')reveal(x-dx);
   else if(e.key==='ArrowRight')reveal(x+dx);
   else return;
   e.preventDefault();e.stopPropagation()
  });
  function display(){
   stage.classList.toggle('has-ink',rack);
   stage.classList.toggle('using-ink',mode);
   button.hidden=!rack;
   button.setAttribute('aria-pressed',mode);
   const name=mode?'Return to the original render':'Compare drawing and render';
   button.title=name+' (D)';button.setAttribute('aria-label',name);
   box.hidden=!mode;control.tabIndex=mode?0:-1;
   delete box.dataset.ready;lastFrame=null;ok=false;hand=null;
   if(!mode){
    if(context){canvas.width=1;canvas.height=1;context=null}
    if(job)cancelAnimationFrame(job);job=0;return;
   }
   if(!context){
    canvas.width=1920;canvas.height=1080;
    context=canvas.getContext('2d',{alpha:false});
   }
   size();job=requestAnimationFrame(()=>{size();job=0});
  }
  function configure(movie,url,track){
   rack=!!(movie?.id==='slope'&&movie.ink?.length===2);
   if(!rack)mode=false;
   display();
   if(mode)return movie.ink[track===1?1:0];
   return url;
  }
  function set(){
   if(!rack)return;
   mode=!mode;switchMode();
  }
  function reset(){
   mode=false;rack=false;display();
  }
  function fail(){
   if(!mode)return false;
   mode=false;rack=false;display();return true;
  }
  function freeze(){
   return !box.hidden&&ok&&context?canvas:vid;
  }
  function update(){
   if(!mode)return;
   size();draw();
  }
  function metrics(){
   return {mode,rack,divider:x,ready:ok,presented:lastFrame,total:draws,size:[canvas.width,canvas.height],source:[vid.videoWidth,vid.videoHeight],transport:now}
  }
  button.onclick=set;
  for(const ev of ['seeked','loadeddata','canplay','pause'])vid.addEventListener(ev,update);
  document.addEventListener('fullscreenchange',size);
  window.addEventListener('resize',size,{passive:true});
  new ResizeObserver(size).observe(vid);
  window.BissenJoin=metrics;
  return {configure,sample,freeze,reset,fail,set,metrics};
 };
})();
