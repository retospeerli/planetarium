// All durations in seconds, all lift travel in metres. No new music.
import {THREE} from './engine.js?v=5.25';
export const LIFT_SPEED=4;
export const LIFT_AUDIO={close:4.749,start:3.4,brake:3,open:4};
export function liftTimeline(distance,t){
 const a=LIFT_AUDIO,travel=Math.abs(distance)/LIFT_SPEED,close=a.close,start=close+a.start,end=start+travel,braked=end+a.brake,done=braked+a.open;
 return {phase:t<close?'close':t<start?'start':t<end?'travel':t<braked?'brake':t<done?'open':'done',
 offset:t<close?t:t<start?t-close:t<end?t-start:t<braked?t-end:t-braked,
 distance:Math.min(Math.abs(distance),Math.max(0,t-start)*LIFT_SPEED)*Math.sign(distance),
 closing:Math.min(1,t/close),opening:Math.min(1,Math.max(0,(t-braked)/a.open)),duration:done};
}
export function createTransferAudio(engine){
 const ctx=engine.audio?.ctx,base='./assets/audio/launch/',buffers=new Map();let active=null,disposed=false,pending=false;
 const files={buggy:'buggy.mp3',close:'lift-close.wav',start:'lift-start.wav',travel:'lift-travel.wav',brake:'lift-brake.wav',open:'lift-open.wav'};
 const prepare=()=>{if(!ctx||pending||disposed)return;pending=true;for(const [key,file] of Object.entries(files))fetch(base+file).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer();}).then(b=>ctx.decodeAudioData(b)).then(b=>{if(!disposed)buffers.set(key,b);}).catch(e=>console.warn('Transfergeräusch '+file,e));};
 function stop(){if(!active)return;try{active.gain.gain.setTargetAtTime(0,ctx.currentTime,.025);active.source.stop(ctx.currentTime+.10);}catch{}active=null;}
 function update(key,offset=0,volume=1){
  if(!ctx||disposed)return;prepare();
  if(!key||ctx.state!=='running'){stop();return;}
  if(active?.key===key){active.gain.gain.setTargetAtTime(volume,ctx.currentTime,.07);return;}
  stop();const buffer=buffers.get(key);if(!buffer)return;
  const loop=key==='travel'||key==='buggy';if(!loop&&offset>=buffer.duration)return;
  const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;source.loop=loop;gain.gain.value=0;source.connect(gain);gain.connect(ctx.destination);
  gain.gain.setTargetAtTime(volume,ctx.currentTime,.025);source.start(0,loop?Math.max(0,offset)%buffer.duration:Math.max(0,offset));
  active={key,source,gain};source.onended=()=>{source.disconnect();gain.disconnect();if(active?.source===source)active=null;};
 }
 prepare();return {update,prepare,dispose(){disposed=true;stop();buffers.clear();}};
}
export function makeLiftDisplay(car,rocketName){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=448;const c=canvas.getContext('2d');
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
 const frame=new THREE.Mesh(new THREE.BoxGeometry(.89,.395,.052),new THREE.MeshStandardMaterial({color:0x15191e,roughness:.38,metalness:.52}));frame.position.set(0,1.96,-1.108);car.add(frame);
 const face=new THREE.Mesh(new THREE.PlaneGeometry(.83,.347),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));face.position.z=.027;frame.add(face);
 let last='';return {set(height,status){const value=Math.max(0,height).toFixed(1),key=value+status;if(key===last)return;last=key;
  c.fillStyle='#080d13';c.fillRect(0,0,1024,448);c.strokeStyle='#243c4a';c.lineWidth=5;c.strokeRect(16,16,992,416);
  c.fillStyle='#a8c8dc';c.font='bold 37px Arial';c.fillText(rocketName.toUpperCase(),49,68);c.fillStyle='#456372';c.fillRect(49,94,926,2);
  c.font='26px Arial';c.fillStyle='#7494a8';c.fillText('HÖHE ÜBER BODEN',50,146);
  c.textAlign='right';c.font='bold 156px monospace';c.fillStyle='#70e4ff';c.shadowColor='#24b7ed';c.shadowBlur=11;c.fillText(value,807,308);c.shadowBlur=0;c.font='bold 76px Arial';c.fillText('m',945,306);c.textAlign='left';
  c.fillStyle='#355260';c.fillRect(49,342,926,2);c.fillStyle='#c6d9e4';c.font='bold 31px Arial';c.fillText(status.toUpperCase(),49,400);tex.needsUpdate=true;
 }}; 
}
