// Apollo 11 SWC – independent required Level 4 research exhibit.
// All geometry and textures are generated locally; no loads or terrain edits.
// Historical basis: NASA SP-214 ch. 8; NASA Experiment Operations During
// Apollo EVAs (S-080); University of Bern, History of Space Research.
import * as THREE from 'three';
const W=.30,H=1.40,THICK=.000015,EXPOSURE=12,ROLL_TIME=2.6;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const TAU=Math.PI*2;
function hash(x,y,s=0){let h=Math.imul(x+31*s,374761393)+Math.imul(y-17*s,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;}
function noise(x,y,s){const i=Math.floor(x),j=Math.floor(y),u=ease(x-i),v=ease(y-j),a=hash(i,j,s),b=hash(i+1,j,s),c=hash(i,j+1,s),d=hash(i+1,j+1,s);return THREE.MathUtils.lerp(THREE.MathUtils.lerp(a,b,u),THREE.MathUtils.lerp(c,d,u),v);}
function texture(c,renderer,srgb,name){const t=new THREE.CanvasTexture(c);t.name=name;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;}
function pbrMaps(renderer,n,foil){
 const mk=()=>{const c=document.createElement('canvas');c.width=c.height=n;return c;};
 const a=mk(),b=mk(),c=mk(),ac=a.getContext('2d'),bc=b.getContext('2d'),cc=c.getContext('2d'),ai=ac.createImageData(n,n),bi=bc.createImageData(n,n),ci=cc.createImageData(n,n);
 const height=new Float32Array(n*n),name=foil?'SWC · 15 µm Aluminiumfolie':'SWC · eloxiertes Aluminium';
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x/n,v=y/n,i=y*n+x,k=4*i;
  let h,gray,rough;
  if(foil){
   // Low-amplitude, domain-warped creases and much finer horizontal rolling marks.
   // Albedo never paints dark triangles; changes are primarily in the surface normal.
   const warp=noise(u*4,v*8,41)-.5;
   const f=noise(u*5+warp*.7,v*20+warp*.8,11);
   const g=noise(u*15-v*14,v*35+u*3,27);
   const ridge=1-Math.abs(f*2-1),fine=1-Math.abs(g*2-1);
   const rolling=(hash(0,y,51)-.5)*.11+(hash(x>>6,y,55)-.5)*.021;
   const grain=(hash(x,y,6)-.5)*.032;
   h=.62*ridge+.17*fine+rolling+grain;
   gray=226+12*f+7*g+rolling*25+grain*25;
   rough=.85+.13*f+.015*rolling;
   // Reinforcing PTFE edge tape, lightly raised rather than painted black.
   if(u<.016||u>.984||v<.014||v>.986){h+=.13;gray=236+9*f;rough=.99;}
  }else{
   const brush=(hash(x,0,71)-.5)*.16+(hash(x,y>>6,73)-.5)*.035;
   const grain=(hash(x,y,7)-.5)*.03;
   h=brush+grain;gray=227+brush*50+grain*10;rough=.90+brush*.30;
  }
  height[i]=h;ai.data[k]=gray;ai.data[k+1]=gray+1;ai.data[k+2]=gray+3;ai.data[k+3]=255;
  ci.data[k]=ci.data[k+1]=ci.data[k+2]=255*clamp(rough);ci.data[k+3]=255;
 }
 const at=(x,y)=>height[clamp(y,0,n-1)*n+clamp(x,0,n-1)];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  let dx=(at(x-1,y-1)+2*at(x-1,y)+at(x-1,y+1)-at(x+1,y-1)-2*at(x+1,y)-at(x+1,y+1))*(foil?1.25:.7)/4;
  let dy=(at(x-1,y-1)+2*at(x,y-1)+at(x+1,y-1)-at(x-1,y+1)-2*at(x,y+1)-at(x+1,y+1))*(foil?.27:.7)/4;
  const d=1/Math.hypot(dx,dy,1),k=(y*n+x)*4;
  bi.data[k]=127.5*(dx*d+1);bi.data[k+1]=127.5*(dy*d+1);bi.data[k+2]=127.5*(d+1);bi.data[k+3]=255;
 }
 ac.putImageData(ai,0,0);bc.putImageData(bi,0,0);cc.putImageData(ci,0,0);
 if(foil){
  // The UV canvas is square but the physical foil is very narrow and tall.
  // Compensate the typographic aspect ratio. This is a model identification,
  // not an assertion that the original foil carried this exact inscription.
  ac.save();ac.translate(n*.5,0);ac.scale(H/W,1);ac.textAlign='center';ac.fillStyle='#4f5358';
  ac.font='600 9px monospace';ac.fillText('UNIV. BERN · SWC · APOLLO 11',0,25);
  ac.font='7px monospace';ac.fillText('S-080   |   1969',0,34);ac.restore();
  ac.strokeStyle='#85898b';ac.lineWidth=1.5;
  for(let j=0;j<=14;j++){const y=42+j*64;ac.beginPath();ac.moveTo(22,y);ac.lineTo(j%5===0?64:42,y);ac.stroke();}
  // Small reference-foil patches/pockets as indicated in the mission report.
  ac.fillStyle='rgba(255,255,255,.15)';ac.fillRect(755,51,159,23);ac.strokeStyle='rgba(100,104,109,.22)';ac.strokeRect(755,51,159,23);
 }
 return {map:texture(a,renderer,true,name+' · Albedo'),normalMap:texture(b,renderer,false,name+' · Sobel'),roughnessMap:texture(c,renderer,false,name+' · Rauheit')};
}
function groundSampler(world){
 // The existing terrain disables its raycast for interaction performance.
 // A read-only mesh proxy shares its *real* current geometry and matrix.
 const ray=new THREE.Raycaster(V(0,500,0),V(0,-1,0),0,1000),mat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
 const proxy=new THREE.Mesh(undefined,mat);proxy.matrixAutoUpdate=false;
 const tiles=world.regolith?.tiles??[],size=tiles[0]?.mesh?.geometry.parameters.width??12;
 const tileMap=new Map(tiles.map(t=>[t.x+','+t.z,t]));
 function tileAt(x,z){return tileMap.get(Math.floor(x/size)*size+','+Math.floor(z/size)*size)??null;}
 function sample(x,z){
  const t=tileAt(x,z),surface=t?.mesh??world.terrain;if(!surface?.geometry)return null;
  surface.updateWorldMatrix(true,false);proxy.geometry=surface.geometry;proxy.matrixWorld.copy(surface.matrixWorld);
  const p=world.root.localToWorld(V(x,0,z));ray.set(V(p.x,500,p.z),V(0,-1,0));
  const hit=ray.intersectObject(proxy,true)[0];
  return hit?{y:world.root.worldToLocal(hit.point.clone()).y,surface,geometry:surface.geometry}:null;
 }
 return {sample,dispose:()=>mat.dispose()};
}
function chooseSite(level,sampler){
 const {world}=level,s=world.sunDirection.clone().setY(0).normalize(),up=V(0,1,0);
 const actualRocks=world.root.children.filter(o=>o.isInstancedMesh&&o.name.startsWith('Mondgestein · '));
 const m=new THREE.Matrix4(),p=V(),positions=[];
 for(const rock of actualRocks)for(let j=0;j<rock.count;j++){rock.getMatrixAt(j,m);p.setFromMatrixPosition(m);if(Math.hypot(p.x,p.z)<7){positions.push({x:p.x,z:p.z,r:Math.max(Math.hypot(m.elements[0],m.elements[1],m.elements[2]),Math.hypot(m.elements[8],m.elements[9],m.elements[10]))});}}
 // Sunward western flank, visible approaching the LEM from the base.
 // Stay clear of both the flag and the bonus chest without changing any collider.
 for(const radius of [5.75,5.95,5.55,6.2,6.5,7,7.5,8])for(const deg of [54,45,35,25,15,0,-15,-25,-35,-45]){
  const p=s.clone().applyAxisAngle(up,deg*Math.PI/180).multiplyScalar(radius);
  if(Math.hypot(p.x-level.flag.site.x,p.z-level.flag.site.z)<2.25||Math.hypot(p.x-5,p.z-2.4)<1.8)continue;
  if(positions.some(r=>Math.hypot(p.x-r.x,p.z-r.z)<r.r+.60))continue;
  const hit=sampler.sample(p.x,p.z);if(!hit)continue;
  const nearby=[[-.30,0],[.30,0],[0,-.30],[0,.30]].map(([dx,dz])=>sampler.sample(p.x+dx,p.z+dz));
  if(nearby.some(h=>!h||Math.abs(h.y-hit.y)>.13))continue;
  return {x:p.x,z:p.z,hit};
 }
 // Relax slope tolerance only if all of the preferred sites are occupied.
 for(const radius of [6,7,8,9,10])for(let deg=-85;deg<=85;deg+=10){const p=s.clone().applyAxisAngle(up,deg*Math.PI/180).multiplyScalar(radius);if(Math.hypot(p.x-level.flag.site.x,p.z-level.flag.site.z)<2.25||Math.hypot(p.x-5,p.z-2.4)<1.8||positions.some(r=>Math.hypot(p.x-r.x,p.z-r.z)<r.r+.60))continue;const hit=sampler.sample(p.x,p.z);if(hit)return {x:p.x,z:p.z,hit};}
 return null;
}
export function createSolarWindExperiment(engine,level,envMap){
 const world=level.world,sampler=groundSampler(world),site=chooseSite(level,sampler);
 if(!site){sampler.dispose();console.warn('SWC: kein freier Bodenpunkt in LEM-Nähe');return {update(){},dispose(){},complete:false,phase:'unavailable'};}
 const root=new THREE.Group();root.name='Apollo 11 · Solar Wind Composition Experiment · Universität Bern';root.position.set(site.x,site.hit.y,site.z);world.root.add(root);
 const geos=new Set(),mats=new Set(),maps=pbrMaps(engine.renderer,1024,true),mastMaps=pbrMaps(engine.renderer,512,false);
 function material(m){mats.add(m);return m;}
 const foilMat=material(new THREE.MeshPhysicalMaterial({color:0xeef2f5,...maps,metalness:.94,roughness:.22,clearcoat:.35,clearcoatRoughness:.16,normalScale:new THREE.Vector2(.63,.63),envMap,envMapIntensity:1.3,side:THREE.DoubleSide}));
 foilMat.name='Hochreines Aluminium · 15 µm / Apollo 11';
 const mastMat=material(new THREE.MeshStandardMaterial({color:0xcfd4da,...mastMaps,metalness:.85,roughness:.36,envMap,envMapIntensity:1.05,normalScale:new THREE.Vector2(.55,.55)}));
 const metal=material(new THREE.MeshStandardMaterial({color:0xb6bec5,metalness:.88,roughness:.30,envMap}));
 const dark=material(new THREE.MeshStandardMaterial({color:0x555c61,metalness:.72,roughness:.43,envMap}));
 const seal=material(new THREE.MeshStandardMaterial({color:0x34383a,roughness:.86}));
 const dust=material(new THREE.MeshStandardMaterial({color:0x585653,roughness:.98,metalness:0,vertexColors:true,side:THREE.DoubleSide}));
 const rollMat=material(new THREE.MeshPhysicalMaterial({color:0xdce1e5,metalness:.94,roughness:.27,normalMap:mastMaps.normalMap,normalScale:new THREE.Vector2(.25,.25),envMap,envMapIntensity:1.2,clearcoat:.25}));
 function mesh(parent,g,m,x=0,y=0,z=0,cast=true){
  geos.add(g);const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;parent.add(o);return o;
 }
 function cyl(p,r1,r2,len,m,x=0,y=0,z=0,axis='y',segments=28){
  const o=mesh(p,new THREE.CylinderGeometry(r1,r2,len,segments),m,x,y,z);
  if(axis==='x')o.rotation.z=-Math.PI/2;if(axis==='z')o.rotation.x=Math.PI/2;return o;
 }
 function atRod(parent,a,b,r,m,segments=20){
  const d=b.clone().sub(a),o=cyl(parent,r,r,d.length(),m,0,0,0,'y',segments);
  o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o;
 }
 // Five visible nested tube segments: 40 mm lower diameter, each narrower.
 const assembly=new THREE.Group();assembly.name='SWC · ausziehbarer Teleskopmast';root.add(assembly);
 const tubes=[],locks=[];
 const intervals=[[0,.348,.020],[.325,.638,.0173],[.615,.930,.0147],[.907,1.217,.0121],[1.194,1.484,.0096]];
 for(const [lo,hi,r] of intervals){
  const part=new THREE.Group();assembly.add(part);tubes.push({part,lo}); 
  cyl(part,r,r,hi-lo,mastMat,0,(hi+lo)/2,0);
  if(hi<1.48){
   cyl(part,r+.003,r+.003,.035,metal,0,hi-.016,0);
   cyl(part,r+.0034,r+.0034,.004,dark,0,hi+.001,0);
   const screw=new THREE.Group();screw.position.set(r+.001,hi-.018,0);part.add(screw);locks.push(screw);
   atRod(screw,V(),V(.017,0,0),.0037,metal);
   cyl(screw,.008,.008,.012,dark,.021,0,0,'x',20);
   for(let j=0;j<10;j++){const t=j*TAU/10;atRod(screw,V(.016,.0078*Math.cos(t),.0078*Math.sin(t)),V(.027,.0078*Math.cos(t),.0078*Math.sin(t)),.0008,metal,6);}
  }
 }
 cyl(assembly,.019,.002,.12,metal,0,-.055,0);cyl(assembly,.021,.021,.025,dark,0,.018,0);
 cyl(tubes[4].part,.012,.012,.012,metal,0,1.480,0);
 const hardware=new THREE.Group();assembly.add(hardware);
 // Perfect normal incidence at the existing 25-degree solar elevation. The
 // mast stays vertical; short articulated top/bottom outriggers hold the sail.
 const sun=world.sunDirection.clone().normalize(),up=V(0,1,0).addScaledVector(sun,-sun.y).normalize(),right=up.clone().cross(sun).normalize();
 const frame=new THREE.Group();frame.name='SWC · Folienrahmen, Normale zur Sonne';
 frame.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right,up,sun));
 frame.position.copy(V(0,.78,0).addScaledVector(right,.205).addScaledVector(up,H/2));hardware.add(frame);
 const local=(x,y,z)=>V(x,y,z).applyQuaternion(frame.quaternion).add(frame.position);
 const upper=local(-.175,0,0),lower=local(-.165,-H,0);
 const clampTop=V(0,upper.y,0),clampBottom=V(0,lower.y,0);
 cyl(hardware,.017,.017,.038,metal,0,clampTop.y,0);
 cyl(hardware,.026,.026,.030,metal,0,clampBottom.y,0);
 atRod(hardware,clampTop,upper,.007,metal);mesh(hardware,new THREE.SphereGeometry(.011,16,10),metal,...upper.toArray());
 const stay=new THREE.Group();stay.position.copy(clampBottom);hardware.add(stay);
 const stayEnd=lower.clone().sub(clampBottom);atRod(stay,V(),stayEnd,.0065,metal);
 mesh(stay,new THREE.SphereGeometry(.010,16,10),dark,...stayEnd.toArray());
 // Upper reel and hand crank, with separate end caps and axle.
 const reel=new THREE.Group();reel.name='SWC · Folien-Aufrollmechanismus';frame.add(reel);
 const reelR=.014,reelSpool=cyl(reel,reelR,reelR,.310,rollMat,0,0,0,'x',48);
 cyl(frame,.018,.018,.014,metal,-.162,0,0,'x');cyl(frame,.018,.018,.014,metal,.162,0,0,'x');
 cyl(frame,.007,.007,.035,metal,.183,0,0,'x');
 const crank=new THREE.Group();crank.position.x=.194;reel.add(crank);
 atRod(crank,V(),V(0,.042,0),.0045,metal);cyl(crank,.007,.007,.027,seal,.010,.042,0,'x',16);
 // The lower stiffener rises with the moving remaining sheet.
 const bottom=new THREE.Group();bottom.name='SWC · untere Spannstange';frame.add(bottom);
 cyl(bottom,.0045,.0045,.328,metal,0,0,0,'x',24);
 cyl(bottom,.0065,.0065,.010,dark,-.162,0,0,'x');cyl(bottom,.0065,.0065,.010,dark,.162,0,0,'x');
 const cols=32,rows=96,foilGeo=new THREE.PlaneGeometry(W,H,cols,rows),positions=foilGeo.attributes.position,uv=foilGeo.attributes.uv;
 positions.setUsage(THREE.DynamicDrawUsage);uv.setUsage(THREE.DynamicDrawUsage);
 const foil=mesh(frame,foilGeo,foilMat);foil.name='SWC · 30 × 140 cm Aluminiumfolie';foil.frustumCulled=false;foil.raycast=()=>{};
 const proxy=mesh(frame,new THREE.BoxGeometry(.334,1,.062),material(new THREE.MeshBasicMaterial({visible:false})),0,-H*.5,.012,false);proxy.receiveShadow=false;proxy.userData.noCollider=true;
 function shape(progress){
  const length=H*(1-progress),r=Math.sqrt(reelR*reelR+H*progress*THICK/Math.PI);
  reelSpool.scale.x=reelSpool.scale.z=r/reelR; // cylinder local Y is its axis
  reel.rotation.x=-H*progress/((reelR+r)*.5);
  foil.visible=length>.002;proxy.visible=foil.visible;
  if(foil.visible){
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=i/cols,v=j/rows,k=j*(cols+1)+i,x=(u-.5)*W,y=-v*length;
    const sheet=Math.sin(Math.PI*u)*Math.sin(Math.PI*v);
    const bow=.00115*sheet+.00032*sheet*Math.sin(TAU*(3.1*u-7.6*v)+.8*Math.sin(v*15))+.00023*sheet*Math.sin(TAU*(6.2*u+3.1*v));
    positions.setXYZ(k,x,y,r+bow);uv.setXY(k,u,(1-v)*(1-progress));
   }
   positions.needsUpdate=true;uv.needsUpdate=true;foilGeo.computeVertexNormals();foilGeo.computeBoundingBox();foilGeo.computeBoundingSphere();
   proxy.position.y=-length/2;proxy.scale.y=length;
  }
  bottom.position.set(0,-length,r);
 }
 shape(1);
 // Tiny disturbed regolith mound independent of the original terrain.
 // Its perimeter conforms to the actual surrounding triangles, not a level disc.
 const rings=6,segments=48,ringR=.096,vertices=[],colours=[],indices=[];
 const edgeRadius=a=>ringR*(1+.09*Math.sin(5*a+.9)+.09*Math.sin(9*a+1.7)+.10*Math.cos(3*a));
 for(let j=0;j<=rings;j++)for(let i=0;i<=segments;i++){
  const u=j/rings,a=(i%segments)/segments*TAU,r=.019+u*(edgeRadius(a)-.019),x=r*Math.cos(a),z=r*Math.sin(a);
  const grain=hash(i%segments,j,15);
  vertices.push(x,0,z);const c=.88+.16*grain;colours.push(c,c,c);
  if(j<rings&&i<segments){const k=j*(segments+1)+i;indices.push(k,k+segments+1,k+1,k+1,k+segments+1,k+segments+2);}
 }
 const moundGeo=new THREE.BufferGeometry();moundGeo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));moundGeo.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));moundGeo.setIndex(indices);
 const mound=mesh(root,moundGeo,dust);mound.name='SWC · lokal aufgeworfener Regolith';mound.raycast=()=>{};
 function moundGround(){
  const p=moundGeo.attributes.position,edge=[];
  // The mast uses the exact terrain hit. At this centimetric scale an
  // eight-ray radial interpolation also conforms the decorative dust pile
  // to the slope without hundreds of full-detail raycasts on an LOD swap.
  for(let i=0;i<8;i++){const a=i*TAU/8,r=edgeRadius(a);edge.push(sampler.sample(site.x+r*Math.cos(a),site.z+r*Math.sin(a))?.y??root.position.y);}
  for(let j=0;j<=rings;j++)for(let i=0;i<=segments;i++){
   const k=j*(segments+1)+i,a=i/segments*TAU,u=j/rings,f=(i%segments)*8/segments,l=Math.floor(f),h=THREE.MathUtils.lerp(edge[l],edge[(l+1)%8],f-l);
   const r=Math.hypot(p.getX(k),p.getZ(k)),g=THREE.MathUtils.lerp(root.position.y,h,r/edgeRadius(a));
   p.setY(k,g-root.position.y-.004+.021*Math.sin(Math.PI*u)**1.25*(.68+.65*hash(i%segments,j,17)));
  }
  p.needsUpdate=true;moundGeo.computeVertexNormals();moundGeo.computeBoundingSphere();moundGeo.computeBoundingBox();
 }
 moundGround();
 // A compact SWC transport case on the lunar ground, independent of terrain.
 const chest=new THREE.Group();chest.name='SWC · Transportkiste';root.add(chest);
 const away=V(site.x,0,site.z).normalize();
 chest.position.copy(away.clone().multiplyScalar(.78));
 const chestGround=sampler.sample(site.x+chest.position.x,site.z+chest.position.z);
 chest.position.y=(chestGround?.y??site.hit.y)-site.hit.y;
 const caseMat=material(new THREE.MeshStandardMaterial({color:0x8f999d,metalness:.64,roughness:.43,envMap}));
 const lining=material(new THREE.MeshStandardMaterial({color:0x3c4144,roughness:.9}));
 function cub(p,w,h,d,m,x=0,y=0,z=0){return mesh(p,new THREE.BoxGeometry(w,h,d),m,x,y,z);}
 cub(chest,.57,.035,.34,caseMat,0,.035,0);
 for(const x of [-.276,.276])cub(chest,.018,.145,.34,caseMat,x,.11,0);
 for(const z of [-.161,.161])cub(chest,.57,.145,.018,caseMat,0,.11,z);
 cub(chest,.525,.045,.29,lining,0,.073,0);
 for(const x of [-.19,.19])for(const z of [-.11,.11])cub(chest,.065,.025,.055,dark,x,.012,z);
 const lid=new THREE.Group();lid.position.set(0,.185,-.17);chest.add(lid);
 cub(lid,.58,.032,.35,caseMat,0,.016,.175);
 for(const x of [-.205,.205]){cyl(chest,.014,.014,.065,metal,x,.18,-.17,'x');cub(lid,.048,.064,.016,dark,x,-.018,.348);}
 const labelCanvas=document.createElement('canvas');labelCanvas.width=512;labelCanvas.height=128;
 const lc=labelCanvas.getContext('2d');lc.fillStyle='#e1e3db';lc.fillRect(0,0,512,128);lc.fillStyle='#18252c';lc.textAlign='center';lc.font='bold 39px sans-serif';lc.fillText('SWC · BERN',256,51);lc.font='25px sans-serif';lc.fillText('APOLLO 11 · 1969',256,93);
 const labelMap=texture(labelCanvas,engine.renderer,true,'SWC Transportkiste');
 const plaque=mesh(lid,new THREE.PlaneGeometry(.31,.078),material(new THREE.MeshBasicMaterial({map:labelMap})),0,.033,.175);plaque.rotation.x=-Math.PI/2;
 // The actual telescopic segments slide, their locking screws turn, and the
 // assembly moves from the case to its raycast-confirmed planting point.
 assembly.visible=false;hardware.visible=false;mound.visible=false;
 const packed=new THREE.Group();chest.add(packed);
 cyl(packed,.021,.021,.348,mastMat,0,.119,0,'x');
 cyl(packed,.022,.022,.31,rollMat,0,.119,.095,'x');
 for(const x of [-.165,.165])cyl(packed,.025,.025,.018,metal,x,.119,.095,'x');
 packed.visible=false;
 function extend(progress){for(let i=0;i<tubes.length;i++){const {part,lo}=tubes[i];part.position.y=-lo*(1-ease(clamp(progress*4-(i-1))));}}
 function lock(progress){for(let i=0;i<locks.length;i++){const t=ease(clamp(progress*4-i));locks[i].rotation.x=t*TAU*1.5;locks[i].position.x=intervals[i][2]+.001+.006*(1-t);}}
 extend(0);lock(0);
 const packedPos=chest.position.clone().add(V(-.174,.119,0));
 const raised=chest.position.clone().add(V(-.70,.92,0));
 const plantStart=V(-.52,.95,0);
 // Large non-modal, proximity-dismissed information card. It can always be
 // reopened by clicking the planted mast, including after the bonus is done.
 const hud=document.createElement('aside');hud.setAttribute('role','status');hud.style.cssText='position:fixed;z-index:11;left:50%;bottom:56px;transform:translateX(-50%);width:min(660px,calc(100vw - 52px));max-height:50vh;overflow:auto;display:none;pointer-events:none;background:rgba(12,25,34,.96);color:#f1f7f8;border:1px solid #83a3b1;border-radius:10px;padding:18px 23px;font:20px/1.45 system-ui;box-shadow:0 5px 24px #0009';
 const title=document.createElement('strong');title.textContent='Sonnenwindexperiment · Universität Bern';title.style.cssText='display:block;color:#bce8ed;font-size:24px;margin-bottom:9px';
 const body=document.createElement('div'),meter=document.createElement('progress');meter.max=EXPOSURE;meter.value=0;meter.style.cssText='display:none;width:100%;height:13px;margin-top:12px;accent-color:#88d9c5';hud.append(title,body,meter);document.body.append(hud);
 const history='1969 stellte Buzz Aldrin das Sonnenwindsegel der Universität Bern auf. Prof. Johannes Geiss und sein Team untersuchten damit Teilchen der Sonne.';
 const lesson=history+' Der Sonnenwind besteht aus winzigen geladenen Teilchen. Einige blieben in der dünnen Aluminiumfolie stecken. Nach 77 Minuten wurde das Segel eingerollt und zur Erde gebracht. Dort konnten Forschende unter anderem Helium, Neon und Argon nachweisen. Im Spiel dauert die Messung 12 Sekunden.';
 let phase='ready',clock=0,disposed=false,lastText='',lastMeter=-1,ground=site.hit,infoOpen=false;
 const hints={ready:'SWC Bern · Transportkiste öffnen',opening:'SWC · Kiste öffnen',lifting:'SWC · Mast entnehmen',extending:'SWC · Teleskopmast ausziehen',locking:'SWC · Rohrsegmente fixieren',planting:'SWC · Mast aufstellen',unrolling:'SWC · Folie ausrollen',exposing:'SWC · Sonnenwind wird gesammelt',rolling:'SWC · Folie wird eingerollt',done:'SWC · Sonnenwindexperiment – Informationen lesen'};
 const next={opening:['lifting',.8],lifting:['extending',1.15],extending:['locking',2.0],locking:['planting',1.0],planting:['unrolling',1.45],unrolling:['exposing',1.7],exposing:['rolling',EXPOSURE],rolling:['done',ROLL_TIME]};
 function setPhase(n){phase=n;clock=0;const o=engine.objects.get(root);if(o)o.hoverHint=hints[phase];}
 function click(){
  if(disposed||!level.wearingSuit||engine.held||engine.labWork)return;
  infoOpen=true;
  if(phase==='ready'){setPhase('opening');engine.audio.play('click');}
 }
 engine.register(root,{solid:false,interactive:true,silentClick:true,allowAfterComplete:true,hoverHint:hints.ready,onClick:click});
 function pose(p,t){
  const f=ease(t),v=assembly.position;
  if(p==='opening'){lid.rotation.x=-1.83*f;packed.visible=true;}
  if(p==='lifting'){packed.visible=false;assembly.visible=true;assembly.rotation.z=-Math.PI/2;v.copy(packedPos).lerp(raised,f);}
  if(p==='extending'){extend(f);v.copy(raised).lerp(plantStart,f);}
  if(p==='locking'){lock(t);}
  if(p==='planting'){assembly.rotation.z=-Math.PI/2*(1-f);v.copy(plantStart).lerp(V(),f);mound.visible=t>=.95;}
  if(p==='unrolling'){hardware.visible=true;stay.visible=true;shape(1-f);}
  if(p==='rolling'){
   const release=ease(t/.135),progress=ease((t-.135)/.865);
   const end=stayEnd.clone().lerp(V(0,stayEnd.length(),0),release).normalize();
   stay.quaternion.setFromUnitVectors(stayEnd.clone().normalize(),end);
   shape(progress);
  }
  if(p==='done'){shape(1);engine.audio.play('confirm');}
 }
 function renderHud(active){
  const camera=engine.camera.position,near=active&&level.wearingSuit&&Math.hypot(camera.x-site.x,camera.z-site.z)<4.0;
  if(!near)infoOpen=false;
  hud.style.display=near&&infoOpen&&!engine.dialogOpen&&!engine.labWork?'block':'none';if(!near||!infoOpen)return;
  const text=phase==='exposing'?'Die Folie sammelt Teilchen des Sonnenwinds. Auf dem Mond dauerte die Messung 77 Minuten. Noch '+Math.ceil(Math.max(0,EXPOSURE-clock))+' Sekunden.':phase==='done'?lesson:phase==='rolling'?'Die Folie wird automatisch aufgerollt, damit die eingefangenen Teilchen auf der Erde untersucht werden können.':phase==='ready'?history:hints[phase]+' …';
  if(text!==lastText){lastText=text;body.textContent=text;}
  meter.style.display=phase==='exposing'?'block':'none';if(phase==='exposing'&&Math.abs(clock-lastMeter)>.04){meter.value=Math.min(clock,EXPOSURE);lastMeter=clock;}
 }
 function update(dt,active=true){
  if(disposed)return;
  if(ground.surface.geometry!==ground.geometry){const h=sampler.sample(site.x,site.z);if(h){ground=h;root.position.y=h.y;moundGround();}}
  if(active&&next[phase]){
   let remaining=Math.max(0,dt);
   // Carry over frame-time at every phase boundary; exposure is exactly 12 s.
   while(next[phase]){
    const [n,duration]=next[phase],step=Math.min(remaining,duration-clock);
    clock+=step;remaining-=step;pose(phase,clock/duration);
    if(clock>=duration-1e-7){setPhase(n);if(n==='done')pose(n,1);}
    else break;
    if(remaining<=0)break;
   }
  }
  renderHud(active);
 }
 return {root,frame,foil,site,click,update,get phase(){return phase;},get complete(){return phase==='done';},dispose(){
  if(disposed)return;disposed=true;hud.remove();engine.objects.delete(root);root.removeFromParent();sampler.dispose();
  for(const g of geos)g.dispose();for(const m of mats)m.dispose();for(const t of [...Object.values(maps),...Object.values(mastMaps),labelMap])t.dispose();
 }};
}
