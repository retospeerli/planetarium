// Level 0: originales Bewegungstutorial in der Mitte, danach Lernziele an sechs Ausstellungsbereichen.
import {THREE,TABLE,box} from './engine.js?v=5.23';
import {mat,texture,panel,V,orientBody,litMaterial} from './astro-room.js?v=1.06';
import {PLANET_INFO,planetHeliocentric} from './astro.js';
import {ephemeris,eclToWorld} from './ephemeris.js';
import {hall,addExhibit} from './museum.js?v=1.09';
import {ISS_EXHIBITS,APOLLO_EXHIBITS,MARS_EXHIBITS} from './exhibits.js?v=1.09';
import {exhibitionLighting,startModelLoading,modelStatus} from './model-loader.js?v=1.09';
import {createTutorialSequence} from './puzzle.js?v=1.07';
export const INSTRUCTIONS='Lerne zuerst die Maus- und Tastatursteuerung am Tisch in der Mitte. Besuche danach die sechs Ausstellungsbereiche, lies die Lernziele und bestätige jede Tafel. Anschliessend öffnet sich die Tür automatisch.';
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
function orbit(parent,pts){parent.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x799aaa})));}
function saturnRing(radius){const geo=new THREE.RingGeometry(radius*1.24,radius*2.32,128,8),pos=geo.attributes.position,uv=geo.attributes.uv;for(let i=0;i<pos.count;i++)uv.setXY(i,(Math.hypot(pos.getX(i),pos.getY(i))-radius*1.24)/(radius*1.08),.5);uv.needsUpdate=true;geo.rotateX(-Math.PI/2);return new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:texture('./assets/saturn_ring.webp'),transparent:true,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}));}
// Sieben praktische Steuerungsübungen, danach sechs Lernziel-Tafeln.
export const TUTORIAL_TASKS=Object.freeze([
  'Schaue dich mit der Maus um und bewege dich mit den Pfeiltasten oder WASD nach vorn, hinten, links und rechts.',
  'Gehe auf die andere Seite des Tisches.',
  'Nimm den Würfel mit einem Linksklick auf und setze ihn mit einem weiteren Linksklick auf das grüne Zielfeld.',
  'Drehe den ausgewählten Würfel viermal nach rechts (E).',
  'Drehe den Würfel so, dass die rote Seite nach unten zeigt (Grün nach oben). Nutze R / F oder T / G.',
  'Drehe den Würfel so, dass die blaue Seite nach oben zeigt.',
  'Schalte die Schreibtischlampe ein (klicke direkt auf den Schalter).'
]);
function installTutorial(engine,sequence,onFinished){
  const TARGET={x:.50,z:-.26}, SIZE=.66;
  let side=1,rightTurns=0,lampOn=false;
  const advance=()=>{
    if(sequence.tutorialDone)return;
    sequence.advance(sequence.step);
    engine.audio.play('confirm');
    if(sequence.tutorialDone){engine.setUpdate(null);onFinished();return;}
    if(sequence.step===1)side=engine.camera.position.z < -TABLE.z ? -1 : 1;
    if(sequence.step===3)rightTurns=0;
    if(sequence.step===6)setLamp(false);
    engine.setTask(sequence.step+1,TUTORIAL_TASKS[sequence.step]);
  };
  // BoxGeometry-Materialreihenfolge: +X, -X, +Y, -Y, +Z, -Z.
  // Die lokale Vorderseite (+Z) zeigt zu Beginn zum Spieler.
  const palette=[0xffdc21,0x145dff,0xe92632,0x16ae56,0xffffff,0xff8426];
  const cube=box(SIZE,SIZE,SIZE,palette.map(c=>mat(c,{roughness:.47})), -1.02,TABLE.y+SIZE/2,-.26);
  cube.name='Tutorial-Würfel';
  const edges=new THREE.LineSegments(new THREE.EdgesGeometry(cube.geometry),new THREE.LineBasicMaterial({color:0x23313a}));cube.add(edges);
  const padMaterial=mat(0x19ac60,{emissive:0x086b33,emissiveIntensity:.6});
  const pad=box(1.02,.008,1.02,padMaterial,TARGET.x,TABLE.y+.004,TARGET.z);engine.add(pad,{solid:false});
  const padEdges=new THREE.LineSegments(new THREE.EdgesGeometry(pad.geometry),new THREE.LineBasicMaterial({color:0xacffd2}));pad.add(padEdges);
  engine.register(cube,{draggable:true,rotatable:true,rotationStep:90,surface:'both',radius:.48,
    lockedHint:()=>sequence.step<2?'Lerne zuerst die Bewegung im Raum.':null,
    onDrop(obj,lab){
      const b=lab.bounds(obj),c=b.getCenter(new THREE.Vector3());
      if(sequence.step===2&&Math.abs(b.min.y-TABLE.y)<.025&&Math.abs(c.x-TARGET.x)<.18&&Math.abs(c.z-TARGET.z)<.18){
        // Keine Teleportation beim Erreichen des Zielfelds.
        padMaterial.emissiveIntensity=1.25;advance();
      }
    },
    onRotate(obj,lab,direction){
      if(sequence.step===3&&direction==='E'){
        rightTurns++;
        if(rightTurns===4)advance();
      }
    }
  });
  // Separate, gut sichtbare 3D-Schaltergeometrie, nicht die gesamte Lampe.
  const lamp=new THREE.Group();lamp.name='Tutorial-Lampe';lamp.position.set(1.55,TABLE.y,.30);engine.add(lamp);
  const steel=mat(0x34434d,{metalness:.55});
  const shade=mat(0x28576b,{metalness:.35});
  const bulbMat=mat(0xffe7b6,{emissive:0xffd18b,emissiveIntensity:0});
  const cylinder=(r1,r2,h,m,x,y,z)=>{
    const m3=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,32),m);m3.position.set(x,y,z);m3.castShadow=m3.receiveShadow=true;lamp.add(m3);return m3;
  };
  cylinder(.30,.34,.11,steel,0,.055,0);
  cylinder(.047,.047,.74,steel,0,.48,.09);
  lamp.add(box(.075,.075,.43,steel,0,.83,-.08));
  cylinder(.11,.25,.24,shade,0,.74,-.29);
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(.09,20,12),bulbMat);bulb.position.set(0,.60,-.29);lamp.add(bulb);
  const light=new THREE.SpotLight(0xffe0a8,0,6,Math.PI/4,.4,1.5);light.position.copy(bulb.position);light.target.position.set(-.4,0,-.2);lamp.add(light,light.target);
  const switchMat=mat(0xb52d30,{emissive:0x9a1616,emissiveIntensity:.5});
  const sw=box(.18,.11,.18,switchMat,0,.165,-.14);sw.name='Lampenschalter';lamp.add(sw);
  function setLamp(on){lampOn=on;light.intensity=on?28:0;bulbMat.emissiveIntensity=on?3:0;switchMat.color.setHex(on?0x26c86a:0xb52d30);switchMat.emissive.setHex(on?0x20a75a:0x9a1616);}
  engine.register(sw,{interactive:true,lockedHint:()=>sequence.step<6?'Löse zuerst die Übungen mit dem Würfel.':null,onClick(){setLamp(!lampOn);if(sequence.step===6&&lampOn)advance();}});
  const normal=(x,y,z)=>new THREE.Vector3(x,y,z).applyQuaternion(cube.getWorldQuaternion(new THREE.Quaternion()));
  engine.setTask(1,TUTORIAL_TASKS[0]);
  engine.setUpdate(()=>{
    if(sequence.step===0){const m=engine.motion;if(m.forward>.20&&m.back>.20&&m.left>.20&&m.right>.20&&m.look>.15)advance();}
    else if(sequence.step===1&&engine.camera.position.z*side<-(TABLE.z+.42))advance();
    else if(sequence.step===4&&!engine.isRotating(cube)&&!engine.falling.has(cube)&&normal(0,1,0).y<-.999&&normal(0,-1,0).y>.999)advance();
    else if(sequence.step===5&&!engine.isRotating(cube)&&!engine.falling.has(cube)&&normal(-1,0,0).y>.999)advance();
  });
}

