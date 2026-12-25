/* Enter the playable window from W01. The sound bank is only opened on request. */
(()=>{
'use strict';
window.BissenResonance=({modal,reduced,playWindow})=>{
 const trigger=document.getElementById('soundWindow'),sheet=document.getElementById('notesPanel');
 if(!trigger||!sheet)return;
 const host=document.getElementById('notesStage'),load=sheet.querySelector('.hear-wait'),alt=load.querySelector('a');
 let frame=null,timer=0;
 function clear(){
  clearTimeout(timer);
  if(frame){frame.remove();frame=null}
  load.hidden=false;alt.hidden=true;sheet.classList.remove('listening')
 }
 sheet.addEventListener('close',()=>{if(!sheet.open)clear()});
 trigger.addEventListener('click',e=>{
  if(e.ctrlKey||e.shiftKey||e.altKey||e.metaKey||!sheet.showModal||e.defaultPrevented)return;
  e.preventDefault();if(sheet.open)return;
  clear();
  trigger.focus({preventScroll:true});modal(sheet);
  frame=document.createElement('iframe');frame.title='Cut line · Play the 35 window parts';
  frame.tabIndex=-1;frame.setAttribute('allow','autoplay');
  frame.src=trigger.href+(reduced()?'#still':'');
  host.appendChild(frame);
  timer=setTimeout(()=>{if(sheet.open&&!sheet.classList.contains('listening'))alt.hidden=false},6950)
 });
 window.addEventListener('message',e=>{
  if(!frame||!sheet.open||e.source!==frame.contentWindow||!e.data||e.data.detail!=='Bissen/W01')return;
  if(e.origin!=='null'&&e.origin!==location.origin)return;
  switch(e.data.action){
   case 'ready':
    clearTimeout(timer);frame.tabIndex=0;
    sheet.classList.add('listening');load.hidden=true;return;
   case 'film':
    sheet.close();clear();trigger.focus({preventScroll:true});playWindow();return;
   case 'return':
    sheet.close();clear();return;
  }
 })
}
})();
