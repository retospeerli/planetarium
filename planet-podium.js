import {THREE} from './engine.js?v=5.25';
import {ROW_Z,HALF,HALF_DEPTH,LINE_X,SIZE_SCALE,RADII} from './solar-mission.js?v=1.29';
import {PLANETS} from './solar-long-ephemeris.js?v=1.24';
// Continuous terraced viewing promenade. Step tops and collision heights are
// the same function, so the camera walks up them rather than teleporting.
// Lower levels extend across the room; longitudinal routes reach tall landings.
export function buildPlanetPodium(engine,root,planets){
 const targets=planets.map(p=>({x:p.anchor.position.x,h:Math.max(.18,p.anchor.position.y+p.r-.95)}));
 const L=-HALF+1.55,R=HALF-1.55,Z0=ROW_Z+2.15,Z1=HALF_DEPTH-.30;
 const step=.18,dx=.22,dz=.22,N=Math.ceil((R-L)/dx),M=Math.ceil((Z1-Z0)/dz),sx=(R-L)/N,sz=(Z1-Z0)/M;
 function profile(x){
  if(x<=targets[0].x)return targets[0].h;
  for(let i=1;i<targets.length;i++){const a=targets[i-1],b=targets[i];if(x<=b.x)return THREE.MathUtils.lerp(a.h,b.h,(x-a.x)/(b.x-a.x));}
  return targets.at(-1).h;
 }
 // Each cross-section has stairs on both long sides and a central landing.
 // End approaches rise from floor too. Side flights are steep for the large
 // planets; the continuous longitudinal route has wider, gentler treads.
 const heights=Array.from({length:N},(_,i)=>Array.from({length:M},(_,j)=>{
  const x=L+(i+.5)*sx,z=Z0+(j+.5)*sz,edge=Math.min((z-Z0)/1.8,(Z1-z)/1.8,(x-L)/1.35,(R-x)/1.35,1);
  return Math.max(0,Math.floor(profile(x)*Math.max(0,edge)/step+1e-7)*step);
 }));
 const at=(i,j)=>i>=0&&i<N&&j>=0&&j<M?heights[i][j]:0;
 const pos=[],uv=[];function quad(a,b,c,d){for(const p of [a,b,c,a,c,d]){pos.push(...p);uv.push(p[0]*.7,p[2]*.7);}}
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){
  const h=at(i,j);if(!h)continue;const x=L+i*sx,z=Z0+j*sz,X=x+sx,Z=z+sz;
  quad([x,h,z],[x,h,Z],[X,h,Z],[X,h,z]);
  for(const [a,b,n] of [[[x,z],[X,z],at(i,j-1)],[[X,z],[X,Z],at(i+1,j)],[[X,Z],[x,Z],at(i,j+1)],[[x,Z],[x,z],at(i-1,j)]])if(n<h)
   quad([a[0],n,a[1]],[b[0],n,b[1]],[b[0],h,b[1]],[a[0],h,a[1]]);
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
 const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0x788b98,metalness:.25,roughness:.69,side:THREE.DoubleSide}));mesh.name='Durchgehende Aussichtsplattform';mesh.receiveShadow=true;root.add(mesh);
 const height=(x,z)=>at(Math.floor((x-L)/sx),Math.floor((z-Z0)/sz));
 engine.groundHeight=height;return {mesh,height};
}