export function buildLevel(engine){
 const root=new THREE.Group();engine.add(root,{solid:false});const restore=hall(engine,22,root),restoreLighting=exhibitionLighting(engine,root);
 engine.setMainTableVisible(true);engine.interactionReach=1.8;engine.camera.position.set(0,1.7,2.65);engine.pitch=-.25;engine.yaw=0;engine.applyView();engine.sign.draw('ASTRONOMIE · AUSSTELLUNG');
 const sequence=createTutorialSequence(TUTORIAL_TASKS.length,LEARNING_GOALS.length),boards=[],objects=[];
 const progressText=()=>engine.setTask('lab',`Besuche die sechs Ausstellungsbereiche und bestätige die Lernziele. Gelesen: ${sequence.count} / 6`);
 function boardAt(parent,i,x,y,z){const goal=LEARNING_GOALS[i],board=new THREE.Group();board.name=goal.title+' · Lernziele lesen';board.position.set(x,y,z);board.add(box(3.10,.90,.09,mat(0x293b46),0,0,-.05));const face=panel(3.03,.82,[goal.title,...goal.lines,'Zuerst das Tutorial abschliessen']);face.mesh.position.z=.006;board.add(face.mesh);parent.add(board);boards.push({face,goal});engine.register(board,{interactive:true,solid:false,lockedHint:()=>sequence.tutorialDone?null:'Schliesse zuerst das Steuerungstutorial ab.',hoverHint:'Lernziele gelesen – bestätigen',onClick(){const r=sequence.visit(i);if(!r.added)return;face.refresh([goal.title,...goal.lines,'✓ Gelesen'],'#163c30','#d9fff1');engine.audio.play('confirm');if(r.complete)engine.completeLevel();else progressText();}});}
 const earth='./assets/earth_day.webp',moon='./textures/level3-moon.jpg',sun='./textures/level3-sun.jpg';const date=new Date();
 function globe(parent,key,r,x,y,z,file){const g=sphere(parent,r,x,y,z,file);orientBody(g,key,date);return g;}
 for(let i=0;i<3;i++){
  const g=new THREE.Group();g.position.set(-18.4,0,7-i*7);g.rotation.y=Math.PI/2;
  const base=new THREE.Group();base.add(box(4.75,.72,1.9,mat(0x34434c),0,.36,0),box(4.85,.08,2.0,metal(),0,.76,0));g.add(base);g.updateWorldMatrix(true,true);engine.addFurniture(g,new THREE.Box3().setFromObject(base));
  const mini=new THREE.Group();mini.position.set(0,.82,0);g.add(mini);
  if(i===0){
   const solar=globe(mini,'Sun',.36,-1.35,.39,0,sun);const solarMap=solar.material.map;solar.material.dispose();solar.material=new THREE.MeshBasicMaterial({map:solarMap,toneMapped:false});
   const day=texture(earth),night=texture('./assets/earth_night.webp'),cloud=texture('./assets/earth_clouds_bw.webp',true);
   const earthMini=globe(mini,'Earth',.43,0,.46,0,earth);earthMini.material.map.dispose();earthMini.material.dispose();earthMini.material=litMaterial(day,{night});
   const cloudMaterial=litMaterial(day,{cloud,cloudOnly:true});cloudMaterial.fragmentShader=cloudMaterial.fragmentShader.replace('texture2D(cloud,vUv).a','texture2D(cloud,vUv).r');
   const cloudShell=new THREE.Mesh(new THREE.SphereGeometry(.43*1.009,64,48),cloudMaterial);earthMini.add(cloudShell);
   mini.updateWorldMatrix(true,true);const dir=solar.getWorldPosition(V()).sub(earthMini.getWorldPosition(V())).normalize();earthMini.material.uniforms.sunDir.value.copy(dir);cloudMaterial.uniforms.sunDir.value.copy(dir);
   const m=globe(mini,'Moon',.117,1.25,.15,0,moon);m.material.map.dispose();m.material.dispose();m.material=litMaterial(texture(moon));m.material.uniforms.sunDir.value.copy(solar.getWorldPosition(V()).sub(m.getWorldPosition(V())).normalize());
  }
  if(i===1){
   // Datumsabhängige Positionen, zwei bewusst getrennte Darstellungs-Massstäbe.
   const y=.42,earthScale=.76,moonScale=.36/384400,dayMs=86400000;
   const earthPos=d=>{const p=planetHeliocentric('Earth',d);return V(p.x*earthScale,y+p.z*earthScale,-p.y*earthScale);};
   const e=earthPos(date),moonOffset=d=>V(...eclToWorld(ephemeris(d).moon)).multiplyScalar(moonScale);
   orbit(mini,Array.from({length:129},(_,j)=>earthPos(new Date(+date+(j/128-.5)*365.256*dayMs))));
   orbit(mini,Array.from({length:97},(_,j)=>e.clone().add(moonOffset(new Date(+date+(j/96-.5)*27.321661*dayMs)))));
   const s=globe(mini,'Sun',.23,0,y,0,sun);const solarMap=s.material.map;s.material.dispose();s.material=new THREE.MeshBasicMaterial({map:solarMap,toneMapped:false});
   globe(mini,'Earth',.14,e.x,e.y,e.z,earth);const m=e.clone().add(moonOffset(date));globe(mini,'Moon',.0382,m.x,m.y,m.z,moon);
  }
  if(i===2){globe(mini,'Sun',.25,-2.0,.29,0,sun);Object.entries(PLANET_INFO).forEach(([key,p],j)=>{const r=[.08,.115,.12,.09,.26,.22,.155,.15][j],x=[-1.53,-1.15,-.77,-.39,.12,.83,1.53,2.03][j];const g=globe(mini,key,r,x,r+.03,0,key==='Jupiter'?'./assets/jupiter.webp':(key==='Venus'?p.atmosphere:p.texture).replace('./assets/','./textures/'));if(key==='Saturn'){const ring=saturnRing(r);g.add(ring);}const label=panel(.40,.10,p.name);label.mesh.position.set(x,.08,.82);mini.add(label.mesh);});}
  boardAt(g,i,0,2.15,-.35);
 }
 // Auf den drei Lernziel-Tischen stehen je zwei Original-GLB-Miniaturen.
 // Alle weiteren GLBs bleiben auf eigenen Ausstellungssockeln erhalten.
 const pairs=[
  [ISS_EXHIBITS,'./assets/iss/International Space Station (ISS) (B).glb','./assets/iss/cupola.glb',3,-14],
  [APOLLO_EXHIBITS,'./assets/models/apollo/saturn_v_-_nasa.glb','./assets/models/apollo/Apollo Lunar Module.glb',4,9],
  [MARS_EXHIBITS,'./assets/mars/mars-2020-perseverance-rover.glb','./assets/mars/Ingenuity Mars Helicopter.glb',5,19.5]
 ];
 const onTable=new Set();
 for(const [catalog,first,second,i,z] of pairs){
  const g=new THREE.Group();g.position.set(19.3,0,z);g.rotation.y=-Math.PI/2;
  const base=box(3.3,.80,1.35,mat(0x34434c),0,.40,0);g.add(base);g.updateWorldMatrix(true,true);engine.addFurniture(g,new THREE.Box3().setFromObject(base));boardAt(g,i,0,1.85,-.24);
  for(const [j,file] of [first,second].entries()){
   const original=catalog.find(m=>m.file===file&&m.detailNode==null);if(!original)throw new Error('Miniatur fehlt im Modellkatalog: '+file);onTable.add(original);
   const pivot=new THREE.Group();pivot.position.set(j===0?-.79:.79,.8,0);g.add(pivot);
   const status=modelStatus(1.50,.44,original.name);const info=new THREE.Group();info.position.set(pivot.position.x,.54,.704);info.name=original.name+' · Modellstatus';info.add(status.mesh);g.add(info);
   engine.register(info,{interactive:true,solid:false,hoverHint:'Modellinformationen / Fehler anzeigen',onClick(){engine.showInteractionNotice(original.name+' — '+status.message);}});
   objects.push({meta:{...original,width:1.48,depth:1.35,height:.8,size:.45,miniature:true},pivot,status,loaded:false,rotating:false});
  }
 }
 function row(items,z,spacing,yaw){items=items.filter(m=>!onTable.has(m));items.forEach((meta,i)=>{const ex=addExhibit(engine,{...meta,x:(i-(items.length-1)/2)*spacing,z,yaw,width:2.6,depth:2.0,height:.80,size:.45,miniature:true});if(ex)objects.push(ex);});}
 row(ISS_EXHIBITS.slice(0,8),-17,3.5,0);row(ISS_EXHIBITS.slice(8),-11,3.5,0);
 row(APOLLO_EXHIBITS,9,3.5,0);row(MARS_EXHIBITS,16,3.4,0);
 const loading=startModelLoading(objects);const rotate=dt=>{for(const ex of objects)if(ex.loaded&&ex.rotating)ex.pivot.rotation.y+=dt*.55;};
 installTutorial(engine,sequence,()=>{for(const {face,goal} of boards)face.refresh([goal.title,...goal.lines,'Anklicken, wenn gelesen']);progressText();engine.setUpdate(rotate);});
 const tutorialUpdate=engine.levelUpdate;engine.setUpdate(dt=>{tutorialUpdate(dt);rotate(dt);});
 engine.setCleanup(()=>{loading.stop();engine.levelRoot.traverse(o=>{if(o.material?.isShaderMaterial)for(const u of Object.values(o.material.uniforms||{}))if(u.value?.isTexture)u.value.dispose();});restoreLighting();restore();});
}
