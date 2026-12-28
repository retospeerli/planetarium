// Solid regolith cap, not two disconnected surfaces. Position sampling uses the
// same triangles as the rendered mesh so the walkable exterior matches the scan.
export function makeSoilRoof(THREE,height,rooms,Y,H){
 const nx=176,nz=124,stride=nx+1,N=stride*(nz+1),xmin=-21.2,xmax=21.2,zmax=43;
 const roofRooms=rooms.filter(r=>r.id!=='airlock'&&r.id!=='suit');
 const smooth=(a,b,x)=>THREE.MathUtils.smoothstep(x,a,b),lerp=THREE.MathUtils.lerp;
 const front=x=>13.84+2*smooth(5.15,5.52,Math.abs(x));
 function distance(x,z){let d=100;for(const r of roofRooms)d=Math.min(d,Math.hypot(Math.max(r.x0-.16-x,0,x-r.x1-.16),Math.max(r.z0-.16-z,0,z-r.z1-.16)));return d;}
 const p=new Float32Array(N*6),uv=new Float32Array(N*4),I=[];
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
  const a=j*stride+i,x=lerp(xmin,xmax,i/nx),z=lerp(front(x),zmax,j/nz),d=distance(x,z),ground=height(x,z);
  const f=smooth(front(x),front(x)+4,z),ridge=Y+H+.57+f*(1.38+.26*Math.sin(x*.78+z*.2))+.12*Math.sin(x*1.45+z*.9)*f+.09*Math.cos(x*3.3+z*1.2);
  const y=lerp(ground-.22,Math.max(Y+H+.27,ridge),1-smooth(0,5.5,d));
  // Above the pressure shell the underside overlaps the actual ceiling slab;
  // on the sides and rear it joins the ground below the visible surface.
  const under=Math.min(y-.12,lerp(Y+H+.08,ground-.35,smooth(.0,.65,d)));
  p.set([x,y,z],a*3);p.set([x,under,z],(a+N)*3);uv.set([x/4.6,z/4.6],a*2);uv.set([x/4.6,z/4.6],(a+N)*2);
  if(i<nx&&j<nz){const b=a+stride;I.push(a,b,a+1,a+1,b,b+1,a+N,a+1+N,b+N,a+1+N,b+1+N,b+N);}
 }
 // Boundary winding is opposite each adjacent face. Every edge has exactly
 // two incident triangles, including corners and both sides of the rear skirt.
 function edge(a,b){I.push(b,a,a+N,b,a+N,b+N);}
 for(let i=0;i<nx;i++){edge(i+1,i);edge(nz*stride+i,nz*stride+i+1);}
 for(let j=0;j<nz;j++){edge(j*stride,(j+1)*stride);edge((j+1)*stride+nx,j*stride+nx);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(I);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 function triangle(x,z,a,b,c){
  const ax=p[a*3],az=p[a*3+2],bx=p[b*3]-ax,bz=p[b*3+2]-az,cx=p[c*3]-ax,cz=p[c*3+2]-az,det=bx*cz-bz*cx;
  const dx=x-ax,dz=z-az,u=(dx*cz-dz*cx)/det,v=(bx*dz-bz*dx)/det;
  if(u<-.00001||v<-.00001||u+v>1.00001)return null;
  const interp=offset=>p[(a+offset)*3+1]*(1-u-v)+p[(b+offset)*3+1]*u+p[(c+offset)*3+1]*v;
  return {top:interp(0),bottom:interp(N)};
 }
 function soilAt(x,z){
  if(x<xmin||x>xmax||z>zmax||z<13.83)return null;
  const q=(x-xmin)/(xmax-xmin)*nx,i=Math.min(nx-1,Math.max(0,Math.floor(q))),f=q-i;
  const z0=lerp(p[i*3+2],p[(i+1)*3+2],f);if(z<z0-1e-6)return null;
  const j=Math.min(nz-1,Math.max(0,Math.floor((z-z0)/(zmax-z0)*nz))),a=j*stride+i,b=a+stride;
  return triangle(x,z,a,b,a+1)??triangle(x,z,a+1,b,b+1);
 }
 function intervals(x,z){
  const out=[],soil=soilAt(x,z);if(soil)out.push(soil);
  // Continuous physical slab, including the airlock and suit niche.
  if(rooms.some(r=>x>=r.x0-.035&&x<=r.x1+.035&&z>=r.z0-.035&&z<=r.z1+.035))out.push({bottom:Y+H-.015,top:Y+H+.19});
  return out;
 }
 function floorAt(x,z,feet,ground){
  for(const v of intervals(x,z)){
   if(v.top<=ground)continue;
   if(feet>=v.top-.36&&(feet>=v.bottom-.10||v.bottom<=ground+.26)||v.bottom<=ground+.12&&v.top<=feet+.36)ground=Math.max(ground,v.top);
   // At the back/side the solid soil rises directly out of ordinary terrain.
   else if(v.bottom<=ground+.10)ground=Math.max(ground,v.top);
  }return ground;
 }
 function ceilingAt(x,z,feet){let ceiling=Infinity;for(const v of intervals(x,z))if(feet<v.bottom-.018)ceiling=Math.min(ceiling,v.bottom);return ceiling;}
 function intersects(x,z,feet,body,ground){
  for(const v of intervals(x,z)){if(v.top<=ground+.015||feet>=v.top-.045||feet+body<=v.bottom+.005)continue;
   if(v.top<=feet+.36&&(feet>=v.bottom-.10||v.bottom<=ground+.26))continue;
   return true;
  }return false;
 }
 return {geometry:g,soilAt,intervals,floorAt,ceilingAt,intersects};
}
