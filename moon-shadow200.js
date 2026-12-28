// Gameplay-friendly approximation of sunlight reflected from lunar regolith
// and nearby sunlit crater walls. No change to shadow maps or the Sun.
export function createCraterFill(THREE,level,BASE){
 const light=new THREE.HemisphereLight(0xe1ded9,0x918b85,0);
 light.name='Mond · indirektes Licht in Kratern';
 level.world.root.add(light);
 function isInside(p){
  if(level.lem&&level.lem.mode!=='ground')return true;
  const x=p.x,z=p.z;
  return Math.abs(x)<BASE.half&&z>=BASE.front&&z<=BASE.back ||
    Math.abs(x)<1.35&&z>=BASE.airlock&&z<=BASE.front ||
    x>=1.31&&x<3.07&&z>16.68&&z<19.32 ||
    !!level.departure?.contains(x,z);
 }
 return {light,update(position,dt){
  // The solar flux is unchanged (7.0). A weak diffuse bounce keeps textures
  // discernible in umbra. The low Sun still produces long, distinct shadows.
  const target=isInside(position)?0:1.05;
  light.intensity=THREE.MathUtils.damp(light.intensity,target,9,Math.max(0,dt));
  if(Math.abs(light.intensity-target)<.0005)light.intensity=target;
 },dispose(){light.removeFromParent();light.dispose?.();}};
}
