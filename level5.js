// Level 5: Meteorites and impact geology. Old Mars level is now Level 6.
import {THREE,box,EYE} from './engine.js?v=5.25';
import {room,V,mat,panel,button,question} from './astro-room.js?v=1.29';
import {tableFrame,roundedSlab} from './lab-furniture.js?v=1.27';
import {startModelLoading} from './model-loader.js?v=1.54';
import {buildImpactWorld} from './impact-world.js?v=1.59';
import {createImpactMission,random} from './impact-physics.js?v=1.59';
export const PLACEHOLDER=false;
export const INSTRUCTIONS='Untersuche die Meteoriten und Asteroiden. Starte je einen Einschlag auf der Erde und auf dem Mond und anschliessend den Zeitverlauf an beiden Modellen. Beobachte die Unterschiede. Am Fragezeichen neben der Ausgangstür kannst du danach dein Wissen prüfen.';
const HALF=14.4,HALFX=15,DIR='./assets/models/meteorites/';
const EXHIBITS=[
 {name:'Kleopatra (216)',file:'./assets/models/mars/kleopatra.glb',size:1.9,x:-13.8,z:1,face:Math.PI/2,width:2.5,depth:1.5,credit:'Vorhandenes Asteroidenmodell',info:'Kleopatra ist ein länglicher Asteroid des Hauptgürtels, dessen Form an einen Knochen erinnert. Zwei kleine Monde kreisen um ihn.'},
 {name:'Geographos (1620)',file:'./assets/models/mars/geographos.glb',size:1.9,x:13.8,z:1,face:-Math.PI/2,width:2.5,depth:1.5,credit:'Vorhandenes Asteroidenmodell',info:'Geographos ist ein länglicher erdnaher Asteroid. Asteroiden unterscheiden sich stark in Form und Oberfläche.'},
 {name:'Barringer-Krater',file:DIR+'meteor_crater__winslow_arizona.glb',size:3.7,x:-8,z:-11.8,depth:2.8,width:4.1,face:0,credit:'Nate Loper · CC BY 4.0',info:'Der Barringer-Krater in Arizona entstand vor rund 50’000 Jahren durch den Einschlag eines Eisenmeteoriten. Der Durchmesser beträgt etwa 1,2 km. Die trockene Umgebung hat den Krater gut erhalten; dennoch verändern Verwitterung und Erosion das Gelände.'},
 {name:'Copernicus · Mond',file:DIR+'copernicus_crater_on_the_moon_ca_100_km_diam..glb',size:3.7,x:8,z:-11.8,depth:4.0,width:4.1,face:0,credit:'SebastianSosnowski · CC BY 4.0',info:'Copernicus ist ein grosser Mondkrater mit Terrassen, Zentralbergen und Auswurfstrahlen. Das ist ein anderer Krater als Linné: Am Einschlagmodell wird die Entstehung eines kleineren, einfachen Kraters veranschaulicht.'},
 {name:'Bennu (101955)',file:'./assets/models/mars/bennu.glb',size:1.55,x:-10.65,z:12.6,face:Math.PI,credit:'Bennu · Asteroidenmodell',info:'Bennu ist ein erdnaher, rund 500 m grosser Trümmerhaufen-Asteroid. Seine Form erinnert an einen Kreisel. OSIRIS-REx brachte 2023 Proben zur Erde. Ein Asteroid ist ein Körper im Weltraum, ein Meteorit ein Rest, der eine Oberfläche erreicht.'},
 {name:'Hraschina',file:DIR+'hraschina_meteorite_nhmw-min-a2.glb',size:.88,x:-3.55,z:12.6,face:Math.PI,credit:'Naturhistorisches Museum Wien · CC BY-NC 4.0',info:'Der Eisenmeteorit Hraschina fiel 1751 in Kroatien. Eisenmeteoriten bestehen vor allem aus Eisen und Nickel. Ihre Oberfläche kann Spuren der Ablation beim schnellen Atmosphäreneintritt tragen.'},
 {name:'Juncal',file:DIR+'juncal_meteorite.glb',size:.98,x:3.55,z:12.6,face:Math.PI,credit:'Sara Carena · CC BY-NC 4.0',info:'Betrachte die Form und Oberfläche des eingescannten Meteoriten Juncal. Meteoriten können steinig, metallisch oder eine Mischung aus beidem sein. Sie liefern Informationen über frühe Körper des Sonnensystems.'},
 {name:'Meteoriten-Sammlung',file:DIR+'meteorites.glb',size:2.55,x:10.65,z:12.6,face:Math.PI,width:4.1,credit:'George Hager · CC BY 4.0',info:'Vergleiche die unterschiedlich geformten Meteoriten. Eine dunkle Schmelzkruste kann beim Eintritt entstehen. Nicht jeder dunkle Stein ist jedoch ein Meteorit: Fachleute untersuchen unter anderem Zusammensetzung und innere Struktur.'}
];
const ITEMS=[
 question('Wo liegt der Hauptasteroidengürtel?',['Zwischen Venus und Erde','Zwischen Mars und Jupiter','Zwischen Jupiter und Saturn','Jenseits der Neptunbahn'],1),
 question('Warum leuchtet der Meteor beim Eintritt in die Erdatmosphäre?',['Weil er Sonnenlicht bündelt und reflektiert','Weil der Luftdruck das Metall magnetisiert','Weil die schnelle Wechselwirkung mit der Luft Gas und Material erhitzt','Weil im Gestein gespeicherte Sonnenenergie frei wird'],2),
 question('Was fehlt beim Einschlag auf dem praktisch luftleeren Mond?',['Eine sich durch die Atmosphäre ausbreitende Druckwelle','Die Auswurfbewegung des Gesteins','Eine kurzzeitige Lichtentwicklung','Die Verformung des Untergrunds'],0),
 question('Warum sind viele Mondkrater besonders gut erhalten?',['Weil Mondgestein bei Einschlägen nicht zerbricht','Weil dort ausgeworfenes Gestein immer im Krater bleibt','Weil die Mondgravitation alle Kraterwände stabilisiert','Weil Wind, Regen und fliessendes Wasser praktisch fehlen'],3),
 question('Was bezeichnet man als Meteoriten?',['Einen glühenden Lichtstreifen der Atmosphäre','Den ursprünglichen Himmelskörper vor dem Eintritt','Einen Rest eines natürlichen Weltraumkörpers, der die Oberfläche erreicht','Die ringförmige Aufwölbung um einen Einschlagkrater'],2)
];
function shuffled(o){const a=[...o.options];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return {...o,options:a};}
function fallbackBennu(pivot){
 const g=new THREE.SphereGeometry(1,56,32),p=g.attributes.position,r=random(159);
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),lat=Math.asin(Math.max(-1,Math.min(1,y)));const rad=(1.04-.28*Math.abs(Math.sin(lat)))*(1+.047*Math.sin(a*9+lat*12)+.025*Math.cos(a*17-lat*13));p.setXYZ(i,x*rad,y*.76*rad,z*rad);}
 g.computeVertexNormals();g.computeBoundingBox();const t=new THREE.TextureLoader().load('./assets/impact/moon-soil.webp');t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.MeshStandardMaterial({map:t,color:0x8b8881,roughness:.98});const mesh=new THREE.Mesh(g,m);mesh.scale.setScalar(.72);mesh.position.y=-g.boundingBox.min.y*.72;mesh.castShadow=mesh.receiveShadow=true;pivot.add(mesh);
 const rock=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),m,190),dummy=new THREE.Object3D();for(let i=0;i<rock.count;i++){const a=r()*Math.PI*2,lat=Math.asin(r()*2-1),rad=(1.04-.28*Math.abs(Math.sin(lat)))*(1+.047*Math.sin(a*9+lat*12)+.025*Math.cos(a*17-lat*13));dummy.position.set(.72*rad*Math.cos(lat)*Math.cos(a),mesh.position.y+.72*.76*rad*Math.sin(lat),.72*rad*Math.cos(lat)*Math.sin(a));dummy.rotation.set(r()*6,r()*6,r()*6);dummy.scale.setScalar(.012+.04*r()**3);dummy.updateMatrix();rock.setMatrixAt(i,dummy.matrix);}rock.castShadow=true;pivot.add(rock);return [mesh,rock];
}
function makeExhibit(engine,root,meta){
 const group=new THREE.Group();group.position.set(meta.x,0,meta.z);group.rotation.y=meta.face;root.add(group);
 const w=meta.width||3.25,d=meta.depth||1.95,h=.86;group.add(tableFrame(w,d,h,{topColor:0x9eaaad,frameColor:0x6d7c83}));
 const pivot=new THREE.Group();pivot.position.set(0,h,0);group.add(pivot);
 const label=panel(w-.24,.27,[meta.name,'3D-Exponat · anklicken für Einzelheiten']);label.mesh.position.set(0,.77,d/2+.014);group.add(label.mesh);
 const control=new THREE.Group();control.position.set(0,.98,d/2-.12);control.rotation.x=-.55;group.add(control);
 const screen=panel(1.55,.15,'3D-Modell · bei Annäherung');screen.mesh.position.y=.17;control.add(screen.mesh);
 const show=()=>engine.showInteractionNotice(meta.name+' – '+meta.info+' Modell: '+meta.credit+'.');
 button(engine,control,0,-.025,'Untersuchen',show,{w:1.54,h:.22});
 group.updateWorldMatrix(true,true);engine.furniture.push(new THREE.Box3().setFromObject(group));
 engine.register(pivot,{solid:false,interactive:true,hoverHint:meta.name,onClick:show});
 let fallback=null;if(meta.name.startsWith('Bennu')){fallback=fallbackBennu(pivot);screen.refresh('Bennu · vereinfachtes Formmodell');}
 const status={refresh(message,error){screen.refresh(error?(fallback?'Bennu · Formmodell':'3D-Datei nicht verfügbar'):'3D-Modell geladen',error?'#543b27':'#183b31');}};
 return {meta:{...meta,fit:'horizontal',lifeSize:true,groundModel:true},pivot,status,started:false,loaded:false,onModelLoaded(gltf){
  if(fallback){fallback.forEach(o=>{o.removeFromParent();o.geometry.dispose();});fallback[0].material.map.dispose();fallback[0].material.dispose();fallback=null;}
  gltf.scene.traverse(o=>{if(o.isMesh)o.raycast=THREE.Mesh.prototype.raycast;});
 }};
}
function buildInterior(engine,root){
 const walls=mat(0x58646a,{roughness:.8,metalness:.08}),trim=mat(0x303a42,{roughness:.5,metalness:.6}),ceiling=mat(0x242d34),height=7.8;
 root.add(box(.16,height,HALF*2,walls,-HALFX,height/2,0),box(.16,height,HALF*2,walls,HALFX,height/2,0),box(HALFX*2,height,.18,walls,0,height/2,HALF));
 for(const s of [-1,1])root.add(box(HALFX-1.5,height,.18,walls,s*(HALFX+1.5)/2,height/2,-HALF));
 root.add(box(3,height-3.95,.18,walls,0,3.95+(height-3.95)/2,-HALF),box(HALFX*2,.20,HALF*2,ceiling,0,height,0));
 // Panel seams, brushed steel foot trims and overhead continuous light fixtures.
 for(let z=-12;z<=12;z+=3)for(const s of [-1,1])root.add(box(.055,height,.035,trim,s*(HALFX-.12),height/2,z));
 for(let x=-12;x<=12;x+=3)root.add(box(.035,height,.055,trim,x,height/2,HALF-.12));
 const lamp=mat(0xe8f3ff,{emissive:0xc8eaff,emissiveIntensity:1.4});
 for(const z of [-10,0,10])for(const x of [-10,0,10]){root.add(box(4.4,.12,.32,trim,x,height-.2,z),box(4.15,.05,.20,lamp,x,height-.28,z));}
 // Keep room illumination subdued, without affecting later levels.
 engine.ambientLight.intensity=.35;engine.mainLight.intensity=35;engine.fillLight.intensity=12;
 const light=new THREE.HemisphereLight(0xfff5e7,0x77828c,.45);root.add(light);
 // Independently lit tabletop simulations: broad daylight on Earth, low hard
 // key light on the lunar terrain. Both spotlights stay below the solid roof.
 for(const [x,px,py,pz,intensity,color] of [[-6.35,-11,6.7,3.5,380,0xffedda],[6.35,12.5,3.9,-3.7,340,0xffffff]]){
  const l=new THREE.SpotLight(color,intensity,22,Math.PI/3,.18,1.55);l.position.set(px,py,pz);l.target.position.set(x,1.04,0);l.castShadow=true;l.shadow.mapSize.set(2048,2048);l.shadow.normalBias=.007;l.shadow.bias=-.0002;root.add(l,l.target);
 }
 
 const title=panel(6.2,.55,'METEORITEN UND EINSCHLAGKRATER');title.mesh.position.set(0,3.45,HALF-.12);title.mesh.rotation.y=Math.PI;root.add(title.mesh);
 // A walkable viewing gallery behind both experiment tables.
 const deckY=.96,deckZ=6.15,deckD=1.7,deckW=22,metal=mat(0x798c96,{metalness:.6,roughness:.43});
 const deck=roundedSlab(deckW,.085,deckD,metal,.035);deck.position.set(0,deckY-.042,deckZ);root.add(deck);
 for(let x=-10;x<=10;x+=2)for(const z of [deckZ-.63,deckZ+.63])root.add(box(.055,deckY-.10,.055,trim,x,(deckY-.10)/2,z));
 for(const s of [-1,1])for(let i=0;i<6;i++){const y=.16*(6-i),x=s*(11+.39*(i+.5));root.add(box(.38,.048,deckD,metal,x,y-.024,deckZ));root.add(box(.04,Math.max(.04,y-.05),.04,trim,x,(y-.05)/2,deckZ-.65),box(.04,Math.max(.04,y-.05),.04,trim,x,(y-.05)/2,deckZ+.65));}
 // Rear slim guardrail (front is open to the broad, low experiment tables).
 for(let x=-10.7;x<10.8;x+=1.78)root.add(box(.034,1,.034,metal,x,deckY+.5,deckZ+.81));
 root.add(box(21.9,.038,.04,metal,0,deckY+.98,deckZ+.81));
 const ground=(x,z)=>{if(Math.abs(z-deckZ)>deckD/2)return 0;const a=Math.abs(x);if(a<=11)return deckY;if(a>=13.34)return 0;return .16*Math.max(0,6-Math.floor((a-11)/.39));};
 engine.groundHeight=ground;engine.walkBlocker=(x,z,ox,oz)=>Math.abs(ground(x,z)-ground(ox,oz))>.185;
}
export function buildLevel(engine){
 const {root,restore}=room(engine,HALF,65,{halfX:HALFX});buildInterior(engine,root);
 engine.camera.position.set(0,EYE,-9.3);engine.yaw=Math.PI;engine.pitch=0;engine.applyView();
 const mission=createImpactMission();
 const worlds=['earth','moon'].map((kind,i)=>buildImpactWorld(engine,root,kind,{x:i?6.35:-6.35,z:0,onObserved:k=>mission.mark(k),onWeathered:k=>mission.weather(k)}));
 const exhibits=EXHIBITS.map(m=>makeExhibit(engine,root,m));
 let pending=null,disposed=false,passed=false,clock=0;
 const terminal=new THREE.Group();terminal.position.set(2.45,1.50,-HALF+.20);root.add(terminal);
 terminal.add(box(.62,.64,.10,mat(0x263842),0,0,-.045));
 const quizFace=panel(.48,.48,'?');quizFace.mesh.position.z=.025;terminal.add(quizFace.mesh);
 const quizColor=quizFace.mesh.material;quizColor.color.set(0x75d7ff);
 const quiz=()=>{
  if(!mission.ready){engine.showInteractionNotice('Starte an beiden Landschaften den Einschlag und danach den Zeitverlauf.');return;}
  if(passed)return;
  const items=ITEMS.map(shuffled);engine.requestQuiz({title:'Einschlagkrater · Lernkontrolle',description:'Vergleiche Erde, Mond und Asteroiden.',items,source:terminal,
   checkQuestion:(i,answer)=>String(answer?.id??answer)===items[i].correct,
   check:answers=>{const ok=items.every((item,i)=>String(answers[i]?.id??answers[i])===item.correct);if(ok){passed=true;quizFace.refresh('✓','#184331','#c7ffda');quizColor.color.set(0xffffff);engine.completeLevel();}return {ok,message:ok?'Richtig! Ausgang freigegeben.':'Überprüfe deine Antworten.'};}});
 };
 engine.register(terminal,{solid:false,interactive:true,hoverHint:'Lernkontrolle',onClick:quiz});
 engine.setTaskProvider(p=>{
  if(passed)return 'Gehe durch die Ausgangstür.';
  if(mission.ready)return 'Löse das Quiz am Fragezeichen neben der Ausgangstür.';
  const sorted=[...worlds].sort((a,b)=>Math.abs(a.root.position.x-p.x)-Math.abs(b.root.position.x-p.x));
  for(const w of sorted){const k=w.root.position.x<0?'earth':'moon';const name=k==='earth'?'Erde':'Mond';
   if(w.busy)return w.phase==='weather'?'Beobachte, wie sich der Krater im Zeitverlauf verändert.':'Beobachte den Einschlag und den ausgeworfenen Staub und das Gestein.';
   if(!mission.done[k])return 'Starte den Einschlag auf dem Modell '+name+'.';
   if(!mission.aged[k])return 'Starte den Zeitverlauf am Modell '+name+'.';
  }
  return 'Vergleiche die beiden Krater.';
 });
 function update(dt){
  clock+=dt;for(const w of worlds)w.update(dt);
  if(!passed)quizColor.color.setRGB(.35+.15*Math.sin(clock*3),.64+.20*Math.sin(clock*3),1);
  if(disposed||pending)return;const p=engine.camera.position;
  const next=exhibits.filter(e=>!e.started&&Math.hypot(p.x-e.meta.x,p.z-e.meta.z)<6.5).sort((a,b)=>Math.hypot(p.x-a.meta.x,p.z-a.meta.z)-Math.hypot(p.x-b.meta.x,p.z-b.meta.z))[0];
  if(next){next.started=true;const loading=startModelLoading([next],{concurrency:1,decoderWorkers:1});pending=loading;loading.settled.finally(()=>{if(pending===loading)pending=null;});}
 }
 engine.setUpdate(update);engine.setCleanup(()=>{disposed=true;pending?.stop();restore();});
 return {root,mission,worlds,exhibits,update};
}
