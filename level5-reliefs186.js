import {THREE,box} from './engine.js?v=5.25';
import {mat,panel,V} from './astro-room.js?v=1.68';
// Cylindrical, UV-mapped placard: the entire surface follows the relief edge.
function bendLabel(mesh,radius){
 const r=radius+.009,w=2.08,h=.31,n=64,p=[],uv=[],idx=[];
 for(let i=0;i<=n;i++){
  const u=i/n,a=(u-.5)*w/r,x=r*Math.sin(a),z=r*Math.cos(a);
  p.push(x,-h/2,z,x,h/2,z);uv.push(u,0,u,1);
  if(i<n){const j=i*2;idx.push(j,j+2,j+1,j+1,j+2,j+3);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
 mesh.geometry.dispose();mesh.geometry=g;mesh.position.set(0,.56,0);
}
// Terrain blocks stand directly on the floor. There is no display table, turntable or platform beneath.
export function makeTerrainRelief(engine,root,meta,openInfo){
 const group=new THREE.Group();group.name=meta.name+' · eigenständiger Geländekörper';group.position.set(meta.x,0,meta.z);root.add(group);
 const pivot=new THREE.Group();group.add(pivot);
 const isLinne=meta.name==='Linné-Krater'||meta.name==='Linné · Mond',isBarringer=meta.name==='Barringer-Krater';
 const material=mat(meta.name.includes('Barringer')?0x746655:isLinne?0x4b4a47:0x565858,{roughness:.96});
 let lunarPhoto=null;
 const base=meta.round?new THREE.Mesh(new THREE.CylinderGeometry(meta.size/2,meta.size/2,.85,128),material):box(meta.size,.85,meta.size,material,0,.425,0);base.position.y=.425;group.add(base);
 const label=panel(meta.round?2.08:1.65,meta.round?.31:.27,meta.name);const labelRows=meta.round?[meta.name,isLinne?'Mond · Einschlagkrater':'Erde · Arizona']: [meta.category,meta.name];label.refresh(meta.round?labelRows:[meta.name,'Relief wird geladen …'],'#eeeae0','#20313a');label.mesh.position.set(0,.56,meta.size/2+(meta.round?.045:.012));group.add(label.mesh);if(meta.round)bendLabel(label.mesh,meta.size/2);
 const light=new THREE.SpotLight(isLinne?0xfffdf9:isBarringer?0xfffcf6:0xfff6e7,isLinne?72:isBarringer?46:155,10,.75,.29,1.55);light.position.set(-1.35,5.2,2.9);light.target.position.set(0,.8,0);group.add(light,light.target);
 const obstacle=new THREE.Box3(V(meta.x-meta.size/2,0,meta.z-meta.size/2),V(meta.x+meta.size/2,1.15,meta.z+meta.size/2));engine.furniture.push(obstacle);
 const show=()=>openInfo(engine,meta,ex.loaded);
 engine.register(base,{solid:false,interactive:true,hoverHint:meta.name+' · Informationen',onClick:show,interactionReach:4});
 engine.register(label.mesh,{solid:false,interactive:true,hoverHint:meta.name+' · Informationen',onClick:show,interactionReach:4});
 const ex={meta:{...meta,fit:'horizontal',lifeSize:true,groundModel:true},group,pivot,label:label.mesh,started:false,loaded:false,status:{refresh(msg,error){if(error)label.refresh([meta.name,'Modell nicht verfügbar'],'#eee8db','#56332b');else label.refresh(labelRows,'#eeeae0','#20313a');}},update(){},dispose(){lunarPhoto?.dispose();},onModelLoaded(gltf){
  if(isBarringer){
   // The original texture supplies the colour; no emissive boost or pale
   // overlay. Keep the original photo, UVs and geological mesh untouched.
   gltf.scene.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){
    if(!m?.isMeshStandardMaterial)continue;m.color.multiplyScalar(.46);m.envMapIntensity=.12;m.roughness=Math.max(.9,m.roughness);m.metalness=0;m.emissive?.set(0);m.emissiveIntensity=0;
   }});
  }
  if(isLinne){
   // Preserve all survey geometry. A registered, real NAC image is projected
   // vertically onto the STL's native horizontal coordinates ([-.5,.5]).
   lunarPhoto=new THREE.TextureLoader().load('./assets/models/meteorites/linne-lroc191.webp');
   lunarPhoto.colorSpace=THREE.SRGBColorSpace;
   lunarPhoto.anisotropy=Math.min(8,engine.renderer?.capabilities?.getMaxAnisotropy?.()||4);
   gltf.scene.traverse(o=>{if(!o.isMesh)return;const a=o.geometry.attributes.position,uv=new Float32Array(a.count*2);
    for(let i=0;i<a.count;i++){uv[i*2]=a.getX(i)+.5;uv[i*2+1]=.5-a.getZ(i);}
    o.geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
    o.material=new THREE.MeshStandardMaterial({map:lunarPhoto,color:0x626262,vertexColors:false,roughness:.98,metalness:0,envMapIntensity:.28});
   });
  }
  const b=ex.modelBounds.getSize(V()),k=ex.modelScale,w=b.x*k,d=b.z*k,h=b.y*k;
  // If a terrain relief already has a bottom and sides, extend only its own perimeter to the floor.
  const y=Math.max(.035,1.03-h);pivot.position.y=y;
  const radius=.495*Math.min(w,d);
  base.scale.set(meta.round?radius*2/meta.size:w/meta.size,y/.85,meta.round?radius*2/meta.size:d/meta.size);base.position.y=y/2;
  if(meta.round){
   // Circular clipping leaves the original survey and its UVs untouched.
   // Only the corners outside the circular cutaway are omitted.
   const center=group.getWorldPosition(V()),rings=128,heights=new Float32Array(rings).fill(-Infinity),point=V();
   pivot.updateWorldMatrix(true,true);
   gltf.scene.traverse(o=>{
    if(!o.isMesh)return;
    const a=o.geometry?.attributes?.position;if(a)for(let i=0;i<a.count;i++){
     point.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);const xx=point.x-center.x,zz=point.z-center.z,rr=Math.hypot(xx,zz);
     if(Math.abs(rr-radius)>Math.max(.04,radius*.055))continue;
     const j=((Math.round(Math.atan2(zz,xx)/(2*Math.PI)*rings)%rings)+rings)%rings;
     heights[j]=Math.max(heights[j],point.y-center.y);
    }
    o.material=Array.isArray(o.material)?o.material.map(m=>roundClip(m)):roundClip(o.material);
   });
   function roundClip(source){
    const m=source.clone(),prior=m.onBeforeCompile;
    m.onBeforeCompile=shader=>{
     prior?.(shader);
     shader.uniforms.reliefCenter={value:new THREE.Vector2(center.x,center.z)};shader.uniforms.reliefRadius={value:radius};
     shader.vertexShader='varying vec2 reliefXZ;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nreliefXZ=(modelMatrix*vec4(transformed,1.0)).xz;');
     shader.fragmentShader='varying vec2 reliefXZ; uniform vec2 reliefCenter; uniform float reliefRadius;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(length(reliefXZ-reliefCenter)>reliefRadius)discard;');
    };m.customProgramCacheKey=()=> 'level5-round-relief188';return m;
   }
   // A closed circular vertical cutaway edge meets the scanned top surface.
   const mean=Array.from(heights).filter(Number.isFinite).reduce((a,b,_,arr)=>a+b/arr.length,0)||y+h*.6;
   const v=[],idx=[];
   for(let i=0;i<=rings;i++){
    const a=i/rings*2*Math.PI,j=i%rings,top=Number.isFinite(heights[j])?heights[j]:mean;
    v.push(Math.cos(a)*radius,y-.006,Math.sin(a)*radius,Math.cos(a)*radius,Math.max(y,top-.015),Math.sin(a)*radius);
    if(i<rings)idx.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);
   }
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.computeVertexNormals();
   const skirt=new THREE.Mesh(geo,material.clone());skirt.material.side=THREE.DoubleSide;skirt.receiveShadow=true;group.add(skirt);
  }
  obstacle.min.set(meta.x-(meta.round?radius:w/2),0,meta.z-(meta.round?radius:d/2));obstacle.max.set(meta.x+(meta.round?radius:w/2),y+h,meta.z+(meta.round?radius:d/2));
  if(meta.round)bendLabel(label.mesh,radius);else label.mesh.position.set(0,.56,d/2+.012);
  // On very dense reliefs use a single accurate bounding-volume hit surface;
  // don't raycast nearly a million faces on each frame.
  const pick=new THREE.Mesh(meta.round?new THREE.CylinderGeometry(radius,radius,h,96):new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({visible:false}));pick.position.y=h/2;pivot.add(pick);
  engine.register(pick,{solid:false,interactive:true,hoverHint:meta.name+' · Informationen',onClick:show,interactionReach:4});
  for(const m of [base]){m.castShadow=m.receiveShadow=true;}
  gltf.scene.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.castShadow=false;}});
 }};
 return ex;
}

