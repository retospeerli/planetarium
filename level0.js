// Level 0: Ausstellung. Die freie Mitte ist für das spätere Steuerungstutorial reserviert.
import {THREE,box} from './engine.js?v=5.23';
import {mat,texture,panel,V} from './astro-room.js?v=1.06';
import {PLANET_INFO} from './astro.js';
import {createVisitProgress} from './puzzle.js';
export const INSTRUCTIONS='Besuche die sechs Ausstellungstische. Lies die Lernziele und klicke jede Tafel einmal an. Danach öffnet sich die Tür automatisch.';
// HIER später die Lernzieltexte ändern. Pro Tafel bis zu drei kurze Zeilen.
export const LEARNING_GOALS=[
 {title:'1 · Erde, Sonne und Mond',lines:['Lernziel 1 – Platzhalter','Lernziel 2 – Platzhalter','Lernziel 3 – Platzhalter']},
 {title:'2 · Planetarium',lines:['Lernziel 1 – Platzhalter','Lernziel 2 – Platzhalter','Lernziel 3 – Platzhalter']},
 {title:'3 · Sonnensystem',lines:['Lernziel 1 – Platzhalter','Lernziel 2 – Platzhalter','Lernziel 3 – Platzhalter']},
 {title:'4 · ISS',lines:['Lernziel 1 – Platzhalter','Lernziel 2 – Platzhalter','Lernziel 3 – Platzhalter']},
 {title:'5 · Apollo',lines:['Lernziel 1 – Platzhalter','Lernziel 2 – Platzhalter','Lernziel 3 – Platzhalter']},
 {title:'6 · Mars',lines:['Lernziel 1 – Platzhalter','Lernziel 2 – Platzhalter','Lernziel 3 – Platzhalter']}
];
const metal=()=>mat(0x8b9ca6,{metalness:.25});
function sphere(parent,r,x,y,z,file,color=0xffffff){const m=new THREE.Mesh(new THREE.SphereGeometry(r,48,32),file?mat(0xffffff,{map:texture(file)}):mat(color));m.position.set(x,y,z);parent.add(m);return m;}
function cylinder(parent,r,h,x,y,z,color=0xbfcbd2){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,32),mat(color));m.position.set(x,y,z);parent.add(m);return m;}
function orbit(parent,r,y){const pts=Array.from({length:97},(_,i)=>V(r*Math.cos(i*Math.PI/48),y,r*Math.sin(i*Math.PI/48)));parent.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x799aaa})));}
function issFallback(parent){const a=cylinder(parent,.12,.55,0,.21,0);a.rotation.z=Math.PI/2;for(const x of [-.34,.34]){const p=box(.25,.025,.40,mat(0x264b8b),x,.23,0);parent.add(p);}}
function rocket(parent,x){const g=new THREE.Group();g.position.x=x;parent.add(g);cylinder(g,.11,.74,0,.37,0,0xf0f0e8);cylinder(g,.115,.12,0,.23,0,0x24292d);cylinder(g,.075,.22,0,.83,0);const tip=new THREE.Mesh(new THREE.ConeGeometry(.075,.15,24),mat(0xe4e6e7));tip.position.y=1.015;g.add(tip);}
function rover(parent,x){const g=new THREE.Group();g.position.x=x;parent.add(g);g.add(box(.40,.11,.24,metal(),0,.16,0),box(.045,.24,.045,metal(),.11,.32,0),box(.12,.065,.09,mat(0x303b44),.11,.46,0));for(const a of [-.15,0,.15])for(const z of [-.16,.16]){const w=cylinder(g,.075,.055,a,.075,z,0x2b3034);w.rotation.x=Math.PI/2;}}
function release(obj){obj.traverse(o=>{o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){for(const t of Object.values(m))if(t?.isTexture)t.dispose();m.dispose();}});}
export function buildLevel(engine){
 engine.setMainTableVisible(false);engine.interactionReach=1.8;engine.camera.position.set(0,1.7,5.4);engine.pitch=0;engine.yaw=0;engine.applyView();engine.sign.draw('ASTRONOMIE · AUSSTELLUNG');
 const progress=createVisitProgress(6);let alive=true;const issSlots=[];
 const progressText=()=>engine.setTask('lab',`Lernziel-Tafeln gelesen: ${progress.count} / 6`);progressText();
 LEARNING_GOALS.forEach((goal,i)=>{
  const g=new THREE.Group(),left=i<3;g.position.set(left?-6.05:6.05,0,5.0-(i%3)*5);g.rotation.y=left?Math.PI/2:-Math.PI/2;
  const base=new THREE.Group();base.add(box(2.75,.72,1.65,mat(0x34434c),0,.36,0),box(2.85,.08,1.73,metal(),0,.76,0));g.add(base);g.updateWorldMatrix(true,true);engine.addFurniture(g,new THREE.Box3().setFromObject(base));
  const mini=new THREE.Group();mini.position.set(0,.82,-.12);g.add(mini);
  const earth='./assets/earth_day.webp',moon='./assets/level3-moon.jpg',sun='./assets/level3-sun.jpg';
  if(i===0){sphere(mini,.34,-.25,.36,0,earth);sphere(mini,.093,.72,.12,0,moon);}
  if(i===1){orbit(mini,.48,.33);sphere(mini,.20,0,.33,0,sun);sphere(mini,.11,.48,.33,0,earth);sphere(mini,.034,.64,.33,0,moon);}
  if(i===2){sphere(mini,.19,-1.13,.22,0,sun);Object.entries(PLANET_INFO).forEach(([key,p],j)=>{const r=[.055,.085,.09,.07,.15,.13,.11,.10][j];const b=sphere(mini,r,-.72+j*.25,.22,0,key==='Venus'?p.atmosphere:p.texture);if(key==='Saturn'){const ring=new THREE.Mesh(new THREE.RingGeometry(r*1.3,r*2.0,64),new THREE.MeshBasicMaterial({color:0xd6c8a8,side:THREE.DoubleSide}));ring.rotation.x=Math.PI/2-.35;b.add(ring);}});}
  if(i===3){for(const [j,file] of ['./assets/iss/columbus.glb','./assets/iss/cupola.glb'].entries()){const slot=new THREE.Group();slot.position.x=j?.65:-.65;mini.add(slot);const fallback=new THREE.Group();issFallback(fallback);slot.add(fallback);issSlots.push({slot,fallback,file});}}
  if(i===4){rocket(mini,-.63);const lander=new THREE.Group();lander.position.set(.62,.12,0);lander.add(box(.26,.24,.26,mat(0xcbb167),0,.18,0));for(const x of [-.16,.16])for(const z of [-.16,.16]){const leg=box(.025,.20,.025,metal(),x,.06,z);leg.rotation.z=x>0?-.35:.35;lander.add(leg);}mini.add(lander);}
  if(i===5){rover(mini,-.55);rover(mini,.55);}
  // Tafel über den Miniaturen, zur freien Raummitte ausgerichtet. Klick bestätigt Lesen.
  const board=new THREE.Group();board.name=goal.title+' · Lernziele lesen';board.position.set(0,2.15,-.38);board.add(box(2.75,.86,.09,mat(0x293b46),0,0,-.05));const face=panel(2.68,.78,[goal.title,...goal.lines,'Anklicken, wenn gelesen']);face.mesh.position.z=.006;board.add(face.mesh);g.add(board);
  engine.register(board,{interactive:true,solid:false,hoverHint:'Lernziele gelesen – bestätigen',onClick(){const r=progress.visit(i);if(!r.added)return;face.refresh([goal.title,...goal.lines,'✓ Gelesen'],'#163c30','#d9fff1');engine.audio.play('confirm');if(r.complete)engine.completeLevel();else progressText();}});
 });
 // Die Miniaturen laden ohne zusätzlichen Server aus den bereits vorhandenen ISS-Dateien.
 void (async()=>{try{const {GLTFLoader}=await import('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js');const loader=new GLTFLoader();for(const {slot,fallback,file} of issSlots){if(!alive)return;try{const {scene}=await loader.loadAsync(file);if(!alive){release(scene);return;}const bounds=new THREE.Box3().setFromObject(scene),s=bounds.getSize(V()),c=bounds.getCenter(V()),k=.85/Math.max(s.x,s.y,s.z);if(!Number.isFinite(k)){release(scene);continue;}const holder=new THREE.Group();holder.scale.setScalar(k);holder.add(scene);holder.position.set(-c.x*k,-bounds.min.y*k,-c.z*k);slot.remove(fallback);release(fallback);slot.add(holder);}catch(err){console.warn('ISS-Miniatur: schematischer Ersatz bleibt sichtbar',file,err);}}}catch(err){console.warn('ISS-Miniaturen: GLTFLoader nicht verfügbar',err);}})();
 engine.setCleanup(()=>{alive=false;});
}
