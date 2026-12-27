// Level-4-only renderer scheduling. Does not modify collision or simulation time.
export const MOON_LOD={near:14,nearExit:18,medium:27,mediumExit:33,mediumSegments:96,shadowPeriod:1/12};
export function sectorDistance(t,sector,x,z){
 return Math.hypot(Math.max(t.x-x,0,x-t.x-sector),Math.max(t.z-z,0,z-t.z-sector));
}
export function lunarSectorSegments(distance,current,coarse=32,detail=192){
 if(distance<=MOON_LOD.near||(current===detail&&distance<MOON_LOD.nearExit))return detail;
 const medium=Math.max(coarse,Math.min(MOON_LOD.mediumSegments,detail));
 if(distance<=MOON_LOD.medium||(current===medium&&distance<MOON_LOD.mediumExit))return medium;
 return coarse;
}
// A rotated tread/rim lies wholly inside this rectangle. Include two texels
// for rounding and bilinear filtering, including at adjacent field edges.
export function stampRectangle(x,z,width,length,ox,oz,size,res){
 const reach=.775*Math.hypot(width,length),toPix=v=>v/size*res;
 const x0=Math.max(0,Math.min(res,Math.floor(toPix(x-reach-ox))-2)),z0=Math.max(0,Math.min(res,Math.floor(toPix(z-reach-oz))-2));
 const x1=Math.max(0,Math.min(res,Math.ceil(toPix(x+reach-ox))+2)),z1=Math.max(0,Math.min(res,Math.ceil(toPix(z+reach-oz))+2));
 return {x:x0,y:z0,w:Math.max(0,x1-x0),h:Math.max(0,z1-z0)};
}
// The sun and camera are independent: moving the player cannot invalidate the
// full landscape's fixed shadow projection. Only changed visible casters,
// soil heightfields, new GLBs and geometry/visibility changes can do so.
export function createLunarShadowCache(sun,scene){
 const shadow=sun.shadow,priorAuto=shadow.autoUpdate;shadow.autoUpdate=false;shadow.needsUpdate=true;
 let clock=MOON_LOD.shadowPeriod,revision=-1,disposed=false,refreshes=0,previous=new Map();
 function scan(){
  let changed=false;const next=new Map();
  // Renderer updates world matrices every frame. Snapshot of the last frame is
  // sufficient; changes to moving objects appear in the next 12 Hz scan.
  scene.traverseVisible(o=>{
   if(!o.castShadow||(!o.isMesh&&!o.isLine&&!o.isPoints))return;
   const old=previous.get(o),m=o.matrixWorld.elements,g=o.geometry,p=g?.attributes?.position;
   if(!old||old.g!==g||old.v!==(p?.version??0)||old.i!==(o.instanceMatrix?.version??0)||old.m.some((v,i)=>Math.abs(v-m[i])>1e-5)||(o.isSkinnedMesh&&(o.userData.lunarShadowPose===undefined||o.userData.lunarShadowPose!==old.pose))||o.morphTargetInfluences?.some((v,i)=>v!==old.morph?.[i])){
    changed=true;next.set(o,{g,v:p?.version??0,i:o.instanceMatrix?.version??0,m:Array.from(m),morph:o.morphTargetInfluences?.slice(),pose:o.userData.lunarShadowPose});
   }else next.set(o,old);
  });
  if(next.size!==previous.size)changed=true;previous=next;return changed;
 }
 return {update(dt,newRevision){
  if(disposed)return false;clock+=Math.max(0,dt);
  if(clock<MOON_LOD.shadowPeriod)return false;
  clock%=MOON_LOD.shadowPeriod;
  const changed=scan(),dirty=newRevision!==revision;
  revision=newRevision;
  if(changed||dirty||!shadow.map){shadow.needsUpdate=true;refreshes++;return true;}
  return false;
 },get refreshes(){return refreshes;},dispose(){disposed=true;previous.clear();shadow.autoUpdate=priorAuto;shadow.needsUpdate=true;}};
}
