// Soft reflected daylight for metal surfaces, independent from the actual
// directional Sun (which still goes out in Earth's shadow). Two reusable HDR
// maps: Earth-facing orbital reflection and modest inspection light in deep space.
import {THREE} from './engine.js?v=5.25';
function reflectionMap(earth){
 const w=256,h=128,px=new Uint16Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const lat=(y+.5)/h*Math.PI,lon=(x+.5)/w*Math.PI*2;
  const dy=-Math.cos(lat),dx=Math.sin(lat)*Math.cos(lon),dz=Math.sin(lat)*Math.sin(lon);
  const lower=earth?THREE.MathUtils.smoothstep(-dy,.30,.46):0;
  // Broad white highlights represent diffuse reflected solar/inspection light.
  // A small bright lobe gives recognisable metallic highlights without a studio HDRI.
  const broad=Math.pow(Math.max(0,.48*dx+.32*dy+.817*dz),7)*1.22
     +Math.pow(Math.max(0,-.83*dx+.30*dy-.47*dz),10)*.92;
  const sharp=Math.pow(Math.max(0,.48*dx+.32*dy+.817*dz),135)*5.5;
  const k=.075+broad+sharp,i=(y*w+x)*4;
  px[i]=THREE.DataUtils.toHalfFloat(k+lower*.55);px[i+1]=THREE.DataUtils.toHalfFloat(k+lower*.76);px[i+2]=THREE.DataUtils.toHalfFloat(k+lower*1.00);px[i+3]=THREE.DataUtils.toHalfFloat(1);
 }
 const t=new THREE.DataTexture(px,w,h,THREE.RGBAFormat,THREE.HalfFloatType);
 t.colorSpace=THREE.LinearSRGBColorSpace;t.mapping=THREE.EquirectangularReflectionMapping;
 t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;
}
export function createOrbitLighting(renderer,scene,root){
 // Three.js caches the PMREM for each equirectangular source on first use.
 const maps=[reflectionMap(true),reflectionMap(false)];
 const fill=new THREE.DirectionalLight(0xfffbf3,1.15),rim=new THREE.DirectionalLight(0xbfd9ff,.45);
 root.add(fill,fill.target,rim,rim.target);
 let current=null;
 function update(site,camera,target){
  const deep=site.deepSpace||site.solar,env=maps[deep?1:0];
  if(current!==env){scene.environment=env;scene.environmentIntensity=1.02;current=env;}
  fill.position.copy(camera.position).add(new THREE.Vector3(2,3,1).applyQuaternion(camera.quaternion));fill.target.position.copy(target);
  rim.position.copy(camera.position).add(new THREE.Vector3(-7,4,-2).applyQuaternion(camera.quaternion));rim.target.position.copy(target);
 }
 const corrected=[],materialsByMap=[new Set(),new Set()];let alive=true;
 function upgrade(ex){
  const all=new Set();ex.modelHolder.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])if(m?.isMeshStandardMaterial)all.add(m);});
  for(const m of all){
   m.envMapIntensity=1.25;
   // Perfect mirror materials in GLBs sample black space over most of their
   // surface. Keep reflectivity but admit their physically rough microfacets.
   if(m.metalness>.55)m.roughness=Math.max(.22,m.roughness);
   if(ex.spec.name==='Hubble'){
    m.envMapIntensity=1.55;m.metalness=Math.max(.68,m.metalness);
    const n=Number(m.name.match(/^material_(\d+)$/)?.[1]);
    if(Number.isInteger(n)&&m.map){
     const i=n<13||n===24?0:1;
     materialsByMap[i].add(m);
     if(corrected[i]?.image)adopt(m,corrected[i]);
    }
   }
   if(ex.spec.name==='James Webb'&&/gold|reflector|silver|foil/i.test(m.name)){
    // Preserve the source gold, silver and purple tints.
    m.envMapIntensity=1.55;m.roughness=Math.max(m.roughness,.23);
   }
  }
  if(ex.spec.name==='Hubble'&&!corrected.length){
   for(let i=0;i<2;i++){
    corrected[i]=new THREE.TextureLoader().load('./assets/models/orbit/materials/hubble-metal-'+i+'.webp',t=>{
     if(!alive){t.dispose();return;}
     t.colorSpace=THREE.SRGBColorSpace;t.flipY=false;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
     for(const m of materialsByMap[i])adopt(m,t);
     t.needsUpdate=true;
    },undefined,e=>console.error('Hubble Metalltextur',e));
   }
  }
 }
 // GLTF's maps have an upper-left origin, unlike default Three.js textures.
 // These source atlases use the same untransformed UVs as their originals.
 const replaced=new Set();
 function adopt(material,texture){if(material.map!==texture){if(material.map)replaced.add(material.map);material.map=texture;material.needsUpdate=true;}}
 return {update,upgrade,dispose(){alive=false;maps.forEach(t=>t.dispose());corrected.forEach(t=>t?.dispose());replaced.forEach(t=>t.dispose());}};
}
