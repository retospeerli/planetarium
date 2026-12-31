import {THREE} from './engine.js?v=5.25';
import {SOLAR_HILL,RADIO_SITE,ROVER_LAYOUT,ROCKS,DOMES,LAUNCH,LANDER,SOJOURNER_RETURN,indoors,inRamp,marsEntranceClear,marsRelief,solarHillHeight} from './mars-layout.js?v=1.67';
import {marsDuneHeight} from './mars-geology.js?v=1.67';

export const MAX_WALKABLE_HEIGHT=SOLAR_HILL.height+.35;
export const MAX_SLOPE=Math.tan(18*Math.PI/180);
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*t;
// Cliff positions are deterministic; a corridor network protects every
// original activity, not just the station and launch pad.
const mesas=[[-61,8,13,11],[49,48,16,16],[-56,-66,15,12],[64,-3,11,9],[-3,65,23,19],[0,-77,13,12],[32,-7,10,9],[-10,-31,10,8],[55,7,10,8],[-84,32,14,17],[81,-43,13,15],[35,-85,12,13]];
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
function cliff(x,z,cx,cz,r,h){
 const dx=x-cx,dz=z-cz;if(dx*dx+dz*dz>(r*1.32)**2)return 0;
 const a=Math.atan2(dz,dx),d=Math.hypot(dx,dz)/(r*(1+.09*Math.sin(5*a+.6)+.045*Math.cos(11*a)));
 // Four rugged strata separated by shelf-like breaks; coherent metre-scale
 // relief instead of unrelated triangles laid over the valley floor.
 const wall=.46*(1-smooth(.70,.83,d))+.30*(1-smooth(.85,.95,d))+.16*(1-smooth(.96,1.06,d))+.08*(1-smooth(1.08,1.22,d));
 return h*wall*(.95+.035*Math.sin(x*.37+z*.19)+.015*Math.cos(z*.66-x*.23));
}
export function createMarsHeightProfile(siteMask){
 return (base,x,z)=>{
  const radius=Math.hypot(x,z);
  const old=()=>marsRelief(base+(marsEntranceClear(x,z)||indoors(x,z)?0:marsDuneHeight(x,z)),[],x,z)*siteMask(x,z)+solarHillHeight(x,z);
  // Same distant mountains/horizon and same buried habitat foundation.
  if(radius>=112)return old();
  const localBase=(1-smooth(17,23,Math.abs(x)))*smooth(8,13,z)*(1-smooth(34,42,z));
  const road=roads.reduce((d,l)=>Math.min(d,lineDistance(x,z,l)),Infinity);
  const safe=smooth(2.4,6.5,road)*siteMask(x,z);
  const valley=(.10*Math.sin(x*.13+z*.14)+.07*Math.cos(z*.19-x*.12)+.035*Math.sin(x*.38-z*.39))*siteMask(x,z);
  let rock=0;
  for(const m of mesas)rock=Math.max(rock,cliff(x,z,...m));
  const raised=plateau(x,z),nearService=(1-smooth(21,25,Math.hypot(x-SOLAR_HILL.x,z-SOLAR_HILL.z)))+(1-smooth(24,28,Math.hypot(x-RADIO_SITE.x,z-RADIO_SITE.z)));
  const service=Math.max(1-Math.min(1,nearService),0);
  const pathRamp=1-(1-smooth(3,5,Math.abs(x+36)))*smooth(-19,-16,z)*(1-smooth(11,15,z));
  // Do not superimpose random mesas on top of installations, the approach
  // ramp, the plateau or the habitat shell.
  const h=valley*(1-smooth(.12,.7,raised))+raised+rock*safe*service*pathRamp;
  const blend=Math.max(localBase,smooth(98,112,radius));
  return blend>0?lerp(h,old(),blend):h;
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
 return {geometry:geo,height:sample};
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
