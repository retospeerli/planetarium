import {THREE} from './engine.js?v=5.25';
import {SOLAR_HILL,RADIO_SITE,ROVER_LAYOUT,ROCKS,DOMES,LAUNCH,LANDER,SOJOURNER_RETURN} from './mars-layout.js?v=1.67';

export const MAX_WALKABLE_HEIGHT=SOLAR_HILL.height+.35;
export const MAX_SLOPE=Math.tan(18*Math.PI/180);
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*t;
// Cliff positions are deterministic; a corridor network protects every
// original activity, not just the station and launch pad.
// Footprints of elongated, flat-topped sedimentary massifs, not cones.
const mesas=[
 [-72,1,24,19,15,.30], [62,54,27,18,18,-.40], [-58,-69,32,23,22,.46],
 [79,4,25,22,17,.10], [-5,77,32,22,20,.18], [4,-82,32,21,19,-.18],
 [49,-77,24,19,15,.32], [-87,37,23,25,19,-.48], [84,-40,25,18,17,.24],
 [85,-131,44,34,25,.20],[-113,-106,43,36,30,.52],[150,56,45,37,27,-.28],
 [-67,145,43,35,22,.42],[35,174,51,38,24,.25],[-170,32,46,36,30,-.56],
 [12,-175,43,36,21,.16],[180,-72,44,37,25,.38]
];
const junction=[0,5];
const goals=[...ROVER_LAYOUT,...ROCKS,...DOMES.map(d=>({x:d.x,z:d.z-d.r-4.8})),{x:LAUNCH.gateX,z:LAUNCH.gateZ+3},LANDER,SOJOURNER_RETURN,{x:-36,z:-19}];
const roads=goals.map(q=>[junction[0],junction[1],q.x,q.z]);
roads.push([-36,-19,-36,9]);
function lineDistance(x,z,[ax,az,bx,bz]){
 const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
 return Math.hypot(x-ax-t*dx,z-az-t*dz);
}
function rampProgress(z){
 // 25 m long, with softened 2 m transitions. Max grade 5.2/23.
 const d=Math.max(0,Math.min(25,z+16));
 return d<2?d*d/4/23:d>23?1-(25-d)**2/4/23:(d-1)/23;
}
function plateau(x,z){
 const d=Math.hypot(x-SOLAR_HILL.x,z-SOLAR_HILL.z),r=Math.hypot(x-RADIO_SITE.x,z-RADIO_SITE.z);
 const crown=Math.max(1-smooth(17,20,d),1-smooth(20,23,r))*(1-smooth(-19,-16.5,x));
 const rampMask=(1-smooth(3.0,5.0,Math.abs(x+36)))*smooth(-18,-16,z)*(1-smooth(11,15,z));
 const ramp=rampProgress(z);
 // Replace the steep south face by a continuous, climbable strip. Joining
 // only once the ramp has reached the exact 5.2 m service plateau.
 return SOLAR_HILL.height*lerp(crown,ramp, rampMask);
}
export function marsRoadDistance(x,z){let d=Infinity;for(const road of roads)d=Math.min(d,lineDistance(x,z,road));return d;}
function habitatDistance(x,z){return Math.hypot(Math.max(-19-x,0,x-19),Math.max(5-z,0,z-36));}
function cliff(x,z,limit,cx,cz,rx,rz,h,yaw){
 const dx=x-cx,dz=z-cz;if(Math.abs(dx)>Math.max(rx,rz)*1.3||Math.abs(dz)>Math.max(rx,rz)*1.3)return 0;
 const u=dx*Math.cos(yaw)+dz*Math.sin(yaw),v=-dx*Math.sin(yaw)+dz*Math.cos(yaw),a=Math.atan2(v/rz,u/rx);
 const p=2.8,rad=(Math.abs(u/rx)**p+Math.abs(v/rz)**p)**(1/p);
 const rim=1+.055*Math.sin(a*7+.8)+.034*Math.cos(a*13)+.018*Math.sin(a*23);
 // Distance in metres, clipped BEFORE computing heights. Therefore a
 // protected path is an erosion valley, never a tapering triangular peak.
 const d=Math.min((rim-rad)*Math.min(rx,rz),limit);
 if(d<=0)return 0;
 const gullies=(.5+.5*Math.sin(a*18+rad*3))**9;
 const wall=.11*smooth(0,3.8,d)+.20*smooth(3.8,5.3,d)+.08*smooth(5.4,7.4,d)
  +.29*smooth(7.4,8.9,d)+.08*smooth(9,11.4,d)+.24*smooth(11.4,13,d);
 const ledges=(.035*Math.sin(d*3.7)+.018*Math.cos(d*7.1))*smooth(3,5,d)*(1-smooth(10,13,d));
 return h*Math.max(0,wall+ledges-.075*gullies*smooth(2,4,d)*(1-smooth(9,13,d)))
  *(.97+.023*Math.sin(x*.31+z*.23)+.007*Math.cos(x*.82-z*.46));
}
// The new relief affects only the valley; original cliff and service-plateau
// elevations are retained. All amplitudes and wavelengths are in metres.
export function marsValleyWave(x,z){
 return .34*Math.sin(x*.105+z*.082+.55*Math.sin(z*.12))
      +.20*Math.cos(z*.16-x*.071)
      +.085*Math.sin(x*.31-z*.23+.35*Math.cos(x*.14));
}
function previousHeightProfile(siteMask,sites=[],wideSiteMask=siteMask){
 return (base,x,z)=>{
  const radius=Math.hypot(x,z),hab=habitatDistance(x,z),road=marsRoadDistance(x,z);
  let limit=Math.min(road-3.5,hab-3,Math.hypot(x-SOLAR_HILL.x,z-SOLAR_HILL.z)-25,Math.hypot(x-RADIO_SITE.x,z-RADIO_SITE.z)-28);
  for(const q of sites)limit=Math.min(limit,Math.hypot(x-q.x,z-q.z)-q.r-3);
  // The only high walkable area remains the original solar/radio plateau.
  const raised=plateau(x,z);
  const floorMask=siteMask(x,z)*smooth(0,2.5,hab);
  const valley=(.065*Math.sin(x*.13+z*.14)+.045*Math.cos(z*.19-x*.12)+.025*Math.sin(x*.38-z*.39))*floorMask;
  let rock=0;if(limit>0)for(const m of mesas)rock=Math.max(rock,cliff(x,z,limit,...m));
  const distant=smooth(96,144,radius)*(.72*Math.sin(x*.071+z*.03)+.65*Math.cos(z*.073-x*.019));
  const keepCliffs=(1-smooth(.05,.65,rock))*(1-smooth(87,94,radius));
  const keepStation=smooth(0,5,hab);
  // No alteration of the 5.2 m solar/radio terrace or its access ramp.
  const keepService=smooth(26,32,Math.hypot(x-SOLAR_HILL.x,z-SOLAR_HILL.z))
    *smooth(29,35,Math.hypot(x-RADIO_SITE.x,z-RADIO_SITE.z))
    *smooth(5,9,lineDistance(x,z,[-36,-19,-36,9]));
  const influence=keepCliffs*wideSiteMask(x,z)*keepStation*keepService*(1-smooth(.04,.45,raised));
  return valley*(1-smooth(.12,.7,raised))+(marsValleyWave(x,z)-valley)*influence+raised+rock+distant;
 };
}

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
 const previous=previousHeightProfile(siteMask,sites,wideSiteMask);
 return (base,x,z)=>{
  const radius=Math.hypot(x,z);
  // Beyond the walkable valley the original mesa height function is unchanged.
  if(radius>=94)return previous(base,x,z);
  const hd=habitatDistance(x,z),road=marsRoadDistance(x,z);
  let limit=Math.min(road-4.5,hd-4,Math.hypot(x-SOLAR_HILL.x,z-SOLAR_HILL.z)-29,Math.hypot(x-RADIO_SITE.x,z-RADIO_SITE.z)-32);
  for(const q of sites)limit=Math.min(limit,Math.hypot(x-q.x,z-q.z)-q.r-4);
  let cliffs=0;
  if(limit>0)for(const [cx,cz,rx,rz,h,yaw] of mesas){
   const dx=x-cx,dz=z-cz;if(Math.abs(dx)>Math.max(rx,rz)*1.4||Math.abs(dz)>Math.max(rx,rz)*1.4)continue;
   const u=dx*Math.cos(yaw)+dz*Math.sin(yaw),v=-dx*Math.sin(yaw)+dz*Math.cos(yaw);
   const th=Math.atan2(v/rz,u/rx),rad=(Math.abs(u/rx)**2.8+Math.abs(v/rz)**2.8)**(1/2.8);
   // No fine angular teeth or step bands in the walkable field; broad talus
   // shoulders, rounded top transition, steep inaccessible upper faces.
   const rim=1+.035*Math.sin(th*5+.8)+.012*Math.cos(th*9);
   const d=Math.min((rim-rad)*Math.min(rx,rz),limit);
   cliffs=Math.max(cliffs,h*(.20*smooth5(0,5,d)+.80*smooth5(4,13,d))*(.985+.015*perlin(x*.1,z*.1)));
  }
  const service=softService(x,z);
  // Long low ridges and troughs with no discontinuities. A broad blend into
  // the protected station/vehicle foundations keeps all existing doors flush.
  const roadMask=.48+.52*smooth5(1,5,road);
  const waves=(.57*perlin(x*.055,z*.055)+.32*perlin(x*.103+19,z*.068-7)+.13*Math.sin(x*.12+z*.08))*wideSiteMask(x,z)*smooth5(0,5,hd)*roadMask;
  const radial=1-smooth5(80,94,radius);
  const serviceMask=(1-smooth5(.02,.38,service))*smooth5(3,8,lineDistance(x,z,[-36,-26,-36,9]));
  const h=service+cliffs+waves*(1-smooth5(.04,.75,cliffs))*serviceMask;
  return lerp(previous(base,x,z),h,radial);
 };
}
// One continuous indexed plane, no overlapping ground patches. At the edge
// welded perimeter strips continue the original horizon to radius 240 m.
export function createMarsTerrainGrid(height){
 const N=384,half=128,step=2*half/N,stride=N+1;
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
 const offsets=[[0,0],[.22,0],[-.22,0],[0,.22],[0,-.22]];
 const slope=(x,z)=>{const d=.04;return Math.hypot((height(x+d,z)-height(x-d,z))/(2*d),(height(x,z+d)-height(x,z-d))/(2*d));};
 const invalid=(x,z,r)=>offsets.some(([dx,dz])=>{const xx=x+dx*r/.22,zz=z+dz*r/.22;return height(xx,zz)>MAX_WALKABLE_HEIGHT||slope(xx,zz)>MAX_SLOPE;});
 return (x,z,fromX,fromZ,radius=.22)=>{
  if(!invalid(x,z,radius))return true;
  return invalid(fromX,fromZ,radius)&&height(x,z)<height(fromX,fromZ)-1e-5;
 };
}
