import {THREE} from './engine.js?v=5.25';
import {smooth,clamp} from './impact-physics.js?v=1.88';
// The original uploaded origalde Barringer model has a 101×101 surveyed
// terrain surface (material "color"), plus a building, vehicle and cutaway.
// Use the top mesh, including its original UVs and image. No extra downloads.
export function makeBarringerScan(field,gltf,height){
 let source=null;gltf.scene.traverse(o=>{if(o.isMesh&&o.material?.name==='color')source=o;});
 if(!source)return null;
 const geom=source.geometry.clone(),a=geom.attributes.position,grid=new Float32Array(101*101).fill(NaN),span=15.84158,step=span/100;
 // Rim is ~5 source units from centre; match the 2.20 m diorama crater.
 const k=.44,datum=1.25,centre=-.07921;
 for(let i=0;i<a.count;i++){
  const x=a.getX(i),y=a.getY(i),z=a.getZ(i),ix=Math.round((x+8)/step),iz=Math.round((y+8)/step);
  if(ix>=0&&iz>=0&&ix<=100&&iz<=100)grid[iz*101+ix]=(z-datum)*k;
  a.setXYZ(i,(x-centre)*k,(z-datum)*k,-(y-centre)*k);
 }
 if(grid.some(v=>!Number.isFinite(v))){geom.dispose();return null;}
 geom.computeVertexNormals();geom.computeBoundingBox();geom.computeBoundingSphere();
 const weight=(x,z)=>1-smooth(2.80,3.40,Math.max(Math.abs(x),Math.abs(z)));
 function sampled(x,z){
  const u=clamp((x/k+centre+8)/step,0,100),v=clamp((-z/k+centre+8)/step,0,100),i=Math.min(99,Math.floor(u)),j=Math.min(99,Math.floor(v)),s=u-i,t=v-j;
  const b=j*101+i;return (grid[b]*(1-s)+grid[b+1]*s)*(1-t)+(grid[b+101]*(1-s)+grid[b+102]*s)*t;
 }
 const mat=source.material.clone();mat.color.setScalar(.62);mat.roughness=.96;mat.metalness=0;mat.envMapIntensity=.12;mat.emissive?.set(0);mat.emissiveIntensity=0;mat.transparent=true;mat.depthWrite=false;mat.opacity=0;mat.polygonOffset=true;mat.polygonOffsetFactor=-2;mat.polygonOffsetUnits=-3;
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 scanXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nscanXZ=position.xz;');
  shader.fragmentShader='varying vec2 scanXZ;\n'+shader.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a *= 1.-smoothstep(2.80,3.40,max(abs(scanXZ.x),abs(scanXZ.y)));\n#include <opaque_fragment>');
 };mat.customProgramCacheKey=()=> 'barringer-scan195';
 const mesh=new THREE.Mesh(geom,mat);mesh.name='Barringer · originales GLB-Gelände';mesh.visible=false;mesh.receiveShadow=true;mesh.raycast=()=>{};mesh.renderOrder=3;field.add(mesh);
 let lastAge=-1;
 function update(age){if(age===lastAge)return;lastAge=age;const alpha=smooth(.57,1,age);mesh.visible=alpha>.001;mat.opacity=alpha;if(!mesh.visible)return;
  for(let i=0;i<a.count;i++){const x=a.getX(i),z=a.getZ(i);a.setY(i,height(x,z)+.004);}
  a.needsUpdate=true;geom.computeVertexNormals();
 }
 return {mesh,weight,sampled,update,dispose(){mesh.removeFromParent();geom.dispose();mat.dispose();}};
}
