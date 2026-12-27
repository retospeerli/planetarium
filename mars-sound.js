import {createRecordedServo} from './recorded-audio174.js?v=1.74';
// Die Marsatmosphäre ist dünn, aber nicht leer. Live WebAudio Foley:
// cabin surfaces / suit-conducted sand / wind / mechanical servomotors.
// No external requests, music, or per-frame creation of audio buffers.
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
export const COBOT_SOUND={burst:.40,gap:.92,gain:.155};
export function createCobotSoundGate(){
 let next=0,until=0,was=false;
 return (moving,t)=>{
  if(!moving){if(was){until=t;next=Math.max(next,t+COBOT_SOUND.gap);}was=false;return false;}
  if(t>=next){until=t+COBOT_SOUND.burst;next=until+COBOT_SOUND.gap;}
  return was=t<until;
 };
}
export function createMarsSound(engine,{pressure,grounded,doors,motor,motors=()=>[],storm=()=>0,surface=()=>'sand'}){
 const ctx=()=>engine.audio.ctx;let c=null,noise=null,bed=null,servo=null,previous=null,stepClock=0,foot=0,wasGrounded=true,elapsed=0,disposed=false;const cobotGate=createCobotSoundGate(),lastDoors=new Map(),tails=new Set(),motorVoices=new Map();
 const old=engine.audio.contactOverride,recordedServo=createRecordedServo(engine);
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
 function contact(kind='click',{spacePressure=pressure(),volume=1,delay=0,groundMaterial=surface()}={}){
  if(!init()||!active())return;
  const p=clamp(spacePressure),outside=1-p,t=c.currentTime+delay;
  const spec={step:[.23,.22,2350,390,75],landing:[.28,.29,1900,330,65],click:[.075,.16,2900,500,105],key:[.045,.105,4400,620,190],drop:[.23,.23,2200,330,72],latch:[.15,.24,2600,450,85],clonk:[.34,.59,2100,245,58],heavyClonk:[.43,.72,1700,215,47],touch:[.10,.13,2250,420,100]}[kind]??[.10,.13,2250,420,100];
  const profile=p<.45&&(kind==='step'||kind==='landing')?({stone:[.16,.29,3200,850,138],metal:[.30,.34,4300,1350,195],sand:spec}[groundMaterial]??spec):spec;
  const [dur,amp,high,low,pitch]=profile,src=c.createBufferSource(),lp=c.createBiquadFilter(),hp=c.createBiquadFilter(),gain=c.createGain(),osc=c.createOscillator(),og=c.createGain();
  src.buffer=noise;lp.type='lowpass';lp.frequency.value=low+(high-low)*p;lp.Q.value=.65;hp.type='highpass';hp.frequency.value=kind==='key'?240:kind.toLowerCase().includes('clonk')?24:42;
  src.connect(hp).connect(lp).connect(gain);const pan=c.createStereoPanner?.();if(pan&&kind==='step'){pan.pan.value=foot%2?.22:-.22;gain.connect(pan).connect(c.destination);}else gain.connect(c.destination);
  const a=amp*volume*(.38+.62*p);gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(a,t+.008);
  // Several sand grains under the sole, rather than one identical thud.
  if(kind==='step'&&outside>.45&&groundMaterial==='sand'){for(let j=1;j<=4;j++){gain.gain.linearRampToValueAtTime(a*(.25+.11*j),t+j*.026);gain.gain.linearRampToValueAtTime(a*(.12+.1*Math.random()),t+j*.026+.010);}}
  gain.gain.exponentialRampToValueAtTime(.0001,t+dur);
  osc.type=groundMaterial==='metal'&&kind==='step'?'sine':'triangle';osc.frequency.setValueAtTime(pitch*(.85+.18*p)*(foot%2?.94:1),t);osc.frequency.exponentialRampToValueAtTime(Math.max(32,pitch*.50),t+dur);og.gain.setValueAtTime(.0001,t);og.gain.linearRampToValueAtTime(a*(kind.toLowerCase().includes('clonk')?.58:.23),t+.009);og.gain.exponentialRampToValueAtTime(.0001,t+dur);osc.connect(og).connect(c.destination);
  let ringOsc=null,ringGain=null;
  if(p<.45&&groundMaterial==='metal'&&(kind==='step'||kind==='landing')){
   ringOsc=c.createOscillator();ringGain=c.createGain();ringOsc.type='sine';ringOsc.frequency.value=435;
   ringGain.gain.setValueAtTime(.0001,t);ringGain.gain.linearRampToValueAtTime(a*.23,t+.008);ringGain.gain.exponentialRampToValueAtTime(.0001,t+.22);
   ringOsc.connect(ringGain).connect(c.destination);ringOsc.start(t);ringOsc.stop(t+.24);
  }
  const nodes=[src,lp,hp,gain,osc,og,pan,ringOsc,ringGain].filter(Boolean),tail={nodes,src,osc};tails.add(tail);src.onended=()=>{nodes.forEach(n=>n.disconnect());tails.delete(tail);};
  src.start(t,Math.random()*3);src.stop(t+dur+.015);osc.start(t);osc.stop(t+dur+.01);
 }
 // Independent persistent voices, not one oscillator per animation frame.
 // Distinct geared drives have low electrical hum plus broadband motor load.
 const profiles={solar:[65,340,.068,7],mast:[94,550,.070,6],dish:[39,250,.12,22],lift:[49,360,.091,10],door:[66,480,.060,5],pump:[82,430,.065,5],cobot:[112,820,.023,4]};
 function voice(m){
  const [hz,band,amplitude,range]=profiles[m.type]??profiles.solar;
  const src=c.createBufferSource(),filter=c.createBiquadFilter(),ng=c.createGain(),o=c.createOscillator(),og=c.createGain(),h=c.createOscillator(),hg=c.createGain();
  src.buffer=noise;src.loop=true;filter.type='lowpass';filter.frequency.value=band;ng.gain.value=0;src.connect(filter).connect(ng).connect(c.destination);src.start();
  o.type='triangle';o.frequency.value=hz;og.gain.value=0;o.connect(og).connect(c.destination);o.start();
  h.type='sine';h.frequency.value=hz*2.04;hg.gain.value=0;h.connect(hg).connect(c.destination);h.start();
  return {src,filter,ng,o,og,h,hg,hz,band,amplitude,range,moving:false,nodes:[src,filter,ng,o,og,h,hg]};
 }
 function updateMotors(on,press,now,dt){
  const seen=new Set();let cobotSeen=false;
  for(let m of motors()??[]){
   if(!m?.position||m.id==null)continue;seen.add(m.id);
   if(m.type==='cobot'){
    cobotSeen=true;
    const att=1/(1+(gap(m.position)/4)**2);
    const moving=!!m.moving&&on;
    const audible=cobotGate(moving,elapsed);
    const recorded=recordedServo.update(audible,m.strength??1,COBOT_SOUND.gain*att*(.45+.55*press),press);
    m={...m,moving:audible};
    // Suppress the old synthetic motor once the original recording is decoded.
    if(recorded){const oldVoice=motorVoices.get(m.id);if(oldVoice){oldVoice.ng.gain.setTargetAtTime(0,now,.04);oldVoice.og.gain.setTargetAtTime(0,now,.04);oldVoice.hg.gain.setTargetAtTime(0,now,.04);oldVoice.moving=false;}continue;}
   }
   let v=motorVoices.get(m.id);if(!v&&!m.moving)continue;if(!v){v=voice(m);motorVoices.set(m.id,v);}
   const att=1/(1+(gap(m.position)/v.range)**2),moving=!!m.moving&&on;
   // In the suit, conduction/low frequencies dominate. Distant machinery
   // fades away, while the dish remains appreciably audible at its console.
   const gain=moving?v.amplitude*att*(.46+.54*press):0;
   v.ng.gain.setTargetAtTime(gain*.46,now,.065);
   v.filter.frequency.setTargetAtTime(v.band*(.57+.43*press),now,.09);
   const wobble=1+.018*Math.sin(elapsed*9+m.id.toString().length);
   v.o.frequency.setTargetAtTime(v.hz*wobble,now,.055);v.h.frequency.setTargetAtTime(v.hz*2.04*wobble,now,.055);
   v.og.gain.setTargetAtTime(gain*.55,now,.055);v.hg.gain.setTargetAtTime(gain*.21,now,.055);
   if(on&&v.moving&&!moving&&att>.035&&m.type!=='cobot')contact(m.type==='dish'?'heavyClonk':'clonk',{spacePressure:press,volume:att*(m.type==='dish'?1.10:.78)});
   v.moving=moving;v.last=m;
  }
  if(!cobotSeen){cobotGate(false,elapsed);recordedServo.update(false,0,0,press);}
  for(const [id,v] of motorVoices)if(!seen.has(id)){v.ng.gain.setTargetAtTime(0,now,.06);v.og.gain.setTargetAtTime(0,now,.06);v.hg.gain.setTargetAtTime(0,now,.06);v.moving=false;}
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
   if(on&&prev?.moving&&!moving&&atten>.06)contact('clonk',{spacePressure:press,volume:atten*.84});
   if(d.cycle)vent=Math.max(vent,atten*(d.inner?.15:.3));
   lastDoors.set(key,{open:cur,moving});
  }
  updateMotors(on,press,now,dt);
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
 return {contact,typing,update,dispose(){disposed=true;recordedServo.dispose();if(engine.audio.contactOverride!==old)engine.audio.contactOverride=old;for(const t of tails){try{t.src.stop();t.osc.stop();}catch{}t.nodes.forEach(n=>n.disconnect());}tails.clear();for(const v of motorVoices.values()){try{v.src.stop();v.o.stop();v.h.stop();}catch{}v.nodes.forEach(n=>n.disconnect());}motorVoices.clear();if(bed){try{bed.src.stop();servo.src.stop();servo.osc.stop();servo.osc2.stop();}catch{}for(const n of [bed.src,bed.filter,bed.g,servo.src,servo.filter,servo.g,servo.osc,servo.oscGain,servo.osc2,servo.gain2])n.disconnect();}noise=null;previous=null;}};
}
