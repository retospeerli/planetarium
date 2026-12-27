// Local, diffuse regolith bounce for the Apollo lunar module. No sky light,
// extra shadow passes, scene-wide ambient or changes to the supplied GLB.
import * as THREE from 'three';

export function createLemGroundMap(sunDirection, sunIntensity=7){
 const width=256,height=128,data=new Uint16Array(width*height*4);
 const sun=sunDirection.clone().normalize();
 // Art-directed radiance based on incident sunlight and ~12% regolith
 // reflectance; the scale compensates for the display's tone mapping.
 const radiance=Math.max(0,sun.y)*Math.max(0,sunIntensity)*.12/Math.PI*3.1;
 const smooth=(a,b,x)=>{const t=THREE.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
 for(let y=0;y<height;y++){
  const lat=((y+.5)/height-.5)*Math.PI,dy=Math.sin(lat),horizontal=Math.cos(lat);
  // The lower hemisphere represents illuminated lunar ground; the darker
  // nadir approximates the lander's own shadow. The upper hemisphere is black.
  const lower=smooth(0,.08,-dy)*(1-.74*smooth(.45,1,-dy));
  for(let x=0;x<width;x++){
   const phi=((x+.5)/width-.5)*2*Math.PI;
   const sunward=Math.cos(phi)*horizontal*sun.x+Math.sin(phi)*horizontal*sun.z;
   const v=radiance*lower*(1+.16*sunward);
   const i=(y*width+x)*4;
   data[i]=THREE.DataUtils.toHalfFloat(v*1.02);
   data[i+1]=THREE.DataUtils.toHalfFloat(v);
   data[i+2]=THREE.DataUtils.toHalfFloat(v*.96);
   data[i+3]=THREE.DataUtils.toHalfFloat(1);
  }
 }
 const map=new THREE.DataTexture(data,width,height,THREE.RGBAFormat,THREE.HalfFloatType);
 map.name='LEM · Reflektiertes Regolithlicht';
 map.mapping=THREE.EquirectangularReflectionMapping;
 map.colorSpace=THREE.LinearSRGBColorSpace;
 map.minFilter=map.magFilter=THREE.LinearFilter;
 map.wrapS=THREE.RepeatWrapping;
 map.generateMipmaps=false;
 map.needsUpdate=true;
 return map;
}

export function createLemGroundReflection(){
 let map=null,disposed=false;
 const originals=new Map();
 const restore=()=>{
  for(const [mat,old] of originals){
   if(mat.envMap===map){mat.envMap=old.envMap;mat.envMapIntensity=old.intensity;mat.needsUpdate=true;}
  }
  originals.clear();
  map?.dispose();map=null;
 };
 return {
  attach(root,{sunDirection,sunIntensity}){
   if(disposed||!root)return;
   restore();
   const materials=new Set();
   root.traverse(o=>{
    if(!o.isMesh)return;
    for(const mat of (Array.isArray(o.material)?o.material:[o.material]))
     if(mat?.isMeshStandardMaterial)materials.add(mat);
   });
   if(!materials.size)return;
   map=createLemGroundMap(sunDirection,sunIntensity);
   for(const mat of materials){
    originals.set(mat,{envMap:mat.envMap,intensity:mat.envMapIntensity});
    mat.envMap=map;mat.envMapIntensity=1;mat.needsUpdate=true;
   }
  },
  dispose(){disposed=true;restore();}
 };
}
