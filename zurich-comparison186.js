import {THREE,box} from './engine.js?v=5.25';
import {mat,panel,V} from './astro-room.js?v=1.68';
import {tableFrame} from './lab-furniture.js?v=1.27';
import {ZURICH_BOUNDS,STL_WIDTH,BRIDGE_LV95} from './zurich-metric186.js?v=1.88';
const DIR='./assets/models/meteorites/';
export const SCALE=5.8/(ZURICH_BOUNDS.max[0]-ZURICH_BOUNDS.min[0]);
const W=5.8,D=(ZURICH_BOUNDS.max[2]-ZURICH_BOUNDS.min[2])*SCALE,H=.89,MAP_Z=-9.55;
export const CITY_X=-(ZURICH_BOUNDS.max[0]+ZURICH_BOUNDS.min[0])*.5*SCALE;
export const CITY_Z=-(ZURICH_BOUNDS.max[2]+ZURICH_BOUNDS.min[2])*.5*SCALE;
const [e0,n0,e1,n1]=ZURICH_BOUNDS.lv95;
const lvPoint=(e,n)=>({x:(e-(e0+e1)/2)*SCALE,z:((n0+n1)/2-n)*SCALE});
export const ADLISWIL=Object.freeze(lvPoint(2682142.69,1240693.07));
const thalwil=lvPoint(2685269.71,1238846.94);
export const THALWIL_EDGE=Object.freeze({x:thalwil.x,z:Math.min(D/2-.17,thalwil.z)});
export const BRIDGE_X=(BRIDGE_LV95[0]-(e0+e1)/2)*SCALE, BRIDGE_Z=((n0+n1)/2-BRIDGE_LV95[1])*SCALE;
export const COMPARISONS=[
 {name:'Chicxulub',category:'Asteroid · Einschlagkörper',file:DIR+'asteroid.glb',meters:10000,rotateX:Math.PI/2,x:CITY_X,z:CITY_Z,y:1.55,credit:'kayra23 · CC BY-SA 4.0',info:'So gross wäre ein etwa zehn Kilometer langer Asteroid über Zürich. Dies ist ein Grössenvergleich – der Chicxulub-Einschlag fand in Mexiko statt. Die historische Form des Körpers ist nicht bekannt; das Modell ist eine Veranschaulichung.'},
 {name:'Bennu (101955)',category:'Asteroid',file:DIR+'astroid_bennu.glb',meters:565,x:ADLISWIL.x,z:ADLISWIL.z,y:1.30,credit:'Mieke Roth · CC BY 4.0',info:'Bennu schwebt senkrecht über Adliswil am südlichen Rand des Reliefs. Die grösste Ausdehnung des Modells entspricht 565 m. Die grössere Version am Ausstellungstisch dient der genaueren Beobachtung.'},
 {name:'1I/ʻOumuamua',category:'Interstellarer Himmelskörper',file:DIR+'oumuamua188.glb',meshopt:true,meters:400,x:THALWIL_EDGE.x,z:THALWIL_EDGE.z,y:1.30,credit:'fundacionastromania · CC BY 4.0',info:'Das Modell schwebt am südlichen Reliefrand in Richtung Thalwil. Der erste bestätigte interstellare Besucher wurde 2017 entdeckt. Seine genaue Grösse, Zusammensetzung und Gestalt sind unbekannt. Dieses Modell verwendet als Vergleichsannahme eine Länge von 400 m. Der Himmelskörper wurde nie aus der Nähe fotografiert.'},
 {name:'Barringer-Impaktor',category:'Asteroid · Einschlagkörper',file:DIR+'asteroid.glb',meters:50,rotateX:Math.PI/2,x:-1.65,z:1.92,y:1.21,credit:'kayra23 · CC BY-SA 4.0; schematische Form',info:'Der kleine Körper veranschaulicht einen 50 m grossen Eisenasteroiden. Er ist im gleichen Massstab wie Zürich dargestellt. Am Modell des Barringer-Kraters siehst du die Folgen seines Einschlags.'}
];
export function buildZurichComparison(engine,root,openInfo){
 const group=new THREE.Group();group.name='Zürich · Asteroiden im selben Massstab';group.position.set(0,0,MAP_Z);root.add(group);
 const depth=D+.66,width=W+.48;
 group.add(tableFrame(width,depth,H,{topMaterial:mat(0xc7c6bf,{roughness:.74}),frameMaterial:mat(0x515c61,{metalness:.6,roughness:.4}),thickness:.075}));
 engine.furniture.push(new THREE.Box3(V(-width/2,0,MAP_Z-depth/2),V(width/2,H,MAP_Z+depth/2)));
 const mapMeta={name:'Zürich',category:'Massstabsmodell · Erde',file:DIR+'zurich-stl188.glb',x:0,z:MAP_Z,worldScale:W/STL_WIDTH,preload:true,priority:0,credit:'Relief: Reto Speerli · Luftbild: © swisstopo (SWISSIMAGE)',info:'Das Relief zeigt Zürich und Umgebung. Alle vier Himmelskörper haben denselben horizontalen Massstab 1 : '+Math.round(1/SCALE).toLocaleString('de-CH')+'. Es sind Grössenvergleiche, keine Vorhersagen eines Einschlags.',facts:{material:'Original-STL mit entzerrtem SWISSIMAGE-Orthofoto',origin:'Zürich, Schweiz',size:'16,7 × 16,7 km; Massstab 1 : '+Math.round(1/SCALE),mass:'Nicht anwendbar',event:'Chicxulub schwebt nahe über Zürich, Bennu über Adliswil und ʻOumuamua am Südrand Richtung Thalwil. Das Höhenmodell und das Bild liegen in derselben Schweizer Landeskoordinate LV95.'}};
 // One physical, downward pointing spotlight. No changing model scale or
 // position when a nameplate is pressed. Only its chosen body casts a shadow.
 const sun=new THREE.SpotLight(0xfff9ef,1,12,.35,.13,2);sun.name='Zürich · wählbares senkrechtes Spotlight';sun.castShadow=true;
 sun.shadow.camera.up.set(0,0,-1);sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.000012;sun.shadow.normalBias=.00012;sun.shadow.intensity=1;sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;group.add(sun,sun.target);
 const refreshShadow=()=>{sun.shadow.needsUpdate=true;};
 const entries=[];let selected=0;
 const makeLabel=(meta,x,z,w,ex,index=null)=>{const label=panel(w,.25,meta.name);label.mesh.rotation.x=-Math.PI/2;label.mesh.position.set(x,H+.013,z);group.add(label.mesh);
  const size=meta.meters?(meta.meters>=1000?meta.meters/1000+' km':meta.meters+' m'):'Grössenvergleich  ·  1 : '+Math.round(1/SCALE);
  const refresh=()=>label.refresh([meta.name,size],index!==null&&selected===index?'#24566e':'#f2efe6',index!==null&&selected===index?'#ffffff':'#182d36');
  refresh();label.refreshSelection=refresh;
  engine.register(label.mesh,{solid:false,interactive:true,hoverHint:meta.name+(index===null?' · Informationen':' · Spotlight einschalten'),onClick:()=>index===null?openInfo(engine,meta,ex.loaded):select(index),interactionReach:7});return label;};
 const pivot=new THREE.Group();pivot.name='Zürich · georeferenziertes Modell';pivot.position.y=H;group.add(pivot);
 const map={meta:mapMeta,pivot,group,started:false,loaded:false,status:{refresh(msg,error){if(error)label.refresh(['Zürich','Originalrelief fehlt'],'#eee8db','#56332b');}},onModelLoaded(gltf){
  // Shadow receiving geometry is the genuine topographic surface.
  gltf.scene.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;o.raycast=()=>{};
   // Directly sample the selected spotlight's shadow map. This remains
   // correct even when the room's other shadow-casting lights change order.
   for(const m of Array.isArray(o.material)?o.material:[o.material])if(m?.map&&m.isMeshStandardMaterial&&!m.userData.zurichShadow195){
    m.userData.zurichShadow195=true;const uniforms={comparisonShadow:{value:null},comparisonMatrix:{value:sun.shadow.matrix},comparisonMapSize:{value:sun.shadow.mapSize},comparisonEnabled:{value:0}};
    const prior=m.onBeforeCompile;m.onBeforeCompile=shader=>{prior?.call(m,shader);Object.assign(shader.uniforms,uniforms);
     shader.vertexShader='uniform mat4 comparisonMatrix; varying vec4 comparisonCoord;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\ncomparisonCoord=comparisonMatrix*modelMatrix*vec4(transformed,1.);');
     shader.fragmentShader='uniform sampler2D comparisonShadow;uniform vec2 comparisonMapSize;uniform float comparisonEnabled;varying vec4 comparisonCoord;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
#if defined(USE_SHADOWMAP)
 if(comparisonEnabled>.5){
  float shadow=getShadow(comparisonShadow,comparisonMapSize,1.0,-.000015,1.0,comparisonCoord);
  outgoingLight *= mix(.18,1.,shadow);
 }
#endif
#include <opaque_fragment>`);
    };m.customProgramCacheKey=()=> 'zurich-shadow195';m.needsUpdate=true;
    const beforeRender=o.onBeforeRender;o.onBeforeRender=function(...args){beforeRender?.apply(this,args);uniforms.comparisonShadow.value=sun.shadow.map?.texture||null;uniforms.comparisonEnabled.value=sun.visible&&sun.shadow.map?1:0;};
   }

  }});
  const pick=new THREE.Mesh(new THREE.BoxGeometry(W,.20,D),new THREE.MeshBasicMaterial({visible:false}));pick.position.y=.095;pivot.add(pick);engine.register(pick,{solid:false,interactive:true,hoverHint:'Zürich · Massstab und Relief',onClick:()=>openInfo(engine,mapMeta,true),interactionReach:7});
  refreshShadow();
 }};
 const label=makeLabel(mapMeta,-1.22,-depth/2+.17,2.8,map);entries.push(map);
 const spots=[[-2.14,depth/2-.16,1.24],[-.75,depth/2-.16,1.34],[.62,depth/2-.16,1.31],[2.05,depth/2-.16,1.36]];
 const bodies=[];
 for(const [i,original] of COMPARISONS.entries()){
  const meta={...original,x:original.x,z:MAP_Z+original.z,size:original.meters*SCALE,lifeSize:true,fit:'horizontal',groundModel:true,preload:true,priority:i===0?1:3};
  const pivot=new THREE.Group();pivot.name=meta.name+' · gleicher Massstab';pivot.position.set(original.x,original.y,original.z);group.add(pivot);
  const ex={meta,pivot,group,started:false,loaded:false,status:{refresh(msg,error){if(error)l.refresh([meta.name,'Modell nicht verfügbar'],'#eee8db','#56332b');}},onModelLoaded(gltf){
   // Each asteroid's largest dimension is the specified true scale, even if
   // the source orientation was different. Never enlarge small comparison objects.
   const b=ex.modelBounds.getSize(V()),k=Math.max(b.x,b.y,b.z)*ex.modelScale,fix=meta.size/k;
   ex.modelHolder.scale.multiplyScalar(fix);ex.modelHolder.position.multiplyScalar(fix);ex.modelScale*=fix;
   gltf.scene.traverse(o=>{if(o.isMesh){o.castShadow=selected===i;o.receiveShadow=true;o.raycast=()=>{};}});
   ex.model=gltf.scene;
   const s=b.multiplyScalar(ex.modelScale);
   const pick=new THREE.Mesh(new THREE.BoxGeometry(s.x,s.y,s.z),new THREE.MeshBasicMaterial({visible:false}));pick.position.y=s.y/2;pivot.add(pick);
   engine.register(pick,{solid:false,interactive:true,hoverHint:meta.name+' · Informationen',onClick:()=>openInfo(engine,meta,true),interactionReach:9});
   select(selected);
  }};
  const [x,z,w]=spots[i],l=makeLabel(meta,x,z,w,ex,i);bodies.push({ex,label:l,pivot,meta,original});entries.push(ex);
 }
 function select(i){
  if(!bodies[i])return;selected=i;
  for(const [j,b] of bodies.entries()){b.label.refreshSelection();b.ex.model?.traverse(o=>{if(o.isMesh)o.castShadow=j===i;});}
  const b=bodies[i],s=b.meta.size,base=b.original.y,top=base+s;
  const distance=Math.max(.42,s*.90);
  sun.position.set(b.original.x,top+distance,b.original.z);
  sun.target.position.set(b.original.x,H-.06,b.original.z);
  sun.angle=Math.min(.65,Math.atan2(s*.70+.028,distance+s*.34));sun.penumbra=.12;
  sun.distance=top+distance+1.1;sun.intensity=5.0*(distance+s*.42)**2;
  sun.shadow.camera.near=Math.max(.006,distance*.12);sun.shadow.camera.far=sun.distance;sun.shadow.camera.updateProjectionMatrix();refreshShadow();
 }
 select(0);
 return {group,entries,sun,map,scale:SCALE,select,get selected(){return selected;}};
}
