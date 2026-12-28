import {THREE} from './engine.js?v=5.25';
import {V,mat,panel} from './astro-room.js?v=1.68';

// Every model length is in metres. The measurement is between the centres,
// along a horizontal line. One decimetre on the tape is exactly 0.10 m.
export const estimateError=(guess,truth)=>100*(guess-truth)/truth;
export function buildEarthMoonEstimate(engine,desk,{earth,moonTexture,length,depth,earthRadius,moonRadius,distance,onCheck=()=>{}}){
 const top=.805,centerY=1.055,trackZ=-.055,earthX=length/2-.65;
 const minDistance=earthRadius+moonRadius+.065,maxDistance=length-1.05;
 const startDistance=.34;
 const state={placed:false,checked:false,guess:startDistance,error:null,carrying:false};
 const clampDistance=x=>THREE.MathUtils.clamp(x,minDistance,maxDistance);
 const at=d=>earthX-d;
 const standMat=mat(0x637987,{roughness:.35,metalness:.56});
 earth.anchor.position.set(earthX,centerY,trackZ);earth.anchor.name='Erde · 30 cm';
 function pedestal(r,height,footRadius){
  const g=new THREE.Group(),foot=new THREE.Mesh(new THREE.CylinderGeometry(footRadius*.92,footRadius,.018,32),standMat);
  foot.position.y=.009;g.add(foot);
  const stemHeight=height-r-.018;
  const stem=new THREE.Mesh(new THREE.CylinderGeometry(.009,.016,stemHeight,24),standMat);
  stem.position.y=.018+stemHeight/2;g.add(stem);return g;
 }
 const earthStand=pedestal(earthRadius,centerY-top,.094);
 earthStand.position.set(earthX,top,trackZ);desk.add(earthStand);
 const earthLabel=panel(.44,.12,'Erde · Ø 30 cm');earthLabel.refresh('Erde · Ø 30 cm','#e8eef0','#203440');
 earthLabel.mesh.rotation.x=-Math.PI/2;earthLabel.mesh.position.set(earthX,top+.005,-.32);desk.add(earthLabel.mesh);

 const carrier=new THREE.Group();carrier.name='Mond · zum Schätzen aufnehmen';desk.add(carrier);
 const moonStand=pedestal(moonRadius,centerY-top,.048);carrier.add(moonStand);
 const moon=new THREE.Mesh(new THREE.SphereGeometry(moonRadius,64,44),new THREE.MeshBasicMaterial({map:moonTexture,toneMapped:false}));
 moon.position.y=centerY-top;moon.name='Mond · Ø 8,18 cm';carrier.add(moon);
 // Point exactly towards the decimetre scale; it moves with the Moon after placing.
 const pointer=new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([
  0,.005,.155,-.025,.005,.105,.025,.005,.105],3)),new THREE.MeshBasicMaterial({color:0x239dd3,side:THREE.DoubleSide,toneMapped:false}));
 carrier.add(pointer);pointer.raycast=()=>{};
 function setDistance(d){carrier.position.set(at(d),top,trackZ);carrier.updateWorldMatrix(true,true);}
 setDistance(startDistance);
 // A real-length tape, with precisely positioned decimetre, half-metre
 // and metre marks, all facing the aisle. It never discloses the answer.
 const tapeLength=11.8,tapeWidth=.205;
 const c=document.createElement('canvas');c.width=Math.min(8192,engine.renderer?.capabilities?.maxTextureSize||4096);c.height=152;
 const ctx=c.getContext('2d'),W=c.width,H=c.height;
 ctx.fillStyle='#efdfab';ctx.fillRect(0,0,W,H);ctx.fillStyle='#d0af58';ctx.fillRect(0,0,W,7);ctx.fillRect(0,H-7,W,7);
 ctx.font='600 55px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
 for(let i=0;i<=Math.round(tapeLength*10);i++){
  const x=W-i/10/tapeLength*W,metre=i%10===0,half=i%5===0;
  ctx.fillStyle='#283035';ctx.fillRect(Math.min(W-3,Math.max(0,x-(metre?3:1.5))),5,metre?6:half?4:3,metre?66:half?49:30);
  if(metre){ctx.fillStyle='#182b35';ctx.fillText(i/10+' m',Math.min(W-69,Math.max(69,x)),108);}
 }
 const tapeTex=new THREE.CanvasTexture(c);tapeTex.colorSpace=THREE.SRGBColorSpace;tapeTex.anisotropy=Math.min(8,engine.renderer?.capabilities?.getMaxAnisotropy?.()||4);
 const tape=new THREE.Mesh(new THREE.PlaneGeometry(tapeLength,tapeWidth),new THREE.MeshBasicMaterial({map:tapeTex,toneMapped:false}));
 tape.rotation.x=-Math.PI/2;tape.position.set(earthX-tapeLength/2,top+.004,.205);desk.add(tape);tape.name='Messband · 10 cm je Teilstrich';
 // Small axis line on the tabletop, unobtrusive under the globe stands.
 const axis=new THREE.Mesh(new THREE.PlaneGeometry(tapeLength,.009),new THREE.MeshBasicMaterial({color:0x829aa4,toneMapped:false}));
 axis.rotation.x=-Math.PI/2;axis.position.set(earthX-tapeLength/2,top+.003,trackZ);desk.add(axis);axis.raycast=()=>{};
 const front=panel(1.85,.16,'Schätze den Abstand · Mitte zu Mitte');
 front.refresh('Schätze den Abstand · Mitte zu Mitte','#e8eef0','#263946');
 front.mesh.rotation.x=-Math.PI/2;front.mesh.position.set(earthX-2.0,top+.004,-.30);desk.add(front.mesh);

 // Actual engine drag/drop hooks. The ray intersects the desk in world
 // coordinates and is transformed into the table's local measurement axis.
 function aimedDistance(e,ray=e.ray.ray){
  desk.updateWorldMatrix(true,false);
  if(ray.direction.y>=-.025)return null;
  const h=desk.getWorldPosition(V()).y+top,t=(h-ray.origin.y)/ray.direction.y;
  if(t<.20||t>e.interactionReach)return null;
  const p=desk.worldToLocal(ray.at(t,V()));
  if(Math.abs(p.z)>depth/2+.025||p.x<-length/2||p.x>length/2)return null;
  return clampDistance(earthX-p.x);
 }
 function restorePlacement(){setDistance(state.guess);state.carrying=false;return true;}
 function placeGuess(d){
  if(state.checked||!Number.isFinite(d))return false;
  state.guess=clampDistance(d);state.placed=true;state.carrying=false;setDistance(state.guess);return true;
 }
 engine.register(carrier,{draggable:true,solid:false,surface:'table',lift:.13,hoverHint:'Mond aufnehmen · Linksklick',
  isMounted:()=>true,
  onGrab(){if(state.checked)return false;state.carrying=true;return true;},
  snapPlacement(obj,e,ray){const d=aimedDistance(e,ray);return d===null?null:desk.localToWorld(V(at(d),top,trackZ));},
  onHeldPlace(obj,e){e.setRay();const d=aimedDistance(e);if(d===null)return false;return placeGuess(d);},
  onCarryLost(){return restorePlacement();}
 });
 // Flat circular physical check button, matching other workstation controls.
 const key=new THREE.Group();key.name='Schätzung prüfen';key.position.set(earthX-distance*.50,top,.445);desk.add(key);
 const rim=new THREE.Mesh(new THREE.CylinderGeometry(.105,.112,.024,48),mat(0x344b58,{metalness:.62,roughness:.36}));
 rim.position.y=.012;key.add(rim);
 const capMat=mat(0x1c83b5,{emissive:0x185783,emissiveIntensity:.54,roughness:.28});
 const cap=new THREE.Mesh(new THREE.CylinderGeometry(.084,.085,.032,48),capMat);cap.position.y=.040;key.add(cap);
 // The check mark is geometry, so it remains crisp and round at any angle.
 const tick=new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([
 -.052,.057,-.002,-.039,.057,-.018,-.012,.057,.012,
 -.052,.057,-.002,-.012,.057,.012,-.012,.057,.035,
 -.012,.057,.012,.040,.057,-.043,.055,.057,-.030,
 -.012,.057,.012,.055,.057,-.030,-.012,.057,.035],3)),new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide,toneMapped:false}));
 key.add(tick);tick.raycast=()=>{};
 const result=panel(1.75,.24,['Mond absetzen','danach ✓ drücken']);
 result.refresh(['Mond absetzen','danach ✓ drücken'],'#213642','#e8f4f7');result.mesh.rotation.x=-Math.PI/2;result.mesh.position.set(key.position.x,top+.006,-.32);desk.add(result.mesh);
 let ghost=null,ghostLabel=null,goal=null;
 const fmt=n=>n.toLocaleString('de-CH',{minimumFractionDigits:1,maximumFractionDigits:1});
 function makeGhost(d,error){
  ghost=new THREE.Mesh(moon.geometry,new THREE.MeshBasicMaterial({map:moonTexture,transparent:true,opacity:.46,depthWrite:false,toneMapped:false}));
  ghost.position.set(at(d),centerY,trackZ);ghost.name='Geschätzter Mond · halbtransparent';ghost.raycast=()=>{};desk.add(ghost);
  const text=panel(.65,.24,[fmt(Math.abs(error))+' % Abweichung',error<0?'zu nahe':'zu weit']);
  text.refresh([fmt(Math.abs(error))+' % Abweichung',error<0?'zu nahe':'zu weit'],'#253843','#ffe0af');
  ghostLabel=new THREE.Sprite(new THREE.SpriteMaterial({map:text.mesh.material.map,transparent:true,depthWrite:false,toneMapped:false}));
  ghostLabel.scale.set(.65,.24,1);ghostLabel.position.set(ghost.position.x,centerY+.22,trackZ);ghostLabel.raycast=()=>{};desk.add(ghostLabel);
  text.mesh.geometry.dispose();text.mesh.material.dispose();
 }
 function check(){
  if(state.checked)return false;
  if(!state.placed||engine.held===carrier){engine.showInteractionNotice?.('Nimm den Mond auf und setze ihn zuerst auf dem Messband ab.');return false;}
  state.error=estimateError(state.guess,distance);state.checked=true;
  // Inclusive 10% tolerance. The clone preserves the original submitted
  // coordinate exactly and is visible only outside that tolerance.
  if(Math.abs(state.error)>10+1e-8)makeGhost(state.guess,state.error);
  setDistance(distance);engine.objects.get(carrier).draggable=false;
  engine.objects.get(carrier).hoverHint='';
  capMat.color.setHex(0x249768);capMat.emissive.setHex(0x14633f);
  const correct=distance.toLocaleString('de-CH',{minimumFractionDigits:2,maximumFractionDigits:2});
  result.refresh([Math.abs(state.error)<=10+1e-8?'Gut geschätzt!':'Schätzung geprüft', 'Richtiger Abstand: '+correct+' m'],'#184333','#e9fff4');
  goal=panel(.60,.14,correct+' m · richtig');
  goal.refresh(correct+' m · richtig','#185a44','#e7fff0');goal.mesh.rotation.x=-Math.PI/2;goal.mesh.position.set(at(distance),top+.005,-.32);desk.add(goal.mesh);
  engine.audio?.play?.('confirm');onCheck(state);return true;
 }
 engine.register(key,{interactive:true,solid:false,hoverHint:'Schätzung prüfen (✓)',onClick:check});
 function update(dt){
  // Leaving mouse capture can cancel a carry. Restore the last valid position,
  // rather than leaving the Moon floating or losing it outside the station.
  if(state.carrying&&engine.held!==carrier)restorePlacement();
  moon.rotation.y+=dt*.085;if(ghost)ghost.rotation.copy(moon.rotation);
 }
 return {state,moon,carrier,key,tape,earthX,trackZ,centerY,placeGuess,check,update,get ghost(){return ghost;},get ghostLabel(){return ghostLabel;},dispose(){tapeTex.dispose();}};
}
