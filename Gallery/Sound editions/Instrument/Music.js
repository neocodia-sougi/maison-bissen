/* Cut line. All notes and the two tracks are from one measured 48 kHz session. */
(()=>{
'use strict';
function seconds(context){
 // Where available use the converter clock, so the first frame meets the sound at the speakers.
 const t=context.getOutputTimestamp?.();
 if(t&&t.contextTime>0&&t.performanceTime>0&&Math.abs(performance.now()-t.performanceTime)<250){
  return Math.min(context.currentTime,t.contextTime+Math.max(0,performance.now()-t.performanceTime)*.001)
 }
 return Math.max(0,context.currentTime-(context.outputLatency||0)-(context.baseLatency||0))
}
function binary(text){
 const raw=atob(text),a=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)a[i]=raw.charCodeAt(i);
 return a.buffer
}
function convert(c,track,hz){
 const packed=track.buffer;
 const bytes=new Int16Array(binary(packed.pcm)),scale=new Float32Array(binary(packed.curve));
 if(bytes.length!==packed.length*2||scale.length!==Math.ceil(packed.length/packed.unit))throw Error('Incomplete note');
 const audio=c.createBuffer(2,packed.length,hz);
 const L=audio.getChannelData(0),R=audio.getChannelData(1);
 let n=0,k=0;
 for(let a=0;a<scale.length;a++){
  const stop=Math.min(n+packed.unit,packed.length),m=scale[a];
  for(;n<stop;n++){L[n]=bytes[k++]*m;R[n]=bytes[k++]*m}
 }
 return audio
}
function instrument(d,onchange){
 const rate=d.sampleRate,total=d.stop-d.onset;
 let mix='solo',c,manual,bus,pipes={},begins=0,cursor=0,token=0,live=false;
 const voices=[],buffers=new Map();
 function init(){
  if(!c){
   const Audio=window.AudioContext||window.webkitAudioContext;
   if(!Audio)throw Error('Audio unavailable');
   c=new Audio({latencyHint:'interactive'});
   manual=c.createDynamicsCompressor();
   manual.threshold.value=-5.;manual.ratio.value=7.6;manual.attack.value=.0018;manual.release.value=.088;manual.knee.value=6;
   bus=c.createGain();bus.gain.value=.93;bus.connect(c.destination);manual.connect(bus);
  }
  if(c.state!=='running')c.resume().catch(()=>onchange('blocked'));
  return c
 }
 function get(key){
  if(!buffers.has(key)){
   const piece=typeof key==='string'?d.arrangements[key]:d.keys[key];
   buffers.set(key,convert(c,piece,rate))
  }
  return buffers.get(key)
 }
 function trim(key){return key===mix?(key==='solo'?1.32:1):0}
 function disconnect(v){
  v.source.onended=null;
  try{v.source.disconnect();v.gain.disconnect()}catch{}
 }
 function fade(v,when,duration=.034){
  v.gain.gain.cancelScheduledValues(when);
  v.gain.gain.setTargetAtTime(0,when,duration*.22);
  try{v.source.stop(when+duration)}catch{}
 }
 function strike(index){
  init();
  if(live)pause();
  const t=c.currentTime,source=c.createBufferSource(),gain=c.createGain();
  source.buffer=get(index);source.connect(gain);gain.connect(manual);
  const a=d.keys[index],b={key:index,source,gain,at:t};
  const u=Math.min(1.89,.25/a.peak);
  gain.gain.value=u;
  if(voices.length>8)fade(voices[0],t,.073);
  for(const v of voices)if(v.key===index)fade(v,t,.028);
  source.onended=()=>{const j=voices.indexOf(b);if(j>=0)voices.splice(j,1);disconnect(b)};
  voices.push(b);
  source.start(t,Math.max(0,a.attack-64)/rate);
  onchange('strike')
 }
 function position(){
  if(live){
   const q=Math.floor((seconds(c)-begins)*rate);
   cursor=Math.min(total,Math.max(cursor,q));
  }
  return cursor
 }
 function start(){
  init();
  if(live)return;
  if(cursor>=total-240)cursor=0;
  const mine=++token;
  for(const key of ['solo','room']){
   const source=c.createBufferSource(),gain=c.createGain();
   source.buffer=get(key);source.connect(gain);gain.connect(bus);
   const v={source,gain};
   source.onended=()=>{disconnect(v);if(mine===token)onchange('tail')};
   pipes[key]=v
  }
  for(const b of voices)fade(b,c.currentTime,.054);
  const t=c.currentTime+.035;
  for(const [k,v]of Object.entries(pipes)){
   v.gain.gain.value=0;v.gain.gain.setValueAtTime(0,t);
   v.gain.gain.linearRampToValueAtTime(trim(k),t+.016);
   v.source.start(t,cursor/rate)
  }
  begins=t-cursor/rate;live=true;
  onchange('play')
 }
 function pause(){
  if(!live)return;
  position();live=false;token++;
  for(const v of Object.values(pipes))fade(v,c.currentTime);
  pipes={};onchange('pause')
 }
 function state(){
  position();
  if(live&&cursor>=total){live=false;token++;cursor=total;pipes={};onchange('end')}
  return {cursor,total,live,mix}
 }
 function choose(key){
  if(!['solo','room'].includes(key))return;
  mix=key;
  if(live)for(const [k,v]of Object.entries(pipes)){
   const now=c.currentTime;
   v.gain.gain.cancelScheduledValues(now);
   v.gain.gain.setTargetAtTime(trim(k),now,.016)
  }
  onchange('track')
 }
 function reset(){
  if(live)pause();
  cursor=0;onchange('reset')
 }
 function quiet(){
  if(!c)return;
  if(live)pause();
  for(const b of voices)fade(b,c.currentTime)
 }
 function close(){
  quiet();
  if(c&&c.state!=='closed')c.close().catch(()=>{});
  c=undefined;buffers.clear()
 }
 return {start,pause,reset,strike,choose,state,quiet,close,rate,live:()=>live,
  inspect:()=>({state:c?.state||'empty',rate:c?.sampleRate||0,voices:voices.length,decoded:buffers.size/1,cursor:position(),mix,token})}
}
window.W01Music={instrument,convert}
})();