import {THREE} from './engine.js?v=5.25';
import {panel} from './astro-room.js?v=1.68';
const EYE=.125,SPEED=.67,MARGIN=.14,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function createMiniExplorer(engine,worlds){
 let active=null,saved=null;const entries=[];
 const at=(w,x,z)=>w.field.position.y+w.root.position.y+w.surfaceHeight(x,z);
 function orient(){engine.camera.rotation.set(engine.pitch,engine.yaw,0,'YXZ');engine.camera.updateMatrixWorld(true);}
 function follow(){
  if(!active)return;
  const p=engine.camera.position,w=active;p.y=at(w,p.x-w.root.position.x,p.z-w.root.position.z)+EYE;orient();
 }
 function leave(){
  if(!active)return false;
  const s=saved;active=null;saved=null;
  engine.spaceFlight=s.spaceFlight;engine.surfaceMovement=s.surfaceMovement;engine.surfaceJump=s.surfaceJump;engine.surfaceAirborne=s.surfaceAirborne;
  engine.keys?.clear();engine.camera.position.copy(s.position);engine.camera.near=s.near;engine.camera.updateProjectionMatrix();engine.yaw=s.yaw;engine.pitch=s.pitch;engine.applyView();
  for(const e of entries)e.pivot.visible=true;
  return true;
 }
 function enter(w){
  if(active||engine.dialogOpen||engine.state!=='playing'||engine.airborne)return false;
  saved={position:engine.camera.position.clone(),near:engine.camera.near,yaw:engine.yaw,pitch:engine.pitch,spaceFlight:engine.spaceFlight,surfaceMovement:engine.surfaceMovement,surfaceJump:engine.surfaceJump,surfaceAirborne:engine.surfaceAirborne};active=w;
  const p=engine.camera.position,H=w.fieldSize/2,dx=p.x-w.root.position.x,dz=p.z-w.root.position.z;
  // Enter from the nearest edge, never drop the miniature into the impact point.
  const limit=H-.38;let x=clamp(dx,-limit,limit),z=clamp(dz,-limit,limit);
  if(Math.abs(dx)>Math.abs(dz))x=Math.sign(dx||1)*limit;else z=Math.sign(dz||1)*limit;
  p.set(w.root.position.x+x,0,w.root.position.z+z);
  engine.keys?.clear();engine.yaw=Math.atan2(x,z);engine.pitch=-.08;engine.camera.near=.003;engine.camera.updateProjectionMatrix();
  engine.spaceFlight={look(dx,dy){engine.yaw-=dx*.0022;engine.pitch=clamp(engine.pitch-dy*.0022,-1.48,1.48);orient();},keyDown(e){if(e.code==='KeyF'||e.code==='Space'){if(!e.repeat)leave();return true;}return false;}};
  engine.surfaceMovement=dt=>{const down=(...codes)=>codes.some(code=>engine.keys.has(code)),f=Number(down('KeyW','ArrowUp'))-Number(down('KeyS','ArrowDown')),s=Number(down('KeyD','ArrowRight'))-Number(down('KeyA','ArrowLeft')),yaw=engine.yaw;
   const n=Math.hypot(f,s)||1,step=SPEED*Math.min(dt,.10)/n;
   const a=H-MARGIN;
   p.x=w.root.position.x+clamp(p.x-w.root.position.x+(-Math.sin(yaw)*f+Math.cos(yaw)*s)*step,-a,a);
   p.z=w.root.position.z+clamp(p.z-w.root.position.z+(-Math.cos(yaw)*f-Math.sin(yaw)*s)*step,-a,a);
   follow();
  };
  engine.surfaceJump=leave;engine.surfaceAirborne=()=>false;
  for(const e of entries)if(e.world===w)e.pivot.visible=false;
  follow();return true;
 }
 for(const [i,w] of worlds.entries()){
  const name=i?'Mond':'Erde',H=w.fieldSize/2;
  w.ground.raycast=THREE.Mesh.prototype.raycast;
  engine.register(w.ground,{solid:false,interactive:true,hoverHint:name+' · Gelände als Miniatur betreten',onClick:()=>enter(w),interactionReach:11});
  // A clearly selectable marker at the accessible edge of the real terrain.
  const pivot=new THREE.Group();pivot.name='Miniatur · '+name;pivot.position.set(-H+.58,0,-H+.55);w.field.add(pivot);
  const label=panel(1.9,.18,'Miniatur betreten');label.refresh('Miniatur betreten · WASD','#dce6e4','#1d3339');label.mesh.rotation.x=-Math.PI/2;label.mesh.rotation.z=Math.PI;label.mesh.position.set(-H+1.14,.016,-H-.22);w.root.add(label.mesh);
  const meta={name:'Miniatur-Astronaut · '+name,file:'./assets/models/meteorites/astronaut_by_jungle_jim.glb',x:w.root.position.x,z:w.root.position.z,size:.17,lifeSize:true,fit:'height',groundModel:true,preload:true,priority:2,credit:'Jungle Jim · CC BY 4.0'};
  const ex={meta,pivot,world:w,started:false,loaded:false,status:{refresh(){}},onModelLoaded(gltf){gltf.scene.traverse(o=>{if(o.isMesh){o.raycast=THREE.Mesh.prototype.raycast;o.castShadow=true;}});}};
  engine.register(pivot,{solid:false,interactive:true,hoverHint:name+' · Miniatur betreten',onClick:()=>enter(w),interactionReach:9});
  engine.register(label.mesh,{solid:false,interactive:true,hoverHint:name+' · Miniatur betreten',onClick:()=>enter(w),interactionReach:6});
  entries.push(ex);
 }
 function update(){for(const e of entries){const p=e.pivot.position;p.y=e.world.surfaceHeight(p.x,p.z);}follow();}
 return {enter,leave,update,entries,get active(){return active;},dispose:leave};
}
