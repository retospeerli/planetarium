import * as T from '../vendor/three.module.js';
import {random,clamp} from './geo.js';
import {mergeGeometries} from '../vendor/BufferGeometryUtils.js';
import {ROAD_WIDTH,buildStructure,segmentProjection} from './transport.js';
const dummy=new T.Object3D(),col=new T.Color(),a2=new T.Vector2();
function inside(x,z,r){let ok=false;for(let i=0,j=r.length-1;i<r.length;j=i++){let a=r[i],b=r[j];if((a[1]>z)!=(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])ok=!ok}return ok}
function inPoly(x,z,p){return inside(x,z,p[0])&&!p.slice(1).some(r=>inside(x,z,r))}
function triangulate(p){let a=p.map(r=>r.slice(0,-1).map(v=>new T.Vector2(...v)));if(a[0].length<3)return [];const faces=T.ShapeUtils.triangulateShape(a[0],a.slice(1)),points=a.flat();return faces.map(f=>f.map(i=>points[i]))}
class Batch{constructor(){this.p=[];this.c=[];this.uv=[]} tri(a,b,c,color){for(const v of [a,b,c]){this.p.push(...v);this.uv.push(v[0]/8,v[2]/8);this.c.push(color.r,color.g,color.b)}}quad(a,b,c,d,color){this.tri(a,b,c,color);this.tri(a,c,d,color)}mesh(mat){if(!this.p.length)return null;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));g.computeVertexNormals();const m=new T.Mesh(g,mat);m.receiveShadow=true;m.matrixAutoUpdate=false;m.updateMatrix();return m}}
const width=ROAD_WIDTH;
function strip(batch,points,w,height,color,offset=.15){for(let i=1;i<points.length;i++){const p=points[i-1],q=points[i],dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz);if(l<.01)continue;const nx=-dz/l*w/2,nz=dx/l*w/2,n=Math.ceil(l/8);for(let k=0;k<n;k++){const x=p[0]+dx*k/n,z=p[1]+dz*k/n,X=p[0]+dx*(k+1)/n,Z=p[1]+dz*(k+1)/n;function v(x,z){return [x,height(x,z)+offset,z]}batch.quad(v(x+nx,z+nz),v(X+nx,Z+nz),v(X-nx,Z-nz),v(x-nx,z-nz),color)}}}
export function createWorld(scene,data,roadTex,waterTex,onError){
 const solid=new T.MeshStandardMaterial({vertexColors:true,roughness:.87,side:T.DoubleSide}),facade=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,side:T.DoubleSide});
 facade.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vLocal; varying vec3 vFaceNormal;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLocal=position; vFaceNormal=normal;');shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vLocal; varying vec3 vFaceNormal;').replace('#include <color_fragment>',`#include <color_fragment>
 vec3 n=normalize(vFaceNormal); float axis=abs(n.x)>abs(n.z)?vLocal.z:vLocal.x;
 vec2 f=fract(vec2(axis/2.9,vLocal.y/3.05)); float window=step(.23,f.x)*step(f.x,.67)*step(.25,f.y)*step(f.y,.72);
 float isWall=step(abs(n.y),.16)*step(.62,diffuseColor.r)*step(.55,diffuseColor.g);
 float fade=1.-smoothstep(150.,420.,length(vViewPosition)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.17,.20),window*isWall*fade*.86);
 float wood=step(abs(n.y),.2)*step(.08,diffuseColor.r-diffuseColor.b)*step(diffuseColor.r,.42);
 float seam=step(.91,fract(axis/.19));float door=step(.18,fract(axis/7.))*step(fract(axis/7.),.62)*step(.10,fract(vLocal.y/4.8))*step(fract(vLocal.y/4.8),.76);
 diffuseColor.rgb*=1.-wood*fade*(seam*.17+door*.28);
 `)};const roadMat=new T.MeshStandardMaterial({vertexColors:true,...roadTex,roughness:.85,side:T.DoubleSide,normalScale:new T.Vector2(.25,.25)}),waterMat=new T.MeshStandardMaterial({vertexColors:true,normalMap:waterTex.normalMap,roughness:.08,metalness:.15,side:T.DoubleSide,normalScale:new T.Vector2(.18,.18)});
 const treeTrunk=new T.CylinderGeometry(.22,.34,1,6),conifer=mergeGeometries([new T.ConeGeometry(1,.69,9).translate(0,-.21,0),new T.ConeGeometry(.77,.58,9).translate(0,.05,0),new T.ConeGeometry(.48,.51,9).translate(0,.29,0)]), broadleaf=mergeGeometries([new T.IcosahedronGeometry(.68,1).translate(-.24,-.05,0),new T.IcosahedronGeometry(.68,1).translate(.24,-.05,0),new T.IcosahedronGeometry(.68,1).translate(0,.25,.12),new T.IcosahedronGeometry(.61,1).translate(0,-.08,-.24)]),blade=new T.ConeGeometry(.16,.7,3);
 const trunkMat=new T.MeshStandardMaterial({color:'#66533c',roughness:1}),pineMat=new T.MeshStandardMaterial({color:'#233b28',roughness:.94}),leafMat=new T.MeshStandardMaterial({color:'#3f6132',roughness:.94}),grassMat=new T.MeshStandardMaterial({color:'#718d43',roughness:1});
 const loaded=new Map(),pending=new Set(),roadSegments=new Map(),errors=new Set(),collision=new Map(),roadIndices=new Map();const nearGrass=new T.InstancedMesh(blade,grassMat,7000);nearGrass.count=0;nearGrass.frustumCulled=false;scene.add(nearGrass);let gx=Infinity,gz=Infinity;
 function addInstances(group,geom,mat,list){if(!list.length)return;const m=new T.InstancedMesh(geom,mat,list.length);for(let i=0;i<list.length;i++){const v=list[i];dummy.position.set(v[0],v[1],v[2]);dummy.scale.set(v[3],v[4],v[5]);dummy.rotation.set(0,v[6],0);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);col.setScalar(v[7]);m.setColorAt(i,col)}m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();group.add(m);return m}
 function build(id,d){
  const group=new T.Group(),details=new T.Group(),roads=new Batch(),lines=new Batch(),water=new Batch(),buildings=new Batch(),structures=new Batch(),green=new Batch(),r=random(id.split('-').reduce((a,b)=>a*31+Number(b),5)),h=data.height,segments=[];
  const meta=d.transport||{profiles:{},passages:{},farms:{}};
  for(let ri=0;ri<d.roads.length;ri++){const [type,p,kind]=d.roads[ri],w=width[type]||4,profile=meta.profiles[ri];if(profile&&(kind==='bridge'||kind==='tunnel'))buildStructure(structures,roads,profile,w,kind,h,v=>new T.Color(v));else{strip(roads,p,w,h,col.set(type==='track'||type==='path'?'#a3977b':'#383a3e'),.12);if(w>=6)strip(lines,p,.12,h,col.set('#c0c0b5'),.145)}for(let i=1;i<p.length;i++)segments.push([p[i-1],p[i],w,type,kind])}
  // Prevent vegetation from growing on the loaded road network.
  const roadCells=new Map();for(const seg of segments){const [a,b,w]=seg;for(let i=Math.floor((Math.min(a[0],b[0])-w)/30);i<=Math.floor((Math.max(a[0],b[0])+w)/30);i++)for(let j=Math.floor((Math.min(a[1],b[1])-w)/30);j<=Math.floor((Math.max(a[1],b[1])+w)/30);j++){const k=i+','+j;if(!roadCells.has(k))roadCells.set(k,[]);roadCells.get(k).push(seg)}}
  roadIndices.set(id,roadCells);function onRoad(x,z){return (roadCells.get(Math.floor(x/30)+','+Math.floor(z/30))||[]).some(([a,b,w,type,k])=>k!=='tunnel'&&segmentProjection(x,z,a,b).d<w/2+1)}

  roadSegments.set(id,segments);
  const blocks=new Map();for(let bi=0;bi<d.buildings.length;bi++){const [p,ht]=d.buildings[bi],pass=meta.passages[bi];const xs=p[0].map(v=>v[0]),zs=p[0].map(v=>v[1]),x0=Math.floor(Math.min(...xs)/30),x1=Math.floor(Math.max(...xs)/30),z0=Math.floor(Math.min(...zs)/30),z1=Math.floor(Math.max(...zs)/30);for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){let k=x+','+z;if(!blocks.has(k))blocks.set(k,[]);blocks.get(k).push({p,ht,pass})}}collision.set(id,blocks);
  for(const [type,p] of d.streams)strip(water,p,type==='river'?7:1.7,h,col.set('#2b5b66'),.20);
  for(const p of d.water){let cen=p[0][0],height=h(...cen),lake=height<414?406:height+.12;for(const tri of triangulate(p))water.tri(...tri.map(v=>[v.x,lake,v.y]),col.set('#24515b'))}
  const farmBounds=[],passBounds=[];
  for(let bi=0;bi<d.buildings.length;bi++){
   const [p,ht]=d.buildings[bi],pass=meta.passages[bi],farm=meta.farms[bi],ring=p[0];let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity,sum=0;
   for(const [x,z] of ring){minX=Math.min(x,minX);minZ=Math.min(z,minZ);maxX=Math.max(x,maxX);maxZ=Math.max(z,maxZ);sum+=h(x,z)}
   let cx=(minX+maxX)/2,cz=(minZ+maxZ)/2;const bounds=[minX,minZ,maxX,maxZ];if(farm)farmBounds.push(bounds);if(pass)passBounds.push(bounds);
   if(!pass&&d.cityBounds?.some(b=>cx>b[2]-2&&cx<b[4]+2&&cz>b[3]-2&&cz<b[5]+2))continue;
   let ground=sum/ring.length,roof=ground+ht,w=maxX-minX,l=maxZ-minZ;const roofColor=farm?(r()<.45?'#8b5140':'#55595a'):(r()<.6?'#8c4332':'#4a4e54'),wallColor=farm?'#917352':'#e6e2d8',gable=Math.min(3,Math.min(w,l)*.20,ht*.25),shortX=w<l;
   function ry(x,z){let a=shortX?(x-minX)/Math.max(w,.1):(z-minZ)/Math.max(l,.1);return roof+gable*Math.max(0,1-Math.abs(a*2-1))}
   function walls(poly,low,high,color){for(const ring of poly)for(let i=1;i<ring.length;i++){const a=ring[i-1],b=ring[i];buildings.quad([a[0],low(...a),a[1]],[b[0],low(...b),b[1]],[b[0],high(...b),b[1]],[a[0],high(...a),a[1]],new T.Color(color))}}
   if(pass){
    const lower=(x,z)=>h(x,z)-.3,ceiling=(x,z)=>h(x,z)+pass.clearance;
    // Only the lower corridor is removed. Upper building and roof remain.
    for(const p2 of pass.lower)walls(p2,lower,ceiling,wallColor);walls(p,ceiling,ry,wallColor);
    for(const p2 of pass.corridor)for(const tri of triangulate(p2))buildings.tri(...tri.map(v=>[v.x,ceiling(v.x,v.y),v.y]),col.set('#796b54'));
   }else if(farm){const base=(x,z)=>h(x,z)-.3,plinth=(x,z)=>Math.min(ry(x,z)-.1,h(x,z)+1.15);walls(p,base,plinth,'#c4b9a4');walls(p,plinth,ry,wallColor)}
   else walls(p,(x,z)=>h(x,z)-.3,ry,wallColor);
   for(const tri of triangulate(p)){const vec=tri.map(v=>[v.x,ry(v.x,v.y),v.y]);const x=tri.reduce((a,b)=>a+b.x,0)/3,z=tri.reduce((a,b)=>a+b.y,0)/3,mid=[x,ry(x,z),z];for(let i=0;i<3;i++)buildings.tri(vec[i],vec[(i+1)%3],mid,col.set(roofColor))}
  }
  if(d.city)for(let i=0;i+9<d.city.length;i+=10){const a=[d.city[i+1],d.city[i+2],d.city[i+3]],b=[d.city[i+4],d.city[i+5],d.city[i+6]],c=[d.city[i+7],d.city[i+8],d.city[i+9]],x=(a[0]+b[0]+c[0])/3,z=(a[2]+b[2]+c[2])/3;
   if(passBounds.some(q=>x>=q[0]-.5&&z>=q[1]-.5&&x<=q[2]+.5&&z<=q[3]+.5))continue;
   const farm=farmBounds.some(q=>x>=q[0]-1&&z>=q[1]-1&&x<=q[2]+1&&z<=q[3]+1);buildings.tri(a,b,c,col.set(farm?(d.city[i]?'#805242':'#917352'):(d.city[i]?'#8c4332':'#e6e2d8')))}
