// Lunar-only additions: helmet view, vacuum-transfer hatch, pressure-door
// acoustics and small circular pressure windows. All dimensions are metres.
import {THREE,box} from './engine.js?v=5.25';
import {panel} from './astro-room.js?v=1.68';
const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.65,...extra});

// A true cut-out in a solid wall, not a painted circular window on top.
export function roundWindowWall(engine,root,{x,z,width,yaw=0,floor,foam,steel,glass}){
 const h=2.45,r=.28,centerY=1.51;
 const shape=new THREE.Shape();shape.moveTo(-width/2,0);shape.lineTo(width/2,0);shape.lineTo(width/2,h);shape.lineTo(-width/2,h);shape.closePath();
 const count=Math.max(1,Math.floor(width/2.4));
 const centers=Array.from({length:count},(_,i)=>width*((i+.5)/count-.5));
 for(const cx of centers){const hole=new THREE.Path();hole.absarc(cx,centerY,r,0,Math.PI*2,true);shape.holes.push(hole);}
 const group=new THREE.Group();group.name='Druckwand mit Bullaugen';group.position.set(x,floor,z);group.rotation.y=yaw;root.add(group);
 const geo=new THREE.ExtrudeGeometry(shape,{depth:.20,bevelEnabled:false,curveSegments:32});geo.translate(0,0,-.10);
 const wall=new THREE.Mesh(geo,foam);wall.castShadow=wall.receiveShadow=true;group.add(wall);
 const seal=mat(0x1e2b35,{metalness:.24});
 for(const cx of centers){
  const pane=new THREE.Mesh(new THREE.CircleGeometry(r,48),glass);pane.position.set(cx,centerY,0);pane.name='Rundes Sichtfenster';pane.raycast=()=>{};group.add(pane);
  for(const side of [-1,1]){
   for(const [radius,tube,material] of [[r+.037,.045,steel],[r+.002,.016,seal]]){
    const ring=new THREE.Mesh(new THREE.TorusGeometry(radius,tube,10,48),material);ring.position.set(cx,centerY,.115*side);ring.castShadow=true;ring.receiveShadow=true;group.add(ring);
   }
   for(let i=0;i<8;i++){const a=i*Math.PI/4,b=new THREE.Mesh(new THREE.SphereGeometry(.015,8,6),steel);b.position.set(cx+(r+.064)*Math.cos(a),centerY+(r+.064)*Math.sin(a),.153*side);group.add(b);}
  }
 }
 // The glass is pressure-tight and physically blocks the player as well.
 group.updateWorldMatrix(true,true);engine.furniture.push(new THREE.Box3().setFromObject(group));
 return group;
}

// Low, continuous mechanical movement and an air hiss. Only called for the
// pressurised door. No simulated airborne sound for the vacuum-facing hatch.
export function createPressureSound(getContext){
 let current=null,direction=0,noise=null;
 function stop(immediate=false){if(!current)return;const {ctx,source,motor,gain}=current;current=null;
  try{const now=ctx.currentTime;gain.gain.cancelScheduledValues(now);gain.gain.setTargetAtTime(0,now,immediate?.008:.045);source.stop(now+(immediate?.025:.18));motor.stop(now+(immediate?.025:.18));}catch{}
 }
 return {update(delta){
  const d=Math.abs(delta)>1e-6?Math.sign(delta):0;if(d===direction&&(d===0||current))return;
  stop();direction=d;if(!d)return;
  const ctx=getContext();if(!ctx||ctx.state!=='running')return;
  try{
   if(!noise||noise.sampleRate!==ctx.sampleRate){noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*2),ctx.sampleRate);const p=noise.getChannelData(0);for(let i=0;i<p.length;i++)p[i]=Math.random()*2-1;}
   const source=ctx.createBufferSource();source.buffer=noise;source.loop=true;
   const band=ctx.createBiquadFilter();band.type='bandpass';band.frequency.value=d>0?920:630;band.Q.value=.65;
   const hiss=ctx.createGain();hiss.gain.value=.20;
   const motor=ctx.createOscillator();motor.type='triangle';motor.frequency.value=d>0?86:64;
   const motorGain=ctx.createGain();motorGain.gain.value=.055;
   const gain=ctx.createGain(),now=ctx.currentTime;gain.gain.setValueAtTime(0,now);gain.gain.setTargetAtTime(.43,now,.075);
   source.connect(band).connect(hiss).connect(gain);motor.connect(motorGain).connect(gain);gain.connect(ctx.destination);
   source.onended=()=>{source.disconnect();band.disconnect();hiss.disconnect();};motor.onended=()=>{motor.disconnect();motorGain.disconnect();gain.disconnect();};
   source.start();motor.start();current={ctx,source,motor,gain};
  }catch(error){console.warn('Schleusengeräusch:',error);}
 },dispose(){direction=0;stop(true);noise=null;}};
}

