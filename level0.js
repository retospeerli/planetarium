import {createEarthTextures} from './earth-textures-v168.js';
import {nearestTask} from './task-guidance.js?v=1.29';
import {tableFrame,roundedSlab} from './lab-furniture.js?v=1.27';
// Level 0: Steuerungstutorial und exakt sechs Lernziel-Tische.
import {THREE,TABLE,box} from './engine.js?v=5.25';
import {mat,texture,V,litMaterial} from './astro-room.js?v=1.68';
import {hall} from './museum.js?v=1.68';
import {ALL_EXHIBITS} from './exhibits.js?v=1.09';
import {exhibitionLighting,startModelLoading,modelStatus,fitModel,disposeModel,THREE_ADDONS} from './model-loader.js?v=1.15';
import {createTutorialSequence} from './puzzle.js?v=1.07';
export const INSTRUCTIONS='Lerne zuerst die Maus- und Tastatursteuerung am Tisch in der Mitte. Besuche danach die sechs Ausstellungsbereiche, lies die Lernziele und bestätige jede Tafel. Anschliessend öffnet sich die Tür automatisch.';
// Texte pro Tisch hier bearbeiten. Die Tischreihenfolge ist unabhängig von der Level-Reihenfolge.
export const LEARNING_GOALS=[
 {title:'1 · Erde und Himmelsobjekte',lines:[
  'Du kannst erklären, wie Tag und Nacht auf der Erde entstehen.',
  'Du kannst verschiedene Himmelskörper (Sterne, Planeten, Monde, Asteroiden und Kometen) unterscheiden und beim Namen nennen.',
  'Du kannst die Form der Erde und ihre Bewegung im Weltall beschreiben.'
 ]},
 {title:'2 · Planetarium (Erde, Sonne, Mond)',lines:[
  'Du kannst Erde, Sonne und Mond benennen und erklären, wie sie sich bewegen (Tag, Monat und Jahr).',
  'Du kannst erklären, warum wir Jahreszeiten haben (wegen der schrägen Erdachse und dem Winkel der Sonnenstrahlen).',
  'Du kannst die verschiedenen Mondphasen richtig ordnen und erklären, wie sie entstehen.',
  'Du kannst erklären, was bei einer Sonnenfinsternis und einer Mondfinsternis passiert.'
 ]},
 {title:'3 · Planeten (Sonnensystem)',lines:[
  'Du kennst unser Sonnensystem und kannst alle acht Planeten in der richtigen Reihenfolge aufzählen.',
  'Du kannst die Grössen der Planeten miteinander vergleichen und sagen, welche riesig und welche klein sind.',
  'Du kannst einschätzen, wie unterschiedlich weit die Planeten von der Sonne entfernt sind.',
  'Du weisst, wo der Asteroidengürtel liegt und was sich darin befindet.'
 ]},
 {title:'4 · Mondlandung (Apollo-Programm)',lines:[
  'Du kannst nennen, welche riesige Rakete, welche Raumschiff-Teile und welche Fahrzeuge bei den Mondflügen benutzt wurden.',
  'Du weisst, wie viele bemannte Mondlandungen es insgesamt gab (sechs erfolgreiche Landungen von Apollo 11 bis Apollo 17).',
  'Du kannst den Ablauf einer Reise zum Mond vom Start auf der Erde bis zur sicheren Rückkehr nacherzählen.',
  'Du kannst erklären, warum es auf dem Mond für Menschen gefährlich ist (keine Luft, extreme Hitze und Kälte) und wie der Raumanzug schützt.'
 ]},
 {title:'5 · Eroberung des Mars',lines:[
  'Du kannst erklären, warum wir Roboter statt Menschen zum Mars schicken (weil Funksprüche wegen der riesigen Entfernung viele Minuten Verzögerung haben und die Reise sehr lange dauert).',
  'Du kennst die Namen berühmter Mars-Roboter (wie Sojourner, Spirit, Opportunity, Curiosity, Perseverance und den kleinen Helikopter Ingenuity).',
  'Du kennst die beiden Marsmonde Phobos und Deimos und weisst, dass ihre Namen vom römischen Kriegsgott Mars stammen («Furcht» und «Schrecken»).',
  'Du kannst wichtige Besonderheiten des Planeten Mars beschreiben (seine rote Farbe durch Roststaub, die dünne Luft und gefrorenes Wasser).'
 ]},
 {title:'6 · ISS, Satelliten und Raumsonden',lines:[
  'Du kannst erklären, was die Internationale Raumstation (ISS) ist und was Astronautinnen und Astronauten dort oben erforschen.',
  'Du kannst Beispiele nennen, wofür wir Satelliten im Alltag brauchen (zum Beispiel für das Navi, den Wetterbericht oder das Internet).',
  'Du kannst erklären, warum Weltraumteleskope wie Hubble und James Webb im All viel schärfere Bilder machen können als Teleskope auf der Erde.',
  'Du kennst spannende Raumsonden-Missionen, wie zum Beispiel den Flug zum Asteroiden Bennu, von dem echte Gesteinsproben zur Erde gebracht wurden.'
 ]}
];
export const TABLE_MODELS=Object.freeze([
 [],[],[],
 ['./assets/models/apollo/saturn_v_-_nasa.glb','./assets/models/apollo/Apollo Lunar Module.glb'],
 ['./assets/mars/mars-2020-perseverance-rover.glb','./assets/mars/Ingenuity Mars Helicopter.glb'],
 ['./assets/iss/International Space Station (ISS) (B).glb','./assets/models/Hubble Space Telescope (B).glb']
]);
export const BENNU_FILE='./assets/models/Asteroid 101955 Bennu.stl';
export const COMET_FILE='./assets/komet.jpg'; // optional: bei Fehlen sichtbarer Hinweis auf der Bildtafel
const SUN='./textures/level3-sun.jpg', MOON='./textures/level3-moon.jpg';
export const ROOM_HALF=10, TOP=.8;
const WIDTH=4.8, DEPTH=1.02;
function sphere(parent,r,x,y,z,material){const m=new THREE.Mesh(new THREE.SphereGeometry(r,64,48),material);m.position.set(x,y,z);parent.add(m);return m;}
function sunSphere(parent,r,x,y,z){return sphere(parent,r,x,y,z,new THREE.MeshBasicMaterial({map:texture(SUN),toneMapped:false}));}
function earthSphere(parent,r,x,y,z,sun,tilt,earthMap,cloudMap){const m=sphere(parent,r,x,y,z,litMaterial(earthMap,{cloud:cloudMap,earth:true}));m.rotation.z=tilt*Math.PI/180;illuminate(m,sun);return m;}
function illuminate(body,sun){body.updateWorldMatrix(true,false);sun.updateWorldMatrix(true,false);body.material.uniforms.sunDir.value.copy(sun.getWorldPosition(V()).sub(body.getWorldPosition(V())).normalize());}
function saturnRing(radius){const geo=new THREE.RingGeometry(radius*1.24,radius*2.32,128,8),pos=geo.attributes.position,uv=geo.attributes.uv;for(let i=0;i<pos.count;i++)uv.setXY(i,(Math.hypot(pos.getX(i),pos.getY(i))-radius*1.24)/(radius*1.08),.5);uv.needsUpdate=true;geo.rotateX(-Math.PI/2);return new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:texture('./textures/saturn_ring.webp'),transparent:true,side:THREE.DoubleSide,depthWrite:false,roughness:1}));}
// Wortumbruch statt horizontalem Stauchen: 4 lange Lernziele bleiben auf der 3D-Tafel lesbar.
function goalFace(goal,w=4.66,h=1.50){
 const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=Math.round(2048*h/w);const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));
 function wrap(s,max){const lines=[];let line='';for(const word of s.split(' ')){const next=line?line+' '+word:word;if(line&&c.measureText(next).width>max){lines.push(line);line=word;}else line=next;}if(line)lines.push(line);return lines;}
 function refresh(status,read=false){c.fillStyle=read?'#163c30':'#101e28';c.fillRect(0,0,W,H);c.strokeStyle=read?'#79d8a8':'#6c93a3';c.lineWidth=6;c.strokeRect(5,5,W-10,H-10);c.textAlign='left';c.textBaseline='top';c.fillStyle='#effbff';c.font='bold 54px system-ui';c.fillText(goal.title,48,24);c.strokeStyle='#63838d';c.lineWidth=2;c.beginPath();c.moveTo(48,93);c.lineTo(W-48,93);c.stroke();let size=48,rows;const top=112,bottom=H-70;for(;size>=26;size--){c.font=`${size}px system-ui`;rows=goal.lines.map(s=>wrap(s,W-148));if(rows.reduce((n,r)=>n+r.length*size*1.22+size*.30,0)<=bottom-top)break;}let y=top;for(const lines of rows){c.fillStyle='#bce7f5';c.fillText('•',48,y);c.fillStyle='#f1f8fb';for(const line of lines){c.fillText(line,92,y);y+=size*1.22;}y+=size*.30;}c.fillStyle=read?'#aaffcc':'#a4cce0';c.font='bold 36px system-ui';c.fillText(status,48,H-52);tex.needsUpdate=true;}
 refresh('Zuerst das Tutorial abschliessen');return {mesh,refresh};
}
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
 const earthTextures=createEarthTextures({renderer:engine.renderer}),earthMap=earthTextures.get(),cloudMap=earthTextures.clouds();
 const root=new THREE.Group();engine.add(root,{solid:false});const restore=hall(engine,ROOM_HALF,root),restoreLighting=exhibitionLighting(engine,root);
 engine.setMainTableVisible(true);engine.interactionReach=1.8;engine.camera.position.set(0,1.7,2.65);engine.pitch=-.25;engine.yaw=0;engine.applyView();engine.sign.draw('ASTRONOMIE · AUSSTELLUNG');
 const sequence=createTutorialSequence(TUTORIAL_TASKS.length,LEARNING_GOALS.length),boards=[],objects=[];
 let alive=true;const abort=new AbortController();
 const readGoals=new Set();
 const progressText=()=>{
  engine.setTaskProvider(p=>nearestTask(p,LEARNING_GOALS.map((goal,i)=>({x:i<3?-8.55:8.55,z:5.6-i%3*5.6,done:()=>readGoals.has(i),text:`Lies und bestätige: ${goal.title} · ${sequence.count}/6`})), 'Gehe zum Ausgang.'));
  engine.setTask('lab',`Lies und bestätige die sechs Lernziel-Tafeln. Gelesen: ${sequence.count} / 6`);
 };
 function boardAt(parent,i){const goal=LEARNING_GOALS[i],board=new THREE.Group();board.name=goal.title+' · Lernziele lesen';board.position.set(0,2.10,-.42);board.add(box(4.74,1.56,.08,mat(0x293b46),0,0,-.05));const face=goalFace(goal);face.mesh.position.z=.006;board.add(face.mesh);parent.add(board);boards.push(face);engine.register(board,{interactive:true,solid:false,lockedHint:()=>sequence.tutorialDone?null:'Schliesse zuerst das Steuerungstutorial ab.',hoverHint:'Lernziele gelesen – bestätigen',onClick(){const r=sequence.visit(i);if(!r.added)return;readGoals.add(i);face.refresh('✓ Gelesen',true);engine.audio.play('confirm');if(r.complete)engine.completeLevel();else progressText();}});}
 function statusAt(g,name,x){const status=modelStatus(1.10,.38,name);const info=new THREE.Group();info.position.set(x,.49,DEPTH/2+.022);info.name=name+' · Modellstatus';info.add(status.mesh);g.add(info);engine.register(info,{interactive:true,solid:false,hoverHint:'Modellinformationen / Fehler anzeigen',onClick(){engine.showInteractionNotice(name+' — '+status.message);}});return status;}
 function exhibit(g,meta,x){const pivot=new THREE.Group();pivot.position.set(x,TOP,0);g.add(pivot);const status=statusAt(g,meta.name,x);return {meta:{...meta,width:1.10,depth:DEPTH,height:TOP,size:.45,miniature:true},pivot,status,loaded:false,rotating:false};}
 async function loadBennu(ex){let mesh=null;try{const {STLLoader}=await import(THREE_ADDONS+'loaders/STLLoader.js');if(!alive)return;const url=new URL(BENNU_FILE,document.baseURI);const response=await fetch(url,{signal:abort.signal});if(!response.ok)throw new Error(`HTTP ${response.status} ${response.statusText}`);const bytes=await response.arrayBuffer();if(!alive)return;const geo=new STLLoader().parse(bytes);mesh=new THREE.Mesh(geo,mat(0x888888,{metalness:.05,roughness:.90}));fitModel(ex,{scene:mesh});}catch(e){if(mesh&&!ex.loaded)disposeModel(mesh);if(alive){const message=`STLLoader: ${BENNU_FILE} · ${e.message||e}`;ex.status.refresh(message,true);console.error(message,e);}}}
 function cometFrame(g){const w=1.02,h=.48;const frame=new THREE.Group();frame.position.set(1.60,TOP+h/2,-.08);g.add(frame);frame.add(box(w+.06,h+.06,.06,mat(0x34434c),0,.03,-.045));const status=modelStatus(w,h,'Komet');status.mesh.position.z=.001;frame.add(status.mesh);status.refresh('Bild wird geladen …');new THREE.TextureLoader().load(COMET_FILE,t=>{if(!alive){t.dispose();return;}t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;const aspect=t.image.width/t.image.height;const iw=Math.min(w,h*aspect),ih=iw/aspect;const picture=new THREE.Mesh(new THREE.PlaneGeometry(iw,ih),new THREE.MeshBasicMaterial({map:t,toneMapped:false}));picture.position.z=.012;frame.add(picture);status.mesh.visible=false;},undefined,e=>{if(alive){status.refresh('Kometenbild fehlt: assets/komet.jpg',true);console.warn('Optionales Kometenbild fehlt:',COMET_FILE,e);}});}
 // Drei Tische an jeder Seitenwand; 1–3 links, 4–6 rechts. Freier Mittelgang.
 for(let i=0;i<6;i++){
  const g=new THREE.Group();g.position.set(i<3?-8.55:8.55,0,5.6-(i%3)*5.6);g.rotation.y=i<3?Math.PI/2:-Math.PI/2;
  const base=tableFrame(WIDTH,DEPTH,TOP,{topColor:0xaab8bd,frontApron:true});g.add(base);g.updateWorldMatrix(true,true);engine.addFurniture(g,new THREE.Box3().setFromObject(base));
  for(const x of [-2.12,2.12])g.add(box(.055,.55,.06,mat(0x61747e),x,1.075,-.46));
  for(const x of [-WIDTH*.36,WIDTH*.36])g.add(box(.037,.56,.055,mat(0x657784,{metalness:.5}),x,TOP+.28,-.45));
  boardAt(g,i);
  if(i===0){
   const s=sunSphere(g,.225,-1.66,TOP+.225,0);earthSphere(g,.225,-.59,TOP+.225,0,s,23.5,earthMap,cloudMap);
   const ex=exhibit(g,{name:'Bennu (101955)',file:BENNU_FILE,credit:'STL · Asteroid Bennu'},.50);void loadBennu(ex);cometFrame(g);
  }else if(i===1){
   // Schematisches Modell; Erdachse 23.5° zur Vertikalen, Mond relativ beleuchtet.
   const s=sunSphere(g,.15,-1.22,TOP+.15,0);const light=new THREE.PointLight(0xfff5e5,1.2,2);s.add(light);
   const e=earthSphere(g,.225,.10,TOP+.225,0,s,23.5,earthMap,cloudMap);
   const axis=new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0,-.30,0),V(0,.30,0)]),new THREE.LineBasicMaterial({color:0xcbeeff}));e.add(axis);
   const m=sphere(g,.225*.273,1.05,TOP+.225,.10,litMaterial(texture(MOON)));illuminate(m,s);
  }else if(i===2){
   const j=sphere(g,.225,-.85,TOP+.225,0,mat(0xffffff,{map:texture('./assets/jupiter.webp')}));j.rotation.z=3.13*Math.PI/180;
   const r=.19,s=sphere(g,r,.85,TOP+r*2.32*Math.sin(26.73*Math.PI/180),0,mat(0xffffff,{map:texture('./textures/saturn.webp')}));s.rotation.z=26.73*Math.PI/180;s.add(saturnRing(r));
  }else{
   TABLE_MODELS[i].forEach((file,j)=>{const original=ALL_EXHIBITS.find(m=>m.file===file&&m.detailNode==null);if(!original)throw new Error('Miniatur fehlt im Modellkatalog: '+file);objects.push(exhibit(g,original,j===0?-.85:.85));});
  }
 }
 const loading=startModelLoading(objects);
 installTutorial(engine,sequence,()=>{for(const face of boards)face.refresh('Anklicken, wenn gelesen');progressText();});
 engine.setCleanup(()=>{earthTextures.dispose();alive=false;abort.abort();loading.stop();engine.levelRoot.traverse(o=>{if(o.material?.isShaderMaterial)for(const u of Object.values(o.material.uniforms||{}))if(u.value?.isTexture)u.value.dispose();});restoreLighting();restore();});
}
