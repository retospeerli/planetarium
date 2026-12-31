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
export function createMarsHeightProfile(siteMask,sites=[],wideSiteMask=siteMask){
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

// 256x256 one-metre quads across the entire accessible field; shared vertices
// and smooth normals. The same mesh extends to the existing 240 m horizon
// with welded concentric perimeter strips outside the walk boundary.
export function createMarsTerrainGrid(height,tile=7.8){
 const N=256,half=128,stride=N+1,p=[],uv=[],c=[],indices=[];
 function vertex(x,z){
  const i=p.length/3;p.push(x,height(x,z),z);uv.push(x/tile,z/tile);
  const shade=1+.09*Math.sin(x*.38+Math.sin(z*.19))+.075*Math.cos(z*.25-x*.17)+.04*Math.sin(x*.93+z*.61);c.push(shade,shade,shade);return i;
 }
 for(let z=-half;z<=half;z++)for(let x=-half;x<=half;x++)vertex(x,z);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=j*stride+i,b=a+stride;indices.push(a,b,a+1,b,b+1,a+1);}
 const edge=[];
 for(let i=0;i<N;i++)edge.push(i);
 for(let j=0;j<N;j++)edge.push(j*stride+N);
 for(let i=N;i>0;i--)edge.push(N*stride+i);
 for(let j=N;j>0;j--)edge.push(j*stride);
 let previous=edge;
 for(let k=1;k<=24;k++){
  const row=[],t=k/24;
  for(const id of edge){const x=p[id*3],z=p[id*3+2],s=lerp(1,240/Math.hypot(x,z),t);row.push(vertex(x*s,z*s));}
  for(let i=0;i<edge.length;i++){const n=(i+1)%edge.length;indices.push(previous[i],previous[n],row[i],previous[n],row[n],row[i]);}
  previous=row;
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setAttribute('color',new THREE.Float32BufferAttribute(c,3));geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();
 // In the playable domain query the exact same triangle that is rendered.
 // This also matches detail-patch borders and keeps tracks on the surface.
 const a=geo.attributes.position;
 function sample(x,z){
  if(x<-half||x>half||z<-half||z>half)return height(x,z);
  const i=Math.min(N-1,Math.floor(x+half)),j=Math.min(N-1,Math.floor(z+half)),u=x+half-i,v=z+half-j,k=j*stride+i;
  const h00=a.getY(k),h10=a.getY(k+1),h01=a.getY(k+stride),h11=a.getY(k+stride+1);
  return u+v<=1?h00+(h10-h00)*u+(h01-h00)*v:h11+(h01-h11)*(1-u)+(h10-h11)*(1-v);
 }
 // The sparse footprint surfaces inherit the exact interpolated normals of
 // the underlying 1 m triangles. Both sides shade identically at tile borders.
 const normals=geo.attributes.normal;
 function sampleNormal(x,z,target){
  const i=Math.max(0,Math.min(N-1,Math.floor(x+half))),j=Math.max(0,Math.min(N-1,Math.floor(z+half)));
  const u=Math.max(0,Math.min(1,x+half-i)),v=Math.max(0,Math.min(1,z+half-j)),k=j*stride+i;
  const lower=u+v<=1,a=lower?k:k+stride+1,b=lower?k+1:k+stride,c=lower?k+stride:k+1;
  const wa=lower?1-u-v:u+v-1,wb=lower?u:1-u,wc=lower?v:1-v;
  return target.set(normals.getX(a)*wa+normals.getX(b)*wb+normals.getX(c)*wc,
    normals.getY(a)*wa+normals.getY(b)*wb+normals.getY(c)*wc,
    normals.getZ(a)*wa+normals.getZ(b)*wb+normals.getZ(c)*wc).normalize();
 }
 return {geometry:geo,height:sample,normal:sampleNormal};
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
