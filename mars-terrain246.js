import {THREE} from './engine.js?v=5.25';
import {SOLAR_HILL,RADIO_SITE,ROVER_LAYOUT,ROCKS,DOMES,LAUNCH,LANDER,SOJOURNER_RETURN} from './mars-layout.js?v=1.67';

// Decorative gravel placement only; this is NOT a movement restriction.
export const STONE_SCATTER_MAX_HEIGHT=SOLAR_HILL.height+.35;
export const MAX_SLOPE=Math.tan(60*Math.PI/180);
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
export function createMarsHeightProfile(siteMask,sites=[],wideSiteMask=siteMask){
 return (base,x,z)=>{
  const hd=habitatDistance(x,z),road=marsRoadDistance(x,z),service=softService(x,z);
  // Independent low, rolling valley floor. Real cliff meshes are built
  // separately; no vertical wall is extruded from this heightfield.
  const coast=smooth5(0,5,hd)*wideSiteMask(x,z);
  const roadMask=.52+.48*smooth5(1,5,road);
  const hills=.74*perlin(x*.043,z*.037)+.36*perlin(x*.089+19,z*.068-7)
    +.20*Math.sin(x*.108+z*.078+.36*Math.sin(z*.068));
  const serviceMask=(1-smooth5(.02,.38,service))*smooth5(3,8,lineDistance(x,z,[-36,-26,-36,9]));
  // Foundations and access ramp retain their original elevations.
  return service+hills*coast*roadMask*serviceMask;
 };
}
// One continuous indexed plane, no overlapping ground patches. At the edge
// welded perimeter strips continue the original horizon to radius 240 m.
export function createMarsTerrainGrid(height){
 const N=320,half=128,step=2*half/N,stride=N+1;
 const plane=new THREE.PlaneGeometry(2*half,2*half,N,N).rotateX(-Math.PI/2);
 const p=[],uv=[],indices=Array.from(plane.index.array);
 function vertex(x,z){const i=p.length/3;p.push(x,height(x,z),z);uv.push((x+half)/(2*half),(z+half)/(2*half));return i;}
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
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();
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
