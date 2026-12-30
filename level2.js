import {openPhaseViewer,refreshPhaseBoard} from './moon-phases180.js?v=1.80';
import {buildPlanetariumConsole} from './level2-controls180.js?v=1.80';
import {exhibitLabel} from './exhibit-controls174.js?v=1.80';
import {tableQuestionButton} from './table-buttons182.js';
import {stationTitle,approachPoint,createStationGuide} from './station-guide184.js';
import {buildDobsonian} from './level1-extras178.js?v=1.87';
import {preloadNightImage,nightTexture} from './level1-exhibit169.js?v=1.79';
import {seasonGlobes,dayNightGlobe} from './level2-earth-exhibits184.js';
import {litMaterial} from './astro-room.js?v=2.27';
import {createEarthTextures,earthOrbitDate,EARTH_TEXTURES,EARTH_CLOUDS,EARTH_WATER_GLSL} from './earth-textures-v168.js';
import {tableFrame,roundedSlab} from './lab-furniture.js?v=1.27';
// Level 2 – Sonne, Erde und Mond. Astronomie-Escape-Room V1.18.
import {THREE,TABLE,EYE,box,glassMaterial,createDarkLabFloorMaterial} from './engine.js?v=5.25';
import {installWallVideo} from './wall-video.js?v=1.87';
export const INSTRUCTIONS='Löse alle Forschungsstationen in beliebiger Reihenfolge. Oben siehst du immer die nächstgelegene ungelöste Aufgabe. Die Erdbahn liegt auf Augenhöhe. Die Mondbahn ist um 5,145° geneigt; Finsternisse entstehen nur in Knotennähe. Die Mondphasen kannst du im Fernrohr im Zeitraffer beobachten.';
export const MEDIA=Object.freeze({videoSrc:'./assets/video3.mp4',videoTitle:'Sonnenstand Jahreszeiten: 04 Animation Erdbahn',sky:'./textures/milkyway.jpg',constellations:'./textures/constellations.jpg',earth:EARTH_TEXTURES.spring,clouds:EARTH_CLOUDS,moon:'./assets/level1/lroc_color_poles_2k.webp'});
// The exact LROC map used in Level 1. No legacy map, synthetic fallback or
// alternate lunar surface. Loaded before building the room.
let moonImage=null,moonImagePromise=null;
export function preloadLevel(){return Promise.all([preloadMoonImage(),preloadNightImage()]).then(([image])=>image);}
function preloadMoonImage(){
 if(moonImage)return Promise.resolve(moonImage);
 if(!moonImagePromise)moonImagePromise=new Promise((resolve,reject)=>{
  new THREE.ImageLoader().load(MEDIA.moon,image=>{moonImage=image;resolve(image);},undefined,()=>{moonImagePromise=null;reject(new Error('Mondtextur fehlt: '+MEDIA.moon));});
 });return moonImagePromise;
}
const PI=Math.PI,TAU=2*PI, RAD=PI/180;
export const PLANETARIUM_HALF=9;
const WALL_SHIFT=PLANETARIUM_HALF-5.5;
export const MODEL=Object.freeze({height:EYE,sunRadius:.36,earthRadius:.16,moonRadius:.05,earthOrbit:3.80,moonOrbit:.95,tilt:23.5*RAD,inclination:THREE.MathUtils.degToRad(5.145),year:365.256,earthSpin:.9972696,moonMonth:27.3217,dayPerSecond:.25});
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), M=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.7,...extra});
const Y=V(0,1,0), wrap=a=>((a%TAU)+TAU)%TAU;
const seasonNames=['Winter','Frühling','Sommer','Herbst'];
const seasonColors=['#7ec8e3','#8ce99a','#ffa94d','#d4a338'];
const phaseNames=['Neumond','Zunehmende Sichel','Erstes Viertel','Zunehmender Mond','Vollmond','Abnehmender Mond','Letztes Viertel','Abnehmende Sichel'];
export function seasonAngle(index){return index*PI/2;}
export function earthPosition(a){return V(MODEL.earthOrbit*Math.cos(a),MODEL.height,-MODEL.earthOrbit*Math.sin(a));}
export function moonPosition(earth,b){return earth.clone().add(V(MODEL.moonOrbit*Math.cos(b),MODEL.moonOrbit*Math.sin(b)*Math.sin(MODEL.inclination),-MODEL.moonOrbit*Math.sin(b)*Math.cos(MODEL.inclination)));}
// Both the orbit line AND the Moon follow the same inclined orbital plane.
export function displayMoonPosition(earth,b){return moonPosition(earth,b);}
// Actual physical distances and radii, kept independent of the deliberately
// enlarged exhibition objects. A fixed node line is sufficient for the annual
// teaching model; the 18.6-year precession is not simulated.
export const REAL_ORBIT=Object.freeze({au:149597870.7,moonDistance:384400,sunRadius:695700,earthRadius:6371.0084,moonRadius:1737.4});
export function physicalOrbitPose(a,b,distance=REAL_ORBIT.moonDistance){
 const e=V(Math.cos(a),0,-Math.sin(a)).multiplyScalar(REAL_ORBIT.au);
 const m=e.clone().addScaledVector(moonPosition(V(),b).normalize(),distance);
 return {earth:e,moon:m};
}
export function illuminatedFraction(a,b){
 const {earth:e,moon:m}=physicalOrbitPose(a,b),toEarth=e.clone().sub(m).normalize(),toSun=m.clone().negate().normalize();
 return (1+Math.max(-1,Math.min(1,toEarth.dot(toSun))))/2;
}
export function eclipseState(a,b,distance=REAL_ORBIT.moonDistance){
 const {earth:e,moon:m}=physicalOrbitPose(a,b,distance),P=REAL_ORBIT;
 // Global contact of actual Sun/occluder tangent cone with target sphere.
 // A solar antumbra gives an annular eclipse, not an oversized total shadow.
 function occult(occluder,ocRadius,receiver,recRadius,lunar){
  const d=occluder.length(),axis=occluder.clone().divideScalar(d),t=receiver.dot(axis);
  if(t<=d)return 'none';
  const rho=receiver.clone().addScaledVector(axis,-t).length();
  const k=(P.sunRadius+ocRadius)/d;
  if(rho*Math.sqrt(1-k*k)-(k*t-P.sunRadius)>recRadius)return 'none';
  const q=(P.sunRadius-ocRadius)/d,inner=P.sunRadius-q*t;
  const signed=rho*Math.sqrt(1-q*q)-inner;
  if(lunar)return signed<=-recRadius?'total':signed<recRadius?'partial':'penumbral';
  if(inner>0&&signed<recRadius)return 'total';
  if(inner<=0&&rho*Math.sqrt(1-q*q)+inner<recRadius)return 'annular';
  return 'partial';
 }
 return {solar:occult(m,P.moonRadius,e,P.earthRadius,false),lunar:occult(e,P.earthRadius,m,P.moonRadius,true)};
}
export function phaseIndex(a,b){const rel=wrap(b-a-PI),f=illuminatedFraction(a,b),ang=Math.acos(1-2*f);return Math.floor(((rel<PI?ang:TAU-ang)+PI/8)/(PI/4))%8;}
export function phaseAngleFor(a,index){
 const base=a+PI;if(index===0||index===4)return base+index*PI/4;
 const target=(1-Math.cos(index*PI/4))/2,wax=index<4;let lo=wax?0:PI,hi=wax?PI:TAU;
 for(let i=0;i<40;i++){const mid=(lo+hi)/2,f=illuminatedFraction(a,base+mid);if((f<target)===wax)lo=mid;else hi=mid;}
 return base+(lo+hi)/2;
}
const choice=(prompt,options,correct,explain)=>({type:'choice',prompt,options:options.map((label,i)=>({id:String(i),label})),correct:String(correct),explain});
export const QUIZZES=[
 {title:'Sonnenlicht, Mondlicht & Finsternisse',description:'Nutze das Bahnmodell und die Beobachtung durch das Fernrohr.',items:[
  choice('Beim ersten Viertel erscheint der Mond halb beleuchtet. Was erklärt diese Form?',['Wir sehen von der Erde aus etwa die Hälfte der beleuchteten Mondseite.','Die Erde wirft ihren Schatten auf eine Hälfte des Mondes.','Die Sonne beleuchtet nur ein Viertel der Mondkugel.'],0,'Die Sonne beleuchtet fast immer eine ganze Mondhälfte. Je nach Stellung sehen wir einen anderen Ausschnitt davon.'),
  choice('Der Neumond steht ungefähr zwischen Erde und Sonne. Warum gibt es dabei meistens keine Sonnenfinsternis?',['Meist ist der Mond zu weit entfernt, als dass sein Schatten die Erde erreichen könnte.','Die geneigte Mondbahn führt den Mond meist oberhalb oder unterhalb der Sonnenrichtung vorbei.','Die Erdbahn ist leicht elliptisch, deshalb ändert sich der Sonnenabstand.'],1,'Die Mondbahn ist um 5,145° zur Erdbahn geneigt. Nur nahe einem Bahnknoten kann die Sonne tatsächlich verdeckt werden.'),
  choice('Welche Anordnung ist bei einer Mondfinsternis notwendig?',['Erde – Mond – Sonne; der Mond steht im Sonnenlicht zwischen beiden.','Sonne – Erde – Mond; der Mond zieht weit oberhalb des Erdschattens vorbei.','Sonne – Erde – Mond; der Mond durchquert den Erdschatten.'],2,'Der Mond kommt bei Vollmond in den Schatten der Erde, wenn er nahe einem Bahnknoten steht.')]},
 {title:'Tag, Nacht & Bezugssystem',description:'Betrachte den Tag-Nacht-Globus und das Bahnmodell.',items:[
  choice('Warum wandert die Tag-Nacht-Grenze über die Erdoberfläche?',['Weil die Erde um ihre Achse rotiert.','Weil die Wolken grosse Teile der Erdoberfläche verdecken.','Weil sich der Abstand zwischen Erde und Sonne im Tageslauf verändert.'],0,'Die Erdrotation führt jeden Ort abwechselnd durch die Tag- und Nachtseite.'),
  choice('Was erkennst du auf der Nachtseite der Erde besonders gut?',['Von der Sonne beleuchtete Wolken und Gletscher.','Das Licht der Städte und anderer beleuchteter Orte.','Eine gleichmässig leuchtende Oberfläche der Ozeane.'],1,'Auf der Nachtseite machen künstliche Lichtquellen besiedelte Gebiete sichtbar.'),
  choice('Auf der Erde ist es in Bern Mittag. Was gilt für einen Ort ungefähr auf der gegenüberliegenden Erdseite?',['Dort ist ungefähr Mitternacht.','Dort ist ebenfalls Mittag, aber die Sonne steht tiefer.','Dort geht die Sonne gerade auf.'],0,'Ungefähr 180 Grad Längendifferenz entsprechen zwölf Stunden Zeitunterschied.'),
  choice('In welche Richtung bewegt sich die Erdoberfläche durch den beleuchteten Bereich?',['Von Westen nach Osten, daher scheint die Sonne im Osten aufzugehen.','Von Osten nach Westen, daher scheint die Sonne im Osten aufzugehen.','Immer vom Äquator zu den Polen.'],0,'Die Erde rotiert ostwärts; dadurch bewegt sich die scheinbare Sonne westwärts.'),
  choice('Würde sich die Erde nicht mehr um ihre Achse drehen, aber weiter die Sonne umkreisen, wie würde sich Tag und Nacht ändern?',['Ein Tag und eine Nacht würden je etwa zwölf Stunden dauern.','Ein Tag-Nacht-Zyklus würde ungefähr ein ganzes Jahr dauern.','Ein Tag-Nacht-Zyklus würde etwa einen Monat dauern.'],1,'Nur die jährliche Änderung der Richtung zur Sonne würde dann Tag und Nacht wechseln lassen.')]},
 {title:'Jahreszeiten & Sonnenstand',description:'Beobachte die feste Neigung der Erdachse an gegenüberliegenden Stellen der Erdbahn.',items:[
  choice('Im Januar steht die Erde der Sonne sogar etwas näher als im Juli. Warum ist auf der Nordhalbkugel trotzdem Winter?',['Die Nordhalbkugel ist von der Sonne weg geneigt: flacher Sonnenstand und kürzere Tage.','Die Erde bewegt sich im Januar schneller auf ihrer Bahn; deshalb erhält die Nordhalbkugel weniger Sonnenenergie.','Der geringere Sonnenabstand verändert den Einfallswinkel, sodass die Nordhalbkugel weniger Strahlung erhält.'],0,'Die Achsneigung führt zum flacheren Sonnenstand und kürzeren Tagen. Dadurch trifft täglich weniger Sonnenenergie auf den Boden.'),
  choice('Welche Jahreszeit herrscht im Januar auf der Südhalbkugel?',['Winter, weil beide Halbkugeln denselben Abstand zur Sonne haben.','Sommer, weil die Südhalbkugel zur Sonne hin geneigt ist.','Frühling, weil die Jahreszeiten auf der Südhalbkugel etwa drei Monate verschoben sind.'],1,'Die Südhalbkugel ist im Januar zur Sonne hin geneigt. Die Jahreszeiten sind dort gegenüber der Nordhalbkugel umgekehrt.'),
  choice('Angenommen, die Erdachse wäre nicht geneigt, die Erdbahn bliebe unverändert. Was würde sich ändern?',['Die Abfolge der Jahreszeiten bliebe weitgehend gleich, nur die Uhrzeiten von Sonnenaufgang und Sonnenuntergang würden wechseln.','Die Jahreszeiten würden hauptsächlich durch die leicht elliptische Form der Erdbahn bestimmt und blieben ähnlich ausgeprägt.','Die durch Sonnenstand und Tageslänge entstehenden Jahreszeiten wären fast verschwunden.'],2,'Ohne Achsneigung änderten sich Sonnenstand und Tageslänge im Jahreslauf kaum. Der geringe Abstandseffekt bliebe.')]},
];
export const EXTRA_QUIZZES={
 calendar:{title:'Monate & Jahreszeiten',items:[
 choice('Welche Monate gehören auf der Nordhalbkugel zum meteorologischen Sommer?',['Mai, Juni, Juli','Juni, Juli, August','Juli, August, September'],1,'Juni bis August sind die drei meteorologischen Sommermonate.'),
 choice('Warum wiederholt sich die Reihenfolge der Jahreszeiten ungefähr alle zwölf Monate?',['Weil der Mond nach zwölf Monaten wieder dieselbe Phase hat.','Weil die Sonne in einem Jahr einmal um die Erde kreist.','Weil die Erde die Sonne in ungefähr einem Jahr umkreist.'],2,'Die Erdbahn bestimmt den jährlichen Zyklus.'),
 choice('Im Dezember beginnen die langen Tage auf welcher Halbkugel?',['Auf der Südhalbkugel','Auf der Nordhalbkugel','Auf beiden gleich'],0,'Die Südhalbkugel ist zur Sonne hin geneigt.')]},
 phases:{title:'Mondphasen · Reihenfolge',items:[
 choice('Welche Phase folgt auf die zunehmende Sichel?',['Letztes Viertel','Erstes Viertel','Vollmond'],1,'Die beleuchtete Fläche wächst bis zum Vollmond.'),
 choice('Welche Phase liegt ungefähr gegenüber dem Neumond?',['Vollmond','Erstes Viertel','Abnehmende Sichel'],0,'Ein halber Mondphasenzyklus trennt Neu- und Vollmond.'),
 choice('Weshalb wiederholt sich die Phasenfolge?',['Wegen der täglichen Erdrotation','Die Sonne ändert regelmässig ihre Grösse','Weil der Mond die Erde umkreist und wir verschiedene Anteile seiner beleuchteten Hälfte sehen'],2,'Der Zyklus folgt der Stellung des Mondes zur Sonne.')]},
 scope:{title:'Mondfernrohr · Mondphasen',items:[
 choice('Was bewegt sich im Fernrohr beim Übergang vom ersten Viertel zum Vollmond?',['Die beleuchtete Fläche wächst.','Die gesamte Mondkugel wird grösser.','Die Krater wandern unabhängig über die Oberfläche.'],0,'Die sichtbare beleuchtete Fläche nimmt zu.'),
 choice('Was trennt helle und dunkle Gebiete auf dem Mond?',['Eine Wolkengrenze','Der Terminator zwischen beleuchteter und unbeleuchteter Mondseite','Die Grenze zwischen zwei Gesteinsarten'],1,'Am Terminator geht die Sonne auf oder unter.'),
 choice('Wie sieht die Erde vom Mond aus, wenn bei uns Neumond ist?',['Als schmale Sichel','Halb beleuchtet','Fast voll beleuchtet'],2,'Der Mond steht auf der Sonnenseite der Erde.')]},
 final:{title:'Abschlussfragen · Zusammenhänge',items:[
 choice('Welche Beobachtung zeigt die Neigung der Mondbahn?',['Die Phasen wiederholen sich monatlich.','Bei den meisten Neumonden verdeckt der Mond die Sonne nicht.','Der Mond zeigt uns fast immer dieselbe Seite.'],1,'Nur nahe einem Bahnknoten kommt es zur Finsternis.'),
 choice('Warum kann in der Schweiz Sommer sein und gleichzeitig in Australien Winter?',['Die Erdachse ist geneigt.','Australien ist im Sommer viel weiter von der Sonne entfernt.','Die Sonne leuchtet nur auf der Nordhalbkugel stärker.'],0,'Die Halbkugeln sind unterschiedlich zur Sonne geneigt.'),
 choice('Was ist bei einer Mondfinsternis anders als bei normalen Mondphasen?',['Der Mond rotiert nicht mehr.','Die Sonne strahlt nur schwach.','Der Mond gerät tatsächlich in den Erdschatten.'],2,'Phasen sind unterschiedliche Blickwinkel, Finsternisse echte Schattenereignisse.')]}
};
function extraQuiz(engine,data,source,mark,onDone){
 const items=data.items.map(item=>({...item,options:shuffle(item.options)}));
 const correct=(i,a)=>String(a?.id??a)===items[i].correct;
 engine.requestQuiz({title:data.title,description:'Beantworte die Fragen mithilfe des Modells.',source,items,checkQuestion:correct,check:answers=>{const ok=items.every((_,i)=>correct(i,answers?.[i]));if(ok){mark();onDone();}return {ok,message:ok?'Richtig! Die Station ist gelöst.':'Beobachte das Modell nochmals.'};}});
}
const quiz=QUIZZES;
export function verifyStationCode(digits,done,value){return done.length===4&&done.every(Boolean)&&typeof value==='string'&&/^\d{4}$/.test(value)&&value===digits.join('');}
export function checkQuiz(station,answers){
 const items=quiz[station]?.items;
 if(!items||!Array.isArray(answers)||answers.length!==items.length||items.some((item,i)=>!item.options.some(o=>o.id===answers[i])))return {ok:false,message:'Beantworte zuerst alle Aufgaben.'};
 const correct=items.filter((item,i)=>item.correct===answers[i]).length;
 return {ok:correct===items.length,message:correct===items.length?'Alle Antworten richtig! '+items.map(item=>item.explain).join('\n'):`Noch nicht ganz richtig (${correct} von ${items.length} korrekt) – überprüfe deine Überlegungen anhand des Modells!`};
}
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function makePanel(w,h,draw){const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=Math.max(100,Math.round(1200*h/w));const c=canvas.getContext('2d'),tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({color:0x000000,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.85,roughness:1,toneMapped:false}));mesh.castShadow=mesh.receiveShadow=false;mesh.material.userData.planetariumDisplay=true;const refresh=(...args)=>{c.clearRect(0,0,canvas.width,canvas.height);draw(c,canvas.width,canvas.height,...args);tex.needsUpdate=true;};refresh();return {mesh,refresh};}
function textPanel(w,h,text='',bg='#172b36',fg='#e9f5f5'){const p=makePanel(w,h,(c,W,H,t=text,b=bg,f=fg)=>{c.fillStyle=b;c.fillRect(0,0,W,H);c.fillStyle=f;c.font=`bold ${Math.round(H*.50)}px system-ui`;c.textAlign='center';c.textBaseline='middle';c.fillText(t,W/2,H/2,W*.94);});return p;}
function put(engine,p,x,y,z,yaw=0){p.mesh.position.set(x,y,z);p.mesh.rotation.y=yaw;engine.add(p.mesh,{solid:false});return p;}
function line(points,color,opacity=.65){return new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color,transparent:true,opacity}));}
function sphere(r,material){return new THREE.Mesh(new THREE.SphereGeometry(r,80,56),material);}
// u=0.5 liegt bei SphereGeometry auf +X. -90° um Y verschiebt es nach +Z.
// Nur Geometrie drehen, damit Mond-Container und Beobachteranker unveraendert bleiben.
function moonSphere(r,material){
 const mesh=new THREE.Mesh(new THREE.SphereGeometry(r,128,96),material);
 mesh.castShadow=mesh.receiveShadow=true;
 mesh.geometry.rotateY(-PI/2);
 return mesh;
}
function cylinder(r,h,m){const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,28),m);o.castShadow=o.receiveShadow=true;return o;}
function orientGroup(position,yaw){const g=new THREE.Group();g.position.copy(position);g.rotation.y=yaw;return g;}
function table(engine,x,z,yaw,w=2.15,d=.88){const g=orientGroup(V(x,0,z),yaw);g.add(tableFrame(w,d,.80,{topColor:0x8b7358,frameColor:0x455763}));g.updateMatrixWorld(true);engine.addFurniture(g,new THREE.Box3().setFromObject(g));return g;}
function attachText(group,p,x,y,z){p.mesh.position.set(x,y,z);group.add(p.mesh);return p;}
function button(engine,position,yaw,label,action,{w=.70,h=.25}={}){const g=orientGroup(position,yaw);g.name=label;const body=M(0x334d57,{emissive:0x153c45,emissiveIntensity:.35});body.userData.planetariumControl=true;const bezel=roundedSlab(w+.045,.055,h+.045,body,.034);bezel.rotation.x=PI/2;g.add(bezel);const face=attachText(g,textPanel(w,h,label,'#193d49','#bbf3ef'),0,0,.047);engine.register(g,{interactive:true,solid:false,onClick:action});return {g,face,body};}

