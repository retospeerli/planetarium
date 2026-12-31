import {THREE as T} from './engine.js?v=5.25';
// Existing step timing and wind clock are retained. Only their visual target
// changes: a standard textured, alpha-blended mesh clipped onto the exact
// terrain triangles. It never draws a square of replacement terrain.
function soleTexture(){
 const c=document.createElement('canvas');c.width=128;c.height=256;const ctx=c.getContext('2d');
 ctx.beginPath();ctx.moveTo(64,12);ctx.bezierCurveTo(29,9,19,29,22,64);ctx.lineTo(31,213);ctx.quadraticCurveTo(32,243,64,244);ctx.quadraticCurveTo(96,243,97,211);ctx.lineTo(106,62);ctx.bezierCurveTo(108,26,91,12,64,12);ctx.closePath();
 ctx.lineJoin='round';ctx.strokeStyle='rgba(209,159,112,.53)';ctx.lineWidth=6;ctx.stroke();ctx.fillStyle='rgba(103,68,48,.28)';ctx.fill();ctx.save();ctx.clip();
 for(let j=0;j<11;j++)for(let i=0;i<4;i++){
  const x=23+i*22,y=20+j*20+(i%2)*4;ctx.fillStyle='rgba(85,54,38,.48)';ctx.fillRect(x,y,18,11);ctx.fillStyle='rgba(208,154,105,.42)';ctx.fillRect(x,y+11,18,2);
 }
 ctx.restore();const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
function clip(poly,axis,value,sign){
 const out=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],d=(a[axis]-value)*sign,e=(b[axis]-value)*sign;
  if(d>=0)out.push(a);
  if((d>=0)!==(e>=0)){const f=d/(d-e);out.push(a.map((v,j)=>v+(b[j]-v)*f));}
 }
 return out;
}
function project(grid,x,z,dx,dz,width,length){
 const {geometry,step,half,segments,stride}=grid,p=geometry.attributes.position;
 const r=Math.hypot(width,length)*.5,loX=Math.max(0,Math.floor((x-r+half)/step)),hiX=Math.min(segments-1,Math.floor((x+r+half)/step)),
 loZ=Math.max(0,Math.floor((z-r+half)/step)),hiZ=Math.min(segments-1,Math.floor((z+r+half)/step));
 const pos=[],uv=[],nrm=geometry.attributes.normal,normal=[];
 function at(id){const X=p.getX(id),Z=p.getZ(id),u=X-x,v=Z-z;return [.5+(-dz*u+dx*v)/width,.5+(dx*u+dz*v)/length,X,p.getY(id)+.004,Z,nrm.getX(id),nrm.getY(id),nrm.getZ(id)];}
 function triangle(a,b,c){
  let poly=[at(a),at(b),at(c)];
  for(const [axis,lim,sign] of [[0,0,1],[0,1,-1],[1,0,1],[1,1,-1]]){poly=clip(poly,axis,lim,sign);if(poly.length<3)return;}
  for(let i=1;i<poly.length-1;i++)for(const v of [poly[0],poly[i],poly[i+1]]){uv.push(v[0],v[1]);pos.push(v[2],v[3],v[4]);normal.push(v[5],v[6],v[7]);}
 }
 for(let j=loZ;j<=hiZ;j++)for(let i=loX;i<=hiX;i++){const a=j*stride+i,b=a+stride;triangle(a,b,a+1);triangle(b,b+1,a+1);}
 return {pos,uv,normal};
}
export function createMarsPrints(renderer,root,grid){
 const group=new T.Group();group.name='Mars · projizierte Fussabdrücke';root.add(group);
 const map=soleTexture(),material=new T.MeshStandardMaterial({map,color:0xffffff,vertexColors:true,roughness:.96,metalness:0,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,side:T.DoubleSide});
 const mesh=new T.Mesh(new T.BufferGeometry(),material);mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=true;mesh.raycast=()=>{};mesh.renderOrder=1;group.add(mesh);
 let capacity=0,used=0,clock=0,tick=0,count=0,revision=0,disposed=false,prints=[];
 function allocate(n){
  if(n<=capacity)return;
  let cap=Math.max(1024,capacity);while(cap<n)cap*=2;
  const g=new T.BufferGeometry();for(const [key,size] of [['position',3],['uv',2],['normal',3],['color',4]])g.setAttribute(key,new T.BufferAttribute(new Float32Array(cap*size),size).setUsage(T.DynamicDrawUsage));
  mesh.geometry.dispose();mesh.geometry=g;capacity=cap;
 }
 function alpha(p){return Math.pow(.5,(clock-p.epoch)/85);}
 function update(){
  used=prints.reduce((sum,p)=>sum+p.pos.length/3,0);allocate(Math.max(used,1));
  const g=mesh.geometry,a=g.attributes;let k=0;
  for(const p of prints){const n=p.pos.length/3,f=alpha(p);a.position.array.set(p.pos,k*3);a.uv.array.set(p.uv,k*2);a.normal.array.set(p.normal,k*3);for(let i=0;i<n;i++)a.color.setXYZW(k+i,1,1,1,f);k+=n;}
  for(const key of ['position','uv','normal','color']){const at=a[key];at.clearUpdateRanges();at.addUpdateRange(0,used*at.itemSize);at.needsUpdate=true;}g.setDrawRange(0,used);mesh.visible=used>0;
 }
 function stamp(x,z,dx,dz,{width=.185,length=.35}={}){
  if(disposed||!Number.isFinite(x+z+dx+dz)||Math.abs(x)>grid.half-.5||Math.abs(z)>grid.half-.5)return false;
  const m=Math.hypot(dx,dz);if(m<1e-8)return false;
  const p=project(grid,x,z,dx/m,dz/m,width,length);if(!p.pos.length)return false;
  p.epoch=clock;prints.push(p);count++;revision++;update();return true;
 }
 function wind(dt,strength=0){
  if(disposed||!Number.isFinite(dt)||dt<=0)return;
  clock+=dt*(1+9*Math.max(0,Math.min(1,strength)));tick+=dt;
  if(tick<.25||!prints.length)return;tick=0;
  const n=prints.length;prints=prints.filter(p=>alpha(p)>=.025);
  if(prints.length!==n){update();return;}
  const at=mesh.geometry.attributes.color;let k=0;
  for(const p of prints){const f=alpha(p);for(let i=0;i<p.pos.length/3;i++)at.setW(k++,f);}
  at.clearUpdateRanges();at.addUpdateRange(0,used*4);at.needsUpdate=true;
 }
 function reset(){prints=[];count=0;revision++;update();}
 mesh.visible=false;
 return {root:group,stamp,wind,reset,updateDetail(){return false;},get revision(){return revision;},get stampCount(){return count;},dispose(){if(disposed)return;disposed=true;group.removeFromParent();mesh.geometry.dispose();material.dispose();map.dispose();prints=[];}};
}
