// Lunar-only additions: helmet view, vacuum-transfer hatch, pressure-door
// acoustics and small circular pressure windows. All dimensions are metres.
import {THREE,box} from './engine.js?v=5.25';
import {panel} from './astro-room.js?v=1.15';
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

export function buildSuitNiche(engine,root,floor){
 const g=new THREE.Group();g.name='Raumanzug-Nische';g.position.set(2.48,floor,18);g.rotation.y=-Math.PI/2;root.add(g);
 const white=mat(0xd9e1e3),dark=mat(0x263740),metal=mat(0x7c8b95,{metalness:.6});
 // Open-front recessed locker, broad enough for the model's outstretched arms.
 g.add(box(1.94,2.22,.085,dark,0,1.11,-.43),box(.06,2.22,.90,white,-.97,1.11,0),box(.06,2.22,.90,white,.97,1.11,0),box(2.0,.055,.90,white,0,2.21,0),box(2.0,.055,.90,metal,0,.0275,0));
 const light=new THREE.MeshStandardMaterial({color:0xc7ecff,emissive:0xc7ecff,emissiveIntensity:2.4});g.add(box(1.73,.035,.07,light,0,2.15,.33));
 const lamp=new THREE.PointLight(0xe5f4ff,6,3);lamp.position.set(0,2.06,.28);g.add(lamp);
 const tag=panel(1.7,.17,'RAUMANZUG');tag.mesh.position.set(0,2.30,.46);g.add(tag.mesh);
 // No solid volume across the front: players can approach the real suit.
 for(const o of g.children.slice(0,5)){o.updateWorldMatrix(true,true);engine.furniture.push(new THREE.Box3().setFromObject(o));}
 return {root:g,yaw:g.rotation.y,position:new THREE.Vector3(2.48,floor+.055,18)};
}

export function buildSampleHatch(engine,base,{floor,x,z,yaw,id,capacity,canUse,begin,finish}){
 const g=new THREE.Group();g.name='Probenluke '+(id+1)+' · Vakuumtransfer';g.position.set(x,floor+1.18,z);g.rotation.y=yaw;base.root.add(g);
 const dark=mat(0x1c282f),steel=mat(0x84939a,{metalness:.7}),gold=mat(0xa99564,{metalness:.55}),black=mat(0x151d22);
 // Actual recessed transfer chamber with a floor, back and side walls.
 const chamber=new THREE.Group();g.add(chamber);
 chamber.add(box(1.20,.80,.07,black,0,0,-.19),box(1.20,.085,.51,steel,0,-.357,.03),box(1.20,.085,.51,steel,0,.357,.03),box(.095,.63,.51,steel,-.552,0,.03),box(.095,.63,.51,steel,.552,0,.03));
 const lip=box(1.05,.05,.08,dark,0,-.302,.27);chamber.add(lip);
 const door=new THREE.Group();door.name='Probenluke · Deckel';door.position.set(0,0,.335);g.add(door);
 door.add(box(.97,.63,.10,gold),box(.38,.09,.09,dark,0,-.03,.083));
 const lamp=new THREE.MeshStandardMaterial({color:0x6ec8ac,emissive:0x2b6c5a,emissiveIntensity:.8});g.add(box(.16,.045,.035,lamp,.40,.36,.30));
 let t=-1,payload=null,filled=0;
 const plaque=panel(.32,.14,[(id+1)+' · '+filled+'/'+capacity]);plaque.mesh.position.set(0,.205,.055);door.add(plaque.mesh);
 const updateStatus=()=>{plaque.refresh([(id+1)+' · '+filled+'/'+capacity]);const options=engine.objects.get(g);if(options)options.hoverHint='Probenluke '+(id+1)+' · '+filled+'/'+capacity;};
 engine.register(g,{interactive:true,solid:false,silentClick:true,hoverHint:'Probenluke '+(id+1)+' · 0/'+capacity,onClick(){
  if(t>=0||!canUse())return;
  payload=begin();if(!payload?.length)return;
  // Visibly deposit the same collected GLB(s) inside the vacuum chamber.
  const spacing=Math.min(.29,.90/payload.length);
  for(const [i,ex] of payload.entries()){
   g.add(ex.pivot);ex.pivot.position.set((i-(payload.length-1)/2)*spacing,-.307,.035);
   ex.pivot.rotation.set(0,0,0);ex.pivot.scale.setScalar(Math.min(1,spacing*.83/ex.meta.size));ex.pivot.visible=true;
  }
  t=0;lamp.color.setHex(0xe9b765);lamp.emissive.setHex(0xcf8b2d);
 }});
 chamber.updateWorldMatrix(true,true);engine.furniture.push(new THREE.Box3().setFromObject(chamber));
 return {root:g,update(dt){
  if(t<0)return;t+=dt;
  const open=Math.min(1,t/.48)*Math.min(1,Math.max(0,(1.40-t)/.48));
  door.position.y=.73*open;
  if(t>=1.40){const p=payload;payload=null;t=-1;door.position.y=0;filled+=p.length;lamp.color.setHex(filled>=capacity?0x5595e8:0x6ec8ac);lamp.emissive.setHex(filled>=capacity?0x245f9a:0x2b6c5a);
  for(const ex of p)ex.pivot.scale.setScalar(1);updateStatus();finish(p);}
 },get busy(){return t>=0;}};
}