function canvasTexture(w,h,paint,linear=false){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d');paint(ctx,w,h);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=linear?THREE.NoColorSpace:THREE.SRGBColorSpace;
 return {canvas,ctx,texture};
}
function seeded(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function paintSky(c,w,h){
 const r=seeded(4851);c.fillStyle='#04060e';c.fillRect(0,0,w,h);
 // Schematisches, nahtloses Sternband. Keine erfundenen Sternbilder.
 const center=x=>h*(.5+.26*Math.sin(x/w*TAU+.6));
 for(let i=0;i<18000;i++){
  const x=r()*w,y=center(x)+(r()+r()+r()-1.5)*h*.22;
  const radius=2+r()*10,g=c.createRadialGradient(x,y,0,x,y,radius);
  g.addColorStop(0,`rgba(122,134,168,${.012+r()*.045})`);g.addColorStop(1,'rgba(70,80,120,0)');c.fillStyle=g;c.fillRect(x-radius,y-radius,2*radius,2*radius);
 }
 for(let i=0;i<19000;i++){
  const x=r()*w,y=i<9500?r()*h:center(x)+(r()+r()-1)*h*.16;
  const size=r()<.012?2.2:.25+r()*.8;c.globalAlpha=.16+r()*.68;c.fillStyle=r()<.16?'#f1dfc6':'#dae6ff';c.beginPath();c.arc(x,y,size,0,TAU);c.fill();
 }c.globalAlpha=1;
}
// Glatte Sternoberfläche ohne Textur. Der Halo ist rein optisch und
// beeinflusst weder die Lichtquelle noch Schatten oder Interaktionen.
function createSun(radius){
 const sun=sphere(radius,new THREE.MeshBasicMaterial({color:0xfff4b8,toneMapped:false}));
 sun.castShadow=sun.receiveShadow=false;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const c=canvas.getContext('2d'),g=c.createRadialGradient(128,128,0,128,128,128);
 g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.60,'rgba(255,255,255,0)');
 g.addColorStop(.66,'rgba(255,255,255,0.25)');g.addColorStop(.76,'rgba(255,255,255,0.13)');g.addColorStop(1,'rgba(255,255,255,0)');
 c.fillStyle=g;c.fillRect(0,0,256,256);
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
 const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color:0xffe066,transparent:true,depthWrite:false,toneMapped:false}));
 halo.scale.set(radius*3.05,radius*3.05,1);halo.raycast=()=>{};halo.castShadow=halo.receiveShadow=false;
 sun.add(halo);
 return {sun,halo};
}
// Direkte 3D-Strahlengeometrie: sichtbarer Anteil der Sonnenscheibe.
// Die Winkelradien werden als Kreisscheiben angenähert. Die Grenzen von
// Kern- und Halbschatten folgen exakt aus den Tangenten der Kugeln.
export function diskVisibility(r,s,d){
 if(d>=r+s)return 1;
 if(d<=Math.abs(r-s))return s>=r?0:1-(s*s)/(r*r);
 const clamp=x=>Math.max(-1,Math.min(1,x));
 const a=Math.acos(clamp((d*d+r*r-s*s)/(2*d*r)));
 const b=Math.acos(clamp((d*d+s*s-r*r)/(2*d*s)));
 const area=r*r*a+s*s*b-.5*Math.sqrt(Math.max(0,(-d+r+s)*(d+r-s)*(d-r+s)*(d+r+s)));
 return Math.max(0,Math.min(1,1-area/(PI*r*r)));
}
export function solarVisibility(point,sun,sunRadius,blocker,blockerRadius){
 const u=sun.clone().sub(point),v=blocker.clone().sub(point),du=u.length(),dv=v.length();
 if(dv>=du||dv<=blockerRadius)return 1;
 const d=Math.acos(Math.max(-1,Math.min(1,u.dot(v)/(du*dv))));
 return diskVisibility(Math.asin(Math.min(1,sunRadius/du)),Math.asin(Math.min(1,blockerRadius/dv)),d);
}
// Standardmaterial bleibt erhalten (Texturen, Bumpmap, Alpha, Schattenflag).
// Hauptmodell: normale Three.js-Punktlichtschatten, verstärkter Terminator.
// Tischmodell: analytischer Sichtanteil der ausgedehnten Sonne pro Fragment.
// Dadurch beleuchtet die Hauptsonne die kleinen Planeten nicht zusätzlich.
export function astronomyMaterial(map,{sun,blocker=null,sunRadius=0,blockerRadius=0,finite=false,physicalSurface=false,earth=false,lunar=false,bumpMap=null,bumpScale=0,alphaMap=null,transparent=false,opacity=1}={}){
 const mat=M(0xffffff,{map,bumpMap,bumpScale,alphaMap,transparent,opacity,depthWrite:!transparent,roughness:.95,emissive:0x000000,emissiveIntensity:0});
 const u={astroSun:{value:sun},astroBlocker:{value:blocker||V()},astroSunRadius:{value:sunRadius},astroBlockerRadius:{value:blockerRadius},astroLamp:{value:1},astroAmbient:{value:.018},astroEarth:{value:earth?1:0},astroLunar:{value:lunar?1:0}};
 mat.userData.astroUniforms=u;
 mat.customProgramCacheKey=()=>`astro163-${physicalSurface?(finite?'physical-finite':'physical-point'):finite?'finite':'point'}-${earth&&map?'ocean':'other'}-${lunar?'lunar':'regular'}`;
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,u);
  shader.vertexShader='varying vec3 astroWorldPosition; varying vec3 astroWorldNormal;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   astroWorldPosition=(modelMatrix*vec4(transformed,1.0)).xyz;
   astroWorldNormal=normalize(mat3(modelMatrix)*position);`);
  shader.fragmentShader=`varying vec3 astroWorldPosition; varying vec3 astroWorldNormal;
   uniform vec3 astroSun,astroBlocker;
   uniform float astroSunRadius,astroBlockerRadius,astroLamp,astroAmbient,astroEarth,astroLunar;
   ${earth&&map?EARTH_WATER_GLSL:""}
   float astroDisk(float r,float s,float d){
    if(d>=r+s)return 1.0;
    if(d<=abs(r-s))return s>=r?0.0:1.0-s*s/(r*r);
    float a=acos(clamp((d*d+r*r-s*s)/(2.0*d*r),-1.0,1.0));
    float b=acos(clamp((d*d+s*s-r*r)/(2.0*d*s),-1.0,1.0));
    float area=r*r*a+s*s*b-0.5*sqrt(max(0.0,(-d+r+s)*(d+r-s)*(d-r+s)*(d+r+s)));
    return clamp(1.0-area/(3.14159265359*r*r),0.0,1.0);
   }
   float astroVisible(vec3 p){
    vec3 a=astroSun-p,b=astroBlocker-p;
    float da=length(a),db=length(b);
    if(astroBlockerRadius<=0.0||db>=da||db<=astroBlockerRadius)return 1.0;
    float d=${physicalSurface?'atan(length(cross(a/da,b/db)),clamp(dot(a/da,b/db),-1.0,1.0))':'acos(clamp(dot(a,b)/(da*db),-1.0,1.0))'};
    float s=asin(clamp(astroBlockerRadius/db,0.0,1.0));
    if(astroSunRadius<=0.0)return d<s?0.0:1.0;
    return astroDisk(asin(clamp(astroSunRadius/da,0.0,1.0)),s,d);
   }
  `+shader.fragmentShader;
  const body=finite?`
   // Im vergrösserten Tischmodell ist der physikalische Beobachtungspunkt
   // der Einheitsradius der Erde bzw. des Mondes, nicht der Tischmeter.
   vec3 astroPoint=${physicalSurface?'normalize(astroWorldNormal)':'astroWorldPosition'};
   vec3 astroDir=normalize(astroSun-astroPoint);
   float astroN=dot(normalize(astroWorldNormal),astroDir);
   float vis=astroVisible(astroPoint);
   float angular=asin(clamp(astroSunRadius/length(astroSun-astroPoint),0.0,1.0));
   float lambert=max(astroN,0.0);
   // Sanfter Übergang an der Tag-Nacht-Grenze einer ausgedehnten Lichtquelle.
   float edge=max(0.0,angular-abs(astroN));
   lambert+=edge*edge/(4.0*max(angular,0.0001));
   float bump=max(dot(normal,normalize((viewMatrix*vec4(astroDir,0.0)).xyz)),0.0);
   lambert=mix(lambert,bump,0.20*smoothstep(0.05,0.25,astroN));
   // The lunar regolith is a particulate reflector: its illuminated
   // face remains legible at oblique angles; the limb has no fake glow.
   float viewMu=max(.025,dot(normalize(astroWorldNormal),normalize(cameraPosition-astroWorldPosition)));
   float lunarLS=2.0*lambert/max(.04,viewMu+lambert);
   lambert=mix(lambert,min(1.10,.84*lunarLS+.16*lambert)*smoothstep(-.007,.012,astroN),astroLunar);
   float twilight=astroEarth*0.07*(1.0-smoothstep(0.0,0.14,abs(astroN)))*vis;
   outgoingLight=diffuseColor.rgb*(astroAmbient+astroLamp*(1.6*lambert*vis+twilight*vec3(0.75,0.37,0.12)))
     +astroLamp*totalEmissiveRadiance*(1.0-vis)*smoothstep(-0.1,0.35,astroN);
  `:`
   vec3 astroPoint=${physicalSurface?'normalize(astroWorldNormal)':'astroWorldPosition'};
   vec3 astroDir=normalize(astroSun-astroPoint);
   float astroN=dot(normalize(astroWorldNormal),astroDir);
   outgoingLight*=mix(0.035,1.0,smoothstep(-0.035,0.10,astroN));
   outgoingLight*=mix(0.12,1.0,astroVisible(astroPoint));
   float twilight=astroEarth*0.055*(1.0-smoothstep(0.0,0.13,abs(astroN)))*astroVisible(astroPoint);
   outgoingLight+=diffuseColor.rgb*vec3(0.85,0.38,0.15)*twilight;
  `;
  if(earth&&map)shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    float waterMask=earthWater(diffuseColor.rgb);diffuseColor.rgb=earthSurface(diffuseColor.rgb);`);
  const ocean=earth&&map?`outgoingLight+=vec3(.55,.65,.75)*waterMask*earthGlint(normalize(astroWorldNormal),normalize(cameraPosition-astroWorldPosition),astroDir)*.42*astroLamp*astroVisible(${physicalSurface?'normalize(astroWorldNormal)':'astroWorldPosition'});`:'';
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',body+'\n'+ocean+'\n#include <opaque_fragment>');
 };
 return mat;
}
function createTextureSet(engine,active,onSkyReady){
 const loader=new THREE.TextureLoader();
 const aniso=Math.min(8,engine.renderer.capabilities.getMaxAnisotropy());
 function loadInto(sources,slot,{mask=false,overlay=false,onReady=()=>{}}={}){
  let i=0;
  function next(){if(!active()||i>=sources.length)return;const src=sources[i++];loader.load(src,t=>{
   if(!active()){t.dispose();return;}
   const {ctx,canvas,texture}=slot;
   if(!overlay){ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(t.image,0,0,canvas.width,canvas.height);}
   if(mask||overlay){
    const temp=document.createElement('canvas');temp.width=canvas.width;temp.height=canvas.height;const tc=temp.getContext('2d');tc.drawImage(t.image,0,0,temp.width,temp.height);const data=tc.getImageData(0,0,temp.width,temp.height);
    for(let j=0;j<data.data.length;j+=4){const a=data.data[j+3]/255;const lum=Math.max(data.data[j],data.data[j+1],data.data[j+2]);if(mask){const value=Math.round(lum*a);data.data[j]=data.data[j+1]=data.data[j+2]=value;data.data[j+3]=255;}else{data.data[j]=135;data.data[j+1]=170;data.data[j+2]=207;data.data[j+3]=Math.round(lum*a*.62);}}
    tc.putImageData(data,0,0);if(mask)ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(temp,0,0);
   }
   texture.needsUpdate=true;t.dispose();onReady(src);
  },undefined,next);}
  slot.texture.anisotropy=aniso;next();
 }
 const sky=canvasTexture(4096,2048,paintSky);sky.texture.repeat.x=-1;sky.texture.offset.x=1;
 // Konstellationslinien nur mit passender, lokal geladener Karte überlagern.
 loadInto([MEDIA.sky],sky,{onReady:()=>{onSkyReady();loadInto([MEDIA.constellations],sky,{overlay:true});}});
 const moon=moonImage?new THREE.Texture(moonImage):loader.load(MEDIA.moon,undefined,undefined,()=>console.error('Mondtextur fehlt: '+MEDIA.moon));moon.colorSpace=THREE.SRGBColorSpace;moon.anisotropy=aniso;moon.needsUpdate=!!moonImage;moon.name='LROC · identische Textur wie Level 1';
 const moonBoard=canvasTexture(1600,900,(c,w,h)=>{c.fillStyle='#142532';c.fillRect(0,0,w,h);c.fillStyle='#e5eff4';c.font='650 54px system-ui';c.textAlign='center';c.fillText('Mondphasen · Aufnahme wird geladen …',w/2,h/2,w*.94);});
 void refreshPhaseBoard(moonBoard,active).catch(e=>console.warn('Mondphasen-Tafel:',e));
 const bank=createEarthTextures({renderer:engine.renderer,initialDate:earthOrbitDate(PI/2),preload:true});
 const earth=canvasTexture(2048,1024,()=>{}),clouds=bank.clouds(),night=nightTexture();
 let current=null;earth.texture.anisotropy=aniso;
 function setEarthDate(date){const next=bank.get(date);if(next===current||!next.userData.ready)return;
  earth.ctx.drawImage(next.image,0,0,earth.canvas.width,earth.canvas.height);earth.texture.needsUpdate=true;current=next;}
 setEarthDate(earthOrbitDate(PI/2));
 
 return {setEarthDate,bank,night,disposeEarth:()=>{bank.dispose();night.dispose();earth.texture.dispose();moon.dispose();moonBoard.texture.dispose();},sky:sky.texture,earth:earth.texture,clouds,moon,moonBoard:moonBoard.texture};
}
function buildDome(engine,sky){
 // Panoramakugel hinter allen Raumelementen; kein Schatten, kein Collider.
 const half=PLANETARIUM_HALF, width=2*half, radius=17.8, wall=half-.05;
 const dome=new THREE.Mesh(new THREE.SphereGeometry(radius,64,48),new THREE.MeshBasicMaterial({map:sky,side:THREE.BackSide,toneMapped:false,depthWrite:false}));dome.position.y=.05;dome.renderOrder=-100;dome.castShadow=dome.receiveShadow=false;dome.raycast=()=>{};engine.add(dome,{solid:false});
 const floor=box(width,.20,width,createDarkLabFloorMaterial(),0,-.1,0);floor.castShadow=false;floor.receiveShadow=true;engine.add(floor,{solid:false});
 const brass=M(0x4a4540,{metalness:.35,roughness:.65,emissive:0x302718,emissiveIntensity:.18});
 const wood=M(0x252b33,{roughness:.85,emissive:0x151b26,emissiveIntensity:.25});
 const add=(o)=>{o.castShadow=false;engine.add(o,{solid:false});};
 // Sichtbare, niedrige Brüstung markiert dieselbe Grenze wie die Spielerkollision.
 for(const x of [-wall,wall]){add(box(.14,1.0,width,wood,x,.5,0));add(box(.18,.055,width,brass,x,1.025,0));}
 add(box(width,1.0,.14,wood,0,.5,wall));add(box(width,.055,.18,brass,0,1.025,wall));
 for(const sign of [-1,1]){const w=half-1.55,x=sign*(1.55+w/2);add(box(w,1,.14,wood,x,.5,-wall));add(box(w,.055,.18,brass,x,1.025,-wall));}
 // Dezent bronzefarbene Gewölberippen über der Panoramakuppel.
 for(let i=0;i<12;i++){const a=i*TAU/12,pts=Array.from({length:49},(_,j)=>{const t=j*PI/2/48;return V((radius-.08)*Math.cos(t)*Math.cos(a),(radius-.08)*Math.sin(t),(radius-.08)*Math.cos(t)*Math.sin(a));});engine.add(line(pts,0x6a6056,.25),{solid:false});}
 for(const x of [-half+.15,half-.15])for(const z of [-half+.15,half-.15])add(box(.17,3.85,.17,brass,x,1.925,z));
 return dome;
}
// Physische Lernstationen: Schilder und Modelle werden wirklich getragen und
// an im Raum befindlichen Halterungen befestigt. Keine virtuelle Zuordnungsliste.
const MONTHS=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const MONTH_AT=(i)=>(i+11)%12; // +X: Dezember; weiter gegen den Uhrzeigersinn (Nordansicht).
function multiPanel(w,h,initial){return makePanel(w,h,(c,W,H,lines=initial,bg='#142b39',fg='#effbff')=>{
 c.fillStyle=bg;c.fillRect(0,0,W,H);c.textAlign='center';c.textBaseline='middle';c.fillStyle=fg;
 const size=lines.length===1&&/^\d$/.test(lines[0])?H*.80:Math.min(85,H/(lines.length*1.45));c.font=`bold ${size}px system-ui`;
 lines.forEach((t,i)=>c.fillText(t,W/2,(i+.5)*H/lines.length,W*.93));
});}
function worldAt(g,x,y,z){return g.localToWorld(V(x,y,z));}
function poseQuaternion(yaw,pitch=0){return new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch,yaw,0,'YXZ'));}
function installResearchPuzzle(engine,maps,eclipseStation){
 const moonBoardTexture=maps.moonBoard,moonMap=maps.moon;
 const digits=Array.from({length:4},()=>String(Math.floor(Math.random()*10))),done=Array(4).fill(false);
 const sockets=[],pieces=[],animations=new Map(),postLights=[],seasonSlots=[],moonSlots=[],pieceByObject=new WeakMap(),quizButtons=[];let pulseTime=0,seasonExhibit=null,dayNightExhibit=null;
 let calendarDone=false,moonDone=false,calendarQuizDone=false;
 const metal=M(0x415561,{metalness:.5,emissive:0x192a34,emissiveIntensity:.35});
 const backing=M(0x182e3b,{emissive:0x142a36,emissiveIntensity:.45});
 const lockedHint=()=>null;
 function makeSocket(kind,id,mesh,position,quaternion,indicator){const s={kind,id,mesh,position,quaternion,indicator,piece:null};mesh.userData.mountSocket=s;sockets.push(s);return s;}
 function aimedSocket(obj){
  engine.setRay();
  for(const h of engine.ray.intersectObjects(engine.scene.children,true)){
   if(!h.object.isMesh||engine.related(h.object,obj))continue;
   let visible=true;for(let n=h.object;n;n=n.parent)if(!n.visible){visible=false;break;}if(!visible)continue;
   let s=null;for(let n=h.object;n&&!s;n=n.parent)s=n.userData.mountSocket||pieceByObject.get(n)?.socket;
   if(!s)return null;
   return h.distance<=engine.interactionReach&&engine.withinReach(obj)&&s.position.distanceTo(engine.camera.position)<=engine.interactionReach+.001?s:null;
  }return null;
 }
 function mount(p,s,arc=0){p.socket=s;s.piece=p;animations.set(p,{elapsed:0,arc,position:p.g.position.clone(),quaternion:p.g.quaternion.clone()});}
 function registerPiece(g,kind,id){const p={g,kind,id,socket:null,origin:null,locked:false};pieces.push(p);pieceByObject.set(g,p);
  engine.register(g,{draggable:true,solid:true,rotatable:false,surface:'both',lift:.12,interactive:kind==='moon',lockedHint:kind==='moon'?lockedHint:null,
   isMounted:()=>!!p.socket,
   onGrab(){if(p.locked||animations.has(p))return false;p.origin=p.socket;if(p.socket){p.socket.piece=null;p.socket=null;}return true;},
   onCarryLost(){if(kind==='moon'&&p.origin&&!p.origin.piece){mount(p,p.origin);p.origin=null;return true;}return false;},
   onHeldPlace(){const s=aimedSocket(g);if(!s)return null;
    if(s.kind!==kind||p.locked)return false;
    if(s.piece){
     if(kind!=='moon'||!p.origin||p.origin.piece||animations.has(s.piece)||s.piece.locked)return false;
     const other=s.piece;mount(other,p.origin,.26);
    }
    mount(p,s);p.origin=null;
    if(kind==='moon')boardTitle.refresh(['Mondphasen ordnen']);
    return true;}
  });return p;
 }
 function lockGroup(list){for(const s of list){s.piece.locked=true;engine.objects.get(s.piece.g).draggable=false;if(s.indicator){s.indicator.color.setHex(0x31c989);s.indicator.emissive.setHex(0x32de96);s.indicator.emissiveIntensity=1.25;}}}
 function update(dt){
  pulseTime+=dt;quizButtons.forEach(q=>q.update(pulseTime));seasonExhibit?.update(dt);dayNightExhibit?.update(dt);
  for(const [p,a] of animations){a.elapsed+=dt;const t=Math.min(1,a.elapsed/.25),u=t*t*(3-2*t);p.g.position.lerpVectors(a.position,p.socket.position,u);p.g.position.y+=Math.sin(Math.PI*t)*a.arc;p.g.quaternion.slerpQuaternions(a.quaternion,p.socket.quaternion,u);if(t===1)animations.delete(p);}
  if(!calendarDone&&seasonSlots.every(s=>s.piece?.id===s.id&&!animations.has(s.piece))){calendarDone=true;lockGroup(seasonSlots);postLights.forEach(m=>{m.color.setHex(0x42c68c);m.emissive.setHex(0x36dd90);m.emissiveIntensity=1.3;});for(const p of pieces.filter(p=>p.kind==='moon'&&!p.locked))engine.objects.get(p.g).draggable=true;engine.audio.play('confirm');}

 }
 // Flache, begehbare Kalenderfelder. Alle 12 Monatsmittelpunkte bei 4,50 m.
 // Jahreszeiten liegen direkt daneben, radial 27 cm weiter innen.
 for(let i=0;i<12;i++){
  const a=i*TAU/12,yaw=Math.atan2(-Math.cos(a),Math.sin(a)),main=i%3===0;
  function holder(kind,id,radius){
   const g=orientGroup(V(radius*Math.cos(a),0,-radius*Math.sin(a)),yaw);
   const ind=M(0x527883,{emissive:0x294c58,emissiveIntensity:.45});
   const pad=box(.54,.005,.205,ind,0,.0025,0);pad.castShadow=false;g.add(pad);
   const p=textPanel(.46,.15,kind==='month'?'MONAT':'JAHRESZEIT',kind==='month'?'#233e4b':'#765529','#e5f4f4');
   p.mesh.rotation.x=-PI/2;p.mesh.position.y=.0051;g.add(p.mesh);
   g.updateMatrixWorld(true);
   const s=makeSocket(kind,id,p.mesh,worldAt(g,0,.013,0),poseQuaternion(yaw,-PI/2),ind);
   // Der gesamte Rand ist anklickbar, nicht nur die Schrift.
   pad.userData.mountSocket=s;seasonSlots.push(s);engine.add(g,{solid:false});
  }
  holder('month',MONTH_AT(i),4.50);
  if(main)holder('season',i/3,4.23);
  // Pfeile bleiben flach und ausserhalb der Erdbahn, ohne ein Feld zu verdecken.
  const tangent=V(-Math.sin(a),0,-Math.cos(a));
  const arrow=new THREE.ArrowHelper(tangent,V(3.97*Math.cos(a),.012,-3.97*Math.sin(a)),.22,0x7bced0,.07,.05);engine.add(arrow,{solid:false});
 }
 // Ablagetisch: 16 eigenständige Schilder, zufällig gemischt.
 const storage=table(engine,-4.65,-4.65-WALL_SHIFT,0,2.78,.96);storage.name='Monate & Jahreszeiten · Zuordnung';stationTitle(storage,'Monate & Jahreszeiten',{half:9,width:2.45,support:true});storage.updateMatrixWorld(true);
 const signList=shuffle([...MONTHS.map((label,id)=>({kind:'month',id,label})),...seasonNames.map((label,id)=>({kind:'season',id,label}))]);
 signList.forEach(({kind,id,label},i)=>{const g=new THREE.Group();g.name=label;g.position.copy(worldAt(storage,-.78+(i%4)*.52,TABLE.y+.007,-.30+Math.floor(i/4)*.20));g.quaternion.copy(poseQuaternion(0,-PI/2));g.add(box(.46,.15,.014,M(kind==='month'?0x425d73:seasonColors[id])));const face=kind==='month'?textPanel(.45,.145,label,'#23485e','#ffffff'):textPanel(.45,.145,label,seasonColors[id],'#18252c');attachText(g,face,0,0,.0075);registerPiece(g,kind,id);});
 const calendarQuiz=tableQuestionButton(engine,storage,{x:1.14,y:.805,z:.24,title:EXTRA_QUIZZES.calendar.title,action:(source,mark)=>extraQuiz(engine,EXTRA_QUIZZES.calendar,source,mark,()=>calendarQuizDone=true)});quizButtons.push(calendarQuiz);
 // Wandtablar: Oberkante exakt 1,70 m, frontal zur Raumseite (-Z).
 const moonTable=table(engine,3.65,4.65+WALL_SHIFT,PI);moonTable.name='Mondphasen · Sortieren';stationTitle(moonTable,'Mondphasen · Reihenfolge',{half:9,width:2.68,support:true});
 const board=new THREE.Mesh(new THREE.PlaneGeometry(1.18,.74),new THREE.MeshStandardMaterial({map:moonBoardTexture,roughness:.92}));board.rotation.x=-PI/2;board.position.set(-.34,TABLE.y+.012,-.06);board.castShadow=false;board.receiveShadow=true;moonTable.add(board);
 const shelf=orientGroup(V(3.65,1.70,5.12+WALL_SHIFT),PI);
 const shelfMat=M(0x42616c,{emissive:0x25414a,emissiveIntensity:.35});
 shelf.add(box(2.50,.055,.36,shelfMat,0,-.0275,0),box(2.50,1.55,.10,backing,0,.025,-.28),box(2.50,.64,.045,backing,0,.24,-.18));
 for(const x of [-1.05,1.05])shelf.add(box(.045,.23,.22,metal,x,-.14,-.06));
 const boardTitle=attachText(shelf,multiPanel(2.38,.23,['Mondphasen ordnen']),0,.43,-.148);
 shelf.updateMatrixWorld(true);
 for(let i=0;i<8;i++){
  const x=-1.085+i*.31,material=M(0x54828b,{emissive:0x35606b,emissiveIntensity:.7});
  // Nummer auf der Vorderkante, auch mit besetztem Stellplatz erreichbar.
  const pad=box(.245,.013,.24,material,x,.0065,0);pad.castShadow=false;shelf.add(pad);
  const n=attachText(shelf,textPanel(.24,.055,String(i+1)),x,-.027,.184);
  shelf.updateMatrixWorld(true);
  const s=makeSocket('moon',i,pad,worldAt(shelf,x,.013,0),poseQuaternion(PI),material);n.mesh.userData.mountSocket=s;moonSlots.push(s);
 }
 engine.register(shelf,{solid:false,interactive:true,lockedHint});
 // Nie zufällig mit einer bereits richtigen Reihenfolge beginnen.
 let order=shuffle(Array.from({length:8},(_,i)=>i));if(order.every((id,i)=>id===i))[order[0],order[1]]=[order[1],order[0]];
 order.forEach((id,j)=>{
  const slot=moonSlots[j],g=orientGroup(slot.position,PI);g.name='Mondmodell';
  g.add(box(.20,.020,.20,metal,0,.010,0));
  // All eight physical sorting pieces use the exact same LROC texture.
  // The light direction is attached to each piece, independent of room lights.
  const theta=id*TAU/8,lit=V(Math.sin(theta),0,-Math.cos(theta));
  const phaseMat=new THREE.ShaderMaterial({uniforms:{map:{value:moonMap},lightDir:{value:lit}},vertexShader:`varying vec2 vUv;varying vec3 n;void main(){vUv=uv;n=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform sampler2D map;uniform vec3 lightDir;varying vec2 vUv;varying vec3 n;void main(){vec3 N=normalize(n);float d=dot(N,lightDir);float p=max(d,0.);float ls=2.*p/max(.04,max(0.,N.z)+p);float light=min(1.15,.84*ls+.16*p)*smoothstep(-.012,.012,d);vec3 c=texture2D(map,vUv).rgb*(.017+light);gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
   }`,toneMapped:false});
  const globe=moonSphere(.085,phaseMat);globe.name='LROC · Mondphase';globe.position.y=.105;globe.castShadow=false;g.add(globe);
  const p=registerPiece(g,'moon',id);p.socket=slot;slot.piece=p;engine.objects.get(g).draggable=true;
 });
 const checkMoon=tableQuestionButton(engine,moonTable,{x:.76,y:.805,z:.25,title:'Mondphasen prüfen',hoverHint:'Mondphasen prüfen',action:(source,mark)=>{
  if(moonDone)return;
  if(animations.size||engine.held)return;
  if(!moonSlots.every(s=>s.piece?.id===s.id)){
   boardTitle.refresh(['REIHENFOLGE NOCH NICHT RICHTIG']);engine.audio.play('error');return;
  }
  extraQuiz(engine,EXTRA_QUIZZES.phases,source,mark,()=>{moonDone=true;done[0]=true;lockGroup(moonSlots);shelfMat.color.setHex(0x31c989);shelfMat.emissive.setHex(0x32de96);shelfMat.emissiveIntensity=1.1;boardTitle.refresh(['GELÖST'],'#103c2b','#b8ffda');engine.audio.play('confirm');});
 }});quizButtons.push(checkMoon);
 function transferQuiz(tabletop,i,x,z){
  const q=quiz[i];
  const control=tableQuestionButton(engine,tabletop,{x,y:.805,z,title:q.title,action:(source,mark)=>{
   engine.requestQuiz({title:q.title,description:q.description,items:q.items.map(item=>({...item,options:shuffle(item.options)})),source,completed:done[i+1]?{ok:true,message:'Diese Station ist bereits gelöst.'}:null,check:answers=>{const result=checkQuiz(i,answers);if(result.ok){done[i+1]=true;mark();}return result;}});
  }});quizButtons.push(control);return control;
 }
 // The eclipse quiz belongs to the existing physical experiment, not a duplicate table.
 transferQuiz(eclipseStation.root,0,1.62,ECLIPSE_TABLE.tableDepth/2-.22);
 const tagTable=table(engine,-4.65-WALL_SHIFT,2.7,PI/2,2.15,1.28);tagTable.name='Tag und Nacht · Erdkugel';
 stationTitle(tagTable,'Tag und Nacht',{half:9,width:2.20,support:true});
 dayNightExhibit=dayNightGlobe(tagTable,maps.bank,maps.clouds,maps.night);
 transferQuiz(tagTable,1,-.73,.41);
 const seasonTable=table(engine,-4.65,4.65+WALL_SHIFT,PI,4.0,1.35);seasonTable.name='Jahreszeiten · Vier Erdkugeln';
 stationTitle(seasonTable,'Jahreszeiten & Sonnenstand',{half:9,width:3.70,support:true});
 seasonExhibit=seasonGlobes(seasonTable,maps.bank);transferQuiz(seasonTable,2,0,.49);
 for(const tabletop of [tagTable,seasonTable]){
  const spot=new THREE.SpotLight(0xf1f5ff,20,3.4,.72,.50,1.6);spot.position.set(0,2.35,.52);spot.target.position.set(0,.83,0);tabletop.add(spot,spot.target);
 }
 return {update,calendarDone:()=>calendarDone,moonDone:()=>moonDone,get complete(){return calendarDone&&calendarQuizDone&&done.every(Boolean);},
  storage,moonTable,tagTable,seasonTable,seasonExhibit,dayNightExhibit,quizButtons,seasonSlots,moonSlots,pieces,
  tasks:[{...approachPoint(storage,1.03),title:'Monate & Jahreszeiten',done:()=>calendarDone&&calendarQuizDone,text:'Ordne Monate und Jahreszeiten auf der Erdbahn zu und löse das Quiz am Ablagetisch.'},
   {...approachPoint(moonTable,1.05),title:'Mondphasen · Reihenfolge',done:()=>moonDone,text:'Ordne die Mondphasen und beantworte das Quiz am blauen Fragezeichen.'},
   {...approachPoint(eclipseStation.root,1.76),title:'Sonnen- und Mondfinsternisse',done:()=>done[1],text:'Löse das Quiz am Finsternistisch.'},
   {...approachPoint(tagTable,1.08),title:'Tag und Nacht',done:()=>done[2],text:'Betrachte die Erdkugel und löse das Quiz: Tag und Nacht.'},
   {...approachPoint(seasonTable,1.10),title:'Jahreszeiten',done:()=>done[3],text:'Vergleiche die vier Jahreszeiten und löse das Quiz.'}],
  verify(value){return calendarDone&&verifyStationCode(digits,done,value);}};

}