export function createVisor(){
 const el=document.createElement('div');el.id='moonHelmetVisor';el.setAttribute('aria-hidden','true');
 // The centre stays optically clear. Only the peripheral helmet rim and a
 // subtle reflection are added; no text and no reduction of mouse reach.
 el.style.cssText='position:fixed;inset:0;z-index:1;pointer-events:none;display:none;background:radial-gradient(ellipse 70% 68% at 50% 49%,transparent 63%,rgba(15,24,33,.10) 79%,rgba(9,16,23,.50) 91%,rgba(4,8,12,.93) 100%);box-shadow:inset 0 0 30px 5px rgba(0,0,0,.55)';
 document.body.append(el);
 return {show(value){el.style.display=value?'block':'none';},dispose(){el.remove();}};
}

export function buildSuitNiche(engine,root,floor,{depth=.90,x=2.48,z=18}={}){
 const g=new THREE.Group();g.name='Raumanzug-Nische';g.position.set(x,floor,z);g.rotation.y=-Math.PI/2;root.add(g);
 const white=mat(0xd9e1e3),dark=mat(0x263740),metal=mat(0x7c8b95,{metalness:.6});
 // Open-front recessed locker, broad enough for the model's outstretched arms.
 g.add(box(1.94,2.22,.085,dark,0,1.11,-depth/2+.020),box(.06,2.22,depth,white,-.97,1.11,0),box(.06,2.22,depth,white,.97,1.11,0),box(2.0,.055,depth,white,0,2.21,0),box(2.0,.055,depth,metal,0,.0275,0));
 const light=new THREE.MeshStandardMaterial({color:0xc7ecff,emissive:0xc7ecff,emissiveIntensity:2.4});g.add(box(1.73,.035,.07,light,0,2.15,depth/2-.12));
 const lamp=new THREE.PointLight(0xe5f4ff,6,3);lamp.position.set(0,2.06,depth/2-.17);g.add(lamp);
 const tag=panel(1.7,.17,'RAUMANZUG');tag.mesh.position.set(0,2.30,depth/2+.01);g.add(tag.mesh);
 // No solid volume across the front: players can approach the real suit.
 for(const o of g.children.slice(0,5)){o.updateWorldMatrix(true,true);engine.furniture.push(new THREE.Box3().setFromObject(o));}
 return {root:g,yaw:g.rotation.y,position:new THREE.Vector3(x,floor+.055,z)};
}

export function buildSampleHatch(engine,base,{floor,x,z,yaw,id,capacity,canUse,begin,finish}){
 const g=new THREE.Group();g.name='Probenluke '+(id+1)+' · Vakuumtransfer';g.position.set(x,floor+1.18,z);g.rotation.y=yaw;base.root.add(g);
 const dark=mat(0x1c282f),steel=mat(0x84939a,{metalness:.7}),gold=mat(0xa99564,{metalness:.55}),black=mat(0x151d22);
 const chamber=new THREE.Group();g.add(chamber);
 chamber.add(box(1.20,.80,.07,black,0,0,-.19),box(1.20,.085,.51,steel,0,-.357,.03),box(1.20,.085,.51,steel,0,.357,.03),box(.095,.63,.51,steel,-.552,0,.03),box(.095,.63,.51,steel,.552,0,.03));
 chamber.add(box(1.05,.045,.08,dark,0,-.31,.27));
 // Hinged metal flap: the empty chamber is visible before the rock enters.
 const hinge=new THREE.Group();hinge.position.set(0,.335,.335);g.add(hinge);
 const door=new THREE.Group();door.name='Probenluke · Deckel';door.position.y=-.335;hinge.add(door);
 door.add(box(.97,.63,.10,gold),box(.38,.09,.09,dark,0,-.03,.083));
 const lamp=new THREE.MeshStandardMaterial({color:0x6ec8ac,emissive:0x2b6c5a,emissiveIntensity:.8});g.add(box(.16,.045,.035,lamp,.40,.36,.30));
 let t=-1,payload=null,filled=0,entered=false,hidden=false;
 const plaque=panel(.32,.14,[(id+1)+' · '+filled+'/'+capacity]);plaque.mesh.position.set(0,.205,.055);door.add(plaque.mesh);
 const updateStatus=()=>{plaque.refresh([(id+1)+' · '+filled+'/'+capacity]);const options=engine.objects.get(g);if(options)options.hoverHint='Probenluke '+(id+1)+' · '+filled+'/'+capacity;};
 const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 let origin=null;
 engine.register(g,{interactive:true,solid:false,silentClick:true,hoverHint:'Probenluke '+(id+1)+' · 0/'+capacity,onClick(){
  if(t>=0||!canUse())return;
  payload=begin();if(!payload?.length)return;
  // Do not parent or show the sample yet. The chamber opens visibly empty.
  origin=g.worldToLocal(engine.camera.localToWorld(new THREE.Vector3(.33,-.63,-.56)));
  origin.z=Math.max(.65,origin.z);t=0;entered=hidden=false;
  lamp.color.setHex(0xe9b765);lamp.emissive.setHex(0xcf8b2d);
 }});
 chamber.updateWorldMatrix(true,true);engine.furniture.push(new THREE.Box3().setFromObject(chamber));
 return {root:g,door:hinge,update(dt){
  if(t<0)return;t+=dt;
  const open=ease(t/.75)*(1-ease((t-2.20)/.75));hinge.rotation.x=-1.47*open;
  if(t>=.80&&!entered){
   entered=true;const spacing=Math.min(.30,.85/payload.length);
   for(const [i,ex] of payload.entries()){
    g.add(ex.pivot);ex.pivot.position.copy(origin);ex.pivot.rotation.set(0,0,0);ex.pivot.scale.setScalar(Math.min(1,spacing*.83/ex.meta.size));ex.pivot.visible=true;
   }
  }
  if(entered&&!hidden&&t<2.96){
   const f=ease((t-.80)/1.08);
   for(const [i,ex] of payload.entries()){
    const end=new THREE.Vector3((i-(payload.length-1)/2)*.30,-.307,.035);
    ex.pivot.position.copy(origin).lerp(end,f);ex.pivot.position.y+=.22*Math.sin(Math.PI*f);
   }
  }
  if(t>=2.96&&!hidden){hidden=true;for(const ex of payload)ex.pivot.visible=false;}
  if(t>=3.40){const p=payload;payload=null;t=-1;hinge.rotation.x=0;filled+=p.length;lamp.color.setHex(filled>=capacity?0x5595e8:0x6ec8ac);lamp.emissive.setHex(filled>=capacity?0x245f9a:0x2b6c5a);
   for(const ex of p)ex.pivot.scale.setScalar(1);updateStatus();finish(p);}
 },get busy(){return t>=0;},get phase(){return t<0?'idle':t<.80?'opening':t<2.20?'loading':t<2.96?'closing':'sealed';}};
}

