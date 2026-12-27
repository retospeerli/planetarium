import {THREE,box} from './engine.js?v=5.25';
import {mat,panel,V} from './astro-room.js?v=1.68';
// Terrain blocks stand directly on the floor. There is no display table, turntable or platform beneath.
export function makeTerrainRelief(engine,root,meta,openInfo){
 const group=new THREE.Group();group.name=meta.name+' · eigenständiger Geländekörper';group.position.set(meta.x,0,meta.z);root.add(group);
 const pivot=new THREE.Group();group.add(pivot);
 const base=box(meta.size,.85,meta.size,mat(meta.name.includes('Barringer')?0x746655:0x565858,{roughness:.96}),0,.425,0);group.add(base);
 const label=panel(1.65,.27,meta.name);label.refresh([meta.name,'Relief wird geladen …'],'#eeeae0','#20313a');label.mesh.position.set(0,.56,meta.size/2+.012);group.add(label.mesh);
 const light=new THREE.SpotLight(0xfff6e7,155,10,.75,.29,1.55);light.position.set(-1.35,5.2,2.9);light.target.position.set(0,.8,0);group.add(light,light.target);
 const obstacle=new THREE.Box3(V(meta.x-meta.size/2,0,meta.z-meta.size/2),V(meta.x+meta.size/2,1.15,meta.z+meta.size/2));engine.furniture.push(obstacle);
 const show=()=>openInfo(engine,meta,ex.loaded);
 engine.register(base,{solid:false,interactive:true,hoverHint:meta.name+' · Informationen',onClick:show,interactionReach:4});
 engine.register(label.mesh,{solid:false,interactive:true,hoverHint:meta.name+' · Informationen',onClick:show,interactionReach:4});
 const ex={meta:{...meta,fit:'horizontal',lifeSize:true,groundModel:true},group,pivot,label:label.mesh,started:false,loaded:false,status:{refresh(msg,error){if(error)label.refresh([meta.name,'Modell nicht verfügbar'],'#eee8db','#56332b');else label.refresh([meta.category,meta.name],'#eeeae0','#20313a');}},update(){},onModelLoaded(gltf){
  const b=ex.modelBounds.getSize(V()),k=ex.modelScale,w=b.x*k,d=b.z*k,h=b.y*k;
  // If a terrain relief already has a bottom and sides, extend only its own perimeter to the floor.
  const y=Math.max(.035,1.03-h);pivot.position.y=y;
  base.scale.set(w/meta.size,y/.85,d/meta.size);base.position.y=y/2;
  obstacle.min.set(meta.x-w/2,0,meta.z-d/2);obstacle.max.set(meta.x+w/2,y+h,meta.z+d/2);
  label.mesh.position.set(0,.56,d/2+.012);
  // On very dense reliefs use a single accurate bounding-volume hit surface;
  // don't raycast nearly a million faces on each frame.
  const pick=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({visible:false}));pick.position.y=h/2;pivot.add(pick);
  engine.register(pick,{solid:false,interactive:true,hoverHint:meta.name+' · Informationen',onClick:show,interactionReach:4});
  for(const m of [base]){m.castShadow=m.receiveShadow=true;}
  gltf.scene.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.castShadow=false;}});
 }};
 return ex;
}
