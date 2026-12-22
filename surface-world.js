// Lunar/Martian landscape environments. One Three.js unit = one metre.
// Near the exhibits the ground is almost level, while real 3-D relief continues
// far beyond the invisible circular walk boundary. No room walls or ceiling.
import {THREE,EYE,box} from './engine.js?v=5.24';
import {mat,simpleExit} from './astro-room.js?v=1.15';
import {modelStatus,startModelLoading} from './model-loader.js?v=1.15';
import {addExhibit} from './museum.js?v=1.15';

const TAU=2*Math.PI,SURFACE_RADIUS=240;
const MAPS={
 moon:['./assets/surface/moon-regolith.webp','./assets/surface/moon-normal.webp'],
 mars:['./assets/surface/mars-regolith.webp','./assets/surface/mars-normal.webp']
};
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
export function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);}
export function surfaceHeight(kind,half,zones=[]){
 const moon=kind==='moon';
 // Distant topography, not an invented map of a specific historic landing site.
 const craters=moon?[[36,-39,11,2.1],[-42,28,14,2.6],[-70,-55,23,3.4],[78,39,19,3.1],[22,98,24,3.7]]:[[-55,-49,22,2.1],[67,64,27,3.0]];
 return (x,z)=>{
  const r=Math.hypot(x,z),a=Math.atan2(z,x);
  let h=.022*Math.sin(x*.83+Math.sin(z*.43))+.016*Math.cos(z*1.14-x*.31)+.009*Math.sin(x*2.4+z*1.6);
  for(const q of zones){const d=Math.hypot(x-q.x,z-q.z);h*=smooth(q.r,q.r+1.8,d);}
  // Keep the existing door/tunnel floor flush with the planetary surface.
  if(Math.abs(x)<2.0&&z< -half+3)h*=smooth(.9,2,Math.abs(x));
  const far=smooth(half+4,half+38,r);
  const broad=Math.sin(x*.071+Math.sin(z*.043)*1.6)*.9+Math.cos(z*.073-x*.019)*.7;
  h+=far*(broad*(moon?1.55:2.4)+Math.sin(x*.14+z*.13)*.45);
  h+=smooth(half+17,half+42,r)*(1-smooth(140,218,r))*
    Math.max(0,Math.sin(a*4+.3)+.52*Math.sin(a*9+1.1)+.21*Math.sin(a*21))*((moon?4:6.5)+2.5*Math.sin(r*.055));
  for(const [cx,cz,rad,depth] of craters){
   const d=Math.hypot(x-cx,z-cz)/rad;
   if(d<1.6)h+=far*(-depth*Math.max(0,1-d*d)**1.7+depth*.36*Math.exp(-(((d-1)/.19)**2)));
  }
  return h;
 };
}
function texture(file,linear,renderer){
 const t=new THREE.TextureLoader().load(file,undefined,undefined,error=>console.error('Geländetextur:',file,error));
 t.colorSpace=linear?THREE.NoColorSpace:THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;
 t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;
}
function terrainMesh(kind,half,height,renderer){
 // Dense near mesh, gradually coarser far mesh. Polar topology makes a round horizon.
 const n=256,radii=[0.001];for(let r=.25;r<=half+5;r+=.25)radii.push(r);
 for(let r=half+5.8;r<SURFACE_RADIUS;r+=Math.max(.8,(r-half-5)*.065))radii.push(r);
 radii.push(SURFACE_RADIUS);
 const p=[],uv=[],colors=[],idx=[];
 for(const r of radii)for(let j=0;j<=n;j++){
  const a=TAU*j/n,x=r*Math.cos(a),z=r*Math.sin(a),y=height(x,z);
  p.push(x,y,z);uv.push(x/3.0,z/3.0);
  const shade=1+.09*Math.sin(x*.38+Math.sin(z*.19))+.075*Math.cos(z*.25-x*.17)+.04*Math.sin(x*.93+z*.61);
  colors.push(shade,shade,shade);
 }
 for(let i=0;i<radii.length-1;i++)for(let j=0;j<n;j++){
  const a=i*(n+1)+j,b=a+n+1;idx.push(a,a+1,b,b,a+1,b+1);
 }
 // Explicit centre plug, covering the negligible inner ring.
 const center=p.length/3;p.push(0,height(0,0),0);uv.push(0,0);colors.push(1,1,1);
 for(let j=0;j<n;j++)idx.push(center,j+1,j);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();
 const [color,normal]=MAPS[kind],material=new THREE.MeshStandardMaterial({map:texture(color,false,renderer),normalMap:texture(normal,true,renderer),normalScale:new THREE.Vector2(.83,.83),roughness:1,metalness:0,vertexColors:true});
 const m=new THREE.Mesh(g,material);m.receiveShadow=true;m.raycast=()=>{};return m;
}
function marsSky(){
 const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:true,
 vertexShader:'varying vec3 vDir; void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 vDir;void main(){float y=normalize(vDir).y;
 vec3 horizon=vec3(.62,.36,.21),high=vec3(.22,.105,.065);
 vec3 c=mix(horizon,high,smoothstep(-.02,.86,y));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const mesh=new THREE.Mesh(new THREE.SphereGeometry(SURFACE_RADIUS+25,48,28),m);mesh.renderOrder=-100;mesh.raycast=()=>{};return mesh;
}
function addRocks(root,kind,half,height,zones,excluded){
 const rnd=random(kind==='moon'?3491:93619),mars=kind==='mars';
 const shapes=[];
 for(let s=0;s<5;s++){
  const g=new THREE.IcosahedronGeometry(1,s%2?1:0),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   // Deterministic per vertex: shared corners stay joined.
   const q=1+.21*Math.sin(x*12.6+y*11.9+z*8.1+s*2.1)+.11*Math.cos(x*21-z*12+s);
   p.setXYZ(i,x*q,y*q*.65,z*q);
  }
  g.computeVertexNormals();shapes.push(g);
 }
 const rockMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,flatShading:true});
 const groups=shapes.map(g=>new THREE.InstancedMesh(g,rockMat,mars?260:90));
 const counts=groups.map(()=>0),dummy=new THREE.Object3D(),color=new THREE.Color();
 for(let i=0;i<(mars?1150:350);i++){
  const r=2+Math.sqrt(rnd())*(half+60),a=rnd()*TAU,x=r*Math.cos(a),z=r*Math.sin(a);
  if(z < -half+5&&Math.abs(x)<3.8||zones.some(q=>Math.hypot(x-q.x,z-q.z)<q.r+1)||excluded?.(x,z))continue;
  const k=Math.floor(rnd()*groups.length),group=groups[k];if(counts[k]>=group.count)continue;
  const near=r<half+3,scale=near?(mars?.035+.28*rnd()**3:.015+.095*rnd()**3):.14+1.35*rnd()**3;
  dummy.position.set(x,height(x,z)+scale*.22,z);dummy.rotation.set((rnd()-.5)*.6,rnd()*TAU,(rnd()-.5)*.7);
  dummy.scale.set(scale*(.7+rnd()*.8),scale*(.5+rnd()*.55),scale*(.7+rnd()*.8));dummy.updateMatrix();
  const c=.75+rnd()*.36;
  color.set(mars?0x8b6650:0x77736d).multiplyScalar(c);
  group.setMatrixAt(counts[k],dummy.matrix);group.setColorAt(counts[k]++,color);
 }
 groups.forEach((g,i)=>{g.count=counts[i];g.castShadow=mars;g.receiveShadow=true;g.raycast=()=>{};g.instanceMatrix.needsUpdate=true;if(g.instanceColor)g.instanceColor.needsUpdate=true;root.add(g);});
}
// A simple outdoor PBR environment (only sky and regolith, not an indoor RoomEnvironment).
function surfaceEnvironment(engine,kind){
 const old=engine.scene.environment,intensity=engine.scene.environmentIntensity;
 let target;
 try{
  const scene=new THREE.Scene();scene.background=new THREE.Color(kind==='moon'?0x020202:0x9c6549);
  const g=new THREE.SphereGeometry(10,32,16,0,TAU,Math.PI/2,Math.PI/2);
  const ground=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:kind==='moon'?0x686766:0x976344,side:THREE.BackSide}));scene.add(ground);
  const bright=new THREE.Mesh(new THREE.SphereGeometry(.75,16,12),new THREE.MeshBasicMaterial({color:new THREE.Color(5,4.7,4.2),toneMapped:false}));bright.position.set(-6,8,4);scene.add(bright);
  const pmrem=new THREE.PMREMGenerator(engine.renderer);try{target=pmrem.fromScene(scene,.025);engine.scene.environment=target.texture;engine.scene.environmentIntensity=kind==='moon'?.55:.85;}finally{pmrem.dispose();g.dispose();ground.material.dispose();bright.geometry.dispose();bright.material.dispose();}
 }catch(error){console.error('Gelände-PBR-Umgebung:',error);}
 return ()=>{engine.scene.environment=old;engine.scene.environmentIntensity=intensity;target?.dispose();};
}
export function surfaceRoom(engine,{kind,half,zones=[],excluded}){
 const scene=engine.scene,prev={far:engine.camera.far,bg:scene.background,fog:scene.fog,ambient:engine.ambientLight.intensity,main:engine.mainLight.intensity,fill:engine.fillLight.intensity};
 engine.setMainTableVisible(false);engine.roomHalf=half;engine.circularWalk=true;engine.doorShiftZ=8.5-half;
 engine.roomShell.forEach(o=>o.visible=false);for(const {object,z} of engine.portalParts)object.position.z=z+engine.doorShiftZ;
 const moon=kind==='moon',height=surfaceHeight(kind,half,zones);engine.groundHeight=height;engine.interactionReach=2.1;
 scene.background=new THREE.Color(moon?0x020202:0x9c6549);
 scene.fog=moon?null:new THREE.Fog(0xb17b58,48,220);
 engine.camera.far=SURFACE_RADIUS+40;engine.camera.updateProjectionMatrix();
 engine.ambientLight.intensity=0;engine.mainLight.intensity=0;engine.fillLight.intensity=0;
 const root=new THREE.Group();root.name=moon?'Mondoberfläche':'Marsoberfläche';engine.add(root,{solid:false});
 if(!moon)root.add(marsSky());
 root.add(terrainMesh(kind,half,height,engine.renderer));
 // Sunlight and shadows: very directional on the airless Moon, softer on Mars.
 const hemi=new THREE.HemisphereLight(moon?0xd5d2cb:0xf6e0d1,moon?0x65605a:0xb89578,moon?.35:1.10);root.add(hemi);
 const sun=new THREE.DirectionalLight(moon?0xfff5e6:0xffeddc,moon?3.4:2.35);sun.position.set(-21,28,16);sun.target.position.set(0,0,0);root.add(sun,sun.target);
 sun.castShadow=true;const d=half+4;Object.assign(sun.shadow.camera,{left:-d,right:d,top:d,bottom:-d,near:.2,far:110});sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00018;sun.shadow.normalBias=.024;sun.shadow.radius=moon?1:2;
 addRocks(root,kind,half,height,zones,excluded);
 const restoreEnv=surfaceEnvironment(engine,kind);
 return {root,height,restore(){
  restoreEnv();scene.background=prev.bg;scene.fog=prev.fog;engine.camera.far=prev.far;engine.camera.updateProjectionMatrix();engine.ambientLight.intensity=prev.ambient;engine.mainLight.intensity=prev.main;engine.fillLight.intensity=prev.fill;engine.setPlanetariumMode(false);
 }};
}
// Small sign next to the real model, never a pedestal underneath it.
export function groundExhibit(engine,world,meta){
 const pivot=new THREE.Group();pivot.position.set(meta.x,world.height(meta.x,meta.z),meta.z);pivot.rotation.y=meta.yaw??0;engine.add(pivot,{solid:false});
 const [dx,dz]=meta.signOffset??[1.8,1.0],control=new THREE.Group();
 control.position.set(meta.x+dx,world.height(meta.x+dx,meta.z+dz),meta.z+dz);control.rotation.y=meta.signYaw??0;
 control.add(box(.09,.80,.10,mat(0x555352),0,.40,-.07),box(1.68,.44,.075,mat(0x303941),0,.96,-.045));
 engine.addFurniture(control,new THREE.Box3().setFromObject(control));
 const status=modelStatus(1.62,.40,meta.name);status.mesh.position.set(0,.96,.003);control.add(status.mesh);
 engine.register(status.mesh,{solid:false,interactive:true,hoverHint:'Modellinformationen',onClick(){engine.showInteractionNotice(meta.name+' — '+meta.kind+'\n'+status.message);}});
 const ex={meta:{...meta,groundModel:true,height:0},pivot,control,status,loaded:false,rotating:false};
 ex.onModelLoaded=gltf=>{
  pivot.updateWorldMatrix(true,true);
  const bb=new THREE.Box3().setFromObject(ex.modelHolder);if(meta.collisionCore){
   const [w,d]=meta.collisionCore;bb.min.x=meta.x-w/2;bb.max.x=meta.x+w/2;bb.min.z=meta.z-d/2;bb.max.z=meta.z+d/2;
  }
  engine.furniture.push(bb);
  meta.onLoaded?.(ex,gltf,world);
 };
 return ex;
}
// Surface-conforming decal, with no collision and no floating rectangle.
function strip(root,height,texture,point,width,segments=120){
 const p=[],uv=[],idx=[];
 for(let i=0;i<=segments;i++){
  const t=i/segments;
  for(const side of [-1,1]){
   const a=point(t,side*width/2);p.push(a[0],height(a[0],a[1])+.009,a[1]);uv.push((side+1)/2,1-t);
  }
  if(i<segments){const a=2*i;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:texture,transparent:true,depthWrite:false,roughness:1,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
 m.receiveShadow=true;m.raycast=()=>{};m.renderOrder=1;root.add(m);return m;
}
function trackTexture(style,length,pitch){
 const canvas=document.createElement('canvas');canvas.width=128;canvas.height=2048;const c=canvas.getContext('2d'),W=128,H=2048,rnd=random(9264+style.length);
 const grad=c.createLinearGradient(0,0,W,0);grad.addColorStop(0,'rgba(69,39,26,0)');grad.addColorStop(.13,'rgba(69,44,32,.61)');grad.addColorStop(.5,'rgba(78,49,34,.52)');grad.addColorStop(.87,'rgba(69,44,32,.61)');grad.addColorStop(1,'rgba(69,39,26,0)');c.fillStyle=grad;c.fillRect(0,0,W,H);
 const rows=length/pitch;
 for(let i=0;i<rows;i++){
  const y=(i+.4)*H/rows,thick=Math.max(2,H/rows*.21);
  c.lineCap='round';c.lineWidth=thick;c.strokeStyle='rgba(60,37,25,.82)';c.beginPath();c.moveTo(11+rnd()*3,y);
  if(style==='perseverance')c.quadraticCurveTo(W*.52,y+thick*1.2,W-12,y-thick*.30);
  else if(style==='mer'){c.lineTo(W*.50,y+thick*1.75);c.lineTo(W-12,y-thick*.2);}
  else c.lineTo(W-12,y+thick*.25);
  c.stroke();c.lineWidth=thick*.40;c.strokeStyle='rgba(218,145,88,.57)';c.stroke();
 }
 // Fine grains and loose dust in the compressed band.
 for(let i=0;i<10000;i++){const x=8+rnd()*112,y=rnd()*H;c.fillStyle=rnd()<.45?'rgba(69,36,19,.13)':'rgba(224,155,103,.14)';c.fillRect(x,y,1+rnd()*2,1+rnd()*2);}
 c.globalCompositeOperation='destination-in';const fade=c.createLinearGradient(0,0,0,H);fade.addColorStop(0,'rgba(255,255,255,1)');fade.addColorStop(.78,'rgba(255,255,255,1)');fade.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=fade;c.fillRect(0,0,W,H);
 const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
export function wheelTracks(world,ex,track){
 // Native contact coordinates from the uploaded GLBs, transformed by the
 // exact same uniform scale and centre correction as the real rover.
 const {meta,modelScale:k,modelBounds:b}=ex,center=b.getCenter(new THREE.Vector3()),yaw=meta.yaw??0;
 const rear=(track.rear-center.z)*k,gauge=track.gauge*k,width=track.width*k,length=track.length??9;
 const tex=trackTexture(track.style,length,track.pitch*k);
 for(const sign of [-1,1]){
  const point=(t,offset)=>{
   const x=sign*gauge+offset+(track.curve??.6)*t*t,z=rear-t*length;
   return [meta.x+x*Math.cos(yaw)+z*Math.sin(yaw),meta.z-x*Math.sin(yaw)+z*Math.cos(yaw)];
  };
  strip(world.root,world.height,tex,point,width,Math.ceil(length/.07));
 }
}
function bootPrintTexture(){
 const cv=document.createElement('canvas');cv.width=96;cv.height=192;const c=cv.getContext('2d'),rnd=random(6472);
 c.beginPath();c.moveTo(48,9);c.bezierCurveTo(12,8,12,30,13,58);c.lineTo(22,155);c.quadraticCurveTo(23,179,47,182);c.quadraticCurveTo(75,182,75,151);c.lineTo(83,59);c.quadraticCurveTo(87,10,48,9);c.closePath();
 c.fillStyle='rgba(53,50,47,.62)';c.fill();c.save();c.clip();
 for(let i=0;i<10;i++){const y=16+i*16;c.fillStyle='rgba(43,40,37,.82)';c.fillRect(10,y,75,7);c.fillStyle='rgba(204,196,186,.64)';c.fillRect(10,y+7,75,3);}
 for(let i=0;i<1000;i++){c.fillStyle=rnd()<.5?'rgba(42,41,39,.15)':'rgba(190,186,180,.19)';c.fillRect(10+rnd()*76,8+rnd()*178,1+rnd()*3,1+rnd()*3);}
 c.restore();const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
export function lunarFootprints(world){
 const tex=bootPrintTexture(),rnd=random(19690720);
 // A short alternating boot-print trail from the LM ladder, plus a branch.
 // No wheel tracks, wind, or player-generated marks on the Moon.
 for(const [sx,sz,count,heading] of [[0,4.8,17,.30],[1.1,8.4,11,-1.04]]){
  for(let i=0;i<count;i++){
   const a=heading+Math.sin(i*.17)*.10,x=sx+Math.sin(heading)*i*.44+(i%2?1:-1)*.135+(.5-rnd())*.045,
    z=sz+Math.cos(heading)*i*.44+(.5-rnd())*.06;
   const g=new THREE.PlaneGeometry(.20,.36,3,5);g.rotateX(-Math.PI/2);g.rotateY(a+(i%2?.06:-.06));g.translate(x,0,z);
   const p=g.attributes.position;for(let j=0;j<p.count;j++)p.setY(j,world.height(p.getX(j),p.getZ(j))+.009);g.computeVertexNormals();
   const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:tex,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
   m.receiveShadow=true;m.raycast=()=>{};m.renderOrder=1;world.root.add(m);
  }
 }
}
// Shared lifecycle, so leaving a landscape restores the standard engine,
// stops asynchronous loading and disposes the Perseverance mixer.
export function buildSurfaceLevel(engine,{kind,half,ground,secondary=[],exitTask,spawn,excluded,decorate}){
 engine.setTask(null,'');
 const zones=[...ground.map(m=>({x:m.x,z:m.z,r:m.clearRadius??3})),...secondary.map(m=>({x:m.x,z:m.z,r:Math.hypot(m.width??2.8,m.depth??2.7)/2+.4}))];
 const world=surfaceRoom(engine,{kind,half,zones,excluded});
 const objects=ground.map(m=>groundExhibit(engine,world,m));
 for(const m of secondary){const ex=addExhibit(engine,m);if(ex)objects.push(ex);}
 decorate?.(world);
 simpleExit(engine,{half,...exitTask,z:-half+.88});
 engine.camera.position.set(spawn[0],EYE+world.height(spawn[0],spawn[1]),spawn[1]);engine.yaw=0;engine.pitch=spawn[2]??.04;engine.applyView();
 const loading=startModelLoading(objects);
 engine.setUpdate(dt=>{for(const ex of objects){if(ex.loaded&&ex.rotating)ex.pivot.rotation.y+=dt*.55;ex.animation?.update(dt);}});
 engine.setCleanup(()=>{loading.stop();for(const ex of objects)ex.animation?.dispose();world.restore();});
 return {world,objects};
}
