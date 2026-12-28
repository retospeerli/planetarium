import {THREE} from './engine.js?v=5.25';
const sm=(a,b,x)=>THREE.MathUtils.smoothstep(x,a,b);
const hash=(i,seed)=>{let a=(i+1)^seed;a=Math.imul(a^(a>>>16),0x45d9f3b);a=Math.imul(a^(a>>>16),0x45d9f3b);return ((a^(a>>>16))>>>0)/4294967296;};
// A spatially selective stellar population palette, applied to the actual
// original model stars. Positions, star count, original brightness structure,
// and spiral arms are preserved. No replacement image or uniform colour wash.
export function colourOriginalStars(points,holder,extent,densityCenter=null){
 const geo=points.geometry,a=geo.attributes.position,old=geo.attributes.color;
 holder.updateWorldMatrix(true,true);points.updateWorldMatrix(true,false);
 const m=new THREE.Matrix4().multiplyMatrices(holder.matrixWorld.clone().invert(),points.matrixWorld);
 const center=densityCenter??extent.getCenter(new THREE.Vector3()),size=extent.getSize(new THREE.Vector3());
 const axes=['x','y','z'].sort((x,y)=>size[y]-size[x]),[u,v,n]=axes;
 const span=Math.max(size[u],size[v]),vec=new THREE.Vector3(),colours=new Float32Array(a.count*3),sizes=new Float32Array(a.count);
 for(let i=0;i<a.count;i++){
  vec.fromBufferAttribute(a,i).applyMatrix4(m).sub(center);
  const x=vec[u]/Math.max(span,.001),y=vec[v]/Math.max(span,.001),z=vec[n]/Math.max(span,.001);
  const r=Math.hypot(x,y),az=Math.atan2(y,x);
  const core=1-sm(.065,.25,r),arm=Math.sin(az*2.0-Math.log(Math.max(.035,r))*3.1);
  // Coherent violet/pink star-forming knot selection along spiral structures.
  const knot=.5+.5*Math.sin(az*7+8*r+Math.sin(x*39+y*23)*1.15);
  const h=hash(i,18429),j=hash(i,5412),k=hash(i,93111);
  const original=old?[old.getX(i),old.getY(i),old.getZ(i)]:[.82,.82,.82];
  const luminance=Math.max(.13,Math.max(...original));
  let tint=[1,.94,.84],mix=0;
  if(h<core*.74){
   tint=j<.22?[1,.25,.035]:j<.62?[1,.53,.13]:[1,.82,.48];mix=.96;
  }else if(h<.84){
   if(knot>.59&&j<.78&&r>.10)tint=j<.42?[1,.065,.33]:[.39,.075,1];
   else if(j<.52)tint=[.075,.29,1];
   else if(j<.77)tint=[.44,.12,1];
   else if(j<.93)tint=[.10,.68,1];
   else tint=[1,.56,.18];
   mix=(.92+.075*Math.abs(arm))*(1-.07*core);
  }
  else if(j<.50){tint=[1,.87,.74];mix=.35;}
  const intensity=luminance*(.42+.42*Math.sqrt(k));
  for(let c=0;c<3;c++)colours[i*3+c]=THREE.MathUtils.clamp((1-mix)*original[c]*.72+mix*tint[c]*intensity,0,1);
  sizes[i]=.50+Math.pow(hash(i,72217),1.8)*1.05;
  // A small minority of brighter stars, without oversized nearby discs.
  if(h>.975)sizes[i]*=1.2;
 }
 geo.setAttribute('color',new THREE.BufferAttribute(colours,3));
 geo.setAttribute('aStarSize',new THREE.BufferAttribute(sizes,1));
}
export function setGalaxyAppearance(ex,scale=1,fade=1){
 if(!ex?.loaded)return;
 if(ex.pivot.scale.x!==scale)ex.pivot.scale.setScalar(scale);
 for(const p of ex.galaxyVisuals||[]){
  p.material.size=p.size*scale;p.material.opacity=p.opacity*fade;
 }
 ex.dust?.setAppearance?.(scale,fade);
 ex.pivot.visible=fade>.0001;
}
