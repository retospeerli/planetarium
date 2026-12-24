// Representative atmosphere, not live weather. NASA/JPL InSight reference:
// https://www.jpl.nasa.gov/news/press_kits/insight/landing/facts/mars-at-a-glance/
// Surface pressure depends on site, altitude and season. Ground temperature,
// unlike atmospheric composition, can differ markedly between sun and shade.
export const CABIN={pressure:101.325,temperature:21,oxygen:20.95,co2:.04,nitrogen:78.08};
export const MARS={pressure:.636,temperature:-65,oxygen:.13,co2:95.32,nitrogen:2.7};
export const pressureAt=f=>MARS.pressure+(CABIN.pressure-MARS.pressure)*Math.max(0,Math.min(1,f));
export function atmosphereRows(a){return ['LUFT '+a.temperature+' °C · '+a.pressure.toFixed(2)+' kPa','O₂ '+a.oxygen.toFixed(2)+' % · CO₂ '+a.co2.toFixed(2)+' %','N₂ '+a.nitrogen.toFixed(2)+' %'];}
export function marsGroundTemperature(lit,storm=0){return Math.round(-77+(lit?29:0)*(1-.8*storm));}
export function createMarsAtmosphere(THREE,engine,world,base,greenhouses,mission){
 // Follow the astronaut with a local, high-resolution solar shadow volume.
 // Terrain itself casts shadows onto valleys, props and the base.
 world.terrain.castShadow=true;world.terrain.material.shadowSide=THREE.DoubleSide;world.terrain.material.emissiveIntensity=0;
 world.terrain.material.envMapIntensity=.32;
 world.root.traverse(o=>{if(o.isHemisphereLight)o.intensity=.62;if(o.isInstancedMesh&&o.material.emissiveIntensity)o.material.emissiveIntensity=0;});
 const sky=world.root.getObjectByName("Planetarischer Himmel");
 if(sky){sky.frustumCulled=false;sky.position.copy(engine.camera.position);}
 engine.camera.far=Math.max(engine.camera.far,540);engine.camera.updateProjectionMatrix();
 const sun=world.sun,cam=sun.shadow.camera;Object.assign(cam,{left:-36,right:36,top:36,bottom:-36,near:1,far:180});cam.updateProjectionMatrix();sun.shadow.bias=-.000055;sun.shadow.normalBias=.012;sun.shadow.radius=1;
 const el=document.createElement('aside');el.setAttribute('role','status');el.style.cssText='position:fixed;left:20px;bottom:26px;z-index:11;background:#0d1a21d9;border:1px solid #8fbec9;color:#cbe9ec;font:13px/1.5 monospace;padding:10px 14px;border-radius:8px;white-space:pre-line;pointer-events:none;display:none';document.body.append(el);
 const ray=new THREE.Ray(),p=new THREE.Vector3(),hit=new THREE.Vector3();let elapsed=1,lit=true;
 function sunlight(x,y,z){
  p.set(x,y+.20,z);ray.set(p,world.sunDirection);
  for(let d=.4;d<155;d+=d<12?.35:1.4){ray.at(d,hit);if(world.height(hit.x,hit.z)>hit.y)return false;}
  for(const box of engine.furniture){if(box.containsPoint(p))continue;const q=ray.intersectBox(box,hit);if(q&&p.distanceTo(q)<140)return false;}
  return true;
 }
 return {update(dt){
  const pos=engine.camera.position;if(sky)sky.position.copy(pos);sun.target.position.set(Math.round(pos.x*2)/2,Math.max(0,pos.y-1.6),Math.round(pos.z*2)/2);sun.position.copy(sun.target.position).addScaledVector(world.sunDirection,80);
  const active=['playing','escaping'].includes(engine.state),gh=greenhouses.zone(pos.x,pos.z);
  el.style.display=active&&base.worn?'block':'none';if(!active||!base.worn)return;
  elapsed+=dt;if(elapsed<.25)return;elapsed=0;
  const pressure=base.lockNow()?base.air.pressure:gh?gh.pressure:base.inCabin()?1:0;
  if(pressure>.999){el.textContent='HELM · INNENATMOSPHÄRE\n'+atmosphereRows(CABIN).join('\n');return;}
  if(pressure>.001){el.textContent='HELM · DRUCKAUSGLEICH\n'+pressureAt(pressure).toFixed(2)+' kPa';return;}
  lit=sunlight(pos.x,world.height(pos.x,pos.z),pos.z);
  const a={...MARS,pressure:MARS.pressure*Math.exp(-world.height(pos.x,pos.z)/11000)};
  el.textContent='HELM · MARS AUSSEN\n'+atmosphereRows(a).join('\n')+'\nBODEN '+marsGroundTemperature(lit,mission.stormStrength)+' °C · '+(lit?'SONNE':'SCHATTEN')+'\nModellwerte';
 },dispose(){el.remove();}};
}
