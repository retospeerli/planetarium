// Local MP3s only. A new station pauses the previous one; no audio from a
// station continues into another level. Files may be added later.
import {EARTH_DAY_AUDIO} from './earth-day-narration.js?v=1.36';
export const AUDIO_FILES=Object.freeze({Sun:'sun',Mercury:'mercury',Venus:'venus',Earth:'earth',Mars:'mars',Jupiter:'jupiter',Saturn:'saturn',Uranus:'uranus',Neptune:'neptun'});
export function createPlanetAudio(){
 const audio=new Audio();audio.preload='none';let key=null,revision=0,message='',until=0,audible=false;
 const markOn=()=>{audible=true;},markOff=()=>{audible=false;};
 audio.addEventListener('playing',markOn);for(const event of ['pause','ended','waiting','error','emptied'])audio.addEventListener(event,markOff);
 function notify(t){message=t;until=performance.now()+4500;}
 function toggle(k,name,restart=false){
  const src='./assets/'+(k==='EarthDay'?EARTH_DAY_AUDIO:AUDIO_FILES[k])+'.mp3';
  if(key===k&&!audio.paused&&!restart){audio.pause();audible=false;notify(name+' · Audio pausiert.');return 'paused';}
  if(key!==k||restart){audio.pause();audible=false;audio.src=src;key=k;}
  const r=++revision;audio.play().then(()=>{if(r===revision)notify(name+' · Hörtext läuft.');}).catch(()=>{if(r===revision)notify('Hördatei noch nicht verfügbar: '+src);});
  return 'playing';
 }
 return {toggle,pause(){revision++;audio.pause();audible=false;},startEarthDay(){return toggle('EarthDay','Erdtag',true);},
  get earthDayTime(){return key==='EarthDay'?audio.currentTime:null;},
  get earthDayEnded(){return key==='EarthDay'&&audio.ended;},
  get message(){return performance.now()<until?message:'';},get key(){return key;},get playing(){return audible&&!audio.paused&&!audio.ended&&!audio.error;},get progress(){return Number.isFinite(audio.duration)&&audio.duration>0?audio.currentTime/audio.duration:null;},dispose(){revision++;audible=false;audio.pause();audio.removeEventListener('playing',markOn);for(const event of ['pause','ended','waiting','error','emptied'])audio.removeEventListener(event,markOff);audio.removeAttribute('src');audio.load();}};
}
