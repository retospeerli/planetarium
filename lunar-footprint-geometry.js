// The player track is independent of frame rate, camera rotation and audio.
// All distances are metres. One left or right impression per real footfall.
export const FOOT_LENGTH=.35,FOOT_WIDTH=.185,FOOT_STEP=.64,FOOT_LATERAL=.112;
const TAU=2*Math.PI;
export function createFootstepTracker(emit){
 let last=null,remaining=.20,side=-1,heading={x:0,z:-1};
 const reset=()=>{remaining=.20;last=null;};
 function stamp(x,z,dx,dz,s){
  // Slight toe-out and mirrored soles. The sides are relative to the astronaut’s facing direction.
  const angle=s*.085,c=Math.cos(angle),sn=Math.sin(angle);
  emit({x:x-dz*FOOT_LATERAL*s,z:z+dx*FOOT_LATERAL*s,dx:dx*c-dz*sn,dz:dx*sn+dz*c,side:s});
 }
 return {reset,advance(from,to,{fromContact,toContact,landing=false,fallbackHeading=null}){
  const dx=to.x-from.x,dz=to.z-from.z,d=Math.hypot(dx,dz);
  if(!Number.isFinite(d)||d>.45){reset();return;}
  if(last&&Math.hypot(from.x-last.x,from.z-last.z)>.25)reset();
  last={x:to.x,z:to.z};
  const f=fallbackHeading&&Math.hypot(fallbackHeading.x,fallbackHeading.z);
  if(f>1e-6)heading={x:fallbackHeading.x/f,z:fallbackHeading.z/f};
  else if(d>1e-5)heading={x:dx/d,z:dz/d};
  if(!toContact){remaining=.20;return;}
  if(!fromContact){
   remaining=.20;
   if(landing){stamp(to.x,to.z,heading.x,heading.z,-1);stamp(to.x,to.z,heading.x,heading.z,1);side=-1;remaining=FOOT_STEP;}
   return;
  }
  if(d<1e-6)return;
  let along=remaining;
  while(along<=d+1e-9){
   const f=Math.min(1,along/d);
   stamp(from.x+dx*f,from.z+dz*f,heading.x,heading.z,side);side=-side;along+=FOOT_STEP;
  }
  remaining=along-d;
 }};
}

// Clip actual terrain triangles to the rotated sole rectangle. Interpolating
// all vertex heights on the rendered triangles (not the analytical heightmap)
// keeps the decal flush even on sloping or relatively coarse polar geometry.
function clip(poly,axis,limit,sign){
 if(!poly.length)return poly;
 const result=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],da=sign*(a[axis]-limit),db=sign*(b[axis]-limit);
  if(da>=0)result.push(a);
  if((da>=0)!==(db>=0)){
   const f=da/(da-db);result.push(a.map((v,j)=>v+(b[j]-v)*f));
  }
 }
 return result;
}
export function projectFootprint({positions,normals,radii,segments},foot){
 const {x,z,dx,dz,side}=foot,rad=Math.hypot(x,z),angle=Math.atan2(z,x);
 const extent=Math.hypot(FOOT_LENGTH,FOOT_WIDTH)/2+.02;
 const first=Math.max(0,radii.findIndex(r=>r>=rad-extent)-1);
 const last0=radii.findIndex(r=>r>rad+extent),last=last0<0?radii.length-1:last0;
 const per=TAU/segments,span=rad<=extent?Math.PI:Math.asin(Math.min(1,extent/rad))+per;
 const begin=Math.floor((angle-span)/per),end=Math.min(begin+segments-1,Math.ceil((angle+span)/per));
 const output=[];
 function vertex(id){
  const i=id*3,X=positions[i],Y=positions[i+1],Z=positions[i+2],rx=X-x,rz=Z-z;
  // UV y=1 is the toe. Mirror the left/right tread asymmetry around u=.5.
  return [.5+(-dz*rx+dx*rz)/FOOT_WIDTH*side,.5+(dx*rx+dz*rz)/FOOT_LENGTH,X,Y,Z,normals[i],normals[i+1],normals[i+2]];
 }
 function triangle(a,b,c){
  let p=[vertex(a),vertex(b),vertex(c)];
  for(const [axis,limit,sign] of [[0,0,1],[0,1,-1],[1,0,1],[1,1,-1]])p=clip(p,axis,limit,sign);
  for(let j=1;j<p.length-1;j++){
   const q=[p[0],p[j],p[j+1]];
   const area=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[2][0]-q[0][0])*(q[1][1]-q[0][1]);if(Math.abs(area)<1e-12)continue;
   for(const v of q)output.push(v);
  }
 }
 for(let i=first;i<Math.min(last,radii.length-1);i++)for(let k=begin;k<=end;k++){
  const j=(k%segments+segments)%segments,a=i*(segments+1)+j,b=a+segments+1;
  triangle(a,a+1,b);triangle(b,a+1,b+1);
 }
 if(rad<extent+radii[0]){
  const center=radii.length*(segments+1);
  for(let k=begin;k<=end;k++){const j=(k%segments+segments)%segments;triangle(center,j+1,j);}
 }
 return output;
}
