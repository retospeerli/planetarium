// Originale, synchronisierte GLB-Animationsspuren der Mastbaugruppe.
// Der Rest des Demo-Ablaufs (Roboterarm, Turret usw.) bleibt ausgeschaltet.
export const MAST_CLIPS=Object.freeze(['CylinderAction','Action','topAction','Cylinder.002Action','ArmatureAction']);
// Die Originalsequenz ist nach 4 s aufgerichtet, bevor sie später zurückfährt.
export const MAST_END=4.5;
export function mastTimeline(sample,onState=()=>{}){
 let time=0,target=0;
 const label=()=>target===MAST_END?'Mast einklappen':'Mast aufrichten';
 sample(0);onState(label());
 return {
  toggle(){target=target===MAST_END?0:MAST_END;onState(label());},
  update(dt){if(!Number.isFinite(dt)||dt<=0||time===target)return;const next=time+Math.sign(target-time)*Math.min(Math.abs(target-time),dt);time=next;sample(time);},
  get time(){return time;},get target(){return target;}
 };
}
export function createMastAnimation(THREE,gltf,onState){
 const clips=MAST_CLIPS.map(name=>{
  const clip=gltf.animations?.find(c=>c.name===name);
  if(!clip||clip.duration<MAST_END)throw new Error('Perseverance: Original-Animationsspur fehlt: '+name);
  return clip;
 });
 const mixer=new THREE.AnimationMixer(gltf.scene);
 // Alle fünf Originalspuren gleichzeitig auswerten. setTime() verwendet für
 // jedes Bild dieselbe absolute Zeit, auch beim Wechsel der Bewegungsrichtung.
 for(const clip of clips)mixer.clipAction(clip).play();
 const timeline=mastTimeline(t=>mixer.setTime(t),onState);
 return {toggle:()=>timeline.toggle(),update:dt=>timeline.update(dt),get time(){return timeline.time;},get target(){return timeline.target;},dispose(){mixer.stopAllAction();mixer.uncacheRoot(gltf.scene);}};
}
