// Painted, surface-conforming access hatch. The actual flight model and its
// aerodynamics/silhouette are never modified. The decal follows the rocket.
import * as THREE from 'three';
function hatchMaps(variant){
 const n=1024,c=document.createElement('canvas'),normal=document.createElement('canvas');c.width=normal.width=n;c.height=normal.height=n;
 const ctx=c.getContext('2d'),nc=normal.getContext('2d');
 const metal=variant==='starship',base=metal?'#b5bec3':'#dbe0df';
 ctx.clearRect(0,0,n,n);
 const shape=(x,y,w,h,r)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,r);};
 // A recessed gasket, a machined flange and an almost flush skin panel.
 shape(94,35,836,954,150);ctx.fillStyle='#1c2328';ctx.fill();
 const frame=ctx.createLinearGradient(100,90,900,940);frame.addColorStop(0,'#e7ebeb');frame.addColorStop(.31,'#9da6ac');frame.addColorStop(.64,'#f0f2ef');frame.addColorStop(1,'#6a757d');
 shape(104,45,816,934,140);ctx.fillStyle=frame;ctx.fill();
 shape(128,70,768,884,125);ctx.fillStyle='#283238';ctx.fill();
 const skin=ctx.createLinearGradient(145,100,875,970);skin.addColorStop(0,base);skin.addColorStop(.48,metal?'#d4d9d9':'#f0f0ea');skin.addColorStop(1,metal?'#a5afb3':'#bdc5c7');
 shape(141,83,742,858,116);ctx.fillStyle=skin;ctx.fill();
 ctx.save();ctx.clip();
 let seed=224;const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<1400;i++){const y=r()*1024,x=r()*1024;ctx.strokeStyle=i%2?'rgba(20,32,40,.055)':'rgba(255,255,255,.11)';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+20+r()*150,y+.35);ctx.stroke();}
 ctx.restore();
 shape(153,95,718,834,106);ctx.strokeStyle='#727f86';ctx.lineWidth=3;ctx.stroke();
 // Recessed circular viewport, pressure ring, bright tiny fasteners.
 const px=512,py=335;ctx.fillStyle='#43515a';ctx.beginPath();ctx.arc(px,py,120,0,7);ctx.fill();
 ctx.fillStyle='#a9b6bc';ctx.beginPath();ctx.arc(px,py,109,0,7);ctx.fill();
 const glass=ctx.createRadialGradient(px-36,py-45,10,px,py,100);glass.addColorStop(0,'#526d7b');glass.addColorStop(.5,'#293e50');glass.addColorStop(1,'#0b141e');ctx.fillStyle=glass;ctx.beginPath();ctx.arc(px,py,82,0,7);ctx.fill();
 const bolt=(x,y,r=10)=>{ctx.fillStyle='#424b52';ctx.beginPath();ctx.arc(x,y,r+2,0,7);ctx.fill();ctx.fillStyle='#c7d0d2';ctx.beginPath();ctx.arc(x-1,y-1,r-1,0,7);ctx.fill();ctx.fillStyle='#4d595d';ctx.fillRect(x-r*.53,y-1,r*1.06,2);};
 for(let i=0;i<12;i++){const a=i*Math.PI/6;bolt(px+97*Math.cos(a),py+97*Math.sin(a),6);}
 for(let i=0;i<7;i++){for(const x of [119,905])bolt(x,194+i*106,8);}
 for(const y of [58,966])for(const x of [320,440,560,680])bolt(x,y,8);
 // Recessed grip, no external protrusions.
 shape(679,493,120,194,24);ctx.fillStyle='#626f77';ctx.fill();shape(689,503,100,174,20);ctx.fillStyle='#202b31';ctx.fill();shape(717,520,48,139,13);ctx.fillStyle='#c1cacc';ctx.fill();
 ctx.fillStyle='#33434a';ctx.font='bold 42px Arial';ctx.textAlign='center';ctx.fillText('CREW ACCESS',512,186);ctx.font='22px Arial';ctx.fillText('PRESSURE HATCH',512,219);
 ctx.fillStyle='#46575c';ctx.font='bold 24px Arial';ctx.fillText('LOCK  /  OPEN',512,824);ctx.fillStyle='#aa5636';ctx.fillRect(420,835,184,5);
 const im=ctx.getImageData(0,0,n,n),data=nc.createImageData(n,n);
 const h=new Float32Array(n*n);
 for(let i=0;i<h.length;i++){const j=i*4;h[i]=im.data[j+3]===0?0:(im.data[j]*.22+im.data[j+1]*.69+im.data[j+2]*.09)/255;}
 const at=(x,y)=>h[Math.min(n-1,Math.max(0,y))*n+Math.min(n-1,Math.max(0,x))];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const dx=(at(x-1,y)-at(x+1,y))*.42,dy=(at(x,y+1)-at(x,y-1))*.42,l=Math.hypot(dx,dy,1),i=(y*n+x)*4;data.data[i]=(.5+.5*dx/l)*255;data.data[i+1]=(.5+.5*dy/l)*255;data.data[i+2]=(.5+.5/l)*255;data.data[i+3]=255;}
 nc.putImageData(data,0,0);
 const map=new THREE.CanvasTexture(c),normalMap=new THREE.CanvasTexture(normal);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=normalMap.anisotropy=8;
 return {map,normalMap};
}
function clip(poly,axis,bound,sign){
 const out=[];for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],da=sign*(a[axis]-bound),db=sign*(b[axis]-bound);
  if(da>=0)out.push(a);if((da>=0)!==(db>=0))out.push(a.clone().lerp(b,da/(da-db)));
 }return out;
}
export function addRocketHatchDecal(rocket,{height,bridgeX,variant,width=1.14,hatchHeight=1.72}){
 rocket.updateWorldMatrix(true,true);
 const all=[];rocket.traverse(o=>{if(!o.isMesh||!o.geometry?.attributes.position||!o.visible)return;
  o.geometry.computeBoundingBox();const box=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
  if(box.max.y<height-2.8||box.min.y>height+2.8||box.max.z< -2.5||box.min.z>2.5)return;
  all.push({o,box});
 });
 if(!all.length)return null;
 const x0=Math.max(bridgeX+3,...all.map(m=>m.box.max.x+1));
 const ray=new THREE.Raycaster(),dir=new THREE.Vector3(-1,0,0);
 function pick(y,z){
  ray.set(new THREE.Vector3(x0,y,z),dir);const hits=[];
  for(const {o,box} of all)if(y>=box.min.y&&y<=box.max.y&&z>=box.min.z&&z<=box.max.z)THREE.Mesh.prototype.raycast.call(o,ray,hits);
  hits.sort((a,b)=>a.distance-b.distance);return hits.find(h=>h.face&&h.face.normal.clone().transformDirection(h.object.matrixWorld).x>.20);
 }
 let hit=pick(height,0);
 if(!hit)for(const [dy,dz] of [[0,.6],[0,-.6],[-.6,0],[.6,0],[-1.2,0],[1.2,0],[0,1.2],[0,-1.2],[-2,0],[2,0]]){hit=pick(height+dy,dz);if(hit)break;}
 if(!hit)return null;
 const center=hit.point.clone(),hw=width/2,hh=hatchHeight/2,depth=Math.max(.48,width*.58),verts=[],uv=[];
 const minY=center.y-hh,maxY=center.y+hh,minZ=center.z-hw,maxZ=center.z+hw,minX=center.x-depth,maxX=center.x+depth;
 // Clip the real hull triangles to the decal rectangle. Exact curvature and
 // existing hull facets are retained, including continuity across mesh seams.
 for(const {o,box} of all){
  if(box.min.y>maxY||box.max.y<minY||box.min.z>maxZ||box.max.z<minZ||box.min.x>maxX||box.max.x<minX)continue;
  const a=o.geometry.attributes.position,index=o.geometry.index,number=index?index.count:a.count;
  const p=new THREE.Vector3(),q=new THREE.Vector3(),r=new THREE.Vector3(),e1=new THREE.Vector3(),e2=new THREE.Vector3();
  const read=(i,v)=>v.fromBufferAttribute(a,index?index.getX(i):i).applyMatrix4(o.matrixWorld);
  for(let i=0;i+2<number;i+=3){
   read(i,p);read(i+1,q);read(i+2,r);
   if(Math.max(p.y,q.y,r.y)<minY||Math.min(p.y,q.y,r.y)>maxY||Math.max(p.z,q.z,r.z)<minZ||Math.min(p.z,q.z,r.z)>maxZ||Math.max(p.x,q.x,r.x)<minX||Math.min(p.x,q.x,r.x)>maxX)continue;
   const norm=e1.subVectors(q,p).cross(e2.subVectors(r,p)).normalize();if(norm.x<.20)continue;
   let poly=[p.clone(),q.clone(),r.clone()];
   for(const [axis,bound,sign] of [['y',minY,1],['y',maxY,-1],['z',minZ,1],['z',maxZ,-1],['x',minX,1],['x',maxX,-1]]){poly=clip(poly,axis,bound,sign);if(poly.length<3)break;}
   if(poly.length<3)continue;
   for(let j=1;j+1<poly.length;j++)for(const v of [poly[0],poly[j],poly[j+1]]){
    uv.push((maxZ-v.z)/width,(v.y-minY)/hatchHeight);const local=rocket.worldToLocal(v.clone().addScaledVector(norm,.003));verts.push(local.x,local.y,local.z);
   }
  }
 }
 if(!verts.length)return null;
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.computeVertexNormals();geo.computeBoundingSphere();
 const mat=new THREE.MeshStandardMaterial({...hatchMaps(variant),color:0xffffff,metalness:variant==='starship'?.62:.28,roughness:.42,normalScale:new THREE.Vector2(.30,.30),transparent:true,alphaTest:.12,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 const decal=new THREE.Mesh(geo,mat);decal.name='Bündige Einstiegsluke · Oberflächentextur';decal.castShadow=false;decal.receiveShadow=true;decal.raycast=()=>{};rocket.add(decal);return decal;
}
