import {THREE} from './engine.js?v=5.25';
import {SOLAR_HILL,RADIO_SITE,ROVER_LAYOUT,ROCKS,DOMES,LAUNCH,LANDER,SOJOURNER_RETURN} from './mars-layout.js?v=1.67';

// Decorative gravel placement only; this is NOT a movement restriction.
export const STONE_SCATTER_MAX_HEIGHT=SOLAR_HILL.height+.35;
export const MAX_SLOPE=Math.tan(45*Math.PI/180);
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*t;
const junction=[0,5];
const goals=[...ROVER_LAYOUT,...ROCKS,...DOMES.map(d=>({x:d.x,z:d.z-d.r-4.8})),{x:LAUNCH.gateX,z:LAUNCH.gateZ+3},LANDER,SOJOURNER_RETURN,{x:-36,z:-19}];
const roads=goals.map(q=>[junction[0],junction[1],q.x,q.z]);
roads.push([-36,-19,-36,9]);
function lineDistance(x,z,[ax,az,bx,bz]){
 const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
 return Math.hypot(x-ax-t*dx,z-az-t*dz);
}
export function marsRoadDistance(x,z){let d=Infinity;for(const road of roads)d=Math.min(d,lineDistance(x,z,road));return d;}
function habitatDistance(x,z){return Math.hypot(Math.max(-19-x,0,x-19),Math.max(5-z,0,z-36));}
// Deterministic gradient noise, evaluated only when baking the heightfield.
const fade=t=>t*t*t*(t*(t*6-15)+10);
function grad(ix,iz,x,z){
 let h=Math.imul(ix,374761393)+Math.imul(iz,668265263);h=Math.imul(h^(h>>>13),1274126177);h=(h^(h>>>16))&7;
 const u=x-ix,v=z-iz;
 switch(h){case 0:return u;case 1:return v;case 2:return -u;case 3:return -v;case 4:return (u+v)*.7071;case 5:return (u-v)*.7071;case 6:return (-u+v)*.7071;default:return (-u-v)*.7071;}
}
function perlin(x,z){
 const ix=Math.floor(x),iz=Math.floor(z),u=fade(x-ix),v=fade(z-iz);
 return lerp(lerp(grad(ix,iz,x,z),grad(ix+1,iz,x,z),u),lerp(grad(ix,iz+1,x,z),grad(ix+1,iz+1,x,z),u),v);
}
function smooth5(a,b,x){return fade(Math.max(0,Math.min(1,(x-a)/(b-a))));}
function softService(x,z){
 // Preserve the actual 5.2 m foundations of the solar stations and radio dish.
 // Rounded large shoulders replace the very narrow 3 m cliff wall.
 const a=1-smooth5(17,34,Math.hypot(x-SOLAR_HILL.x,z-SOLAR_HILL.z));
 const b=1-smooth5(20,37,Math.hypot(x-RADIO_SITE.x,z-RADIO_SITE.z));
 const crown=(a+b-a*b)*(1-smooth5(-25,-19,x));
 // 35 m approach with 3 m rounded transitions: peak slope 5.2/32 = 9.23°.
 const d=Math.max(0,Math.min(35,z+26));
 const ramp=d<3?d*d/6/32:d>32?1-(35-d)**2/6/32:(d-1.5)/32;
 const mask=(1-smooth5(3.2,7,Math.abs(x+36)))*smooth5(-30,-26,z)*(1-smooth5(10,15,z));
 return SOLAR_HILL.height*lerp(crown,ramp,mask);
}
// Local dune fields, not a repeating striped heightfield. The derivative
// of smoothstep peaks at 1.5, so the upwind/lee run lengths are derived
// directly from the requested 12° and 28° maximum profile grades.
const duneSites=[
 [-12,-61,.90,12,.40], [16,-34,.77,10,.72], [46,49,1.08,13,.15],
 [-65,-66,1.15,14,.48], [28,64,.83,13,.68], [75,-8,.92,10,.29],
 [-73,20,.80,11,.66], [12,-83,.72,10,.40], [61,-69,.95,12,.30]
];
function windDune(x,z,cx,cz,h,span,yaw){
 const dx=x-cx,dz=z-cz,cs=Math.cos(yaw),sn=Math.sin(yaw),v=-sn*dx+cs*dz;
 if(Math.abs(v)>span)return 0;
 const u=cs*dx+sn*dz+.65*Math.sin(v*.19),luv=1.5*h/Math.tan(12*Math.PI/180),lee=1.5*h/Math.tan(28*Math.PI/180);
 const profile=u<=0?smooth(-luv,0,u):1-smooth(0,lee,u);
 return h*profile*(1-smooth(span*.28,span,Math.abs(v)));
}
export function createMarsHeightProfile(siteMask,sites=[],wideSiteMask=siteMask,apron=()=>0){
 return (base,x,z)=>{
  const hd=habitatDistance(x,z),road=marsRoadDistance(x,z),service=softService(x,z);
  const coast=smooth5(0,5,hd)*wideSiteMask(x,z);
  const roadMask=.64+.36*smooth5(1,5,road);
  const hills=.60*perlin(x*.043,z*.037)+.28*perlin(x*.089+19,z*.068-7)
    +.18*Math.sin(x*.108+z*.078+.36*Math.sin(z*.068));
  let dunes=0;for(const q of duneSites)dunes=Math.max(dunes,windDune(x,z,...q));
  const serviceMask=(1-smooth5(.02,.38,service))*smooth5(3,8,lineDistance(x,z,[-36,-26,-36,9]));
  return service+(hills+dunes)*coast*roadMask*serviceMask+apron(x,z);
 };
}
// One continuous indexed plane, no overlapping ground patches. At the edge
// welded perimeter strips continue the original horizon to radius 240 m.
export function createMarsTerrainGrid(height){
 const N=320,half=128,step=2*half/N,stride=N+1;
 const plane=new THREE.PlaneGeometry(2*half,2*half,N,N).rotateX(-Math.PI/2);
 const p=[],uv=[],colors=[],indices=Array.from(plane.index.array);
 // Only the diffuse vertex tint changes. The regular sand texture, normal
 // and roughness maps are retained byte for byte. Three.js colors are linear.
 const previousSand=new THREE.Color(0x9c7e68);
 const desiredSand=new THREE.Color(0xc4ae98);
 const sandTint=new THREE.Color().setRGB(desiredSand.r/previousSand.r,desiredSand.g/previousSand.g,desiredSand.b/previousSand.b);
 function vertex(x,z){
  const i=p.length/3,h=height(x,z);p.push(x,h,z);uv.push((x+half)/(2*half),(z+half)/(2*half));
  // Subtle broad-scale sand/bedrock variation in linear colour space;
  // retain exactly the same relative variation, including the subtle
  // darker dust on the main routes.
  const q=perlin(x*.037+7,z*.042-3),s=perlin(x*.09-13,z*.077+5),road=marsRoadDistance(x,z);
  const track=(1-smooth(.65,2.0,road))*.10,bed=smooth(.12,.58,q+.35*s),v=.91+.10*q+.12*bed-track;
  colors.push(v*(1+.012*bed)*sandTint.r,v*sandTint.g,v*(1+.025*bed)*sandTint.b);return i;
 }
 // Explicit metre coordinates avoid accumulated float errors at the cell edges.
 for(let j=0;j<=N;j++)for(let i=0;i<=N;i++)vertex(-half+i*step,-half+j*step);
 plane.dispose();
 const edge=[];for(let i=0;i<N;i++)edge.push(i);for(let j=0;j<N;j++)edge.push(j*stride+N);
 for(let i=N;i>0;i--)edge.push(N*stride+i);for(let j=N;j>0;j--)edge.push(j*stride);
 let previous=edge;
 for(let k=1;k<=24;k++){
  const row=[],t=k/24;
  for(const id of edge){const x=p[id*3],z=p[id*3+2],s=lerp(1,240/Math.hypot(x,z),t);row.push(vertex(x*s,z*s));}
  for(let i=0;i<edge.length;i++){const n=(i+1)%edge.length;indices.push(previous[i],previous[n],row[i],previous[n],row[n],row[i]);}previous=row;
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();
 const a=geo.attributes.position,n=geo.attributes.normal;
 function cell(x,z){
  const sx=(x+half)/step,sz=(z+half)/step,i=Math.max(0,Math.min(N-1,Math.floor(sx))),j=Math.max(0,Math.min(N-1,Math.floor(sz)));
  return [j*stride+i,Math.max(0,Math.min(1,sx-i)),Math.max(0,Math.min(1,sz-j))];
 }
 function sample(x,z){
  if(Math.abs(x)>half||Math.abs(z)>half)return height(x,z);
  const sx=(x+half)/step,sz=(z+half)/step,i=Math.min(N-1,Math.max(0,Math.floor(sx))),j=Math.min(N-1,Math.max(0,Math.floor(sz)));
  const k=j*stride+i,u=sx-i,v=sz-j,h00=a.getY(k),h10=a.getY(k+1),h01=a.getY(k+stride),h11=a.getY(k+stride+1);
  return u+v<=1?h00+(h10-h00)*u+(h01-h00)*v:h11+(h01-h11)*(1-u)+(h10-h11)*(1-v);
 }
 function normal(x,z,target){
  const [k,u,v]=cell(x,z),lower=u+v<=1,i=lower?k:k+stride+1,j=lower?k+1:k+stride,l=lower?k+stride:k+1;
  const wa=lower?1-u-v:u+v-1,wb=lower?u:1-u,wc=lower?v:1-v;
  return target.set(n.getX(i)*wa+n.getX(j)*wb+n.getX(l)*wc,n.getY(i)*wa+n.getY(j)*wb+n.getY(l)*wc,n.getZ(i)*wa+n.getZ(j)*wb+n.getZ(l)*wc).normalize();
 }
 return {geometry:geo,height:sample,normal,segments:N,half,step,stride};
}
export function createTerrainWalkability(height){
 const slope=(x,z)=>{const d=.04;return Math.hypot((height(x+d,z)-height(x-d,z))/(2*d),(height(x,z+d)-height(x,z-d))/(2*d));};
 const limit=MAX_SLOPE+1e-7;
 return (x,z,fromX,fromZ,radius=.22)=>{
  // Test the actual direction of travel and the local grade under the
  // capsule centre. There is deliberately NO absolute height limit.
  const d=Math.hypot(x-fromX,z-fromZ);
  if(d>1e-8&&Math.abs(height(x,z)-height(fromX,fromZ))/d>limit)return false;
  return slope(x,z)<=limit&&slope((x+fromX)*.5,(z+fromZ)*.5)<=limit;
 };
}
