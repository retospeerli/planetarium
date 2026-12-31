// Regolith cover only above the pressure shell, with an aluminium retaining
// edge on its real perimeter. No skirt crosses windows or door approaches.
export function makeSoilRoof(THREE,height,rooms,Y,H){
 const roofRooms=rooms.filter(r=>r.id!=='airlock'&&r.id!=='suit'),bottom=Y+H+.19;
 const axis=(a,b)=>{
  const keys=[...new Set(roofRooms.flatMap(r=>[r[a],r[b]]))].sort((a,b)=>a-b),out=[];
  for(let i=1;i<keys.length;i++){const n=Math.ceil((keys[i]-keys[i-1])/.25);for(let j=0;j<n;j++)out.push(keys[i-1]+(keys[i]-keys[i-1])*j/n);}
  out.push(keys.at(-1));return out;
 };
 const xs=axis('x0','x1'),zs=axis('z0','z1'),nx=xs.length-1,nz=zs.length-1,S=nx+1;
 const active=new Uint8Array(nx*nz),p=[],uv=[],indices=[],edgeP=[],edgeUV=[];
 const top=(x,z)=>bottom+.38+.055*Math.sin(x*.48+z*.21)+.035*Math.cos(x*1.31-z*.68);
 const inside=(x,z)=>roofRooms.some(r=>x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1);
 for(const z of zs)for(const x of xs){p.push(x,top(x,z),z);uv.push(x/4.6,z/4.6);}
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)active[j*nx+i]=inside((xs[i]+xs[i+1])/2,(zs[j]+zs[j+1])/2)?1:0;
 const cell=(i,j)=>i>=0&&i<nx&&j>=0&&j<nz&&active[j*nx+i];
 function edge(a,b){
  const x=p[a*3],z=p[a*3+2],xx=p[b*3],zz=p[b*3+2],ya=p[a*3+1],yb=p[b*3+1];
  edgeP.push(x,ya,z,xx,yb,zz,x,bottom,z,xx,yb,zz,xx,bottom,zz,x,bottom,z);
  edgeUV.push(0,1,1,1,0,0,1,1,1,0,0,0);
 }
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)if(cell(i,j)){
  const a=j*S+i,b=a+S;indices.push(a,b,a+1,a+1,b,b+1);
  if(!cell(i,j-1))edge(a,a+1);if(!cell(i+1,j))edge(a+1,b+1);
  if(!cell(i,j+1))edge(b+1,b);if(!cell(i-1,j))edge(b,a);
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
 const edgeGeometry=new THREE.BufferGeometry();edgeGeometry.setAttribute('position',new THREE.Float32BufferAttribute(edgeP,3));edgeGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(edgeUV,2));edgeGeometry.computeVertexNormals();edgeGeometry.computeBoundingSphere();
 const locate=(a,v)=>{let lo=0,hi=a.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(a[m]<=v)lo=m;else hi=m;}return lo;};
 function soilAt(x,z){
  if(!inside(x,z))return null;
  let i=locate(xs,x),j=locate(zs,z);
  if(!cell(i,j)){
   const left=i>0&&Math.abs(x-xs[i])<1e-7,up=j>0&&Math.abs(z-zs[j])<1e-7;
   if(left&&cell(i-1,j))i--;else if(up&&cell(i,j-1))j--;else if(left&&up&&cell(i-1,j-1)){i--;j--;}else return null;
  }
  const u=(x-xs[i])/(xs[i+1]-xs[i]),v=(z-zs[j])/(zs[j+1]-zs[j]),a=j*S+i,b=a+S;
  const h=k=>p[k*3+1];
  return {bottom,top:u+v<=1?h(a)+(h(a+1)-h(a))*u+(h(b)-h(a))*v:h(b+1)+(h(b)-h(b+1))*(1-u)+(h(a+1)-h(b+1))*(1-v)};
 }
 function intervals(x,z){
  const out=[],soil=soilAt(x,z);if(soil)out.push(soil);
  if(rooms.some(r=>x>=r.x0-.035&&x<=r.x1+.035&&z>=r.z0-.035&&z<=r.z1+.035))out.push({bottom:Y+H-.015,top:Y+H+.19});
  return out;
 }
 function floorAt(x,z,feet,ground){
  for(const v of intervals(x,z)){
   if(v.top<=ground)continue;
   if(feet>=v.top-.36&&(feet>=v.bottom-.10||v.bottom<=ground+.26)||v.bottom<=ground+.12&&v.top<=feet+.36)ground=Math.max(ground,v.top);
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
 return {geometry,edgeGeometry,soilAt,intervals,floorAt,ceilingAt,intersects};
}
