import {THREE,box} from './engine.js?v=5.25';
import {mat,panel,V} from './astro-room.js?v=1.68';
import {tableFrame} from './lab-furniture.js?v=1.27';
import {ZURICH_BOUNDS} from './zurich-metric186.js';
const DIR='./assets/models/meteorites/';
export const SCALE=5.8/(ZURICH_BOUNDS.max[0]-ZURICH_BOUNDS.min[0]);
const W=5.8,D=(ZURICH_BOUNDS.max[2]-ZURICH_BOUNDS.min[2])*SCALE,H=.89,MAP_Z=-9.55;
export const CITY_X=-(ZURICH_BOUNDS.max[0]+ZURICH_BOUNDS.min[0])*.5*SCALE;
export const CITY_Z=-(ZURICH_BOUNDS.max[2]+ZURICH_BOUNDS.min[2])*.5*SCALE;
export const COMPARISONS=[
 {name:'Chicxulub',category:'Asteroid · Einschlagkörper',file:DIR+'asteroid.glb',meters:10000,rotateX:Math.PI/2,x:CITY_X,z:CITY_Z,y:2.90,credit:'kayra23 · CC BY-SA 4.0',info:'So gross wäre ein etwa zehn Kilometer langer Asteroid über Zürich. Dies ist ein Grössenvergleich – der Chicxulub-Einschlag fand in Mexiko statt. Die historische Form des Körpers ist nicht bekannt; das Modell ist eine Veranschaulichung.'},
 {name:'Geographos (1620)',category:'Asteroid',file:'./assets/models/mars/geographos.glb',meters:5000,x:1.40,z:1.94,y:1.34,credit:'Benutzerupload',info:'Geographos ist ein langgestreckter erdnaher Asteroid. Sein Modell verwendet genau denselben Massstab wie Zürich und der Chicxulub-Impaktor.'},
 {name:'Bennu (101955)',category:'Asteroid',file:DIR+'astroid_bennu.glb',meters:565,x:-2.52,z:1.76,y:1.27,credit:'Mieke Roth · CC BY 4.0',info:'Bennu ist hier massstäblich dargestellt, genau wie Chicxulub. Die grössere Version am Ausstellungstisch dient der genaueren Beobachtung.'},
 {name:'Barringer-Impaktor',category:'Asteroid · Einschlagkörper',file:DIR+'asteroid.glb',meters:50,rotateX:Math.PI/2,x:-1.65,z:1.92,y:1.21,credit:'kayra23 · CC BY-SA 4.0; schematische Form',info:'Der kleine Körper veranschaulicht einen 50 m grossen Eisenasteroiden. Er ist im gleichen Massstab wie Zürich dargestellt. Am Modell des Barringer-Kraters siehst du die Folgen seines Einschlags.'}
];
export function buildZurichComparison(engine,root,openInfo){
 const group=new THREE.Group();group.name='Zürich · Asteroiden im selben Massstab';group.position.set(0,0,MAP_Z);root.add(group);
 const depth=D+.66,width=W+.48;
 group.add(tableFrame(width,depth,H,{topMaterial:mat(0xc7c6bf,{roughness:.74}),frameMaterial:mat(0x515c61,{metalness:.6,roughness:.4}),thickness:.075}));
 engine.furniture.push(new THREE.Box3(V(-width/2,0,MAP_Z-depth/2),V(width/2,H,MAP_Z+depth/2)));
 const mapMeta={name:'Zürich',category:'Massstabsmodell · Erde',file:DIR+'zurich-metric186.glb',x:0,z:MAP_Z,worldScale:SCALE,preload:true,priority:0,credit:'Klaas Nienhuis · CC BY-NC-SA 4.0; lokale metrische Projektion',info:'Das Relief zeigt Zürich und Umgebung. Alle vier Asteroiden haben denselben horizontalen Massstab 1 : '+Math.round(1/SCALE).toLocaleString('de-CH')+'. Es sind Grössenvergleiche, keine Vorhersagen eines Einschlags.',facts:{material:'Relief mit Original-Luftbild',origin:'Zürich, Schweiz',size:'14,83 × 12,30 km; Massstab 1 : '+Math.round(1/SCALE),mass:'Nicht anwendbar',event:'Chicxulub schwebt senkrecht über dem Zürcher Stadtzentrum.'}};
 // Actual vertical sunlight, not baked-on shadow. Freeze the shadow map
 // once all stationary models load, and refresh on every asset insertion.
 const sun=new THREE.DirectionalLight(0xfff7e5,3.0);sun.name='Senkrechtes Vergleichslicht';sun.position.set(CITY_X,7.25,CITY_Z);sun.target.position.set(CITY_X,.1,CITY_Z);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-3.55,right:3.55,top:3.15,bottom:-3.15,near:.1,far:8});sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.mapSize.set(4096,4096);sun.shadow.bias=-.000035;sun.shadow.normalBias=.0015;sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;group.add(sun,sun.target);
 const refreshShadow=()=>{sun.shadow.needsUpdate=true;};
 const entries=[];
 const makeLabel=(meta,x,z,w,ex)=>{const label=panel(w,.25,meta.name);label.refresh([meta.name,meta.meters?((meta.meters>=1000?meta.meters/1000+' km':meta.meters+' m')):'Grössenvergleich  ·  1 : '+Math.round(1/SCALE)],'#f2efe6','#182d36');label.mesh.rotation.x=-Math.PI/2;label.mesh.position.set(x,H+.013,z);group.add(label.mesh);
  engine.register(label.mesh,{solid:false,interactive:true,hoverHint:meta.name+' · Informationen',onClick:()=>openInfo(engine,meta,ex.loaded),interactionReach:7});return label;};
 const pivot=new THREE.Group();pivot.name='Zürich · georeferenziertes Modell';pivot.position.y=H;group.add(pivot);
 const map={meta:mapMeta,pivot,group,started:false,loaded:false,status:{refresh(msg,error){if(error)label.refresh(['Zürich','Originalrelief fehlt'],'#eee8db','#56332b');}},onModelLoaded(gltf){
  // Shadow receiving geometry is the genuine topographic surface.
  gltf.scene.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;o.raycast=()=>{};}});
  const pick=new THREE.Mesh(new THREE.BoxGeometry(W,.20,D),new THREE.MeshBasicMaterial({visible:false}));pick.position.y=.095;pivot.add(pick);engine.register(pick,{solid:false,interactive:true,hoverHint:'Zürich · Massstab und Relief',onClick:()=>openInfo(engine,mapMeta,true),interactionReach:7});
  refreshShadow();
 }};
 const label=makeLabel(mapMeta,0,-depth/2+.17,3.24,map);entries.push(map);
 const spots=[[-.07,depth/2-.16,1.00],[1.79,depth/2-.16,1.65],[-2.31,depth/2-.16,1.25],[-1.10,depth/2-.16,1.03]];
 for(const [i,original] of COMPARISONS.entries()){
  const meta={...original,x:original.x,z:MAP_Z+original.z,size:original.meters*SCALE,lifeSize:true,fit:'horizontal',groundModel:true,preload:true,priority:i===0?1:3};
  const pivot=new THREE.Group();pivot.name=meta.name+' · gleicher Massstab';pivot.position.set(original.x,original.y,original.z);group.add(pivot);
  const ex={meta,pivot,group,started:false,loaded:false,status:{refresh(msg,error){if(error)l.refresh([meta.name,'Modell nicht verfügbar'],'#eee8db','#56332b');}},onModelLoaded(gltf){
   // Each asteroid's largest dimension is the specified true scale, even if
   // the source orientation was different. Never enlarge small comparison objects.
   const b=ex.modelBounds.getSize(V()),k=Math.max(b.x,b.y,b.z)*ex.modelScale,fix=meta.size/k;
   ex.modelHolder.scale.multiplyScalar(fix);ex.modelHolder.position.multiplyScalar(fix);ex.modelScale*=fix;
   gltf.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.raycast=()=>{};}});
   const s=b.multiplyScalar(ex.modelScale);
   const pick=new THREE.Mesh(new THREE.BoxGeometry(s.x,s.y,s.z),new THREE.MeshBasicMaterial({visible:false}));pick.position.y=s.y/2;pivot.add(pick);
   engine.register(pick,{solid:false,interactive:true,hoverHint:meta.name+' · Informationen',onClick:()=>openInfo(engine,meta,true),interactionReach:9});
   refreshShadow();
  }};
  const [x,z,w]=spots[i],l=makeLabel(meta,x,z,w,ex);entries.push(ex);
 }
 return {group,entries,sun,map,scale:SCALE};
}
