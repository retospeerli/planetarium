import {THREE,box} from './engine.js?v=5.25';
import {mat,panel,V} from './astro-room.js?v=1.68';
// Cylindrical, UV-mapped placard: the entire surface follows the relief edge.
function bendLabel(mesh,radius,w=2.08,h=.31,y=.56,offset=0){
 const r=radius+.009,n=64,p=[],uv=[],idx=[];
 for(let i=0;i<=n;i++){
  const u=i/n,a=(u-.5)*w/r+offset,x=r*Math.sin(a),z=r*Math.cos(a);
  p.push(x,-h/2,z,x,h/2,z);uv.push(u,0,u,1);
  if(i<n){const j=i*2;idx.push(j,j+2,j+1,j+1,j+2,j+3);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
 mesh.geometry.dispose();mesh.geometry=g;mesh.position.set(0,y,0);
}
// Terrain blocks stand directly on the floor. There is no display table, turntable or platform beneath.
export function makeTerrainRelief(engine,root,meta,openInfo){
 const group=new THREE.Group();group.name=meta.name+' · eigenständiger Geländekörper';group.position.set(meta.x,0,meta.z);root.add(group);
 const pivot=new THREE.Group();group.add(pivot);
 const isLinne=meta.name==='Linné-Krater'||meta.name==='Linné · Mond',isBarringer=meta.name==='Barringer-Krater';
 const material=mat(meta.name.includes('Barringer')?0x746655:isLinne?0x4b4a47:0x565858,{roughness:.96});
 let lunarPhoto=null,lunarPhotoReady=Promise.resolve();
 const base=meta.round?new THREE.Mesh(new THREE.CylinderGeometry(meta.size/2,meta.size/2,.85,128),material):box(meta.size,.85,meta.size,material,0,.425,0);base.position.y=.425;group.add(base);
 const label=panel(meta.round?2.08:1.65,meta.round?.31:.27,meta.name);const labelRows=meta.round?[meta.name,isLinne?'Mond · Einschlagkrater':'Erde · Arizona']: [meta.category,meta.name];label.refresh(meta.round?labelRows:[meta.name,'Relief wird geladen …'],'#eeeae0','#20313a');label.mesh.position.set(0,.56,meta.size/2+(meta.round?.045:.012));group.add(label.mesh);if(meta.round)bendLabel(label.mesh,meta.size/2);
 const light=new THREE.SpotLight(isLinne?0xfffdf9:isBarringer?0xfffcf6:0xfff6e7,isLinne?72:isBarringer?46:155,10,.75,.29,1.55);light.position.set(-1.35,5.2,2.9);light.target.position.set(0,.8,0);group.add(light,light.target);
 const obstacle=new THREE.Box3(V(meta.x-meta.size/2,0,meta.z-meta.size/2),V(meta.x+meta.size/2,1.15,meta.z+meta.size/2));engine.furniture.push(obstacle);
 const show=()=>openInfo(engine,meta,ex.loaded);
 engine.register(base,{solid:false,interactive:true,hoverHint:meta.name+' · Informationen',onClick:show,interactionReach:4});
 engine.register(label.mesh,{solid:false,interactive:true,hoverHint:meta.name+' · Informationen',onClick:show,interactionReach:4});
 const ex={meta:{...meta,fit:'horizontal',lifeSize:true,groundModel:true},group,pivot,label:label.mesh,started:false,loaded:false,status:{refresh(msg,error){if(error)label.refresh([meta.name,'Modell nicht verfügbar'],'#eee8db','#56332b');else label.refresh(labelRows,'#eeeae0','#20313a');}},update(){},get textureReady(){return lunarPhotoReady;},dispose(){lunarPhoto?.dispose();},onModelLoaded(gltf){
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
   lunarPhotoReady=new Promise(resolve=>{
    lunarPhoto=new THREE.TextureLoader().load('./assets/models/meteorites/linne-lroc191.webp',()=>resolve(),undefined,error=>{
     console.warn('Linné · Originalfoto nicht verfügbar',error);resolve();
    });
   });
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

// Exact orthographic silhouette of the original impactor, projected
// vertically on the actual scanned crater, irrespective of model height.
export function makeBarringerImpactor(engine,root,barringer,openInfo){
 const meta={name:'Barringer-Impaktor',category:'Asteroid · Einschlagkörper',file:'./assets/models/meteorites/asteroid.glb',size:.15,rotateX:Math.PI/2,x:barringer.meta.x,z:barringer.meta.z,fit:'horizontal',lifeSize:true,groundModel:true,preload:true,priority:3,credit:'kayra23 · CC BY-SA 4.0; schematische Form',info:'Vor rund 50’000 Jahren schlug ein Eisen-Nickel-Körper in Arizona ein. Der Durchmesser des Körpers wird auf einige Dutzend Meter geschätzt (in diesem Modell etwa 50 m). Warum nur geschätzt? Beim Einschlag zerbrach, schmolz und verdampfte ein grosser Teil des Meteoriten. Nur Bruchstücke blieben erhalten. Forschende berechnen seine ursprüngliche Grösse aus der Kraterform, der Einschlagsenergie und den gefundenen Eisenmeteoriten. Die genaue Form, Masse und Geschwindigkeit des Körpers sind nicht bekannt. Der senkrechte Schatten auf dem Krater zeigt die Modellgrösse des Impaktors.',facts:{material:'Eisen-Nickel-Meteorit (Canyon Diablo)',origin:'Asteroid aus dem Sonnensystem',size:'Je nach Studie etwa 30 m (USGS) bis 46–50 m (NASA); hier mit 50 m dargestellt',mass:'Nur über Annahmen zu Grösse, Dichte und Geschwindigkeit abschätzbar',event:'Einschlag vor rund 50’000 Jahren · Arizona, USA',source:'https://science.nasa.gov/resource/meteor-crater-arizona-usa/'}};
 const group=new THREE.Group();group.name='Barringer-Impaktor · direkt über dem Kraterrelief';group.position.set(0,0,0);barringer.group.add(group);group.visible=false;
 const pivot=new THREE.Group();pivot.position.y=1.48;group.add(pivot);
 const label=panel(.88,.15,meta.name);label.refresh(meta.name,'#eeeae0','#20313a');label.mesh.name='Barringer-Impaktor · Schild auf dem Gelände';group.add(label.mesh);label.mesh.visible=false;
 const target=new THREE.WebGLRenderTarget(1024,1024,{depthBuffer:false,stencilBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
 const proxyScene=new THREE.Scene();proxyScene.background=new THREE.Color(0);
 const silhouette=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false,side:THREE.DoubleSide,depthTest:false,depthWrite:false}),span=.62;
 const cam=new THREE.OrthographicCamera(-span/2,span/2,span/2,-span/2,.01,50);
 const uCenter={value:new THREE.Vector2(meta.x,meta.z)},uMap={value:target.texture},uReady={value:0};let relief=null,dirty=true,model=null;
 function update(){
  if(!dirty||!model||!relief||engine.renderer.getRenderTarget())return;
  proxyScene.clear();model.updateWorldMatrix(true,true);model.traverseVisible(o=>{if(!o.isMesh)return;const p=new THREE.Mesh(o.geometry,silhouette);p.matrixAutoUpdate=false;p.matrix.copy(o.matrixWorld);p.frustumCulled=false;proxyScene.add(p);});
  cam.position.set(uCenter.value.x,25,uCenter.value.y);cam.up.set(0,0,-1);cam.lookAt(uCenter.value.x,0,uCenter.value.y);cam.updateMatrixWorld(true);
  const r=engine.renderer,old=r.getRenderTarget();try{r.setRenderTarget(target);r.clear();r.render(proxyScene,cam);uReady.value=1;dirty=false;}finally{r.setRenderTarget(old);}
 }
 // Place the plaque on the front outer plateau of the actual scan. The
 // proxy raycasts keep the real GLB's intentionally disabled raycast intact.
 function placeLabel(radius,top){
  group.updateWorldMatrix(true,true);relief.updateWorldMatrix(true,true);
  const proxies=[],offset=group.getWorldPosition(V());
  relief.traverse(o=>{if(!o.isMesh)return;const proxy=new THREE.Mesh(o.geometry,o.material);
   proxy.matrixAutoUpdate=false;proxy.matrix.copy(o.matrixWorld);proxy.updateMatrixWorld(true);proxies.push(proxy);
  });
  const ray=new THREE.Raycaster(),down=V(0,-1,0),w=Math.min(.88,radius*.58),h=w*.17;
  function surface(x,z){
   ray.set(V(offset.x+x,offset.y+top+2,offset.z+z),down);
   const hit=ray.intersectObjects(proxies,false)[0];return hit?hit.point.y-offset.y:top;
  }
  const geo=new THREE.PlaneGeometry(w,h,8,4),a=geo.attributes.position;
  const z0=radius*.77;
  for(let i=0;i<a.count;i++){
   const x=a.getX(i),z=z0-a.getY(i);
   a.setXYZ(i,x,surface(x,z)+.012,z);
  }
  a.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();
  label.mesh.geometry.dispose();label.mesh.geometry=geo;label.mesh.position.set(0,0,0);
  label.mesh.rotation.set(0,0,0);label.mesh.visible=true;
 }
 function install(mesh){
  if(!mesh.isMesh)return;
  for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
   if(!m||m.userData.barringerFootprint211)continue;
   m.userData.barringerFootprint211=true;const prior=m.onBeforeCompile,cache=m.customProgramCacheKey();
   m.onBeforeCompile=function(s,r){prior.call(this,s,r);
    s.uniforms.barringerFootprint=uMap;s.uniforms.barringerFootprintCenter=uCenter;s.uniforms.barringerFootprintReady=uReady;
    s.vertexShader='varying vec2 vBarringerFootprint;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvBarringerFootprint=(modelMatrix*vec4(transformed,1.)).xz;');
    s.fragmentShader='varying vec2 vBarringerFootprint;uniform sampler2D barringerFootprint;uniform vec2 barringerFootprintCenter;uniform float barringerFootprintReady;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     vec2 fp=(vBarringerFootprint-barringerFootprintCenter)/.62;
     vec2 buv=vec2(fp.x+.5,.5-fp.y);
     if(barringerFootprintReady>.5 && all(greaterThanEqual(buv,vec2(0.))) && all(lessThanEqual(buv,vec2(1.)))) outgoingLight*=mix(1.,.25,texture2D(barringerFootprint,buv).r);
     #include <opaque_fragment>`);
   };m.customProgramCacheKey=()=>cache+'-barringer-footprint211';m.needsUpdate=true;
  }
 }
 const ex={meta,group,pivot,started:false,loaded:false,status:{refresh(msg,error){if(error)label.refresh(meta.name,'#eeeae0','#56332b');}},update,dispose(){proxyScene.clear();target.dispose();silhouette.dispose();label.mesh.geometry.dispose();label.mesh.material.map.dispose();label.mesh.material.dispose();},setDiameter(size){
  if(!Number.isFinite(size)||size<=0)return;meta.size=size;
  if(!ex.modelHolder)return;const b=ex.modelBounds.getSize(V()),k=size/(Math.max(b.x,b.y,b.z)*ex.modelScale);
  ex.modelHolder.scale.multiplyScalar(k);ex.modelHolder.position.multiplyScalar(k);ex.modelScale*=k;dirty=true;
  if(ex.pick){ex.pick.geometry.dispose();ex.pick.geometry=new THREE.BoxGeometry(Math.max(.22,b.x*ex.modelScale),Math.max(.22,b.y*ex.modelScale),Math.max(.22,b.z*ex.modelScale));ex.pick.position.y=b.y*ex.modelScale/2;}
 },attachRelief(gltf){
  relief=gltf.scene;const b=barringer.modelBounds.getSize(V()).multiplyScalar(barringer.modelScale);
  const radius=.495*Math.min(b.x,b.z);placeLabel(radius,barringer.pivot.position.y+b.y);
  // Hover immediately above the relief crest. Its XZ centre is the same
  // as the crater's centred surveyed model, not the adjacent laboratory floor.
  pivot.position.y=barringer.pivot.position.y+b.y+.47;group.visible=true;
  const c=pivot.getWorldPosition(V());uCenter.value.set(c.x,c.z);
  relief.traverse(install);dirty=true;
 },onModelLoaded(gltf){
  model=gltf.scene;ex.setDiameter(meta.size);model.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});
  const b=ex.modelBounds.getSize(V()).multiplyScalar(ex.modelScale);ex.pick=new THREE.Mesh(new THREE.BoxGeometry(Math.max(.22,b.x),Math.max(.22,b.y),Math.max(.22,b.z)),new THREE.MeshBasicMaterial({visible:false}));ex.pick.position.y=b.y/2;pivot.add(ex.pick);engine.register(ex.pick,{solid:false,interactive:true,hoverHint:meta.name+' · Informationen',onClick:show,interactionReach:4});dirty=true;
 }};
 const show=()=>openInfo(engine,meta,ex.loaded);engine.register(label.mesh,{solid:false,interactive:true,hoverHint:meta.name+' · Informationen',onClick:show,interactionReach:4});return ex;
}