// FINSTERNIS-LABORSTATION: anschauliches Modell (die Grössen und Distanzen
// der Kugeln sind bewusst nicht im astronomischen Massstab dargestellt).
// Derselbe Zeitfaktor für die Rotation und die beiden Umlaufbahnen.
export const ECLIPSE_TABLE=Object.freeze({
 sunRadius:.14,earthRadius:.12,moonRadius:.04,orbit:.80,distance:3.57,
 height:1.20,duration:24,spanHours:8,year:365.25636,earthSpin:86164.09054/86400,moonMonth:27.3217,
 // Reale Parameter (km), unabhängig von den bewusst vergrösserten Kugeln.
 // Die Beispiel-Finsternis liegt am Knoten und in Erdnähe, damit auch
 // ein echter Kernschatten die Erde erreicht. Kein bestimmtes Kalenderdatum.
 sunKm:695700,earthKm:6371,moonKm:1737.4,auKm:149597870.7,
 moonSemiMajorKm:384400,moonEccentricity:.0549,moonInclination:5.145*RAD,
 tableWidth:4.90,tableDepth:2.45,tableX:-7.60,tableZ:-3.00,sunX:-2.05
});
function eclipseOrbitUnit(P,b){
 return V(Math.cos(b),Math.sin(b)*Math.sin(P.moonInclination),-Math.sin(b)*Math.cos(P.moonInclination));
}
export function eclipseTablePose(P,elapsed,mode,origin){
 // Eine gemeinsame Uhr: 24 reale Sekunden zeigen acht astronomische
 // Stunden (-4 h bis +4 h um die zentrale Konjunktion/Opposition).
 const days=(Math.max(0,Math.min(P.duration,elapsed))/P.duration-.5)*P.spanHours/24;
 const a=TAU*days/P.year,mean=TAU*days/P.moonMonth;
 // Keplerbahn: gleichförmige mittlere Anomalie, schnellere Bewegung in
 // Erdnähe. Die Mondrotation ist an die mittlere Umlaufzeit gebunden.
 let eccentric=mean;
 for(let i=0;i<6;i++)eccentric-=(eccentric-P.moonEccentricity*Math.sin(eccentric)-mean)/(1-P.moonEccentricity*Math.cos(eccentric));
 const anomaly=2*Math.atan2(Math.sqrt(1+P.moonEccentricity)*Math.sin(eccentric/2),Math.sqrt(1-P.moonEccentricity)*Math.cos(eccentric/2));
 const moonDistance=P.moonSemiMajorKm*(1-P.moonEccentricity*Math.cos(eccentric));
 const base=mode==='solar'?PI:0,b=base+anomaly;
 const direction=eclipseOrbitUnit(P,b);
 const earth=origin.clone().add(V(-2*P.distance*Math.sin(a/2)**2,0,-P.distance*Math.sin(a)));
 const moon=earth.clone().addScaledVector(direction,P.orbit);
 const physicalEarth=V(P.auKm*Math.cos(a),0,-P.auKm*Math.sin(a));
 const physicalMoon=physicalEarth.clone().addScaledVector(direction,moonDistance);
 const moonFacing=eclipseOrbitUnit(P,base+mean).negate();
 return {earth,moon,physicalEarth,physicalMoon,days,a,mean,anomaly,moonDistance,moonFacing,earthSpin:TAU*days/P.earthSpin,moonSpin:base+mean-PI/2};
}
// Schnitt der realen Halbschattenkegelfläche mit der Empfängerkugel.
// Gilt global: die Sonnenfinsternis dauert auf der ganzen Erde Stunden,
// an einem einzelnen Ort ist die Totalität dagegen nur minutenlang.
export function eclipseTableContact(P,pose,mode){
 const blocker=mode==='solar'?pose.physicalMoon:pose.physicalEarth;
 const receiver=mode==='solar'?pose.physicalEarth:pose.physicalMoon;
 const rb=mode==='solar'?P.moonKm:P.earthKm,rr=mode==='solar'?P.earthKm:P.moonKm;
 const d=blocker.length(),axis=blocker.clone().divideScalar(d);
 const t=receiver.dot(axis);
 if(t<=d)return false;
 const rho=receiver.clone().addScaledVector(axis,-t).length();
 const k=(P.sunKm+rb)/d;
 return rho*Math.sqrt(1-k*k)-(k*t-P.sunKm)<=rr;
}
// Gemeinsame Kugeltangenten. Bei perspektivischer Ansicht wird zusätzlich
// die Tangentialebene durch das Kameraauge bestimmt. Alle Koordinaten lokal.
export function tangentRay(sun,rs,blocker,rb,transverse,side,inner=false,cameraPos=null){
 const axis=blocker.clone().sub(sun),distance=axis.length();
 if(distance<=1e-9)return null;
 axis.divideScalar(distance);
 const k=(rs-(inner?-rb:rb))/distance;
 if(Math.abs(k)>=1)return null;
 const perpDir=transverse.clone().addScaledVector(axis,-transverse.dot(axis)).normalize();
 if(perpDir.lengthSq()<1e-12)return null;
 const normal=axis.clone().multiplyScalar(k);
 let beta=0,gamma=Math.sqrt(1-k*k);
 if(cameraPos){
  const eye=cameraPos.clone().sub(sun),along=eye.dot(axis);
  const lateral=eye.clone().addScaledVector(axis,-along),h=lateral.length();
  if(h>1e-8){
   const candidate=(rs-k*along)/h,rest=1-k*k-candidate*candidate;
   // Bei überlappenden/verdeckten Silhouetten existieren nicht immer vier
   // sichtbare Bildtangenten. Dann bleiben die physikalischen Randstrahlen
   // in der zur Blickrichtung passenden Schnittebene erhalten.
   if(rest>=0){beta=candidate;gamma=Math.sqrt(rest);normal.addScaledVector(lateral.divideScalar(h),beta);}
  }
 }
 normal.addScaledVector(perpDir,side*gamma);
 const from=sun.clone().addScaledVector(normal,rs),touch=blocker.clone().addScaledVector(normal,inner?-rb:rb);
 return {from,touch,direction:touch.clone().sub(from).normalize()};
}
// Ausschliesslich fuer den Finsternis-Tisch: flache, nach oben lesbare Taster.
function eclipseTableButton(engine,root,x,label,action){
 const g=new THREE.Group();g.position.set(x,TABLE.y,ECLIPSE_TABLE.tableDepth/2-.12);g.name=label;root.add(g);
 const body=M(0x334d57,{emissive:0x153c45,emissiveIntensity:.25});
 body.userData.planetariumControl=true;body.userData.eclipseTableControl=true;
 const base=box(.43,.018,.145,body,0,.009,0);base.castShadow=false;g.add(base);
 const face=textPanel(.408,.128,label,'#193d49','#bbf3ef');
 face.mesh.rotation.x=-PI/2;face.mesh.position.y=.019;
 face.mesh.material.emissiveIntensity=.25;face.mesh.material.userData.eclipseTableControl=true;g.add(face.mesh);
 engine.register(g,{interactive:true,solid:false,onClick:action});return {g,face,body};
}
function installEclipseStation(engine,maps){
 const P=ECLIPSE_TABLE, yaw=PI/2, x=P.tableX,z=P.tableZ;
 // Rückkante unmittelbar an der Westwand, Vorderseite frei zugänglich.
 const furniture=table(engine,x,z,yaw,P.tableWidth,P.tableDepth);furniture.name="Finsternistisch";
 const root=orientGroup(V(x,0,z),yaw);root.name="Finsternis-Laborstation";engine.add(root,{solid:false});
 stationTitle(root,'Sonnen- und Mondfinsternisse',{half:9,width:4.1,support:true});
 const marker=V(P.sunX,P.height,0),origin=V(marker.x+P.distance,P.height,0);
 const S=marker.clone(),E=origin.clone(),Q=V();
 const worldMoon=V();
 // Richtungen im Weltsystem, Entfernungen in Einheiten des realen
 // Empfängerradius. Keine grossen absoluten Koordinaten im GPU-Shader.
 const earthSun=V(),earthBlocker=V(),moonSun=V(),moonBlocker=V();
 const frame=M(0x34424a,{metalness:.45}),bronze=M(0x70624a,{metalness:.35});
 function stand(at,r,width=.23,rodRadius=.016){
  const support=new THREE.Group();support.position.set(at.x,0,at.z);
  support.add(box(width,.035,width,frame,0,.8175,0));
  const rod=cylinder(rodRadius,at.y-r-.835,bronze);
  rod.position.y=(at.y-r+.835)/2;rod.castShadow=false;support.add(rod);
  root.add(support);return support;
 }
 stand(marker,P.sunRadius);const earthStand=stand(E,P.earthRadius,.23,.014);
 const {sun:smallSun,halo:smallHalo}=createSun(P.sunRadius);smallSun.position.copy(marker);root.add(smallSun);
 const lamp=new THREE.PointLight(0xffffff,1.5,5.3,1);lamp.position.copy(marker);lamp.castShadow=false;lamp.shadow.mapSize.set(2048,2048);lamp.shadow.camera.near=.025;lamp.shadow.camera.far=5.3;lamp.shadow.camera.updateProjectionMatrix();lamp.shadow.bias=-.00008;root.add(lamp);
 const smallEarth=new THREE.Group(),tilt=new THREE.Group(),spin=new THREE.Group();smallEarth.name="Finsternismodell Erde";smallEarth.position.copy(E);smallEarth.add(tilt);tilt.rotation.z=-MODEL.tilt;tilt.add(spin);root.add(smallEarth);
 const em=astronomyMaterial(maps.earth,{sun:earthSun,blocker:earthBlocker,sunRadius:P.sunKm/P.earthKm,blockerRadius:P.moonKm/P.earthKm,finite:true,physicalSurface:true,earth:true});
 const earthBall=sphere(P.earthRadius,em);earthBall.castShadow=earthBall.receiveShadow=true;spin.add(earthBall);
 const cm=astronomyMaterial(null,{sun:earthSun,blocker:earthBlocker,sunRadius:P.sunKm/P.earthKm,blockerRadius:P.moonKm/P.earthKm,finite:true,physicalSurface:true,earth:true,alphaMap:maps.clouds,transparent:true,opacity:.25});
 const cloudBall=sphere(P.earthRadius+.0015,cm);cloudBall.castShadow=false;cloudBall.receiveShadow=true;tilt.add(cloudBall);
 tilt.add(line([V(0,-P.earthRadius*1.35,0),V(0,P.earthRadius*1.35,0)],0x72c7c6,.9));
 const smallMoon=new THREE.Group();smallMoon.name="Finsternismodell Mond";root.add(smallMoon);
 const mm=astronomyMaterial(maps.moon,{sun:moonSun,blocker:moonBlocker,sunRadius:P.sunKm/P.moonKm,blockerRadius:P.earthKm/P.moonKm,finite:true,physicalSurface:true,lunar:true});
 mm.emissive.setHex(0x8b2500);
 const moonBall=moonSphere(P.moonRadius,mm);moonBall.castShadow=moonBall.receiveShadow=true;smallMoon.add(moonBall);
 // Der kleine Bogen der Erdbahn wird auf der Tischplatte gezeichnet;
 // Erdhalterung, Erdrotation und die Mondbahn bewegen sich gemeinsam.
 // Die bisherige längere Markierung zeigt den Verlauf der Umlaufbahn
 // zur Orientierung; der 8-h-Durchlauf nutzt nur einen kurzen Abschnitt.
 const earthArc=line(Array.from({length:97},(_,i)=>{
  const a=(i/96*2-1)*1.30*P.moonMonth/P.year;
  return V(origin.x-2*P.distance*Math.sin(a/2)**2,.805,-P.distance*Math.sin(a));
 }),0x72c7c6,.90);earthArc.raycast=()=>{};root.add(earthArc);
 const orbit=line(Array.from({length:129},(_,i)=>eclipseOrbitUnit(P,i*TAU/128).multiplyScalar(P.orbit)),0xb0c8cc,.78);
 orbit.name="Mondumlaufbahn Finsternistisch";orbit.raycast=()=>{};root.add(orbit);
 const rays=new THREE.Group();root.add(rays);
 const raySpecs=[];
 for(const inner of [false,true])for(const side of [-1,1]){
  const l=line([V(),V(),V()],inner?0xe9b66c:0x72dcd6,.92);l.frustumCulled=false;l.raycast=()=>{};rays.add(l);raySpecs.push({l,inner,side});
 }
 let mode='solar',running=false,elapsed=0,started=false,on=true,bright=true,lastStatus='',lastPose='',lastTimeLabel='',contact=false,pulseTime=0;
 // Bestehende Tafeln bleiben an der Westwand; der Bereich über der
 // freistehenden Mondbahn und der Gehweg hinter dem Tisch bleiben frei.
 const wallSignZ=-PLANETARIUM_HALF-x+.18;
 const signBack=M(0x253640,{metalness:.25,roughness:.75});
 root.add(box(3.14,.24,.027,signBack,0,1.74,wallSignZ-.019));
 for(const sx of [-1.36,1.36])root.add(box(.045,.75,.038,signBack,sx,1.31,wallSignZ-.027));
 const timePanel=attachText(root,multiPanel(3.10,.20,['FINSTERNIS · 24 s = 8 Stunden','Zeit massstäblich · Modellkörper nicht massstäblich']),0,1.74,wallSignZ);
 // Vier flache Bedienelemente kompakt in der Mitte der Vorderkante (1,80 m Interaktionsreichweite).
 const sunBtn=eclipseTableButton(engine,root,-.72,'Sonne schalten',()=>{
  on=!on;lamp.visible=on;lamp.intensity=on?1.5:0;
  smallSun.material.color.setHex(on?0xfff4b8:0x544d39);smallHalo.visible=on;sync();
 });
 const solarBtn=eclipseTableButton(engine,root,-.24,'Sonnenfinsternis',()=>choose('solar'));
 const lunarBtn=eclipseTableButton(engine,root,.24,'Mondfinsternis',()=>choose('lunar'));
 const runBtn=eclipseTableButton(engine,root,.72,'Durchlauf starten',()=>{
  if(running){running=false;}else{if(!started||elapsed>=P.duration){elapsed=0;started=true;}running=true;}sync();
 });
 // Ein rundes Info-Signet liegt neben der Tastergruppe auf dem Tisch.
 // Kein Quiz und keine Auswirkung auf die Lösung des Levels.
 const info=new THREE.Group();info.position.set(1.04,TABLE.y,P.tableDepth/2-.12);info.name='Information zum Finsternismodell';root.add(info);
 const infoBody=M(0x275466,{emissive:0x1d667e,emissiveIntensity:.35});
 infoBody.userData.planetariumControl=true;infoBody.userData.eclipseTableControl=true;
 const infoBase=cylinder(.080,.020,infoBody);infoBase.position.y=.010;infoBase.castShadow=false;info.add(infoBase);
 const infoFace=makePanel(.148,.148,(c,W,H)=>{c.fillStyle='#174657';c.fillRect(0,0,W,H);c.fillStyle='#e5f8ff';c.font=`bold ${Math.round(H*.76)}px system-ui`;c.textAlign='center';c.textBaseline='middle';c.fillText('i',W*.5,H*.53);});
 infoFace.mesh.geometry.dispose();infoFace.mesh.geometry=new THREE.CircleGeometry(.074,64);
 infoFace.mesh.rotation.x=-PI/2;infoFace.mesh.position.y=.021;infoFace.mesh.material.userData.eclipseTableControl=true;info.add(infoFace.mesh);
 engine.register(info,{interactive:true,solid:false,hoverHint:'Warum ist das Modell nicht massstäblich?',onClick:()=>engine.canvas.dispatchEvent(new Event('eclipse-info'))});
 function choose(kind){mode=kind;running=false;elapsed=0;started=false;sync();}
 // Segment auf den experimentellen Tischbereich beschraenken (X/Z).
 function clipSegment(from,to){
  const delta=to.clone().sub(from);let lo=0,hi=1;
  for(const [axis,min,max] of [['x',-P.tableWidth/2+.025,P.tableWidth/2-.025],['z',-P.tableDepth/2+.025,P.tableDepth/2-.025]]){
   const d=delta[axis],v=from[axis];
   if(Math.abs(d)<1e-10){if(v<min||v>max)return null;continue;}
   const a=(min-v)/d,b=(max-v)/d;
   lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
   if(lo>hi)return null;
  }
  return [from.clone().addScaledVector(delta,lo),from.clone().addScaledVector(delta,hi)];
 }
 function drawRays(){
  const B=mode==='solar'?Q:E,rb=mode==='solar'?P.moonRadius:P.earthRadius;
  const forward=B.clone().sub(S).normalize();
  // Kameraposition in dasselbe lokale Bezugssystem wie Sonne und Hindernis.
  const cameraPos=root.worldToLocal(engine.camera.getWorldPosition(V()));
  const midpoint=S.clone().lerp(B,.5),viewDir=cameraPos.clone().sub(midpoint);
  const transverse=new THREE.Vector3().crossVectors(forward,viewDir);
  // Sonderfall: Blick genau entlang der Lichtachse.
  if(transverse.lengthSq()<1e-12){transverse.crossVectors(forward,Y);if(transverse.lengthSq()<1e-12)transverse.crossVectors(forward,V(1,0,0));}
  transverse.normalize();
  for(const {l,inner,side} of raySpecs){
   const t=tangentRay(S,P.sunRadius,B,rb,transverse,side,inner,cameraPos);if(!t){l.visible=false;continue;}l.visible=true;
   // Schattenbegrenzungen auf der realen Tischplatte abschneiden.
   let length=P.tableWidth;
   if(!inner&&P.sunRadius>rb){const apex=S.clone().addScaledVector(forward,S.distanceTo(B)*P.sunRadius/(P.sunRadius-rb));length=Math.min(length,apex.distanceTo(t.touch));}
   const end=t.touch.clone().addScaledVector(t.direction,Math.max(0,length));
   const segment=clipSegment(t.from,end);
   if(!segment){l.visible=false;continue;}
   const a=l.geometry.attributes.position;a.setXYZ(0,segment[0].x,segment[0].y,segment[0].z);a.setXYZ(1,segment[1].x,segment[1].y,segment[1].z);a.setXYZ(2,segment[1].x,segment[1].y,segment[1].z);a.needsUpdate=true;
  }
 }
 function sync(){
  const t=started?elapsed:P.duration/2,poseKey=mode+'|'+t;
  if(poseKey!==lastPose){
   lastPose=poseKey;const pose=eclipseTablePose(P,t,mode,origin);
   E.copy(pose.earth);Q.copy(pose.moon);
  smallEarth.position.copy(E);earthStand.position.set(E.x,0,E.z);
  smallMoon.position.copy(Q);
  worldMoon.copy(worldAt(root,Q.x,Q.y,Q.z));
  // Gebundene Eigenrotation mit mittlerer Umlaufgeschwindigkeit;
  // die Keplerbahn erzeugt die kleine natürliche optische Libration.
  smallMoon.up.copy(V(0,Math.cos(P.moonInclination),Math.sin(P.moonInclination)).applyAxisAngle(Y,yaw));
  smallMoon.lookAt(worldMoon.clone().add(pose.moonFacing.clone().applyAxisAngle(Y,yaw)));
  spin.rotation.y=pose.earthSpin;cloudBall.rotation.y=pose.earthSpin;
  orbit.position.copy(E);
  earthSun.copy(pose.physicalEarth).negate().divideScalar(P.earthKm).applyAxisAngle(Y,yaw);
  earthBlocker.copy(pose.physicalMoon).sub(pose.physicalEarth).divideScalar(P.earthKm).applyAxisAngle(Y,yaw);
  moonSun.copy(pose.physicalMoon).negate().divideScalar(P.moonKm).applyAxisAngle(Y,yaw);
  moonBlocker.copy(pose.physicalEarth).sub(pose.physicalMoon).divideScalar(P.moonKm).applyAxisAngle(Y,yaw);
  contact=eclipseTableContact(P,pose,mode);
  }
  const blocked=1-solarVisibility(V(),moonSun,P.sunKm/P.moonKm,moonBlocker,P.earthKm/P.moonKm);
  // Rotes, durch die Erdatmosphäre gebrochenes Licht ist eine didaktische
  // Näherung; keine numerische Atmosphären-Simulation. Nur im Erdschatten.
  mm.emissiveIntensity=on?.45*THREE.MathUtils.smoothstep(blocked,.80,1):0;
  for(const material of [em,cm,mm]){const u=material.userData.astroUniforms;u.astroLamp.value=on?1:0;u.astroAmbient.value=material===mm?(on?.012:.045):bright?(on?.11:.17):.040;}
  // Die sichtbaren Tangenten demonstrieren die vergrösserten Körper
  // nur in der gewählten statischen Stellung. Im zeitgetreuen Durchlauf
  // (auch pausiert) zählt ausschliesslich die reale Schattenberechnung.
  rays.visible=on&&!started;if(rays.visible)drawRays();
  const minutes=Math.min(P.spanHours*60,Math.floor(t/P.duration*P.spanHours*60+1e-6));
  const hhmm=String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
  const timeLabel=started?`${hhmm} h / 08:00 h · ${contact?'FINSTERNIS':'KEINE FINSTERNIS'}`:'FINSTERNIS · 24 s = 8 Stunden';
  if(lastTimeLabel!==timeLabel){lastTimeLabel=timeLabel;timePanel.refresh([timeLabel,'Zeit massstäblich · Modellkörper nicht massstäblich']);}
  const key=mode+'|'+running+'|'+on+'|'+(elapsed>=P.duration);
  if(key!==lastStatus){
   lastStatus=key;
   for(const [btn,label,active] of [[sunBtn,'Sonne schalten',on],[solarBtn,'Sonnenfinsternis',mode==='solar'],[lunarBtn,'Mondfinsternis',mode==='lunar'],[runBtn,running?'Durchlauf pausieren':'Durchlauf starten',running]]){
    btn.face.refresh(label,active?'#453820':'#193d49',active?'#fff1bd':'#bbf3ef');
    btn.body.emissive.setHex(active?0x967740:0x256873);
   }
  }
  const pulse=.5+.5*Math.sin(pulseTime*2.4);
  for(const [btn,active] of [[sunBtn,on],[solarBtn,mode==='solar'],[lunarBtn,mode==='lunar'],[runBtn,running]]){
   btn.body.emissiveIntensity=active?.65:.12+.12*pulse;
   btn.face.mesh.material.emissiveIntensity=active?.85:.31+.17*pulse;
  }
 }
 sync();
 return {root,furniture,lamp,bodyRoots:[smallSun,smallEarth,smallMoon],setBright(value){bright=value;sync();},update(dt){pulseTime+=dt;if(running){elapsed=Math.min(P.duration,elapsed+dt);if(elapsed>=P.duration)running=false;}sync();},dispose(){lamp.dispose();}};
}

