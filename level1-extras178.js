// Shared Dobsonian model for Levels 1 and 2; Level 1 solar exhibit.
// The existing Apollo viewer, zoom and panning UI are kept unchanged.
import {THREE,box} from './engine.js?v=5.25';
import {V,mat} from './astro-room.js?v=1.68';
import {exhibitTable,exhibitLabel,openMoonViewer} from './exhibit-controls174.js?v=1.74';
import {tableQuestionButton} from './table-buttons182.js';
import {startModelLoading} from './model-loader.js?v=1.54';
export const DOBSONIAN_FILE='./assets/level1/dobsonian-telescope.glb';
export const DOBSONIAN_SITE=Object.freeze({x:-7.46,z:-5.80,yaw:Math.PI/2});
const STEEL=0x65747b,TAU=Math.PI*2;
export function buildDobsonian(engine,{onOpen=()=>{},loadModels=startModelLoading,table:sharedTable=null,localX=0,site=DOBSONIAN_SITE,viewer=openMoonViewer,phases=false}={}){
 const {x,z,yaw}=site;
 const table=sharedTable??exhibitTable(engine,x,z,yaw,1.94,1.30);if(!sharedTable)table.name='Mondfernrohr';
 const label=exhibitLabel(table,phases?'MONDFERNROHR · Mondphasen':'MONDFERNROHR · Apollo 11',localX-.23,.812,.49,1.24,.20);
 const root=new THREE.Group();root.position.set(localX,.80,-.08);root.name='Optisches Fernrohr';table.add(root);
 const pedestal=new THREE.Mesh(new THREE.CylinderGeometry(.43,.46,.040,64),mat(0x485762,{metalness:.38,roughness:.46}));pedestal.position.y=.020;root.add(pedestal);
 const pivot=new THREE.Group();pivot.position.y=.04;root.add(pivot);
 let alive=true,pending=0,loaded=false,t=0;
 const ex={pivot,meta:{name:'Dobson-Mondfernrohr',file:DOBSONIAN_FILE,size:1.28,width:1.53,depth:1.16,height:.84,miniature:true,credit:'Originalmodell · Benutzerupload'},status:{
  refresh(message,failed){if(failed){console.warn('Dobson-Mondfernrohr',message);label.name='Mondfernrohr · Foto öffnen (Modell fehlt)';}}
 },onModelLoaded(gltf){
  // The uploaded model is a single, correctly Y-up, textured object. Retain
  // all encoded material maps; re-enable picking disabled by the generic GLB loader.
  gltf.scene.traverse(o=>{if(o.isMesh){o.raycast=THREE.Mesh.prototype.raycast;o.castShadow=true;o.receiveShadow=true;}});
  loaded=true;
 }};
 const open=()=>{if(!pending)pending=.001;};
 engine.register(root,{solid:false,interactive:true,hoverHint:phases?'Mondphasen im Fernrohr beobachten':'Durch das Dobson-Mondfernrohr schauen',onClick:open});
 engine.register(label,{solid:false,interactive:true,hoverHint:phases?'Mondphasen beobachten':'Apollo-11-Mondaufnahme betrachten',onClick:open});
 // A dedicated soft reading light improves the real texture, without replacing it.
 const lamp=new THREE.SpotLight(0xfff7e9,28,4,.64,.4,1.6);
 lamp.position.set(localX+.15,2.55,1.05);lamp.target.position.set(localX,1.30,-.08);table.add(lamp,lamp.target);
 const loading=loadModels([ex],{concurrency:1,decoderWorkers:1});
 return {root,table,ex,get loaded(){return loaded;},update(dt){
  if(!alive)return;t+=dt;
  pivot.rotation.y=THREE.MathUtils.damp(pivot.rotation.y,pending?.12:.08*Math.sin(t*.45),5,dt);
  if(pending){pending+=dt;if(pending>=.45){pending=0;if(engine.withinReach(root)||engine.withinReach(label))viewer(engine,{phases,onOpen});}}
 },dispose(){alive=false;pending=0;loading?.stop();}};
}
export const STAR_QUESTIONS=[
 ['Was ist ein Stern?',['Eine riesige, selbst leuchtende Kugel aus heissem Gas (Plasma)','Ein grosser Himmelskörper, der nur Licht eines anderen Sterns reflektiert','Eine Wolke aus Staub und Gas, die noch keinen Stern gebildet hat'],0],
 ['Warum erscheinen andere Sterne nachts so klein?',['Weil unsere Atmosphäre ihre Lichtscheiben verkleinert','Weil sie unglaublich weit entfernt sind','Weil andere Sterne im Allgemeinen viel kleiner als die Sonne sind'],1],
 ['Woher bekommen Sterne ihre Energie?',['Durch die Freisetzung von Wärme beim Abkühlen','Durch die Verdichtung des Gases allein','Durch Kernfusion in ihrem Inneren'],2],
 ['Welcher Stern ist der Erde am nächsten?',['Sirius','Die Sonne','Der Polarstern'],1],
 ['Wie lange braucht das Sonnenlicht ungefähr bis zur Erde?',['8 Minuten und 20 Sekunden','8 Stunden','8 Tage'],0],
 ['Wie entsteht die Energie der Sonne?',['Heliumkerne spalten sich in Wasserstoff','Durch die Eigenrotation der Sonne','Wasserstoffkerne verschmelzen zu Helium'],2]
];
function openStarQuiz(engine,source,mark,onCorrect){
 const items=STAR_QUESTIONS.map(([prompt,options,correct])=>{const list=options.map((label,i)=>({id:String(i),label}));for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}return {type:'choice',prompt,options:list,correct:String(correct)};});
 engine.requestQuiz({title:'Sterne – unsere Sonne',description:'Zuerst erkundest du Sterne allgemein, danach unseren nächsten Stern, die Sonne.',source,items,checkQuestion:(i,a)=>String(a?.id??a)===items[i].correct,check:answers=>{const ok=items.every((q,i)=>String(answers[i]?.id??answers[i])===q.correct);if(ok){mark();onCorrect();}return {ok,message:ok?'Richtig! Unsere Sonne ist ein Stern.':'Überlege nochmals.'};}});
}
export function buildStarsExhibit(engine,sunTexture,onCorrect=()=>{}){
 const table=exhibitTable(engine,3.05,-7.70,0,1.72,1.08);table.name='Sterne · unsere Sonne';
 exhibitLabel(table,'STERNE · UNSERE SONNE',-.24,.811,.41,1.06,.20);
 const stand=new THREE.Group();stand.position.set(-.29,.80,-.08);table.add(stand);
 const base=new THREE.Mesh(new THREE.CylinderGeometry(.22,.26,.045,48),mat(STEEL,{metalness:.45}));base.position.y=.0225;stand.add(base);
 stand.add(box(.058,.13,.058,mat(STEEL,{metalness:.45}),0,.108,0));
 const sphere=new THREE.Mesh(new THREE.SphereGeometry(.30,64,48),new THREE.MeshBasicMaterial({map:sunTexture,toneMapped:false,color:0xffffff}));sphere.name='Sonnenmodell · Stern';sphere.position.y=.47;stand.add(sphere);
 const quiz=tableQuestionButton(engine,table,{x:.61,y:.805,z:.33,title:'Sterne – unsere Sonne',action:(source,mark)=>openStarQuiz(engine,source,mark,onCorrect)});
 return {table,quiz,update(dt,t){sphere.rotation.y+=dt*.13;quiz.update(t);}};
}
