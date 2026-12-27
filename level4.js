import {APOLLO_EXHIBITS} from './exhibits.js?v=1.09';
import {buildHabitatLevel} from './habitat-level.js?v=1.68';
import {createLemGroundReflection} from './lunar-lem-light.js?v=1.66';
import {installLunarFootprints} from './lunar-footprints.js?v=1.53';
import {BASE} from './habitat-base.js?v=1.68';
import {createMoonNarration,createArrivalNarration,touchesMoonSoil} from './moon-audio.js?v=1.53';
export const INSTRUCTIONS='Öffne die Luftschleusentür mit dem Taster. Nach dem Durchgehen schliesst sie automatisch. Ziehe in der Schleuse den Raumanzug an und betätige bei geschlossenen Türen den roten Druckhebel. Öffne erst nach dem Druckausgleich die entsprechende Tür. Sammle die drei Pflichtproben (A, B und C auf der Karte) und gib je eine an den drei Probenluken ab. Belüfte die Schleuse nach der Rückkehr und lege den Raumanzug ab und führe die drei Untersuchungen an den Handschuhkästen durch. Schau das Fallversuch-Video an und wiederhole den Versuch mit Hammer und Feder in der Basis und draussen. Repariere die drei Solaranlagen draussen. Optional: Bringe die weit entfernte vierte Probe D zur Transportkiste beim LEM. Nach Abschluss der Pflichtmission löse die drei Quiz im Druckgang und öffne jede Drucktür mit ihrem Taster. Der Mondbericht steht nach den drei Gesteinsanalysen am PC bereit. Leertaste: Mond-Sprung.';
export const PLACEHOLDER=false;
export const MOON_HALF=56;
// Apollo 11 press kit: 22 ft 11 in (6.985 m) tall with landing gear.
// Uniform scaling preserves the original GLB's geometry and proportions.
export const LUNAR_MODULE_HEIGHT=22*.3048+11*.0254;
const lander=APOLLO_EXHIBITS.find(m=>m.name==='Apollo-Mondlandefähre');
const secondary=APOLLO_EXHIBITS.filter(m=>m!==lander);
export function buildLevel(engine){
 const reflection=createLemGroundReflection();
 const level=buildHabitatLevel(engine,{kind:'moon',half:MOON_HALF,
  ground:[{...lander,x:0,z:0,yaw:0,lifeSize:true,fit:'height',size:LUNAR_MODULE_HEIGHT,clearRadius:5.2,onLoaded:(ex,gltf,world)=>reflection.attach(gltf.scene,{sunDirection:world.sunDirection,sunIntensity:world.sun.intensity}),collisionCore:[4.6,4.6],kind:'Apollo-Mondlandefähre · Originalgrösse nach Höhe',credit:'Courtesy: NASA · Höhe rund 7 m'}],
  secondary,
  excluded:(x,z)=>z>3.5&&z<14&&Math.abs(x)<4});
 // Armstrong is heard only on first contact with lunar soil. Preserve the habitat's
 // existing per-frame updates and cleanup; other levels need no changes.
 const narration=createMoonNarration(engine.audio.ctx),arrival=createArrivalNarration(engine.audio.ctx);
 const footprints=installLunarFootprints(engine,level,BASE);level.footprints=footprints;
 const habitatFrame=engine.surfaceFrame,habitatCleanup=engine.levelCleanup;
 engine.surfaceFrame=dt=>{
  habitatFrame?.(dt);
  level.world.updateLunarRendering(dt);
  const active=engine.state==='playing'||engine.state==='escaping';
  const p=engine.camera.position;
  arrival.update(active,active);
  narration.update(active,active&&touchesMoonSoil(p,level.physics.feet,level.world.height(p.x,p.z),BASE.airlock));
 };
 engine.setCleanup(()=>{reflection.dispose();footprints.dispose();arrival.dispose();narration.dispose();habitatCleanup?.();});
 return level;
}