// Mitfahrmodus: nur das astronomische Modell bleibt sichtbar.
// Ganze Teilbäume ausblenden, damit auch animierte Einrichtungsobjekte
// (z.B. Video, Modellsonne und Randstrahlen am Tisch) unsichtbar bleiben.
function createRideVisibility(scene,keep,hide){
 const saved=new Map();
 const retained=new Set(keep),ancestors=new Set();
 for(const object of retained)for(let p=object.parent;p;p=p.parent)ancestors.add(p);
 function suppress(object){if(!saved.has(object))saved.set(object,object.visible);object.visible=false;}
 function visit(object){
  if(retained.has(object))return;
  if(ancestors.has(object)){for(const child of object.children)visit(child);}
  else suppress(object);
 }
 return {
  enter(){if(saved.size)return;for(const child of scene.children)visit(child);for(const object of hide)suppress(object);},
  leave(){for(const [object,visible] of saved)object.visible=visible;saved.clear();}
 };
}

export function buildLevel(engine,{loadModels}={}){
 // Materialien gehören ausschliesslich zu dieser Level-Instanz.
 const terminatorMaterials = [];
 const previous={ambient:engine.ambientLight.intensity,main:engine.mainLight.intensity,fill:engine.fillLight.intensity,ceiling:engine.ceilingLightMaterial.emissiveIntensity};
 let alive=true,sunlight=null,eclipseStation=null,maps=null,scope=null,consolePanel=null;
 engine.setPlanetariumMode(true);engine.roomHalf=PLANETARIUM_HALF;engine.doorShiftZ=8.5-PLANETARIUM_HALF;for(const {object,z} of engine.portalParts)object.position.z=z+engine.doorShiftZ;engine.setMainTableVisible(false);engine.interactionReach=1.8;engine.camera.position.set(0,EYE,-7.0);engine.yaw=PI;engine.pitch=-.08;engine.applyView();
 engine.ambientLight.intensity=0;engine.mainLight.intensity=0;engine.fillLight.intensity=0;
 const ambient=new THREE.AmbientLight(0xffffff,.34);engine.add(ambient,{solid:false});
 // Früh registrieren, damit auch ein vorzeitig abgebrochener Aufbau sauber endet.
 engine.setCleanup(()=>{alive=false;scope?.dispose();maps?.disposeEarth();consolePanel?.dispose();eclipseStation?.dispose();sunlight?.dispose();engine.wallMedia?.dispose();engine.ambientLight.intensity=previous.ambient;engine.mainLight.intensity=previous.main;engine.fillLight.intensity=previous.fill;engine.ceilingLightMaterial.emissiveIntensity=previous.ceiling;engine.setMainTableVisible(true);engine.setPlanetariumMode(false);});
 const skyNotice=put(engine,textPanel(2.85,.18,'STERNENHIMMEL · SCHEMATISCHER FALLBACK'),0,3.4,5.30+WALL_SHIFT,PI);
 maps=createTextureSet(engine,()=>alive,()=>skyNotice.refresh('STERNENHIMMEL · LOKALE PANORAMAKARTE'));
 const earthMap=maps.earth;
 const dome=buildDome(engine,maps.sky);
 const center=V(0,MODEL.height,0),{sun}=createSun(MODEL.sunRadius);sun.position.copy(center);engine.add(sun,{solid:false});
 sunlight=new THREE.PointLight(0xffffff,4.0,0,.5);sunlight.position.copy(center);sunlight.castShadow=true;sunlight.shadow.mapSize.set(2048,2048);sunlight.shadow.camera.near=.5;sunlight.shadow.camera.far=10;sunlight.shadow.camera.updateProjectionMatrix();sunlight.shadow.bias=-.0005;sunlight.shadow.normalBias=0;engine.add(sunlight,{solid:false});
 const eSun=V(),eBlock=V(),mSun=V(),mBlock=V(),P=REAL_ORBIT;
 const earth=new THREE.Group(),axis=new THREE.Group(),spin=new THREE.Group();earth.add(axis);axis.add(spin);axis.quaternion.setFromAxisAngle(V(0,0,1),-MODEL.tilt);const earthBall=sphere(MODEL.earthRadius,astronomyMaterial(earthMap,{sun:eSun,blocker:eBlock,sunRadius:P.sunRadius/P.earthRadius,blockerRadius:P.moonRadius/P.earthRadius,physicalSurface:true,earth:true}));earthBall.castShadow=false;earthBall.receiveShadow=true;terminatorMaterials.push(earthBall.material);spin.add(earthBall);
 const clouds=sphere(MODEL.earthRadius+.003,astronomyMaterial(null,{sun:eSun,blocker:eBlock,sunRadius:P.sunRadius/P.earthRadius,blockerRadius:P.moonRadius/P.earthRadius,physicalSurface:true,earth:true,alphaMap:maps.clouds,transparent:true,opacity:.35}));clouds.castShadow=false;clouds.receiveShadow=true;terminatorMaterials.push(clouds.material);axis.add(clouds);
 const pole=line([V(0,-.26,0),V(0,.26,0)],0x7fe6e0,1),eq=line(Array.from({length:129},(_,i)=>V((MODEL.earthRadius+.005)*Math.cos(i*TAU/128),0,(MODEL.earthRadius+.005)*Math.sin(i*TAU/128))),0xffdc81,.8);axis.add(pole,eq);const north=sphere(.011,new THREE.MeshBasicMaterial({color:0x63eee0}));north.position.y=.26;axis.add(north);engine.add(earth,{solid:false});
 const moon=new THREE.Group(),moonBall=moonSphere(MODEL.moonRadius,astronomyMaterial(maps.moon,{sun:mSun,blocker:mBlock,sunRadius:P.sunRadius/P.moonRadius,blockerRadius:P.earthRadius/P.moonRadius,physicalSurface:true,finite:true,lunar:true}));moonBall.castShadow=false;moonBall.receiveShadow=true;moonBall.material.emissive.setHex(0x8b2500);moonBall.material.userData.astroUniforms.astroAmbient.value=.009;terminatorMaterials.push(moonBall.material);moon.add(moonBall);const dot=sphere(.004,new THREE.MeshBasicMaterial({color:0x79dcd8}));dot.position.z=MODEL.moonRadius+.001;moon.add(dot);engine.add(moon,{solid:false});
 const rideVisibility=createRideVisibility(engine.scene,[dome,sun,earth,moon,sunlight],[pole,eq,north,dot]);
 function beginObservation(){observing=true;rideVisibility.enter();updateModel();}
 function endObservation(){observing=false;rideVisibility.leave();updateModel();}
 engine.registerRideTarget(earth,{anchor:spin,radius:MODEL.earthRadius,name:'Erde',reach:2.20,eye:.008,latitude:.5,longitude:0,heading:-PI/2,horizon:'earth',onEnter:beginObservation,onLeave:endObservation});
 // Apollo 11: 0.67° N, 23.47° E; +Z zeigt vom Mondmittelpunkt zur Erde.
 const apolloLatitude=.67,apolloLongitude=23.47,apolloEye=.008;
 const lat=apolloLatitude*RAD,lon=apolloLongitude*RAD;
 const apolloUp=V(Math.cos(lat)*Math.sin(lon),Math.sin(lat),Math.cos(lat)*Math.cos(lon));
 const apolloNorth=Y.clone().addScaledVector(apolloUp,-apolloUp.y).normalize();
 const apolloEast=apolloNorth.clone().cross(apolloUp).normalize();
 const apolloEarthDir=V(0,0,MODEL.moonOrbit).addScaledVector(apolloUp,-(MODEL.moonRadius+apolloEye)).normalize();
 const apolloHeading=Math.atan2(-apolloEarthDir.dot(apolloEast),apolloEarthDir.dot(apolloNorth));
 const apolloPitch=Math.asin(THREE.MathUtils.clamp(apolloEarthDir.dot(apolloUp),-1,1));
 engine.registerRideTarget(moon,{anchor:moon,radius:MODEL.moonRadius,name:'Mond',reach:2.20,eye:apolloEye,latitude:apolloLatitude,longitude:apolloLongitude,heading:apolloHeading,initialPitch:apolloPitch,horizon:'moon',onEnter:beginObservation,onLeave:endObservation});
 // Ekliptik und Mondbahn in ihrer tatsächlichen gemeinsamen 3D-Referenzebene.
 const earthOrbit=line(Array.from({length:241},(_,i)=>earthPosition(i*TAU/240)),0x63aeb7,.52);engine.add(earthOrbit,{solid:false});
 const floorOrbit=line(Array.from({length:241},(_,i)=>{const p=earthPosition(i*TAU/240);p.y=.012;return p;}),0x447880,.48);engine.add(floorOrbit,{solid:false});
 // Leuchtpunkt senkrecht unter der Erde; benutzt exakt dieselbe Weltposition
 // wie das Himmelsmodell, auch beim Zeitsprung und im Pausemodus.
 const floorEarthMarker=new THREE.Group();floorEarthMarker.name='Aktuelle Erdposition auf der Erdbahn';
 const disk=new THREE.Mesh(new THREE.CircleGeometry(.085,48),new THREE.MeshBasicMaterial({color:0xfff2ad,toneMapped:false}));
 const ring=new THREE.Mesh(new THREE.RingGeometry(.104,.123,48),new THREE.MeshBasicMaterial({color:0xffcb52,toneMapped:false,transparent:true,opacity:.86,depthWrite:false}));
 const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=128;
 const glowCtx=glowCanvas.getContext('2d'),glowGradient=glowCtx.createRadialGradient(64,64,0,64,64,64);
 glowGradient.addColorStop(0,'rgba(255,255,255,.9)');glowGradient.addColorStop(.36,'rgba(255,255,255,.45)');glowGradient.addColorStop(1,'rgba(255,255,255,0)');
 glowCtx.fillStyle=glowGradient;glowCtx.fillRect(0,0,128,128);
 const groundGlow=new THREE.Mesh(new THREE.PlaneGeometry(.48,.48),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(glowCanvas),color:0xffbe44,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));
 for(const [m,y] of [[groundGlow,.018],[disk,.027],[ring,.029]]){m.rotation.x=-PI/2;m.position.y=y;m.raycast=()=>{};floorEarthMarker.add(m);}
 engine.add(floorEarthMarker,{solid:false});

 const moonOrbit=new THREE.Group();moonOrbit.name='Mondumlaufbahn · 5,145°';moonOrbit.add(line(Array.from({length:193},(_,i)=>displayMoonPosition(V(),i*TAU/192)),0xe1c284,.68));
 for(const sign of [-1,1]){const node=sphere(.012,new THREE.MeshBasicMaterial({color:0xffc674}));node.position.x=sign*MODEL.moonOrbit;moonOrbit.add(node);}
 engine.add(moonOrbit,{solid:false});
 const sunLabel=put(engine,textPanel(.95,.18,'SONNE'),0,.018,0);sunLabel.mesh.rotation.x=-PI/2;
 const earthLabel=put(engine,textPanel(1.63,.17,'ERDBAHN · EKLIPTIK'),0,.019,4.05);earthLabel.mesh.rotation.x=-PI/2;
 let a=PI/2,b=phaseAngleFor(a,2),daySpin=0,cloudSpin=0,speed=1,research=null;let observing=false,eclipseDemo='',consoleUsed=false,scopeViewed=false,finalSolved=false;
 function updateModel(){
  maps.setEarthDate(earthOrbitDate(a));earth.position.copy(earthPosition(a));floorEarthMarker.position.set(earth.position.x,0,earth.position.z);spin.rotation.y=daySpin;clouds.rotation.y=cloudSpin;
  moon.position.copy(moonPosition(earth.position,b));
  // The same orbital normal controls the Moon's rotation and the orbit line.
  moon.up.set(0,Math.cos(MODEL.inclination),Math.sin(MODEL.inclination));moon.lookAt(earth.position);moonOrbit.position.copy(earth.position);
  // Actual astronomical radius ratios; enlarged exhibition spheres never
  // cast fake monthly eclipses on one another. Eclipses remain visible during
  // normal orbital animation, not only after pressing the example keys.
  const pose=physicalOrbitPose(a,b,eclipseDemo==='solar'?P.moonDistance*(1-.0549):P.moonDistance);
  eSun.copy(pose.earth).negate().divideScalar(P.earthRadius);
  eBlock.copy(pose.moon).sub(pose.earth).divideScalar(P.earthRadius);
  mSun.copy(pose.moon).negate().divideScalar(P.moonRadius);
  mBlock.copy(pose.earth).sub(pose.moon).divideScalar(P.moonRadius);
  const blocked=1-solarVisibility(V(),mSun,P.sunRadius/P.moonRadius,mBlock,P.earthRadius/P.moonRadius);
  moonBall.material.emissiveIntensity=.45*THREE.MathUtils.smoothstep(blocked,.80,1);
 }
 function setSpeed(n){consoleUsed=true;speed=n;eclipseDemo='';consolePanel.sync(speed);updateModel();}
 function eclipse(kind){consoleUsed=true;a=0;b=kind==='solar'?PI:0;speed=0;eclipseDemo=kind;consolePanel.sync(speed,kind);updateModel();engine.audio.play('click');}
 consolePanel=buildPlanetariumConsole(engine,{baseDaysPerSecond:MODEL.dayPerSecond,initial:speed,onSpeed:setSpeed,onEclipse:eclipse});
 updateModel();
 // Physische Forschungsaufträge ersetzen alle bisherigen Lehrtafeln.
 eclipseStation=installEclipseStation(engine,maps);
 research=installResearchPuzzle(engine,maps,eclipseStation);let calendarShown=false,scopeQuizDone=false;
 scope=buildDobsonian(engine,{site:{x:8.15,z:5.65,yaw:-PI/2},viewer:openPhaseViewer,phases:true,onOpen:()=>{scopeViewed=true;},loadModels});
 stationTitle(scope.table,'Mondfernrohr · Mondphasen',{half:9,width:2.24,support:true});
 const scopeQuiz=tableQuestionButton(engine,scope.table,{x:.65,y:.805,z:.43,title:EXTRA_QUIZZES.scope.title,action:(source,mark)=>extraQuiz(engine,EXTRA_QUIZZES.scope,source,mark,()=>scopeQuizDone=true)});
 // The existing phase viewer loop and sorting models remain independent.
 const media=[];function projector(options){let m; m=installWallVideo(engine,{...options,onActivate:()=>media.forEach(p=>{if(p!==m)p.powerOff();})});media.push(m);return m;}
 projector({videoSrc:'./assets/video2.mp4',videoTitle:'Video 2',wallZ:5.28+WALL_SHIFT});
 projector({videoSrc:'./assets/video2a.mp4',videoTitle:'Video 2a',wallX:8.78,wallZ:-5.05,wallYaw:-PI/2,screenWidth:2.65});
 projector({videoSrc:'./assets/video2b.mp4',videoTitle:'Video 2b',wallX:8.78,wallZ:-.65,wallYaw:-PI/2,screenWidth:2.65});
 projector({videoSrc:'./assets/video3.mp4',videoTitle:'Video 3',wallX:6.58,wallZ:8.78,screenWidth:2.30});
 const mediaBank={powerOff(){media.forEach(m=>m.powerOff());},dispose(){media.forEach(m=>m.dispose());if(engine.wallMedia===mediaBank)engine.wallMedia=null;}};
 engine.wallMedia=mediaBank;
 // All quizzes, including the transfer question, can be answered in any order.
 // The exit is unlocked only when every learning station is complete.
 const exitStation=table(engine,-2.05,-8.14,0,.92,.94);exitStation.name='Abschlussfrage';
 stationTitle(exitStation,'Abschlussfrage',{half:9,width:1.42,support:true});
 const exitQuiz=tableQuestionButton(engine,exitStation,{x:0,y:.805,z:.14,title:'Abschlussfragen',action:(source,mark)=>extraQuiz(engine,EXTRA_QUIZZES.final,source,mark,()=>finalSolved=true)});
 eclipseStation.setBright(true);engine.ceilingLightMaterial.emissiveIntensity=previous.ceiling;
 const guide=createStationGuide();
 for(const t of research.tasks){const station=guide.add(t,{x:t.x,z:t.z,title:t.title});guide.task(station,t.text,t.done);}
 const viewStation=guide.add('scope',{...approachPoint(scope.table,1.1),title:'Mondfernrohr'});guide.task(viewStation,'Betrachte die Mondphasen im Fernrohr.',()=>scopeViewed);guide.task(viewStation,'Löse das Quiz zum Mondfernrohr.',()=>scopeQuizDone);
 const consoleStation=guide.add('console',{x:3.65,z:-7.40,title:'Zeitsteuerung'});guide.task(consoleStation,'Verändere die Zeitgeschwindigkeit oder wähle eine Finsternis an der Zeitsteuerung.',()=>consoleUsed);
 const consoleTitle=new THREE.Group();consoleTitle.position.set(3.65,0,-8.77);engine.add(consoleTitle,{solid:false});stationTitle(consoleTitle,'Zeitsteuerung · Bahnmodell',{half:9,width:2.88,y:2.55,support:true});
 const finalStation=guide.add('final',{...approachPoint(exitStation,1),title:'Abschlussfrage'});guide.task(finalStation,'Beantworte das Quiz zur geneigten Mondbahn.',()=>finalSolved);
 engine.setTaskProvider(p=>{if(guide.complete){engine.completeLevel();return null;}return guide.summary(p);});
 let pulse=0;engine.setUpdate(dt=>{pulse+=dt;exitQuiz.update(pulse);scopeQuiz.update(pulse);consolePanel.update();maps.setEarthDate(earthOrbitDate(a));research.update(dt);eclipseStation.update(dt);scope.update(dt);if(research.calendarDone()&&!calendarShown){calendarShown=true;updateModel();}if(speed===0&&!observing)return;const days=dt*(observing?MODEL.earthSpin/30:speed*MODEL.dayPerSecond);a=wrap(a+TAU*days/MODEL.year);b=wrap(b+TAU*days/MODEL.moonMonth);daySpin=wrap(daySpin+TAU*days/MODEL.earthSpin);cloudSpin=wrap(cloudSpin+1.025*TAU*days/MODEL.earthSpin);updateModel();});
 return {earth,moon,moonOrbit,consolePanel,research,scope,eclipseStation,guide,exitStation,scopeQuiz,media,get speed(){return speed;},get angles(){return {a,b};},setSpeed,eclipse};
}