// The 50 m impactor belongs to the Barringer exhibit, not the Zürich scale.
// A compact stand preserves the crater relief, and its actual size is set
// from the scan-measured crater diameter after both GLBs have arrived.
export function makeBarringerImpactor(engine,root,barringer,openInfo){
 const meta={name:'Barringer-Impaktor',category:'Asteroid · Einschlagkörper',file:'./assets/models/meteorites/asteroid.glb',size:.15,rotateX:Math.PI/2,x:barringer.meta.x+3.77,z:barringer.meta.z+.40,fit:'horizontal',lifeSize:true,groundModel:true,preload:true,priority:3,credit:'kayra23 · CC BY-SA 4.0; schematische Form',info:'Dieses Modell veranschaulicht einen etwa 50 m grossen Eisenasteroiden. Es steht im Grössenverhältnis zum benachbarten Barringer-Krater, dessen heutiger Durchmesser ungefähr 1,2 km beträgt. Die genaue Form des damaligen Körpers ist nicht bekannt.'};
 const group=new THREE.Group();group.name='Barringer-Impaktor · neben dem Kraterrelief';group.position.set(meta.x,0,meta.z);root.add(group);
 const metal=mat(0x424b50,{metalness:.55,roughness:.52}),deck=mat(0x333c41,{roughness:.85});
 const base=new THREE.Mesh(new THREE.CylinderGeometry(.33,.37,.075,48),metal);base.position.y=.0375;group.add(base);
 const stem=new THREE.Mesh(new THREE.CylinderGeometry(.058,.09,.86,32),metal);stem.position.y=.48;group.add(stem);
 const top=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,.04,64),deck);top.position.y=.92;group.add(top);
 const pivot=new THREE.Group();pivot.position.y=.94;group.add(pivot);
 const label=panel(.70,.22,meta.name);label.refresh([meta.name,'ca. 50 m'],'#eeeae0','#20313a');label.mesh.position.set(0,1.04,.34);label.mesh.rotation.x=-.34;group.add(label.mesh);
 const ex={meta,group,pivot,started:false,loaded:false,status:{refresh(msg,error){if(error)label.refresh([meta.name,'Modell fehlt'],'#eeeae0','#56332b');}},update(){},dispose(){},setDiameter(size){
  if(!Number.isFinite(size)||size<=0)return;meta.size=size;
  if(!ex.modelHolder)return;const b=ex.modelBounds.getSize(V()),k=size/(Math.max(b.x,b.y,b.z)*ex.modelScale);
  ex.modelHolder.scale.multiplyScalar(k);ex.modelHolder.position.multiplyScalar(k);ex.modelScale*=k;
  if(ex.pick){ex.pick.geometry.dispose();ex.pick.geometry=new THREE.BoxGeometry(b.x*ex.modelScale,b.y*ex.modelScale,b.z*ex.modelScale);ex.pick.position.y=b.y*ex.modelScale/2;}
 },onModelLoaded(gltf){
  ex.setDiameter(meta.size);gltf.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  const b=ex.modelBounds.getSize(V()).multiplyScalar(ex.modelScale);ex.pick=new THREE.Mesh(new THREE.BoxGeometry(b.x,b.y,b.z),new THREE.MeshBasicMaterial({visible:false}));ex.pick.position.y=b.y/2;pivot.add(ex.pick);engine.register(ex.pick,{solid:false,interactive:true,hoverHint:meta.name+' · Informationen',onClick:show,interactionReach:4});
 }};
 const show=()=>openInfo(engine,meta,ex.loaded);engine.register(top,{solid:false,interactive:true,hoverHint:meta.name+' · Informationen',onClick:show,interactionReach:4});engine.register(label.mesh,{solid:false,interactive:true,hoverHint:meta.name+' · Informationen',onClick:show,interactionReach:4});
 engine.furniture.push(new THREE.Box3(V(meta.x-.37,0,meta.z-.37),V(meta.x+.37,1.12,meta.z+.37)));return ex;
}
