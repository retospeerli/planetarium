// The geometry clock still uses the original earth-day-physics model.
// The seven recordings are played at their original rate; only movement
// is stopped or slowed. Every intermediate cue is an exact WOZ marker.
import {EARTH_DAY_MARKS,SIDEREAL_SECONDS} from './earth-day-physics.js?v=1.34';
export const EARTH_DAY_CLIPS=Object.freeze({
 intro:'siderisch-vor-dem-start.mp3',
 start:'start.mp3',
 afternoon:'14-uhr.mp3',
 midnight:'mitternacht-0uhr.mp3',
 sidereal:'23-56-uhr-sterntag.mp3',
 last:'die-letzten-minuten.mp3',
 explanation:'erklaerung.mp3'
});
const base='./assets/audio/sterntag/';
export const ROTATION_DURATION=79;
const fullTurn=36,restStart=41,solarEnd=48;
const atHour=clock=>fullTurn*EARTH_DAY_MARKS.find(m=>m.kind==='hour'&&m.clock===clock).seconds/SIDEREAL_SECONDS;
export const ROTATION_CUES=Object.freeze([
 Object.freeze({clip:'afternoon',elapsed:atHour('14:00')}),
 Object.freeze({clip:'midnight',elapsed:atHour('00:00')}),
 Object.freeze({clip:'sidereal',elapsed:fullTurn})
]);
export function createEarthDaySequence({makeAudio=()=>new Audio()}={}){
 const clips=Object.fromEntries(Object.entries(EARTH_DAY_CLIPS).map(([key,file])=>{
  const a=makeAudio();a.preload='auto';a.src=base+file;return [key,a];
 }));
 let stage='idle',elapsed=0,nextCue=0,current=null,ready=false,ticket=0,error='',disposed=false;
 const active=()=>!['idle','cancelled','done','error'].includes(stage);
 function stopClip(){
  ++ticket;
  current?.pause();current=null;ready=false;
 }
 function fail(key){
  stopClip();stage='error';error='Erdtag: Hördatei nicht abspielbar ('+EARTH_DAY_CLIPS[key]+'). Starte den Versuch erneut.';
 }
 function play(key){
  stopClip();
  current=clips[key];const a=current,r=ticket;
  try{
   a.currentTime=0;
   // No playbackRate, defaultPlaybackRate, offset trim or time stretching.
   // A resolved play promise confirms playback has actually begun.
   Promise.resolve(a.play()).then(()=>{
    if(!disposed&&ticket===r&&current===a)ready=true;
   }).catch(()=>{if(!disposed&&ticket===r&&current===a)fail(key);});
  }catch{if(!disposed&&ticket===r)fail(key);}
 }
 function cancel(){
  stopClip();
  if(stage!=='idle'&&stage!=='done')stage='cancelled';
  error='';
 }
 function start(){
  if(disposed)return;
  cancel();stage='intro';elapsed=0;nextCue=0;play('intro');
 }
 function cue(){
  const phase=stage==='intro'||stage==='starting'?'waiting':
   stage==='rotation'?'rotating':stage==='sidereal'?'sidereal':
   stage==='last'?'rest':stage==='explanation'||stage==='done'?'solar':stage;
  return {phase,elapsed,record:['rotation','sidereal','last','explanation','done'].includes(stage)};
 }
 function update(dt){
  if(disposed||!active())return cue();
  if(current?.error){
   const key=Object.keys(clips).find(k=>clips[k]===current);
   fail(key);return cue();
  }
  if(stage==='intro'){
   if(current?.ended){stage='starting';play('start');}
   return cue();
  }
  if(stage==='starting'){
   if(ready)stage='rotation';
   return cue();
  }
  if(stage==='rotation'){
   const mark=ROTATION_CUES[nextCue];
   const target=elapsed+Math.max(0,Number.isFinite(dt)?dt:0)*fullTurn/ROTATION_DURATION;
   if(target+1e-10>=mark.elapsed){
    // Display exactly 14:00 / 00:00 / the completed stellar rotation on
    // the frame that starts the corresponding recording. Only the final
    // sidereal marker changes the motion state.
    elapsed=mark.elapsed;++nextCue;
    if(mark.clip==='sidereal')stage='sidereal';
    play(mark.clip);
   }else elapsed=target;
   return cue();
  }
  if(stage==='sidereal'){
   if(current?.ended){stage='last';elapsed=restStart;play('last');}
   return cue();
  }
  if(stage==='last'){
   if(current?.ended){
    elapsed=solarEnd;stage='explanation';play('explanation');
   }else if(ready&&Number.isFinite(current.duration)&&current.duration>0){
    const ratio=Math.max(0,Math.min(1,current.currentTime/current.duration));
    elapsed=restStart+(solarEnd-restStart)*ratio;
   }
   return cue();
  }
  if(stage==='explanation'&&current?.ended){stopClip();stage='done';}
  return cue();
 }
 return {start,update,cancel,get active(){return active();},get error(){return error;},get stage(){return stage;},
  dispose(){disposed=true;cancel();for(const a of Object.values(clips)){a.pause();a.removeAttribute('src');a.load();}}};
}