const trunks=[],pines=[],leaves=[],grasses=[];
  function scatter(poly,isForest){let ring=poly[0],xs=ring.map(v=>v[0]),zs=ring.map(v=>v[1]),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs),step=isForest?13:32;
   // Actual polygon mask; never populate water or outside the vegetation layer.
   for(let x=x0;x<x1;x+=step)for(let z=z0;z<z1;z+=step){let X=x+r()*step,Z=z+r()*step;if(!inPoly(X,Z,poly)||onRoad(X,Z)||blocked(X,Z,h(X,Z)+.2))continue;let y=h(X,Z);if(isForest){if(trunks.length>=3500)continue;let ht=9+r()*10,s=1+r()*.6,theta=r()*6.28,v=.75+r()*.35;trunks.push([X,y+ht*.27,Z,s,ht*.54,s,theta,v]);(r()<.5?pines:leaves).push([X,y+ht*.68,Z,ht*.22,ht*.78,ht*.22,theta,v])}else if(grasses.length<1600)grasses.push([X,y+.25,Z,1,1,1,r()*6.28,.8+r()*.4])}
   
  }
  for(const p of d.forest)scatter(p,true);for(const p of d.grass)scatter(p,false);
  roads.p=roads.p.concat(lines.p);roads.c=roads.c.concat(lines.c);roads.uv=roads.uv.concat(lines.uv);for(const [b,m] of [[green,solid],[roads,roadMat],[water,waterMat],[buildings,facade],[structures,solid]]){const mesh=b.mesh(m);if(mesh)group.add(mesh)}
  const stems=addInstances(group,treeTrunk,trunkMat,trunks);addInstances(group,conifer,pineMat,pines);addInstances(group,broadleaf,leafMat,leaves);addInstances(details,blade,grassMat,grasses);group.add(details);scene.add(group);return {group,details,d,stems}
 }
 async function ensure(t){if(loaded.has(t.id)||pending.has(t.id)||errors.has(t.id))return;pending.add(t.id);try{const d=await data.tile(t.id);loaded.set(t.id,build(t.id,d))}catch(e){errors.add(t.id);onError(e.message)}finally{pending.delete(t.id)}}
 function update(x,z){if(Math.hypot(x-gx,z-gz)>15){gx=x;gz=z;let r=random(Math.floor(x)*31+Math.floor(z)),count=0;for(let dx=-42;dx<42;dx+=1.2)for(let dz=-42;dz<42;dz+=1.2){let X=x+dx+r(),Z=z+dz+r();if(data.biome(X,Z)!==1||roadAt(X,Z))continue;dummy.position.set(X,data.height(X,Z)+.25,Z);dummy.scale.set(.6+r()*.45,.55+r()*.6,.6+r()*.5);dummy.rotation.set(0,r()*6.28,0);dummy.updateMatrix();nearGrass.setMatrixAt(count++,dummy.matrix)}nearGrass.count=count;nearGrass.instanceMatrix.needsUpdate=true}let needed=data.tiles.map(t=>[t,Math.hypot(t.center[0]-x,t.center[1]-z)]).sort((a,b)=>a[1]-b[1]);for(const [t,d] of needed){const m=loaded.get(t.id);if(m){m.group.visible=d<3900;m.details.visible=d<1550;if(m.stems)m.stems.visible=d<2100;if(d>5700){scene.remove(m.group);m.group.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh)o.geometry.dispose();if(o.isInstancedMesh)o.dispose()});loaded.delete(t.id);roadSegments.delete(t.id);collision.delete(t.id);roadIndices.delete(t.id)}}else if(d<3900&&pending.size<2)ensure(t)}}
 function nearest(x,z){let best=null,dist=Infinity;for(const segs of roadSegments.values())for(const [a,b,w,type,kind] of segs){if(kind||type==='path'||type==='track'||type==='motorway')continue;let dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);if(length<2)continue;let t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(length*length),.12,.88),X=a[0]+t*dx,Z=a[1]+t*dz,D=Math.hypot(X-x,Z-z)+(type==='service'?100:0);if(D>=dist)continue;for(let dir of [1,-1]){let vx=dx/length*dir,vz=dz/length*dir,clear=true;for(let step of [0,3,7,12,20]){let px=X+vx*step,pz=Z+vz*step;if(blocked(px,pz,data.height(px,pz)+.5)||data.biome(px,pz)===3){clear=false;break}}if(!clear)continue;dist=D;best={x:X,z:Z,angle:Math.atan2(vx,vz),dist:D};break}}return best}
 function blocked(x,z,y,vehicleHeight=2.65){for(const blocks of collision.values()){const a=blocks.get(Math.floor(x/30)+','+Math.floor(z/30));if(a)for(const b of a)if(y<data.height(x,z)+b.ht+2&&inPoly(x,z,b.p)){if(b.pass&&y+vehicleHeight<=data.height(x,z)+b.pass.clearance+.12&&!b.pass.lower.some(p=>inPoly(x,z,p)))continue;return true}}return false}
 function roadAt(x,z){const k=Math.floor(x/30)+','+Math.floor(z/30);for(const index of roadIndices.values()){const segs=index.get(k);if(!segs)continue;for(const [a,b,w,type,kind] of segs){if(kind==='tunnel')continue;if(segmentProjection(x,z,a,b).d<=w*.5+.2)return true}}return false}
 return {update,nearest,blocked,roadAt,async preload(x,z){const ts=data.tiles.map(t=>[t,Math.hypot(t.center[0]-x,t.center[1]-z)]).sort((a,b)=>a[1]-b[1]).slice(0,7);await Promise.all(ts.map(([t])=>ensure(t)))},tick(dt){waterTex.normalMap.offset.x+=dt*.009;waterTex.normalMap.offset.y+=dt*.004},get loaded(){return loaded.size}}
}
