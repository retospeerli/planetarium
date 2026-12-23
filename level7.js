import {THREE,box} from './engine.js?v=5.25';
import {room,mat} from './astro-room.js?v=1.29';
import {createBlackHoleReward,rewardSkyMaterial} from './black-hole-reward.js';
export const INSTRUCTIONS='Du hast den Astronomie-Escape-Room abgeschlossen. Erkunde das Schwarze Loch aus verschiedenen Perspektiven.';
export function buildLevel(engine){
  const {root,restore}=room(engine,10,180);
  // Finale hat keine weitere Tür und kein Rätsel.
  const portal=engine.portalParts.map(({object})=>[object,object.visible]);
  portal.forEach(([o])=>o.visible=false);
  root.add(box(3,.85,.14,mat(0x303a43,{metalness:.4,emissive:0x17202a,emissiveIntensity:.35}),0,.425,-9.95));
  const dome=root.children[0],oldMaterial=dome.material,skyTexture=oldMaterial.map;
  dome.material=rewardSkyMaterial(skyTexture);oldMaterial.dispose();
  const reward=createBlackHoleReward({skyTexture,radius:3.2,position:new THREE.Vector3(0,4.5,0)});
  root.add(reward.mesh);reward.reveal();
  engine.camera.position.set(0,1.7,8);engine.yaw=0;engine.pitch=.32;engine.applyView();
  engine.setTask('lab','Erkunde das Schwarze Loch aus verschiedenen Perspektiven.');let elapsed=0;
  engine.setUpdate(dt=>{elapsed+=dt;reward.update(elapsed);});
  engine.setCleanup(()=>{portal.forEach(([o,visible])=>o.visible=visible);skyTexture.dispose();restore();});
}
