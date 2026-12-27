// Synthetic contact acoustics: helmet/structure transmission is not airborne
// sound propagating in vacuum. A dropped tool, not in contact with the
// astronaut, makes no artificial airborne impact outside.
function noiseBuffer(ctx){
 const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.27),ctx.sampleRate),d=b.getChannelData(0);
 for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1);return b;
}
export function createLunarSound(engine,{isVacuum,isGrounded}){
 const ctx=()=>engine.audio.ctx;let noise=null,previous=null,walkingTime=0,foot=0;
 function contact(kind='step',muffled=isVacuum()){
  // All footsteps in vacuum (including ladder motion) are silent.
  if(kind==='step'&&(muffled||isVacuum()))return;
  const c=ctx();if(!c||c.state!=='running')return;
  if(!noise||noise.sampleRate!==c.sampleRate)noise=noiseBuffer(c);
  const now=c.currentTime,src=c.createBufferSource();src.buffer=noise;
  const filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=muffled?165:kind==='hammer'?2800:kind==='step'?1100:1600;filter.Q.value=.6;
  const g=c.createGain(),duration=kind==='hammer'?.22:kind==='step'?.24:.085;
  g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(muffled?(kind==='step'?.24:.13):kind==='hammer'?.25:.21,now+.009);
  g.gain.exponentialRampToValueAtTime(.0001,now+duration);
  src.connect(filter).connect(g);const pan=kind==='step'&&c.createStereoPanner?c.createStereoPanner():null;if(pan){pan.pan.value=foot%2?.30:-.30;g.connect(pan).connect(c.destination);}else g.connect(c.destination);src.start(now);src.stop(now+duration+.025);src.onended=()=>{src.disconnect();filter.disconnect();g.disconnect();pan?.disconnect();};
  engine.audio.tone(muffled?(kind==='step'?(foot%2?79:68):72):kind==='hammer'?210:115,muffled?39:kind==='hammer'?76:52,duration,muffled?.065:kind==='hammer'?.10:.075,'triangle');
  if(kind==='hammer'&&!muffled)engine.audio.tone(620,235,.11,.035,'sine',.014);
 }
 const old=engine.audio.contactOverride;
 engine.audio.contactOverride=name=>{if(isVacuum()&&(name==='click'||name==='drop'||name==='key')){contact('touch',true);return true;}return old?.(name)===true;};
 // Preserve the pressurised cabin cadence (0.69/1.55 s),
 // independently of the player's actual walking speed. The distance check
 // only detects real movement, not cadence: no steps at a wall or in a jump.
 return {contact,update(active,climbing=false,dt=0){
  const p=engine.camera.position;
  if(!active||engine.labWork||climbing||isVacuum()){previous=p.clone();walkingTime=0;return;}
  if(previous){
   const delta=Math.hypot(p.x-previous.x,p.z-previous.z);
   if(delta>=.85||!isGrounded())walkingTime=0;
   else if(delta>1e-5){
    walkingTime+=dt;
    const interval=.69/1.55;
    if(walkingTime>=interval){walkingTime%=interval;foot++;contact('step');}
   }
  }
  previous=p.clone();
 },dispose(){engine.audio.contactOverride=old;previous=null;noise=null;}};
}
