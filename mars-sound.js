// Die Marsatmosphäre ist dünn, aber nicht leer. Live WebAudio Foley:
// cabin surfaces / suit-conducted sand / wind / mechanical servomotors.
// No external requests, music, or per-frame creation of audio buffers.
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
export function createMarsSound(engine,{pressure,grounded,doors,motor,storm=()=>0}){
 const ctx=()=>engine.audio.ctx;let c=null,noise=null,bed=null,servo=null,previous=null,stepClock=0,foot=0,wasGrounded=true,elapsed=0,disposed=false;const lastDoors=new Map(),tails=new Set();
 const old=engine.audio.contactOverride;
 function active(){return engine.state==='playing'||engine.state==='escaping';}
 function gap(p){const q=engine.camera.position;return Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z);}
 function init(){const ac=ctx();if(disposed||!ac||ac.state!=='running')return false;if(c===ac&&noise)return true;
  c=ac;noise=c.createBuffer(1,Math.ceil(c.sampleRate*4),c.sampleRate);const b=noise.getChannelData(0);let s=0x5091;
  for(let i=0;i<b.length;i++){s=(Math.imul(s,1664525)+1013904223)>>>0;b[i]=s/2147483648-1;}
  const loop=(freq,gain)=>{const src=c.createBufferSource(),filter=c.createBiquadFilter(),g=c.createGain();src.buffer=noise;src.loop=true;filter.type='lowpass';filter.frequency.value=freq;g.gain.value=gain;src.connect(filter).connect(g).connect(c.destination);src.start();return {src,filter,g};};
  bed=loop(360,0);const mechanical=loop(900,0),osc=c.createOscillator(),oscGain=c.createGain(),osc2=c.createOscillator(),gain2=c.createGain();
  osc.type='triangle';osc.frequency.value=170;oscGain.gain.value=0;osc.connect(oscGain).connect(c.destination);osc.start();
  osc2.type='sine';osc2.frequency.value=380;gain2.gain.value=0;osc2.connect(gain2).connect(c.destination);osc2.start();
  servo={...mechanical,osc,oscGain,osc2,gain2};return true;
 }
 function contact(kind='click',{spacePressure=pressure(),volume=1,delay=0}={}){
  if(!init()||!active())return;
  const p=clamp(spacePressure),outside=1-p,t=c.currentTime+delay;
  const spec={step:[.23,.22,2350,390,75],landing:[.28,.29,1900,330,65],click:[.075,.16,2900,500,105],key:[.045,.105,4400,620,190],drop:[.23,.23,2200,330,72],latch:[.15,.24,2600,450,85],touch:[.10,.13,2250,420,100]}[kind]??[.10,.13,2250,420,100];
  const [dur,amp,high,low,pitch]=spec,src=c.createBufferSource(),lp=c.createBiquadFilter(),hp=c.createBiquadFilter(),gain=c.createGain(),osc=c.createOscillator(),og=c.createGain();
  src.buffer=noise;lp.type='lowpass';lp.frequency.value=low+(high-low)*p;lp.Q.value=.65;hp.type='highpass';hp.frequency.value=kind==='key'?240:42;
  src.connect(hp).connect(lp).connect(gain);const pan=c.createStereoPanner?.();if(pan&&kind==='step'){pan.pan.value=foot%2?.22:-.22;gain.connect(pan).connect(c.destination);}else gain.connect(c.destination);
  const a=amp*volume*(.38+.62*p);gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(a,t+.008);
  // Several sand grains under the sole, rather than one identical thud.
  if(kind==='step'&&outside>.45){for(let j=1;j<=4;j++){gain.gain.linearRampToValueAtTime(a*(.25+.11*j),t+j*.026);gain.gain.linearRampToValueAtTime(a*(.12+.1*Math.random()),t+j*.026+.010);}}
  gain.gain.exponentialRampToValueAtTime(.0001,t+dur);
  osc.type='triangle';osc.frequency.setValueAtTime(pitch*(.85+.18*p)*(foot%2?.94:1),t);osc.frequency.exponentialRampToValueAtTime(Math.max(32,pitch*.50),t+dur);og.gain.setValueAtTime(.0001,t);og.gain.linearRampToValueAtTime(a*.23,t+.009);og.gain.exponentialRampToValueAtTime(.0001,t+dur);osc.connect(og).connect(c.destination);
  const nodes=[src,lp,hp,gain,osc,og,pan].filter(Boolean),tail={nodes,src,osc};tails.add(tail);src.onended=()=>{nodes.forEach(n=>n.disconnect());tails.delete(tail);};
  src.start(t,Math.random()*3);src.stop(t+dur+.015);osc.start(t);osc.stop(t+dur+.01);
 }
 function typing(){for(let i=0;i<5;i++)contact('key',{delay:i*.047+Math.random()*.024,volume:.73});}
 engine.audio.contactOverride=name=>{
  if(!active())return old?.(name)===true;
  if(['click','drop','key'].includes(name)){contact(name);return true;}
  if(pressure()<.45&&['confirm','error','unlock'].includes(name)){contact('touch');return true;}
  return old?.(name)===true;
 };
 function update(dt){
  if(disposed)return;const p=engine.camera.position,on=active(),press=clamp(pressure()),floor=grounded();
  elapsed+=dt;
  if(!init()){previous=p.clone();wasGrounded=floor;return;}
  const now=c.currentTime,wind=(1-press)*(.012+.009*Math.sin(elapsed*.81)**2)*(1-.70*clamp(storm()));
  bed.g.gain.setTargetAtTime(on?(wind+.004*press):0,now,.15);bed.filter.frequency.setTargetAtTime(250+100*press+55*Math.sin(elapsed*.53),now,.2);
  let drive=0,vent=0,joint=0;
  for(const d of doors()){
   const key=d.door,prev=lastDoors.get(key),cur=key.open,change=prev?Math.abs(cur-prev.open):0,moving=change>1e-5,atten=1/(1+(gap(d.position)/3)**2);
   if(on&&moving)drive=Math.max(drive,atten*(.32+.68*press));
   if(on&&prev?.moving&&!moving&&atten>.08)contact('latch',{spacePressure:press,volume:atten*.76});
   if(d.cycle)vent=Math.max(vent,atten*(d.inner?.15:.3));
   lastDoors.set(key,{open:cur,moving});
  }
  const m=motor?.();if(on&&m?.moving)joint=1/(1+(gap(m.position)/3.3)**2);
  const motorLevel=on?Math.max(drive*.037,joint*.051,vent*.027):0;
  servo.g.gain.setTargetAtTime(motorLevel,now,.065);servo.filter.frequency.setTargetAtTime(press<.45?420:vent>drive?1800:1100,now,.06);
  servo.osc.frequency.setTargetAtTime(125+joint*155+drive*72+7*Math.sin(elapsed*8),now,.065);
  servo.oscGain.gain.setTargetAtTime(on?(.014*drive+.020*joint):0,now,.06);servo.osc2.frequency.setTargetAtTime(260+joint*330,now,.06);servo.gain2.gain.setTargetAtTime(on?joint*.007:0,now,.06);
  if(!on||engine.dialogOpen||engine.labWork||!previous){stepClock=0;}
  else{
   const d=Math.hypot(p.x-previous.x,p.z-previous.z);
   if(!wasGrounded&&floor&&d<1)contact('landing');
   if(!floor||d>.85)stepClock=0;
   else if(d>1e-4){stepClock+=dt;if(stepClock>=.46){stepClock%=.46;foot++;contact('step');}}
   else stepClock=Math.min(stepClock,.15);
  }
  previous=p.clone();wasGrounded=floor;
 }
 return {contact,typing,update,dispose(){disposed=true;if(engine.audio.contactOverride!==old)engine.audio.contactOverride=old;for(const t of tails){try{t.src.stop();t.osc.stop();}catch{}t.nodes.forEach(n=>n.disconnect());}tails.clear();if(bed){try{bed.src.stop();servo.src.stop();servo.osc.stop();servo.osc2.stop();}catch{}for(const n of [bed.src,bed.filter,bed.g,servo.src,servo.filter,servo.g,servo.osc,servo.oscGain,servo.osc2,servo.gain2])n.disconnect();}noise=null;previous=null;}};
}
