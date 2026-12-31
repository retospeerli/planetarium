import {installWallVideo222} from './wall-video222.js';
import {createSafeWalk} from './level5-safe-walk190.js?v=1.90';
import {COMET_FILE,ROSETTA_FILE} from './comet-exhibit183.js';
import {HRASCHINA_FILE} from './asteroid-model182.js';
// Level 5: Meteorites and impact geology. Old Mars level is now Level 6.
import {THREE,box,EYE} from './engine.js?v=5.25';
import {room,V,mat,panel,question,button} from './astro-room.js?v=2.27';
import {tableFrame,roundedSlab} from './lab-furniture.js?v=1.27';
import {startModelLoading} from './model-loader.js?v=1.54';
import {buildImpactWorld} from './impact-world235.js?v=2.35';
import {applyAsteroidRegolith} from './asteroid-regolith235.js?v=2.35';
import {batchLaborDetails,optimizeLaborFrame,applyLevel5RenderBudget} from './level5-render235.js?v=2.35';
import {createRosettaSwitch} from './rosetta210.js?v=2.15';
import {installCinematicRenderer} from './cinematic-render193.js';
import {makeLocalPMREM} from './procedural-pbr193.js';
import {installImpactModes} from './impact-light217.js?v=2.17';
import {loadOumuamua} from './meshopt-model188.js';
import {createImpactMission} from './impact-physics.js?v=1.88';
import {BARRINGER_RELIEF} from './barringer-relief170.js?v=1.70';
import {makeTerrainRelief,makeBarringerImpactor} from './level5-reliefs235.js?v=2.35';
import {buildZurichComparison} from './zurich-comparison198.js?v=2.18';
import {createMiniExplorer} from './mini-explorer186.js?v=1.88';
import {FACTS} from './level5-facts186.js?v=1.91';
export const PLACEHOLDER=false;
export const INSTRUCTIONS='Untersuche die Meteoriten, Asteroiden und Kometen. Vergleiche ihre Grössen über Zürich. Klicke ein Versuchsfeld an, um es in Miniatur zu betreten (F oder Leertaste zum Verlassen). Starte je einen Einschlag auf der Erde und auf dem Mond und anschliessend den Zeitverlauf an beiden Modellen. Beobachte die Unterschiede. Am Fragezeichen neben der Ausgangstür kannst du danach dein Wissen prüfen.';
const HALF=14.4,DOOR_HALF=16.8,HALFX=15,DIR='./assets/models/meteorites/';
const EXHIBITS=[
 {name:'67P/Churyumov–Gerasimenko',category:'Komet · Kern',file:COMET_FILE,size:2.18,x:13.7,z:-9.0,face:-Math.PI/2,width:3.1,depth:2.15,preload:true,credit:'Bruno · CC BY 4.0',info:'67P ist der Komet, den die Raumsonde Rosetta aus der Nähe untersuchte. Hier siehst du seinen unregelmässigen, zweilappigen Kern. Ein Komet besteht aus Eis, Staub und Gestein. In Sonnennähe entweichen Gase und Staub; so entstehen Koma und Schweife. Das Modell zeigt den festen Kern ohne die weit ausgedehnten Schweife.'},
 {name:'Rosetta · Philae-Landestelle',category:'Komet · Landestelle',file:ROSETTA_FILE,size:2.18,x:13.7,z:-4.5,face:-Math.PI/2,width:3.1,depth:2.15,preload:true,credit:'Steren · CC BY 4.0',info:'Dieses 3D-Modell zeigt den Kometen und die Landestelle der kleinen Raumsonde Philae, die von Rosetta zum Kometen 67P gebracht wurde. Betrachte die zerklüftete Oberfläche und vergleiche sie mit dem Kernmodell auf der gegenüberliegenden Seite. Die Oberflächenstruktur hilft uns, Kometen als reale Himmelskörper zu verstehen. Schalte zwischen dem dunklen, staubigen Kern und der hellen Darstellung in Sonnennähe um. Dort lässt die Sonnenwärme Eis sublimieren: Gas und Staub strömen aus und bilden Schweife, die von der Sonne weg zeigen. Der bläuliche Ionenschweif zeigt gerade von der Sonne weg, der breite Staubschweif ist gekrümmt. Das diagonale 3D-Schweifmodell im Labor ist stark verkürzt.'},
 {name:'Eros (433)',category:'Asteroid',file:DIR+'asteroid-433-eros.glb',size:1.85,x:-13.8,z:-8.5,face:Math.PI/2,width:2.9,depth:2.0,preload:true,credit:'Original-STL · Benutzerupload; zwei Druckhälften rekonstruiert',info:'Eros ist ein länglicher erdnaher Asteroid. Die Raumsonde NEAR Shoemaker umkreiste ihn und landete 2001 auf seiner Oberfläche. Das Modell zeigt seine unregelmässige Form und Krater.'},
 {name:'Vesta (4)',category:'Asteroid',file:DIR+'asteroid-4-vesta.glb',size:1.85,x:-13.8,z:-4.2,face:Math.PI/2,width:2.9,depth:2.0,preload:true,credit:'Original-STL · Benutzerupload',info:'Vesta ist einer der grössten Körper im Hauptasteroidengürtel. Die Raumsonde Dawn untersuchte seine Oberfläche. Ein gewaltiger Einschlag am Südpol erzeugte das Rheasilvia-Becken.'},
 {name:'1I/ʻOumuamua',category:'Interstellarer Himmelskörper',file:DIR+'oumuamua188.glb',size:1.9,x:-13.8,z:4.7,face:Math.PI/2,width:2.9,depth:2.0,preload:true,meshopt:true,credit:'fundacionastromania · CC BY 4.0',info:'ʻOumuamua wurde 2017 entdeckt. Sein Flugweg zeigte, dass er von ausserhalb des Sonnensystems kam. Die tatsächliche Form und Grösse sind nicht genau bekannt. Die längliche Form hier ist eine künstlerische Rekonstruktion; die reale Oberfläche wurde nie fotografiert.'},
 {name:'Barringer-Krater',category:'Einschlagkrater · Erde',file:DIR+'barringer_meteorite_crater.glb',size:BARRINGER_RELIEF.diameter,x:BARRINGER_RELIEF.x,z:BARRINGER_RELIEF.z,relief:true,round:true,rotateY:-Math.atan2(.711,.703),face:0,preload:true,priority:1,credit:'origalde · CC BY 4.0',info:'Der Barringer-Krater in Arizona entstand vor rund 50’000 Jahren durch den Einschlag eines Eisenmeteoriten. Der Durchmesser beträgt etwa 1,2 km. Die trockene Umgebung hat den Krater gut erhalten; dennoch verändern Verwitterung und Erosion das Gelände.'},
 {name:'Linné-Krater',category:'Einschlagkrater · Mond',file:DIR+'linne-crater186.glb',size:4.0,x:7.05,z:-11.8,relief:true,round:true,preload:true,priority:1,credit:'Benutzerupload · Original-STL; 949’998 Dreiecke erhalten · LROC NAC: NASA/GSFC/ASU',info:'Linné ist ein junger, einfacher Mondkrater mit steilen Wänden und frisch ausgeworfenem Gestein. Sein wirkliches Höhenprofil stammt aus dem hochgeladenen STL. Das Relief steht direkt auf dem Boden. Die Oberfläche zeigt einen Ausschnitt der echten LROC-NAC-Aufnahme von Linné, farblich an die lokale Mondkarte angeglichen.'},
 {name:'Copernicus · Mond',category:'Einschlagkrater · Mond',file:DIR+'copernicus_crater_on_the_moon_ca_100_km_diam..glb',size:3.2,x:11.65,z:-12.45,relief:true,preload:true,face:0,credit:'SebastianSosnowski · CC BY 4.0',info:'Copernicus ist ein grosser Mondkrater mit Terrassen, Zentralbergen und Auswurfstrahlen. Das ist ein anderer Krater als Linné: Am Einschlagmodell wird die Entstehung eines kleineren, einfachen Kraters veranschaulicht.'},
 {name:'Bennu (101955)',category:'Asteroid',file:DIR+'astroid_bennu.glb',preload:true,size:1.55,x:-13.8,z:0.25,face:Math.PI/2,credit:'Mieke Roth · CC BY 4.0',info:'Bennu ist ein erdnaher, rund 500 m grosser Trümmerhaufen-Asteroid. Seine Form erinnert an einen Kreisel. OSIRIS-REx brachte 2023 Proben zur Erde. Ein Asteroid ist ein Körper im Weltraum, ein Meteorit ein Rest, der eine Oberfläche erreicht.'},
 // Rear exhibition: actual named, documented finds plus representative
 // teaching models. No invented sample names or empty fact-sheet placeholders.
 {name:'Hraschina',category:'EISENMETEORIT',labelLines:['EISENMETEORIT','Hraschina'],infoTitle:'EISENMETEORIT · Hraschina',meteoriteLearning:true,file:HRASCHINA_FILE,size:.88,x:-11.0,z:12.6,face:Math.PI,credit:'Naturhistorisches Museum Wien · CC BY-NC 4.0',info:'Eisenmeteoriten bestehen vor allem aus den Metallen Eisen und Nickel. Sie sind viel schwerer als ein gewöhnlicher Stein gleicher Grösse. Viele stammen aus dem metallischen Inneren früherer Asteroiden. Hraschina ist ein echter Eisenmeteorit: Menschen beobachteten, wie er 1751 in Kroatien auf die Erde fiel.',facts:{material:'Eisen und Nickel',origin:'Ein Asteroid aus unserem Sonnensystem',mass:'Insgesamt wurden 49 kg geborgen.',event:'1751 in Kroatien beobachtet',source:'https://www.lpi.usra.edu/meteor/metbull.php?code=11916'}},
 {name:'Tissint',category:'GESTEINSMETEORIT',labelLines:['GESTEINSMETEORIT','Tissint · Mars'],infoTitle:'GESTEINSMETEORIT · Tissint',meteoriteLearning:true,file:DIR+'tissint_meteorite_nhmw-min-n9388.glb',size:1.12,x:-5.5,z:12.6,face:Math.PI,preload:true,credit:'Natural History Museum Vienna · CC BY-NC 4.0',info:'Tissint ist ein besonderer Gesteinsmeteorit vom Mars! Ein grosser Einschlag schleuderte Marsgestein ins Weltall. Ein Stück erreichte später die Erde. Beim Flug durch die Luft wurde seine Oberfläche sehr heiss: Es entstand eine dunkle Schmelzkruste. Im Inneren ist das Gestein heller.',facts:{material:'Vulkanisches Gestein',origin:'Mars',mass:'Insgesamt wurden etwa 7 kg gefunden.',event:'2011 in Marokko beobachtet',source:'https://www.lpi.usra.edu/meteor/metbull.cfm?code=54823'}},
 {name:'Eisenmeteorit · Beispiel',category:'EISENMETEORIT',labelLines:['EISENMETEORIT','Anschauungsmodell'],infoTitle:'EISENMETEORIT',meteoriteLearning:true,file:DIR+'met02_meteor222.glb',size:1.1,x:0,z:12.6,face:Math.PI,preload:true,credit:'Hodisfut · CC BY 4.0',info:'An diesem Modell lernst du, was einen Eisenmeteoriten auszeichnet. Er besteht hauptsächlich aus Eisen und Nickel. Viele Eisenmeteoriten entstanden im Inneren grosser Asteroiden, die bei Zusammenstössen zerbrachen. Ihre Oberfläche kann dunkle Krusten und Mulden haben. Im Inneren glänzt das Metall, wenn eine Schnittfläche poliert wird. Ein Eisenmeteorit ist oft viel schwerer als ein gleich grosser Gesteinsmeteorit.',facts:{material:'Typisch: Eisen und Nickel',origin:'Meist Bruchstücke von Asteroiden'}},
 {name:'Gesteinsmeteorit · Beispiel',category:'GESTEINSMETEORIT',labelLines:['GESTEINSMETEORIT','Vergleichsmodell'],infoTitle:'GESTEINSMETEORIT',meteoriteLearning:true,file:DIR+'rock_scan.glb',size:1.12,x:5.5,z:12.6,face:Math.PI,preload:true,credit:'laboratorija · CC BY-NC-SA 4.0',info:'Dieses Modell hilft dir, Gesteinsmeteoriten kennenzulernen. Die meisten Meteoriten bestehen aus Gestein. Viele sind Bruchstücke von Asteroiden; einige stammen vom Mond oder vom Mars. Beim Flug durch die Erdatmosphäre kann eine dünne, dunkle Schmelzkruste entstehen. Manche enthalten im Inneren kleine runde Gesteinskügelchen, die Chondren heissen. Nicht jeder dunkle Stein kommt aus dem Weltall: Forschende untersuchen das Gestein genau.',facts:{material:'Typisch: verschiedene Gesteinsminerale',origin:'Meist Asteroiden, seltener Mond oder Mars'}},
 {name:'Meteoriten-Sammlung',category:'Meteoriten',labelLines:['EISENMETEORIT','GESTEINSMETEORIT'],infoTitle:'EISENMETEORIT UND GESTEINSMETEORIT',meteoriteLearning:true,file:DIR+'meteorites.glb',size:2.55,x:11.0,z:12.6,face:Math.PI,width:4.1,credit:'George Hager · CC BY 4.0',info:'Vergleiche die Formen der Meteoriten. Eisenmeteoriten bestehen hauptsächlich aus Eisen und Nickel und sind besonders schwer. Gesteinsmeteoriten bestehen vor allem aus Gestein und sind viel häufiger. Daneben gibt es auch Stein-Eisen-Meteoriten, die aus beiden Materialien bestehen. Ein Meteorit ist ein Stück aus dem Weltall, das den Flug durch die Luft übersteht und den Boden erreicht. An der Form allein kannst du nicht erkennen, zu welcher Gruppe ein Stein gehört.'}
];
const ITEMS=[
 question('Wo liegt der Hauptasteroidengürtel?',['Zwischen Venus und Erde','Zwischen Mars und Jupiter','Zwischen Jupiter und Saturn','Jenseits der Neptunbahn'],1),
 question('Warum leuchtet der Meteor beim Eintritt in die Erdatmosphäre?',['Weil er Sonnenlicht bündelt und reflektiert','Weil der Luftdruck das Metall magnetisiert','Weil die schnelle Wechselwirkung mit der Luft Gas und Material erhitzt','Weil im Gestein gespeicherte Sonnenenergie frei wird'],2),
 question('Was fehlt beim Einschlag auf dem praktisch luftleeren Mond?',['Eine sich durch die Atmosphäre ausbreitende Druckwelle','Die Auswurfbewegung des Gesteins','Eine kurzzeitige Lichtentwicklung','Die Verformung des Untergrunds'],0),
 question('Warum sind viele Mondkrater besonders gut erhalten?',['Weil Mondgestein bei Einschlägen nicht zerbricht','Weil dort ausgeworfenes Gestein immer im Krater bleibt','Weil die Mondgravitation alle Kraterwände stabilisiert','Weil Wind, Regen und fliessendes Wasser praktisch fehlen'],3),
 question('Was bezeichnet man als Meteoriten?',['Einen glühenden Lichtstreifen der Atmosphäre','Den ursprünglichen Himmelskörper vor dem Eintritt','Einen Rest eines natürlichen Weltraumkörpers, der die Oberfläche erreicht','Die ringförmige Aufwölbung um einen Einschlagkrater'],2)
];
function shuffled(o){const a=[...o.options];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return {...o,options:a};}
// A large readable exhibition card, not the tiny generic error popup.
// Pause player controls while reading and restore pointer lock on closing.
function openExhibitInfo(engine,meta,loaded){
 if(engine.dialogOpen||engine.state!=='playing')return;
 engine.dialogOpen=true;engine.releaseMouse();engine.syncHUD();
 const dialog=document.createElement('dialog');
 dialog.setAttribute('aria-label',meta.infoTitle||meta.name);
 Object.assign(dialog.style,{boxSizing:'border-box',width:'min(790px, 91vw)',maxWidth:'91vw',maxHeight:'86vh',padding:'clamp(24px, 4vw, 46px)',background:'#edf0ec',color:'#19252c',border:'1px solid #8f9ca1',borderRadius:'12px',boxShadow:'0 18px 70px #0009',overflow:'auto',fontFamily:'system-ui, sans-serif'});
 const title=document.createElement('h1');title.textContent=meta.infoTitle||meta.category+' · '+meta.name;Object.assign(title.style,{fontSize:'clamp(26px, 3.3vw, 40px)',margin:'0 0 24px',lineHeight:'1.13',fontWeight:'650'});
 const copy=document.createElement('p');copy.textContent=meta.info;Object.assign(copy.style,{fontSize:'clamp(19px, 2vw, 24px)',lineHeight:'1.65',margin:'0 0 26px'});
 const credit=document.createElement('p');credit.textContent='3D-Modell: '+meta.credit+(loaded?'':' · Originalmodell wird geladen oder ist nicht verfügbar');Object.assign(credit.style,{fontSize:'14px',color:'#647177',margin:'0 0 24px',lineHeight:'1.5'});
 const closeButton=document.createElement('button');closeButton.type='button';closeButton.textContent='Schliessen';Object.assign(closeButton.style,{background:'#203b46',color:'#fff',border:'none',borderRadius:'6px',padding:'12px 25px',fontSize:'17px',cursor:'pointer'});
 const facts=meta.meteoriteLearning?meta.facts:(meta.facts||FACTS[meta.name]);
 const details=document.createElement('dl');Object.assign(details.style,{display:'grid',gridTemplateColumns:'minmax(100px, 29%) 1fr',gap:'9px 18px',fontSize:'clamp(16px,1.6vw,20px)',lineHeight:'1.45',margin:'0 0 24px',padding:'16px 0',borderTop:'1px solid #bac4c5',borderBottom:'1px solid #bac4c5'});
 if(facts)for(const [key,label] of [['material','Material'],['origin','Herkunft'],['size','Grösse'],['mass','Masse'],['event',meta.meteoriteLearning?'Fund / Fall':'Fund / Umlaufbahn / Ereignis']]){
  if(meta.meteoriteLearning&&!facts[key])continue;
  const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=facts[key];dt.style.fontWeight='650';dd.style.margin='0';details.append(dt,dd);
 }
 if(facts?.source){const dt=document.createElement('dt'),dd=document.createElement('dd'),a=document.createElement('a');dt.textContent='Quelle';a.textContent='Fachinformationen';a.href=facts.source;a.target='_blank';a.rel='noopener noreferrer';dd.style.margin='0';dd.append(a);details.append(dt,dd);}
 dialog.append(title,copy);if(facts)dialog.append(details);dialog.append(credit,closeButton);document.body.append(dialog);
 function close(resume=true){if(engine.researchClose!==close)return;engine.researchClose=null;dialog.remove();engine.dialogOpen=false;engine.syncHUD();if(resume&&engine.state==='playing')engine.captureMouse();}
 engine.researchClose=close;closeButton.onclick=()=>close();dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
 try{dialog.showModal();closeButton.focus();}catch{close(false);}
}
function makeExhibit(engine,root,meta){
 const group=new THREE.Group();group.name=meta.name+' · Ausstellungstisch';group.position.set(meta.x,0,meta.z);group.rotation.y=meta.face;root.add(group);
 const w=meta.width||3.25,d=meta.depth||2.15,h=.88;
 const top=mat(0xbcbab1,{roughness:.72,metalness:.08}),frame=mat(0x515c61,{metalness:.72,roughness:.39});
 const furniture=tableFrame(w,d,h,{topMaterial:top,frameMaterial:frame,thickness:.054});
 group.add(furniture);optimizeLaborFrame(furniture);
 const r=Math.min((w-.28)/2,(d-.58)/2);
 // A low, round rotating surface flush with the practical table arrangement.
 const stage=new THREE.Group();stage.position.set(0,h,-.16);group.add(stage);
 const stand=new THREE.Mesh(new THREE.CylinderGeometry(r+.035,r+.035,.035,80),frame);stand.position.y=.0175;stage.add(stand);
 const deck=new THREE.Mesh(new THREE.CylinderGeometry(r,r,.021,80),mat(0x393e41,{roughness:.82,metalness:.15}));deck.position.y=.043;stage.add(deck);
 const pivot=new THREE.Group();pivot.name=meta.name+' · drehbares 3D-Modell';pivot.position.y=.054;stage.add(pivot);
 // Single flat placard. Both the model and the card open the same large text.
 const labelW=Math.min(1.73,w-.66),label=panel(labelW,.30,meta.name);
 label.refresh(meta.labelLines||[meta.category,meta.name],'#e7e2d5','#20313a');label.mesh.rotation.x=-Math.PI/2;label.mesh.position.set(-.11,h+.010,d/2-.175);group.add(label.mesh);label.mesh.castShadow=false;
 const labelBack=roundedSlab(labelW+.018,.012,.315,mat(0x6a716f,{roughness:.7}),.018);labelBack.position.set(-.11,h+.002,d/2-.175);group.add(labelBack);labelBack.castShadow=false;
 let rotating=false;
 const red=mat(0xb82125,{roughness:.33,metalness:.06,emissive:0x450704,emissiveIntensity:.12});
 const key=new THREE.Group();key.name='Exponat drehen / anhalten';key.position.set(labelW/2+.045,h,d/2-.175);group.add(key);
 const collar=new THREE.Mesh(new THREE.CylinderGeometry(.094,.094,.022,40),frame);collar.position.y=.011;key.add(collar);
 const knob=new THREE.Mesh(new THREE.CylinderGeometry(.075,.078,.042,40),red);knob.position.y=.036;key.add(knob);
 const icon=panel(.102,.102,'↻');icon.refresh('↻','#b82125','#ffffff');icon.mesh.rotation.x=-Math.PI/2;icon.mesh.position.y=.058;key.add(icon.mesh);key.traverse(o=>{if(o.isMesh)o.castShadow=false;});
 const light=new THREE.SpotLight(0xfff7e7,16,5.7,.67,.35,1.8);light.position.set(0,3.35,1.22);light.target.position.set(0,1.05,-.16);group.add(light,light.target);

 const rosetta=meta.file===ROSETTA_FILE&&meta.name.startsWith('Rosetta')?createRosettaSwitch(engine,group,pivot,w,d,h,[top,frame,deck.material]):null;
 if(rosetta){
  // Keep the name and existing rotation button but free the tabletop's
  // entire front edge for the new flush mode console.
  label.mesh.rotation.x=0;label.mesh.position.set(0,h-.17,d/2+.014);
  labelBack.rotation.x=Math.PI/2;labelBack.position.set(0,h-.17,d/2+.004);
  key.position.set(w/2-.14,h,d/2-.48);
 }
 const ex={rosetta,meta:{...meta,fit:'horizontal',lifeSize:true,groundModel:true},pivot,group,key,label:label.mesh,stageRadius:r,started:false,loaded:false,rotating:false,status:{refresh(message,error){if(error)label.refresh([...(meta.labelLines||[meta.category,meta.name]),'Originalmodell fehlt'],'#eee8db','#382c29');else label.refresh(meta.labelLines||[meta.category,meta.name],'#e7e2d5','#20313a');}},onModelLoaded(gltf){
  // A rotating rectangular GLB must also fit diagonally. The actual bound,
  // not the filename or a fixed guessed scale, determines safe clearance.
  const holder=ex.modelHolder;holder.updateWorldMatrix(true,true);pivot.updateWorldMatrix(true,true);
  const b=ex.modelBounds.getSize(new THREE.Vector3()),diam=Math.hypot(b.x,b.z)*ex.modelScale;
  const k=Math.min(1,2*(r-.055)/Math.max(.0001,diam),1.95/Math.max(.0001,b.y*ex.modelScale));
  holder.scale.multiplyScalar(k);holder.position.multiplyScalar(k);ex.modelScale*=k;
  gltf.scene.traverse(o=>{if(o.isMesh){if(meta.name==='Meteoriten-Sammlung'){engine.register(o,{solid:false,interactive:true,hoverHint:'Meteoriten · Eisen und Gestein',interactionReach:3,onClick:()=>openExhibitInfo(engine,meta,true)});}o.raycast=THREE.Mesh.prototype.raycast;o.castShadow=true;o.receiveShadow=true;for(const m of Array.isArray(o.material)?o.material:[o.material])if(m?.isMeshStandardMaterial){m.envMapIntensity=1.20;if(m.metalness>.5)m.roughness=Math.max(m.roughness,.21);}}});
  if(meta.name==='Eros (433)'||meta.name==='Vesta (4)')applyAsteroidRegolith(gltf.scene);
  rosetta?.attach(gltf.scene);
 },toggle(){rotating=!rotating;ex.rotating=rotating;red.emissiveIntensity=rotating?.85:.12;knob.position.y=rotating?.031:.036;},update(dt){if(rotating)pivot.rotation.y=(pivot.rotation.y+dt*.48)%(Math.PI*2);rosetta?.update(dt);},dispose(){rosetta?.dispose();}};
 const show=()=>openExhibitInfo(engine,meta,ex.loaded);
 engine.register(pivot,{solid:false,interactive:true,hoverHint:meta.name+' · Informationen',onClick:show,interactionReach:2.7});
 engine.register(label.mesh,{solid:false,interactive:true,hoverHint:meta.name+' · Informationen',onClick:show});
 engine.register(key,{solid:false,interactive:true,hoverHint:'Exponat drehen / anhalten',onClick:()=>ex.toggle()});
 // Only the furniture itself collides. Lamps/model bounding boxes must not
 // create oversized invisible obstacles in the aisle.
 group.updateWorldMatrix(true,true);const bound=new THREE.Box3(new THREE.Vector3(-w/2,0,-d/2),new THREE.Vector3(w/2,h,d/2));bound.applyMatrix4(group.matrixWorld);engine.furniture.push(bound);
 return ex;
}
function makeExtinctionExhibit(engine,root){
 const meta={name:'Tyrannosaurus rex',category:'Massenaussterben · vor 66 Millionen Jahren',file:DIR+'tyrannosaurus-rex188.glb',size:2.60,x:-4.28,z:-DOOR_HALF+.70,fit:'horizontal',lifeSize:true,groundModel:true,preload:true,priority:1,credit:'Thomas Flynn · CC BY-NC 4.0',info:'Vor rund 66 Millionen Jahren traf ein etwa zehn Kilometer grosser Asteroid die Erde bei Chicxulub im heutigen Mexiko. Beim Einschlag verdampfte und schmolz Gestein. Staub, Russ und schwefelhaltige Teilchen gelangten hoch in die Atmosphäre. Weniger Sonnenlicht erreichte die Erdoberfläche, es wurde deutlich kälter und Pflanzen konnten schlechter wachsen. Dadurch brachen viele Nahrungsketten zusammen. Ungefähr drei Viertel aller damaligen Arten starben aus; darunter alle Nichtvogel-Dinosaurier wie Tyrannosaurus rex. Nicht alle Tiere verschwanden: Unter anderem überlebten einige Säugetiere, Krokodile und Vögel. Vögel stammen von Dinosauriern ab und sind ihre heute lebenden Nachfahren. Dieses Ereignis markiert das Ende der Kreidezeit und den Beginn des Paläogens.',facts:{material:'3D-Scan eines montierten Skeletts',origin:'Späte Kreidezeit · Nordamerika',size:'Erwachsene Tiere bis rund 12 m lang; Ausstellungsmodell verkleinert',mass:'Je nach Tier mehrere Tonnen',event:'Kreide-Paläogen-Massenaussterben · vor etwa 66 Millionen Jahren · rund 75 % der Arten',source:'https://www.nhm.ac.uk/discover/how-an-asteroid-caused-extinction-of-dinosaurs.html'}};
 const shelf=new THREE.Group();shelf.name='Wandregal · Tyrannosaurus rex';shelf.position.set(meta.x,1.29,meta.z);root.add(shelf);
 const shelfWidth=2.85,shelfDepth=1.15,wood=mat(0x9b9c91,{roughness:.68}),metal=mat(0x444f55,{metalness:.66,roughness:.38});
 const board=roundedSlab(shelfWidth,.085,shelfDepth,wood,.025);board.position.y=-.043;shelf.add(board);
 for(const x of [-1.04,1.04]){shelf.add(box(.085,.45,.055,metal,x,-.27,-shelfDepth/2+.025));const brace=box(.065,.72,.065,metal,x,-.237,-.28);brace.rotation.x=-Math.PI/3;shelf.add(brace);}
 const pivot=new THREE.Group();pivot.name='T. rex · Massenaussterben';shelf.add(pivot);
 // Only the shelf's wall-side footprint is solid; no invisible model-sized barrier in the aisle.
 const obstacle=new THREE.Box3(V(meta.x-shelfWidth/2,0,meta.z-shelfDepth/2),V(meta.x+shelfWidth/2,1.29,meta.z+shelfDepth/2));engine.furniture.push(obstacle);
 const sign=panel(2.2,.38,'Tyrannosaurus rex');sign.refresh(['TYRANNOSAURUS REX','Massenaussterben · 66 Millionen Jahre'],'#e8e3d7','#26333a');sign.mesh.position.set(meta.x,2.80,-DOOR_HALF+.20);root.add(sign.mesh);
 const light=new THREE.SpotLight(0xfff1df,26,8,.60,.32,1.65);light.position.set(meta.x+.35,5,meta.z+1.4);light.target.position.set(meta.x,1.72,meta.z);root.add(light,light.target);
 const show=()=>openExhibitInfo(engine,meta,ex.loaded);
 const ex={meta,pivot,started:false,loaded:false,status:{refresh(msg,error){if(error)sign.refresh(['Tyrannosaurus rex','Modell fehlt'],'#eee8db','#56332b');}},update(){},onModelLoaded(gltf){
  const b=ex.modelBounds.getSize(V());
  // Make the longest horizontal axis follow the wall-side aisle.
  if(b.z>b.x)pivot.rotation.y=Math.PI/2;
  pivot.updateWorldMatrix(true,true);
  const bound=new THREE.Box3().setFromObject(ex.modelHolder),size=bound.getSize(V());
  const k=Math.min(1,2.64/Math.max(.001,size.x),1.04/Math.max(.001,size.z));
  ex.modelHolder.scale.multiplyScalar(k);ex.modelHolder.position.multiplyScalar(k);ex.modelScale*=k;
  pivot.updateWorldMatrix(true,true);const finalBounds=new THREE.Box3().setFromObject(ex.modelHolder);
  gltf.scene.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.raycast=()=>{};}});
  const bb=ex.modelBounds.getSize(V()).multiplyScalar(ex.modelScale),pick=new THREE.Mesh(new THREE.BoxGeometry(bb.x,bb.y,bb.z),new THREE.MeshBasicMaterial({visible:false}));pick.position.y=bb.y/2;pivot.add(pick);engine.register(pick,{solid:false,interactive:true,hoverHint:'Tyrannosaurus rex · Massenaussterben',onClick:show,interactionReach:5});
 }};
 engine.register(sign.mesh,{solid:false,interactive:true,hoverHint:'Tyrannosaurus rex · Massenaussterben',onClick:show,interactionReach:5});
 return ex;
}
function setupMuseumReflections(engine,root){
 const scene=engine.scene,previous=scene.environment,previousIntensity=scene.environmentIntensity;
 // Soft reflected rectangular museum lights, no external HDR dependency.
 const c=document.createElement('canvas');c.width=256;c.height=128;const ctx=c.getContext('2d');
 const g=ctx.createLinearGradient(0,0,0,128);g.addColorStop(0,'#e2e8ea');g.addColorStop(.46,'#919ca2');g.addColorStop(.66,'#626969');g.addColorStop(1,'#99978d');ctx.fillStyle=g;ctx.fillRect(0,0,256,128);ctx.fillStyle='#ffffff';for(let i=0;i<4;i++)ctx.fillRect(i*64+10,14,34,9);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.mapping=THREE.EquirectangularReflectionMapping;scene.environment=t;scene.environmentIntensity=.93;
 return ()=>{scene.environment=previous;scene.environmentIntensity=previousIntensity;t.dispose();};
}
function buildInterior(engine,root){
 const walls=mat(0xc0c6c5,{roughness:.8,metalness:.08}),trim=mat(0x48555b,{roughness:.5,metalness:.6}),ceiling=mat(0xc1c8c9),height=7.8;
 const depth=HALF+DOOR_HALF,midZ=(HALF-DOOR_HALF)/2;
 root.add(box(.16,height,depth,walls,-HALFX,height/2,midZ),box(.16,height,depth,walls,HALFX,height/2,midZ),box(HALFX*2,height,.18,walls,0,height/2,HALF));
 for(const s of [-1,1])root.add(box(HALFX-1.5,height,.18,walls,s*(HALFX+1.5)/2,height/2,-DOOR_HALF));
 root.add(box(3,height-3.95,.18,walls,0,3.95+(height-3.95)/2,-DOOR_HALF),box(HALFX*2,.20,depth,ceiling,0,height,midZ));
 // Panel seams, brushed steel foot trims and overhead continuous light fixtures.
 const trimStart=root.children.length;
 for(let z=-15;z<=12;z+=3)for(const s of [-1,1])root.add(box(.055,height,.035,trim,s*(HALFX-.12),height/2,z));
 for(let x=-12;x<=12;x+=3)root.add(box(.035,height,.055,trim,x,height/2,HALF-.12));
 const lamp=mat(0xe8f3ff,{emissive:0xc8eaff,emissiveIntensity:1.4});
 for(const z of [-14.5,-10,0,10])for(const x of [-10,0,10]){root.add(box(4.4,.12,.32,trim,x,height-.2,z),box(4.15,.05,.20,lamp,x,height-.28,z));}
 const trimDetails=root.children.slice(trimStart);for(const o of trimDetails)o.castShadow=false;batchLaborDetails(root,trimDetails);
 // Keep room illumination subdued, without affecting later levels.
 engine.ambientLight.intensity=.70;engine.mainLight.intensity=24;engine.fillLight.intensity=15;
 const light=new THREE.HemisphereLight(0xfff5e7,0x929c9f,.85);root.add(light);
 // Independently lit tabletop simulations: broad daylight on Earth, low hard
 // key light on the lunar terrain. Both spotlights stay below the solid roof.
 for(const [x,px,py,pz,intensity,color] of [[-6.35,-11,6.7,3.5,93,0xffedda],[6.35,12.5,3.9,-3.7,78,0xffffff]]){
  const l=new THREE.SpotLight(color,intensity,22,Math.PI/3,.18,2);l.position.set(px,py,pz);l.target.position.set(x,0,0);l.userData.impactField=x<0?'earth':'moon';l.castShadow=true;l.shadow.mapSize.set(2048,2048);l.shadow.normalBias=.007;l.shadow.bias=-.0002;root.add(l,l.target);
 }
 
 const title=panel(6.2,.55,'METEORITEN UND EINSCHLAGKRATER');title.mesh.position.set(0,3.45,HALF-.12);title.mesh.rotation.y=Math.PI;root.add(title.mesh);
 // Pluck only the original floor mesh and replace it with five strips,
 // keeping material, UV alignment and all other room geometry unchanged.
 const oldFloor=root.children.find(o=>o.isMesh&&o.geometry?.parameters?.width===HALFX*2&&o.geometry.parameters.height===.20&&o.geometry.parameters.depth===DOOR_HALF*2&&Math.abs(o.position.y+.1)<1e-6);
 if(!oldFloor)throw Error('Level 5: Bodenfläche für Versuchsfelder nicht gefunden');
 // Adapt the room helper's original symmetric skirting to the extended door bay.
 for(const o of root.children){const p=o.geometry?.parameters;
  if(!p||p.height!==.85)continue;
  if(p.width===.14&&p.depth===DOOR_HALF*2){o.scale.z=depth/(DOOR_HALF*2);o.position.z=midZ;}
  else if(p.width===HALFX*2&&p.depth===.14)o.position.z=HALF-.05;
 }
 const floorMat=oldFloor.material;oldFloor.removeFromParent();oldFloor.geometry.dispose();
 function floorPiece(x0,x1,z0,z1){const o=box(x1-x0,.20,z1-z0,floorMat,(x0+x1)/2,-.10,(z0+z1)/2);const pos=o.geometry.attributes.position,uv=o.geometry.attributes.uv,n=o.geometry.attributes.normal;
  for(let i=0;i<uv.count;i++)if(Math.abs(n.getY(i))>.9)uv.setXY(i,(pos.getX(i)+o.position.x+HALFX)/(2*HALFX),(HALF-pos.getZ(i)-o.position.z)/(2*HALF));
  uv.needsUpdate=true;o.castShadow=false;o.receiveShadow=true;root.add(o);}
 floorPiece(-HALFX,HALFX,-DOOR_HALF,-4.8);floorPiece(-HALFX,HALFX,4.8,HALF);
 floorPiece(-HALFX,-11.15,-4.8,4.8);floorPiece(-1.55,1.55,-4.8,4.8);floorPiece(11.15,HALFX,-4.8,4.8);
 engine.groundHeight=()=>0;
 engine.walkBlocker=(x,z)=>z>HALF-.36||(Math.abs(z)<4.8+.20&&Math.abs(Math.abs(x)-6.35)<4.8+.20);

}
export function buildLevel(engine,{loadModels=startModelLoading,loadMeshopt=loadOumuamua}={}){
 const {root,restore}=room(engine,DOOR_HALF,65,{halfX:HALFX});buildInterior(engine,root);const restoreReflections=setupMuseumReflections(engine,root);const reflection=makeLocalPMREM(engine.renderer,engine.scene.environment);
 const mission=createImpactMission();
 const worlds=['earth','moon'].map((kind,i)=>buildImpactWorld(engine,root,kind,{x:i?6.35:-6.35,z:0,roomBounds:{minX:-HALFX,maxX:HALFX,minZ:-DOOR_HALF,maxZ:HALF},reflection:reflection?.texture||null,onObserved:k=>mission.mark(k),onWeathered:k=>mission.weather(k),onReset:k=>{mission.done[k]=false;mission.aged[k]=false;}}));
 for(const [name,x,z,yaw,w] of [['ASTEROIDEN',-HALFX+.12,-2.1,Math.PI/2,4.5],['KOMETEN',HALFX-.12,-6.75,-Math.PI/2,3.75],['METEORITEN UND VERGLEICHSSTÜCKE',0,HALF-.12,Math.PI,6.2]]){
  const heading=panel(w,.44,name);heading.refresh(name,'#233a44','#e9f1f4');heading.mesh.position.set(x,2.78,z);heading.mesh.rotation.y=yaw;root.add(heading.mesh);
 }
 const exhibits=EXHIBITS.map(m=>m.relief?makeTerrainRelief(engine,root,m,openExhibitInfo):makeExhibit(engine,root,m));
 exhibits.push(makeExtinctionExhibit(engine,root));
 // Same established 3D wall projector, placed clear of exhibit signs and tables.
 const dinoVideo=installWallVideo222(engine,{videoSrc:'./assets/dinosaurier.mp4',videoTitle:'DINOSAURIER',wallX:-9.70,wallZ:-16.58,wallYaw:0,screenWidth:3.80,onActivate:()=>meteorVideo.powerOff()});
 const meteorVideo=installWallVideo222(engine,{videoSrc:'./assets/meteoriten1.mp4',sequence:['./assets/meteoriten2.mp4'],videoTitle:'METEORITEN',wallX:14.77,wallZ:8.40,wallYaw:-Math.PI/2,screenWidth:3.80,onActivate:()=>dinoVideo.powerOff()});
 const media={powerOff(){dinoVideo.powerOff();meteorVideo.powerOff();}};engine.wallMedia=media;
 const barringer=exhibits.find(e=>e.meta.name==='Barringer-Krater');
 if(barringer){
  const impactor=makeBarringerImpactor(engine,root,barringer,openExhibitInfo);exhibits.push(impactor);
  const original=barringer.onModelLoaded;barringer.onModelLoaded=gltf=>{
   worlds[0].attachBarringer(gltf);original?.(gltf);impactor.attachRelief(gltf);
   const metrics=worlds[0].scan?.metrics;if(metrics){const b=barringer.modelBounds.getSize(V()),width=Math.min(b.x,b.z)*barringer.modelScale;const scanWidth=metrics.bounds.max.x-metrics.bounds.min.x;impactor.setDiameter((2*metrics.rimRadius/scanWidth)*width*50/1200);}
  };
 }
 const comparison=buildZurichComparison(engine,root,openExhibitInfo),mini=createMiniExplorer(engine,worlds),modes=installImpactModes(engine,root,worlds,mini);
 optimizeLaborFrame(comparison.group.children[0]);
 const comet=exhibits.find(e=>e.rosetta)?.rosetta;
 comet?.setAvailability(()=>!modes.mode&&!mini.active&&!worlds.some(w=>w.busy));
 const restoreBudget=applyLevel5RenderBudget(engine,root);
 const hdr=installCinematicRenderer(engine,{threshold:1.05,strength:.8,radius:.32,exposure:.80});
 // A tiny, render-only jolt on crossing the air shock. Never modify yaw,
 // pitch, movement, collision or the player's saved camera orientation.
 const renderer=engine.renderer,camera=engine.camera,baseQ=new THREE.Quaternion(),joltQ=new THREE.Quaternion(),joltEuler=new THREE.Euler();
 let previousRender=null,shakeRender=null,shakeDisposed=false;
 hdr.ready.then(()=>{if(shakeDisposed)return;previousRender=renderer.render;shakeRender=function(scene,view,...args){
  const jolt=scene===engine.scene&&view===camera&&!renderer.getRenderTarget()&&engine.state==='playing'&&!engine.dialogOpen?worlds[0].cameraShake():null;
  if(!jolt){
   const draw=()=>previousRender.call(renderer,scene,view,...args);
   return comet?.sun&&scene===engine.scene&&view===camera&&!renderer.getRenderTarget()?comet.renderWithLighting(draw):draw();
  }
  baseQ.copy(camera.quaternion);joltQ.setFromEuler(joltEuler.set(jolt.pitch,0,jolt.roll));camera.quaternion.multiply(joltQ);camera.updateMatrixWorld(true);
  try{return previousRender.call(renderer,scene,view,...args);}finally{camera.quaternion.copy(baseQ);camera.updateMatrixWorld(true);}
 };renderer.render=shakeRender;});
 function releaseShake(){shakeDisposed=true;if(renderer.render===shakeRender)renderer.render=previousRender;}
 for(const w of worlds)w.setRoomLightAction(()=>modes.toggleRoomLight());
 // All fixed obstacles are known now. Spawn only after furniture registration,
 // never inside the enlarged Zurich table. Late model insertion is guarded below.
 const safeWalk=createSafeWalk(engine,{isMiniature:()=>Boolean(mini.active)});safeWalk.spawn();
 const loadEntries=[...comparison.entries,...mini.entries,...exhibits];
 let disposed=false,prepared=false,passed=false,clock=0;
 const loadHandles=new Set();
 const terminal=new THREE.Group();terminal.position.set(2.45,1.50,-DOOR_HALF+.20);root.add(terminal);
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
  if(mini.active)return (mini.active===worlds[0]?'Erde':'Mond')+' · Miniatur erkunden: WASD · F oder Leertaste zum Verlassen';
  if(passed)return 'Gehe durch die Ausgangstür.';
  if(mission.ready)return 'Löse das Quiz am Fragezeichen neben der Ausgangstür.';
  const sorted=[...worlds].sort((a,b)=>Math.abs(a.root.position.x-p.x)-Math.abs(b.root.position.x-p.x));
  for(const w of sorted){const k=w.root.position.x<0?'earth':'moon';const name=k==='earth'?'Erde':'Mond';
   if(w.phase==='countdown')return 'Wähle deine Beobachtungsposition · Einschlag in '+Math.ceil(w.countdown-1e-7)+' s.';
   if(w.busy)return w.phase==='weather'?'Beobachte, wie sich der Krater im Zeitverlauf verändert.':'Beobachte den Einschlag und den ausgeworfenen Staub und das Gestein.';
   if(!mission.done[k])return 'Starte den Einschlag auf dem Modell '+name+'.';
   if(!mission.aged[k])return 'Starte den Zeitverlauf am Modell '+name+'.';
  }
  return 'Vergleiche die beiden Krater.';
 });
 let lastUpdate=performance.now();
 function update(dt){
  const now=performance.now(),realDt=Math.max(dt,(now-lastUpdate)/1000);lastUpdate=now;
  clock+=dt;for(const w of worlds)w.update(dt,realDt);comparison.update();for(const e of exhibits)e.update(dt);mini.update();
  if(!passed)quizColor.color.setRGB(.35+.15*Math.sin(clock*3),.64+.20*Math.sin(clock*3),1);

 }
 let wasDark=null;const previousFrame=engine.surfaceFrame;engine.surfaceFrame=dt=>{previousFrame?.(dt);if(!prepared||disposed)return;modes.update();comet?.prepareFrame();const dark=!!modes.mode;if(dark!==wasDark){wasDark=dark;for(const w of worlds)w.setRoomDark(dark);}hdr.setStrength(.8);worlds[0].captureRefraction();safeWalk.ensure();if(engine.dialogOpen||engine.state!=='playing'){lastUpdate=performance.now();worlds.forEach(w=>w.pauseAudio(true));}};
 engine.setUpdate(update);engine.setCleanup(()=>{disposed=true;dinoVideo.dispose();meteorVideo.dispose();if(engine.wallMedia===media)engine.wallMedia=null;comparison.dispose();mini.dispose();restoreBudget();modes.dispose();releaseShake();hdr.dispose();for(const loading of loadHandles)loading.stop();worlds.forEach(w=>w.dispose());exhibits.forEach(e=>e.dispose?.());reflection?.dispose();restoreReflections();restore();});
 // All exhibits, comparison bodies, miniature astronauts and the Barringer
 // impactor must be attached before the player is admitted. The established
 // Draco and meshopt loaders retain their error handling, fit and callbacks.
 const ordered=[...loadEntries].sort((a,b)=>(a.meta.priority??4)-(b.meta.priority??4));
 for(const e of ordered){
  e.started=true;const original=e.onModelLoaded;
  e.onModelLoaded=gltf=>{
   original?.(gltf);
   gltf.scene.traverse(o=>{if(o.isMesh){o.frustumCulled=true;}});
  };
 }
 function keep(loading){loadHandles.add(loading);return loading.settled.finally(()=>loadHandles.delete(loading));}
 const standard=ordered.filter(e=>!e.meta.meshopt),special=ordered.filter(e=>e.meta.meshopt);
 // Bounded decoding concurrency: one decode worker and at most one queued
 // download. Meshopt variants are decoded one at a time as well.
 const ready=(async()=>{
  const regular=keep(loadModels(standard,{concurrency:1,decoderWorkers:1,prefetch:true}));
  const meshopt=(async()=>{for(const e of special){if(disposed)return;await keep(loadMeshopt(e));}})();
  await Promise.all([regular,meshopt,hdr.ready]);
  if(disposed)return false;
  await Promise.all(exhibits.map(e=>e.textureReady??Promise.resolve()));
  if(disposed)return false;
  // Initialize existing silhouette/comparison passes before the first view.
  comparison.update();for(const e of exhibits)e.update(0);mini.update();
  engine.scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
  renderer.compile(engine.scene,camera);
  // Populate actual GPU buffers, textures, shadow and postprocess targets
  // behind the loading overlay, not on the first controllable frame.
  prepared=true;
  engine.surfaceFrame(0);
  renderer.render(engine.scene,camera);
  lastUpdate=performance.now();
  return true;
 })();
 return {root,mission,worlds,exhibits,update,comparison,mini,loadEntries,safeWalk,hdr,modes,ready};
}
