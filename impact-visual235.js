import {THREE} from './engine.js?v=5.25';
import {FIELD_SIZE,IMPACT_R,random,smooth,clamp,ballistic} from './impact-physics.js?v=1.88';
import {lunarSurfaceMaterial} from './impact-material217.js?v=2.17';
import {launchVelocity} from './impact-motion205.js';
import {frontArrival,waveExtent} from './impact-wave203.js';
import {makeCloudField} from './impact-effects.js?v=2.03';
const H=FIELD_SIZE/2,TAU=2*Math.PI;
export function makeShockDome(field,engine,bounds){
 const extent=waveExtent(bounds);
 const uniform={alpha:{value:0},time:{value:0},background:{value:null},hasImage:{value:0}};
 const material=new THREE.ShaderMaterial({uniforms:uniform,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.NormalBlending,
  vertexShader:`varying vec3 n,v,p;varying vec4 clip;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);p=position;n=normalize(normalMatrix*normal);v=normalize(-mv.xyz);clip=projectionMatrix*mv;gl_Position=clip;}`,
  fragmentShader:`uniform float alpha,time,hasImage;uniform sampler2D background;varying vec3 n,v,p;varying vec4 clip;
   void main(){vec3 N=normalize(n);float fres=pow(1.-abs(dot(N,normalize(v))),3.);float foot=exp(-p.y*5.);float ripples=.78+.22*sin(p.y*65.+time*12.+p.x*8.);
    float a=alpha*(.09+.44*fres+.19*foot)*ripples;vec2 uv=clip.xy/clip.w*.5+.5;vec2 offset=N.xy*(.004+.009*fres)*alpha;
    vec3 refracted=texture2D(background,clamp(uv+offset,.002,.998)).rgb;
    vec3 col=mix(vec3(.58,.47,.37),refracted,hasImage*.86)+fres*vec3(.18,.12,.06);
    gl_FragColor=vec4(col,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
 const dome=new THREE.Mesh(new THREE.SphereGeometry(1,96,34,0,TAU,0,Math.PI*.5),material);dome.name='Kompressionsfront · Fresnel-Druckwelle';dome.position.y=.012;dome.visible=false;dome.raycast=()=>{};dome.renderOrder=4;field.add(dome);
 let target=null;const size=new THREE.Vector2();
 function capture(){
  if(!dome.visible)return;
  const r=engine.renderer,old=r.getRenderTarget();if(old)return;
  // Real image behind the front: separate half-resolution target, never sample the active framebuffer.
  r.getDrawingBufferSize(size);const w=Math.max(1,Math.round(size.x*.5)),h=Math.max(1,Math.round(size.y*.5));
  if(!target){target=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,depthBuffer:true});uniform.background.value=target.texture;}
  else if(target.width!==w||target.height!==h)target.setSize(w,h);
  const priorShadow=r.shadowMap.autoUpdate;dome.visible=false;
  try{r.setRenderTarget(target);r.shadowMap.autoUpdate=false;r.render(engine.scene,engine.camera);uniform.hasImage.value=1;}
  catch(e){uniform.hasImage.value=0;}finally{r.setRenderTarget(old);r.shadowMap.autoUpdate=priorShadow;dome.visible=true;}
 }
 return {dome,capture,update(t,r){const a=smooth(0,.035,t)*(1-smooth(extent,extent+1.2,r));dome.visible=a>.002;dome.scale.set(r,Math.max(.08,r*.52),r);uniform.alpha.value=a;uniform.time.value=t;},hide(){dome.visible=false;},dispose(){target?.dispose();dome.geometry.dispose();material.dispose();dome.removeFromParent();}};
}
// Five irregular whorls of branches with serrated, tapering needles.
// Only two instanced draw calls for the whole forest; trunk/crown lean together.
function pineGeometry(){
 const verts=[],idx=[],uv=[],rings=13;
 for(let tier=0;tier<8;tier++){
  const y=.18+tier*.092,rad=.32*(1-tier*.107),angle=tier*1.93;
  const base=verts.length/3;
  for(let j=0;j<4;j++)for(let i=0;i<rings;i++){
   const a=i/rings*TAU+angle,r=rad*[.32,1,.64,.035][j]*(.82+.18*Math.sin(i*4.2+tier*9.3));
   verts.push(Math.cos(a)*r,y+[0,.04,.092,.22][j]+(j===1?.026*Math.sin(i*3.8+tier):0),Math.sin(a)*r);uv.push(i/rings,j/3);
  }
  for(let j=0;j<3;j++)for(let i=0;i<rings;i++){
   const a=base+j*rings+i,b=base+j*rings+(i+1)%rings,c=b+rings,d=a+rings;idx.push(a,d,b,b,d,c);
  }
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
export function makeImpactForest(field,height,camera,bounds){
 const rng=random(195517),count=960,treeG=new THREE.CylinderGeometry(.026,.067,1,7),crownG=pineGeometry();
 const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');ctx.fillStyle='#a2ad98';ctx.fillRect(0,0,256,256);
 for(let j=0;j<2300;j++){const x=rng()*256,y=rng()*256,l=2+rng()*8;ctx.strokeStyle=rng()>.44?'#d2d7c7':'#606d59';ctx.lineWidth=.5+rng()*.75;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(rng()-.5)*l,y-l);ctx.stroke();}
 const foliage=new THREE.CanvasTexture(c);foliage.colorSpace=THREE.SRGBColorSpace;foliage.anisotropy=4;
 const bark=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.97}),leaves=new THREE.MeshStandardMaterial({color:0xffffff,map:foliage,roughness:.96,side:THREE.DoubleSide,flatShading:true});
 const trunks=new THREE.InstancedMesh(treeG,bark,count),crowns=new THREE.InstancedMesh(crownG,leaves,count);
 trunks.name='Mini-Wald · Stämme';crowns.name='Mini-Wald · Nadelbaumkronen';for(const m of [trunks,crowns]){m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;m.castShadow=false;m.receiveShadow=true;m.raycast=()=>{};field.add(m);}
 const plane=new THREE.PlaneGeometry(1,1),flameMat=new THREE.ShaderMaterial({uniforms:{time:{value:0}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
 vertexShader:`varying vec2 p;varying float seed;void main(){p=uv;seed=instanceMatrix[3].x*17.1+instanceMatrix[3].z*9.1;vec4 mv=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);mv.xy+=(position.xy)*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`uniform float time;varying vec2 p;varying float seed;void main(){float y=p.y;float turbulence=sin(y*19.-time*8.+seed)+.5*sin(y*39.-time*15.+seed*3.);
 float x=abs(p.x-.5+.065*turbulence*y);float core=exp(-x*x/(.041*(1.-y)+.0009));float a=core*smoothstep(0.,.14,y)*(1.-smoothstep(.45,1.,y))*(.62+.38*sin(y*18.-time*11.+seed));
 vec3 c=mix(vec3(3.8,.57,.035),vec3(6.,2.5,.62),core*(1.-y));gl_FragColor=vec4(c,a*.72);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const flames=new THREE.InstancedMesh(plane,flameMat,350*3);flames.name='Waldbrand · mehrschichtige Flammen';flames.frustumCulled=false;flames.raycast=()=>{};flames.renderOrder=6;flames.instanceMatrix.setUsage(THREE.DynamicDrawUsage);field.add(flames);
 const smoke=makeCloudField(field,camera,350*4);smoke.o.name='Waldbrand · aufsteigender Russ und Rauch';smoke.o.renderOrder=7;
 const items=[];for(let i=0;i<count;i++){
  let x,z;do{x=(rng()-.5)*9.12;z=(rng()-.5)*9.12;}while(rng()>.27+.68*Math.abs(Math.sin(x*1.45+z*.7)*Math.cos(z*1.51-x*.81)));
  items.push({x,z,r:Math.hypot(x,z),arrival:frontArrival(Math.hypot(x,z)),s:.17+.24*rng()**1.4,variation:rng(),angle:rng()*TAU,seed:rng()*100,tile:Math.floor(rng()*16),duration:12+14*rng()});
 }
 // Same uprooting selection and original forest. Choose a free trajectory
 // and frictional stopping point before launching; never clamp x/z in flight.
 // A separate PRNG leaves all original tree, shrub and flame seeds intact.
 const floorY=-field.position.y, vaporRadius=IMPACT_R*1.16,throwRng=random(217731);
 const rayExit=(x,z,dx,dz,minX,maxX,minZ,maxZ)=>Math.min(
  dx>1e-8?(maxX-x)/dx:dx< -1e-8?(minX-x)/dx:Infinity,
  dz>1e-8?(maxZ-z)/dz:dz< -1e-8?(minZ-z)/dz:Infinity);
 for(let i=0;i<items.length;i++){
  const p=items[i],edge=Math.max(Math.abs(p.x),Math.abs(p.z));
  p.throwDist=0;
  if(i>=350||edge<3.15||p.variation<.35)continue;
  const azimuth=Math.atan2(p.x,p.z)+(throwRng()-.5)*.65,dx=Math.sin(azimuth),dz=Math.cos(azimuth);
  const exit=rayExit(p.x,p.z,dx,dz,-H-.25,H+.25,-H-.25,H+.25);
  // Only real lab walls constrain trajectories. Reserve space for the
  // independently scattered branches; do not place an object on the boundary.
  const wall=rayExit(p.x,p.z,dx,dz,bounds.minX+.65,bounds.maxX-.65,bounds.minZ+.65,bounds.maxZ-.65);
  const available=wall-exit;
  if(available<=.08)continue;
  // Sample a broad, continuous distribution throughout the available floor,
  // not the minimum of an arbitrary rectangular limit and a desired range.
  // All quantiles remain separated, including near real walls.
  const extra=available*(.06+.86*Math.pow(throwRng(),1.35));
  p.throwDist=exit+extra;
  p.throwAngle=azimuth;
  p.flightDist=exit+extra*(.55+.30*throwRng());
  p.flightTime=.94+.23*p.variation;
  // Constant horizontal flight velocity continues into a decelerating
  // slide. Different slide distances yield different effective friction.
  p.slideTime=2*(p.throwDist-p.flightDist)*p.flightTime/p.flightDist;
  p.restAt=p.flightTime+p.slideTime;
  p.launch={x:p.x,y:height(p.x,p.z),z:p.z};
  p.land={x:p.x+dx*p.flightDist,y:floorY,z:p.z+dz*p.flightDist};
  p.velocity=launchVelocity('earth',p.launch,p.land,p.flightTime);
 }
 const pivot=new THREE.Object3D(),dummy=new THREE.Object3D(),matrix=new THREE.Matrix4(),col=new THREE.Color(),burnt=new THREE.Color(0x201c18),axis=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
 // The intact tree ceases to exist as soon as it is torn from the ground.
 // Independent jagged splinters and ripped foliage spin about all three axes.
 // Separate randomness means the original forest, fire and smoke are unchanged.
 const splinterGeo=new THREE.CylinderGeometry(.044,.085,1,5,1,false);
 const sp=splinterGeo.attributes.position;for(let i=0;i<sp.count;i++){const x=sp.getX(i),y=sp.getY(i),z=sp.getZ(i);sp.setXYZ(i,x*(1+.32*Math.sin(z*83+y*9)),y+.15*Math.sin(x*71+z*42),z*(1+.27*Math.cos(x*89)));}splinterGeo.computeVertexNormals();
 const shredGeo=new THREE.IcosahedronGeometry(1,1),sh=shredGeo.attributes.position;for(let i=0;i<sh.count;i++){const x=sh.getX(i),y=sh.getY(i),z=sh.getZ(i),r=.76+.28*Math.sin(x*14+y*8+z*12)+.18*Math.cos(z*23-x*12);sh.setXYZ(i,x*r,y*r,z*r);}shredGeo.computeVertexNormals();
 const splinters=new THREE.InstancedMesh(splinterGeo,bark,350*3),shreds=new THREE.InstancedMesh(shredGeo,leaves,350*5);
 splinters.name='Druckwelle · zerrissene Stamm- und Astsplitter';shreds.name='Druckwelle · einzelne zerfetzte Kronenstücke';
 for(const m of [splinters,shreds]){m.count=0;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;m.castShadow=false;m.receiveShadow=true;m.raycast=()=>{};field.add(m);}
 const debrisRng=random(211970);
 for(const p of items)if(p.throwDist)p.pieces=Array.from({length:8},(_,i)=>({a:debrisRng()*TAU,spread:.12+debrisRng()*.20,h:.12+debrisRng()*.30,spinX:(debrisRng()-.5)*30,spinY:(debrisRng()-.5)*38,spinZ:(debrisRng()-.5)*34,angle:debrisRng()*TAU,offset:(debrisRng()-.5)*.095,sz:.55+debrisRng()*.66,wood:i<3}));

 const brush=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,flatShading:true}),680);
 brush.name='Mini-Wald · Unterholz und kleine Felsen';brush.frustumCulled=false;brush.raycast=()=>{};field.add(brush);
 const shrubs=Array.from({length:brush.count},()=>({x:(rng()-.5)*9.1,z:(rng()-.5)*9.1,s:.009+.025*rng(),tint:rng(),a:rng()*TAU}));for(let i=0;i<shrubs.length;i++){shrubs[i].arrival=frontArrival(Math.hypot(shrubs[i].x,shrubs[i].z));brush.setColorAt(i,new THREE.Color(shrubs[i].tint>.24?0x46572c:0x8b806c));}
 function set(t,age=0,allowFire=true){
  flameMat.uniforms.time.value=Math.max(0,t);const list=[];let woodCount=0,leafCount=0;flames.visible=allowFire&&t>=0&&t<33&&age<.99;crowns.visible=trunks.visible=age<.999;
  for(let i=0;i<count;i++){
   const p=items[i],elapsed=t-p.arrival,restAt=p.restAt??.63,
    burnElapsed=elapsed-restAt,inside=p.r<=vaporRadius;
   // The freshly uprooted trees remain green and unlit in flight. Burning,
   // blackening, smoke and loss of mass share the time since coming to rest.
   const vanish=t<0?0:inside?1:p.throwDist?smooth(3.0,8.5,burnElapsed):smooth(p.duration*.42,p.duration,burnElapsed);
   const s=p.s*.36*(1-vanish)*(1-smooth(.18,.88,age));
   const a=p.throwDist&&elapsed>=0?p.throwAngle:Math.atan2(p.x,p.z),q=t<0?0:smooth(0,restAt,elapsed);
   if(p.throwDist&&elapsed>=0){
    if(elapsed<p.flightTime){const f=ballistic('earth',elapsed,p.launch,p.velocity);pivot.position.set(f.x,f.y,f.z);}
    else{
     const u=clamp((elapsed-p.flightTime)/p.slideTime),slide=p.flightDist+(p.throwDist-p.flightDist)*(1-(1-u)*(1-u));
     pivot.position.set(p.x+Math.sin(a)*slide,floorY,p.z+Math.cos(a)*slide);
    }
   }else{
    const xx=p.x+Math.sin(a)*q*.085,zz=p.z+Math.cos(a)*q*.085;
    pivot.position.set(xx,height(xx,zz),zz);
   }
   const torn=!!p.throwDist&&elapsed>=0&&t>=0;
   axis.set(Math.cos(a),0,-Math.sin(a));pivot.quaternion.setFromAxisAngle(axis,q*(1.42+.13*p.variation));pivot.scale.setScalar(torn?0:s);pivot.updateMatrix();
   dummy.position.set(0,.48,0);dummy.rotation.set(0,p.angle,0);dummy.scale.set(1,.96,1);dummy.updateMatrix();matrix.multiplyMatrices(pivot.matrix,dummy.matrix);trunks.setMatrixAt(i,matrix);
   col.set(0x78533b).lerp(burnt,smooth(0,1.5,burnElapsed));trunks.setColorAt(i,col);
   dummy.position.set(0,0,0);dummy.rotation.set(0,p.angle,0);dummy.scale.setScalar(1-.32*smooth(.3,3,burnElapsed));dummy.updateMatrix();matrix.multiplyMatrices(pivot.matrix,dummy.matrix);crowns.setMatrixAt(i,matrix);
   col.setRGB(.045+.09*p.variation,.085+.15*p.variation,.026+.065*p.variation).lerp(burnt,smooth(.05,.8,burnElapsed));crowns.setColorAt(i,col);
   if(torn&&s>.00001){
    const flight=clamp(elapsed/p.flightTime),rest=elapsed>=p.restAt,spinTime=Math.min(elapsed,p.restAt),lift=Math.sin(Math.PI*flight);
    for(const f of p.pieces){
     const scatter=f.spread*smooth(0,.96,flight),wx=pivot.position.x+Math.cos(f.a)*scatter,wz=pivot.position.z+Math.sin(f.a)*scatter;
     const groundY=Math.max(floorY,Math.abs(wx)<=H&&Math.abs(wz)<=H?height(wx,wz):floorY);
     const wy=Math.max(groundY+s*.10,pivot.position.y+lift*f.h+(1-flight)*s*.38);
     dummy.position.set(wx,wy,wz);
     dummy.rotation.set(rest?Math.PI/2:f.angle+spinTime*f.spinX, f.a+spinTime*f.spinY, rest?f.offset:f.angle+spinTime*f.spinZ);
     const k=s*f.sz;if(f.wood)dummy.scale.set(k*.75,k*.34,k*.72);else dummy.scale.set(k*.26,k*.14,k*.20);
     dummy.updateMatrix();
     if(f.wood){splinters.setMatrixAt(woodCount,dummy.matrix);col.set(0x78533b).lerp(burnt,smooth(0,1.5,burnElapsed));splinters.setColorAt(woodCount++,col);}
     else{shreds.setMatrixAt(leafCount,dummy.matrix);col.setRGB(.045+.09*p.variation,.085+.15*p.variation,.026+.065*p.variation).lerp(burnt,smooth(.05,.8,burnElapsed));shreds.setColorAt(leafCount++,col);}
    }
   }
   if(i>=350)continue;
   const originalScale=p.s*(1-vanish)*(1-smooth(.18,.88,age));
   const fire=flames.visible&&!inside?smooth(.08,.55,burnElapsed)*(1-smooth(p.duration*.55,p.duration,burnElapsed))*(1-age)*originalScale:0;
   for(let j=0;j<3;j++){const fj=fire*(.72+.28*Math.sin(t*7+p.seed+j*3));dummy.position.set(pivot.position.x+Math.sin(a)*originalScale*(.22+j*.18),pivot.position.y+fj*.47,pivot.position.z+Math.cos(a)*originalScale*(.22+j*.18));dummy.rotation.set(0,0,0);dummy.scale.set(fj*.74,fj*(1.25+j*.26),fj);dummy.updateMatrix();flames.setMatrixAt(i*3+j,dummy.matrix);}
   if(fire>.002)for(let j=0;j<3;j++){const life=((Math.max(0,burnElapsed)*.75+j*1.3+p.seed)%3.9),f=smooth(0,.18,life)*(1-smooth(2.1,3.9,life));list.push({x:pivot.position.x+.12*life,z:pivot.position.z-.065*life,y:pivot.position.y+.12+life*.29,w:.12+life*.20,h:.13+life*.24,rot:p.angle+life*.22,tile:(p.tile+j*3)%16,alpha:f*clamp(fire/.12)*.64,tint:2,heat:(1-smooth(0,.42,life))*fire});}
  }
  for(let i=0;i<shrubs.length;i++){const p=shrubs[i],q=t<0?0:smooth(0,.45,t-p.arrival);const sz=p.s*(1-q)*(1-age)*(t>=0&&Math.hypot(p.x,p.z)<=vaporRadius?0:1);dummy.position.set(p.x,height(p.x,p.z)+sz*.3,p.z);dummy.rotation.set(0,p.a,0);dummy.scale.set(sz,sz*.64,sz);dummy.updateMatrix();brush.setMatrixAt(i,dummy.matrix);}brush.instanceMatrix.needsUpdate=true;
  splinters.count=woodCount;shreds.count=leafCount;for(const m of [splinters,shreds]){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}
  for(const m of [trunks,crowns,flames])m.instanceMatrix.needsUpdate=true;trunks.instanceColor.needsUpdate=crowns.instanceColor.needsUpdate=true;smoke.set(list);
 }
 set(-1);return {set,flames,smoke,dispose(){foliage.dispose();smoke.dispose();smoke.o.removeFromParent();for(const m of [trunks,crowns,flames,brush,splinters,shreds]){m.removeFromParent();m.geometry.dispose();m.material.dispose();}}};
}
export function makeMoonHorizon(world,soil,renderer){
 // Extend the miniature visually only. No collider and no change to the
 // walkable field or surveyed crater geometry.
 const group=new THREE.Group();group.name='Mondhorizont · Miniaturansicht';world.root.add(group);group.visible=false;
 const maps=[soil.map.clone(),soil.normalMap.clone(),soil.roughnessMap.clone()];for(const t of maps){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,1);t.needsUpdate=true;}
 const [map,normalMap,roughnessMap]=maps;
 const mat=new THREE.MeshStandardMaterial({map,normalMap,roughnessMap,color:0x777570,roughness:1,envMapIntensity:0});lunarSurfaceMaterial(mat);
 const geos=[];for(const [x0,x1,z0,z1] of [[-75,75,-75,-4.8],[-75,75,4.8,75],[-75,-4.8,-4.8,4.8],[4.8,75,-4.8,4.8]]){
  const g=new THREE.PlaneGeometry(x1-x0,z1-z0,Math.ceil((x1-x0)/2),Math.ceil((z1-z0)/2));g.rotateX(-Math.PI/2);g.translate((x1+x0)/2,0,(z1+z0)/2);const p=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),r=Math.max(Math.abs(x),Math.abs(z));p.setY(i,-.035+Math.min(1,Math.max(0,(r-5.2)/20))*(Math.sin(x*.19+z*.13)*.58+Math.cos(z*.17-x*.13)*.46));uv.setXY(i,x/9.6,z/9.6);}g.computeVertexNormals();
  const o=new THREE.Mesh(g,mat);o.receiveShadow=true;o.raycast=()=>{};group.add(o);geos.push(g);
 }
 return {group,dispose(){geos.forEach(g=>g.dispose());mat.dispose();maps.forEach(t=>t.dispose());group.removeFromParent();}};
}