// Loud pneumatic cycling is audible inside the pressure chamber / through the
// suit structure, never as an airborne sound across the lunar vacuum.
export function createVentSound(getContext){
 let active=null;
 function stop(){if(!active)return;const {ctx,source,gain,filter,compressor}=active;active=null;try{gain.gain.setTargetAtTime(.0001,ctx.currentTime,.09);source.stop(ctx.currentTime+.35);}catch{}source.onended=()=>{source.disconnect();gain.disconnect();filter.disconnect();compressor.disconnect();};}
 return {update(on,pressure,venting){
  if(!on){stop();return;}const ctx=getContext();if(!ctx||ctx.state!=='running')return;
  if(!active){const b=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
   const source=ctx.createBufferSource();source.buffer=b;source.loop=true;
   const filter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=1850;filter.Q.value=.45;
   const gain=ctx.createGain();gain.gain.value=.0001;const compressor=ctx.createDynamicsCompressor();compressor.threshold.value=-14;compressor.ratio.value=5;
   source.connect(filter).connect(gain).connect(compressor).connect(ctx.destination);source.start();active={ctx,source,filter,gain,compressor};
  }
  // Relative to the quiet footsteps and door motor, this is a strong hiss;
  // dynamic compression limits peaks rather than clipping the audio output.
  active.gain.gain.setTargetAtTime(.20+.48*(venting?pressure:1-pressure),ctx.currentTime,.055);
  active.filter.frequency.setTargetAtTime(venting?1350+900*pressure:1750+500*(1-pressure),ctx.currentTime,.12);
 },dispose:stop};
}

// The selected original GLB is lifted from its exact ground position, brought
// into view, then lowered into the astronaut's sample bag. No teleport/fade.
export function createSamplePickup(engine){
 let pending=null;
 const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 const cameraPoint=(x,y,z)=>engine.camera.localToWorld(new THREE.Vector3(x,y,z));
 function start(ex,finish){
  if(pending||ex.state!=='ground')return false;
  ex.pivot.updateWorldMatrix(true,true);
  pending={ex,finish,t:0,origin:ex.pivot.getWorldPosition(new THREE.Vector3()),rotation:ex.pivot.quaternion.clone(),scale:ex.pivot.scale.clone()};
  ex.state='collecting';engine.select(null);return true;
 }
 function update(dt){
  if(!pending)return;const a=pending,{ex}=a;a.t+=dt;
  engine.camera.updateWorldMatrix(true,false);
  const held=cameraPoint(.21,-.32,-.83),bag=cameraPoint(.47,-1.00,-.45);
  let from=a.origin.clone(),p;
  if(a.t<.7){const t=ease(a.t/.7);p=from.lerp(held,t);p.y+=.22*Math.sin(Math.PI*t);}
  else p=held.lerp(bag,ease((a.t-.7)/.58));
  ex.pivot.position.copy(ex.pivot.parent.worldToLocal(p));
  const spin=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),.60*ease(a.t/.7));
  ex.pivot.quaternion.copy(a.rotation).multiply(spin);
  ex.pivot.scale.copy(a.scale).multiplyScalar(1-.65*ease((a.t-.7)/.58));
  if(a.t>=1.28){ex.pivot.visible=false;ex.pivot.scale.copy(a.scale);ex.pivot.quaternion.copy(a.rotation);pending=null;a.finish();}
 }
 return {start,update,get busy(){return !!pending;},dispose(){pending=null;}};
}
