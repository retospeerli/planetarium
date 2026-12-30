// Part 1 · procedural aerospace materials, pressure hardware, work surfaces and ECLSS.
import {THREE} from './engine.js?v=5.25';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const P=Math.PI;
function canvas(w=1024,h=w){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function tex(c,srgb=false){const t=new THREE.CanvasTexture(c);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=8;return t;}
function rand(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);}
let cache;
export function aerospaceMaterials(){
 if(cache)return cache;
 const n=1024,r=rand(186),c=canvas(n),nc=canvas(n),rc=canvas(n),a=c.getContext('2d'),normal=nc.getContext('2d'),rough=rc.getContext('2d'),im=a.createImageData(n,n),nm=normal.createImageData(n,n),rm=rough.createImageData(n,n),h=new Float32Array(n*n),rows=Array.from({length:n},()=>r());
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=y*n+x,j=i*4,edge=Math.min(x%256,255-x%256,y%256,255-y%256),rib=Math.max(0,1-Math.abs(x%128-64)/9),brush=(rows[y]-.5)*.025+(r()-.5)*.012;
  h[i]=.04* Math.min(1,edge/5)+.05*rib+brush;
  const v=190+15*rows[y]+8*(r()-.5)-20*(edge<3);im.data.set([v,v+3,v+7,255],j);const q=75+30*rows[y]+30*(edge<3);rm.data.set([q,q,q,255],j);
 }
 const at=(x,y)=>h[((y+n)%n)*n+(x+n)%n];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const dx=(at(x-1,y-1)+2*at(x-1,y)+at(x-1,y+1)-at(x+1,y-1)-2*at(x+1,y)-at(x+1,y+1))*2,dy=(at(x-1,y-1)+2*at(x,y-1)+at(x+1,y-1)-at(x-1,y+1)-2*at(x,y+1)-at(x+1,y+1))*2,k=1/Math.hypot(dx,dy,1);nm.data.set([(dx*k*.5+.5)*255,(dy*k*.5+.5)*255,(k*.5+.5)*255,255],(y*n+x)*4);}
 a.putImageData(im,0,0);normal.putImageData(nm,0,0);rough.putImageData(rm,0,0);
 const maps={map:tex(c,true),normalMap:tex(nc),roughnessMap:tex(rc)};
 const physical=(color,extra={})=>new THREE.MeshPhysicalMaterial({color,metalness:.76,roughness:.38,...extra});
 const metal=physical(0xe1e5ea,{...maps,metalness:.88,roughness:.85,normalScale:new THREE.Vector2(.5,.5),clearcoat:.25});
 const satin=physical(0xadb8c2,{metalness:.72,roughness:.36,normalMap:maps.normalMap,normalScale:new THREE.Vector2(.18,.18)});
 const dark=physical(0x28343e,{metalness:.48,roughness:.42}),rubber=physical(0x202426,{metalness:0,roughness:.87}),blue=physical(0x286d9c,{metalness:.72,roughness:.35}),red=physical(0xbd3829,{metalness:.4,roughness:.38});
 const pad=physical(0xe4e5df,{metalness:.05,roughness:.78}),amber=physical(0xf5ba49,{metalness:.2,roughness:.5});
 const dust=physical(0x8c8c85,{metalness:0,roughness:.96,normalMap:maps.normalMap,normalScale:new THREE.Vector2(.2,.2)});
 const hazard=canvas(256,64),hx=hazard.getContext('2d');hx.fillStyle='#dcb54b';hx.fillRect(0,0,256,64);hx.fillStyle='#20252a';for(let x=-64;x<320;x+=48){hx.beginPath();hx.moveTo(x,0);hx.lineTo(x+20,0);hx.lineTo(x+64,64);hx.lineTo(x+44,64);hx.fill();}
 const warning=physical(0xffffff,{map:tex(hazard,true),metalness:.12,roughness:.6});
 return cache={maps,metal,satin,dark,rubber,blue,red,pad,amber,dust,warning};
}
export function cube(root,w,h,d,mat,x=0,y=0,z=0){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;root.add(o);return o;}
export function line(root,a,b,r,mat,r2=r){const q=V(...a),t=V(...b),d=t.clone().sub(q),o=new THREE.Mesh(new THREE.CylinderGeometry(r2,r,d.length(),16),mat);o.position.copy(q).lerp(t,.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());o.castShadow=o.receiveShadow=true;root.add(o);return o;}
function rr(w,h,r){const s=new THREE.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;}
function plate(root,w,h,d,r,m,x,y,z,hole=null){const s=rr(w,h,r);if(hole){const p=new THREE.Path();if(hole.circle)p.absarc(hole.x??0,hole.y??0,hole.circle,0,2*P,true);else p.setFromPoints(rr(...hole).getPoints(24).reverse());s.holes.push(p);}const geo=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:2,curveSegments:12});geo.translate(0,0,-d/2);const mesh=new THREE.Mesh(geo,m);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);return mesh;}
function bolts(root,positions,m,r=.018){const a=new THREE.InstancedMesh(new THREE.CylinderGeometry(r,r,.012,6),m,positions.length),matrix=new THREE.Matrix4(),q=new THREE.Quaternion().setFromAxisAngle(V(1,0,0),P/2);positions.forEach((v,i)=>a.setMatrixAt(i,matrix.compose(V(...v),q,V(1,1,1))));a.instanceMatrix.needsUpdate=true;a.castShadow=true;root.add(a);return a;}
export function label(root,w,h,lines,x,y,z,{bg='#142631',fg='#e8f7fa'}={}){const c=canvas(1024,256),ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,1024,256);ctx.strokeStyle='#8198a5';ctx.lineWidth=5;ctx.strokeRect(7,7,1010,242);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=fg;lines.forEach((s,i)=>{let size=lines.length===1?92:64;ctx.font='bold '+size+'px Arial';while(ctx.measureText(s).width>960&&size>20){ctx.font='bold '+(--size)+'px Arial';}ctx.fillText(s,512,256*(i+1)/(lines.length+1));});const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex(c,true),toneMapped:false}));m.position.set(x,y,z);root.add(m);return m;}
function torus(root,r,t,mat,x,y,z){const o=new THREE.Mesh(new THREE.TorusGeometry(r,t,12,48),mat);o.position.set(x,y,z);root.add(o);o.castShadow=true;return o;}
function porthole(root,x,y,z,side,m){torus(root,.137,.026,m.satin,x,y,z);torus(root,.111,.012,m.rubber,x,y,z+.023*side);const glass=new THREE.Mesh(new THREE.CircleGeometry(.109,48),new THREE.MeshPhysicalMaterial({color:0xc2e3e9,metalness:0,roughness:.05,transmission:.85,thickness:.035,ior:1.5,clearcoat:1,side:THREE.DoubleSide}));glass.position.set(x,y,z+.025*side);root.add(glass);bolts(root,Array.from({length:12},(_,i)=>[x+.157*Math.cos(i*P/6),y+.157*Math.sin(i*P/6),z]),m.satin,.009);}
export function compartmentBulkhead(root,x,z,floor){const m=aerospaceMaterials(),g=new THREE.Group();g.name='Druckschott · dauerhaft offen';g.position.set(x,floor,z);g.rotation.y=P/2;root.add(g);
 for(const side of [-1,1]){
  plate(g,2.72,2.24,.08,.22,m.metal,0,1.12,side*.15,[2.46,2.10,.18]);plate(g,2.48,2.13,.022,.18,m.rubber,0,1.10,side*.213,[2.39,2.06,.15]);
  const pts=[];for(const xx of [-1.29,1.29])for(let yy=.22;yy<2.13;yy+=.23)pts.push([xx,yy,side*.213]);for(let xx=-1.06;xx<1.12;xx+=.23)pts.push([xx,2.19,side*.213]);bolts(g,pts,m.satin);
  cube(g,.075,1.60,.018,m.warning,-1.26,1.09,side*.227);cube(g,.075,1.60,.018,m.warning,1.26,1.09,side*.227);
  let badge=new THREE.Group();badge.position.set(0,2.28,side*.22);badge.rotation.y=side===1?0:P;g.add(badge);label(badge,1.42,.13,['COMPARTMENT ISOLATION','EMERGENCY SEAL'],0,0,.015);
  line(g,[1.33,.97,side*.24],[1.33,1.23,side*.24],.032,m.red);
 }
 // Open leaf parked alongside the opening, not in the walkable cross-section.
 for(const s of [-1,1]){plate(g,.45,2.02,.07,.095,m.satin,s*1.53,1.08,.04);cube(g,.045,1.84,.08,m.rubber,s*1.32,1.08,.04);}
 return g;
}
export function pressureDoor(group,id){
 const m=aerospaceMaterials(),leaves=[];
 plate(group,2.68,2.47,.16,.22,m.metal,0,1.235,0,[2.24,2.31,.16]);
 for(const side of [-1,1]){
  plate(group,2.28,2.34,.028,.17,m.rubber,0,1.20,side*.115,[2.14,2.22,.14]);
  const pts=[];for(const x of [-1.23,1.23])for(let y=.20;y<2.35;y+=.22)pts.push([x,y,side*.118]);for(let x=-1;x<=1;x+=.22)pts.push([x,2.36,side*.118]);bolts(group,pts,m.satin);
  for(const x of [-1.22,1.22]){line(group,[x,.29,side*.16],[x,.87,side*.16],.065,m.dark);line(group,[x,.85,side*.16],[x,1.31,side*.16],.029,m.satin);line(group,[x,1.31,side*.16],[x,2.17,side*.16],.022,m.blue);}
 }
 for(const s of [-1,1]){
  const hinge=new THREE.Group();group.add(hinge);hinge.position.x=s*1.07;const leaf=new THREE.Group();hinge.add(leaf);leaf.position.x=-s*.535;
  plate(leaf,1.09,2.23,.15,.13,m.metal,0,1.17,0,{circle:.120,y:.49});cube(leaf,.045,2.04,.18,m.rubber,-s*.51,1.17,0);
  for(const face of [-1,1]){
   const side=new THREE.Group();side.rotation.y=face===1?0:P;side.position.z=face*.093;leaf.add(side);
   plate(side,.91,.44,.024,.06,m.satin,0,.57,0);cube(side,.87,.045,.018,m.warning,0,.34,.027);
   porthole(side,0,1.66,.018,1,m);label(side,.76,.17,[id===0?'AIRLOCK 01':'AIRLOCK 02','PRESSURE BULKHEAD'],0,1.27,.022);
   line(side,[-.22,.87,.04],[.22,.87,.04],.022,m.dark);for(const x of [-.42,.42])cube(side,.055,.16,.07,m.satin,x,1.05,.026);
  }
  leaves.push({s,hinge,leaf});
 }
 return {update(open){for(const {s,hinge} of leaves){if(id===0)hinge.rotation.y=-s*open*P*.50;else hinge.position.x=s*(1.07+1.16*open);}}};
}
export function anchoredBench(w,d,h){
 const m=aerospaceMaterials(),g=new THREE.Group();g.name='Fest verankerte Raumfahrt-Arbeitsbank';
 cube(g,w,.075,d,m.satin,0,h-.0375,0);
 for(const x of [-w*.38,w*.38]){cube(g,.115,h-.12,d*.70,m.dark,x,(h-.12)/2,-d*.055);cube(g,.22,.045,d*.92,m.metal,x,.025,-d*.02);for(const z of [-d*.37,d*.37])line(g,[x,.038,z],[x,.06,z],.023,m.satin);}
 cube(g,w*.73,.12,.09,m.metal,0,h-.13,-d*.34);
 for(let x=-w*.32;x<w*.34;x+=.085)cube(g,.028,.025,.055,m.dark,x,h-.13,-d*.283);
 // Low fixed restraint and floor rail; contained within the original bench area.
 line(g,[-w*.22,.07,d*.32],[w*.22,.07,d*.32],.026,m.blue);
 return g;
}
export function ruggedMonitor(holder,w,h){const m=aerospaceMaterials();for(const x of [-1,1])for(const y of [-1,1]){cube(holder,.075,.075,.09,m.satin,x*(w/2+.008),y*(h/2+.008),.008);cube(holder,.023,.023,.012,m.dark,x*(w/2+.008),y*(h/2+.008),.06);}return holder;}
export function createECLSSConsole(engine,command,lights,emissives,notice){
 const m=aerospaceMaterials(),g=new THREE.Group();g.position.set(0,1.32,-.18);command.add(g);cube(g,1.42,.94,.19,m.dark);const c=canvas(),ctx=c.getContext('2d'),t=tex(c,true);const display=new THREE.Mesh(new THREE.PlaneGeometry(1.31,.86),new THREE.MeshBasicMaterial({map:t,toneMapped:false}));display.position.z=.104;g.add(display);ruggedMonitor(g,1.31,.86);
 let mode=0;const states=['NORMALBETRIEB · 100 %','ARBEITSLICHT · 50 %','NOTFALL-ROTLICHT'];
 const captured=new Map(),ems=new Map();
 function paint(){ctx.fillStyle='#0a1923';ctx.fillRect(0,0,1024,1024);ctx.fillStyle='#7ee1e8';ctx.font='bold 52px Arial';ctx.fillText('ECLSS · MONDBASIS',36,65);
 ctx.font='28px Arial';ctx.fillStyle='#a9beca';ctx.fillText('Umweltvergleich · Beispielwerte',36,110);
 const rows=[['TEMPERATUR','Innen  +21.4 °C','Aussen  −130 bis +120 °C'],['LUFTDRUCK','Innen  101.3 kPa (1 atm)','Aussen  0.0000001 Pa (Vakuum)'],['MONDGRAVITATION','1.62 m/s² · 16.6 % der Erde',''],['SONNENWIND (BEISPIEL)','412 km/s · Protonenfluss nominal','']];
 rows.forEach(([a,b,d],i)=>{const y=144+i*167;ctx.fillStyle='#162e3b';ctx.fillRect(26,y,972,150);ctx.fillStyle='#7ee1e8';ctx.font='bold 31px Arial';ctx.fillText(a,43,y+38);ctx.fillStyle='#eef4f6';ctx.font='36px Arial';ctx.fillText(b,43,y+82);if(d)ctx.fillText(d,43,y+126);});
 states.forEach((s,i)=>{const y=822+i*60;ctx.fillStyle=i===mode?'#205d58':'#26343e';ctx.fillRect(26,y,972,53);ctx.font='bold 31px Arial';ctx.fillStyle='#fff';ctx.fillText(s,43,y+37);});t.needsUpdate=true;}
 const ledMats=states.map((_,i)=>new THREE.MeshStandardMaterial({color:0x93abae,emissive:0x71d8a1,emissiveIntensity:i===0?2:0}));
 function apply(force=false){for(const l of lights){if(!captured.has(l))captured.set(l,{color:l.color.clone(),intensity:l.intensity});const old=captured.get(l);l.color.copy(mode===2?new THREE.Color(0xff3325):old.color);l.intensity=old.intensity*(mode===1?.50:mode===2?.25:1);}
 for(const mat of emissives){if(!ems.has(mat))ems.set(mat,{color:mat.emissive.clone(),intensity:mat.emissiveIntensity});const old=ems.get(mat);mat.emissive.copy(mode===2?new THREE.Color(0xff2419):old.color);mat.emissiveIntensity=old.intensity*(mode===1?.5:mode===2?.45:1);}
 ledMats.forEach((l,i)=>{l.emissive.setHex(i===2?0xff3825:0x52eea0);l.emissiveIntensity=i===mode?1.8:0;});paint();if(!force)notice('Innenbeleuchtung',states[mode]);}
 function setMode(i){mode=i;apply();}
 states.forEach((s,i)=>{const o=new THREE.Group();o.position.set((i-1)*.44,.90,.24);command.add(o);cube(o,.36,.075,.22,m.dark);line(o,[0,.042,0],[0,.09,0],.066,ledMats[i]);const tag=label(o,.33,.085,[i===0?'NORMAL':i===1?'50 %':'ALARM'],0,.04,.13);engine.register(o,{solid:false,interactive:true,hoverHint:s,onClick:()=>setMode(i)});});
 // Use the existing centre-screen ray; the actual display rows are clickable.
 engine.register(display,{solid:false,interactive:true,hoverHint:'ECLSS · Lichtmodus wählen',onClick(){const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(0,0),engine.camera);const hit=ray.intersectObject(display)[0];if(hit?.uv){const y=(1-hit.uv.y)*1024;if(y>=822)setMode(Math.min(2,Math.floor((y-822)/60)));}}});
 paint();return {setMode,addLights(list,mats=[]){lights.push(...list);emissives.push(...mats);apply(true);}};
}
export function trackLunarShadows(engine,level,BASE){
 const {sun,sunDirection}=level.world,shadow=sun.shadow,c=shadow.camera,renderer=engine.renderer;
 const old={type:renderer.shadowMap.type,left:c.left,right:c.right,top:c.top,bottom:c.bottom,near:c.near,far:c.far,bias:shadow.bias,normalBias:shadow.normalBias,position:sun.position.clone(),target:sun.target.position.clone()};
 const direction=sunDirection.clone().normalize(),right=V(0,1,0).cross(direction).normalize(),up=direction.clone().cross(right).normalize(),step=36/4096;
 let exterior=null,last=V(Infinity,Infinity,Infinity);
 function update(p){const inside=Math.abs(p.x)<BASE.half&&p.z>=BASE.front&&p.z<=BASE.back||p.x>=-1.35&&p.x<=3.07&&p.z>=BASE.airlock&&p.z<=BASE.front||level.departure?.contains(p.x,p.z,p.y-1.65)||level.lem?.mode!=='ground';
  if(inside){if(exterior!==false){Object.assign(c,{left:old.left,right:old.right,top:old.top,bottom:old.bottom,near:old.near,far:old.far});shadow.bias=old.bias;shadow.normalBias=old.normalBias;sun.position.copy(old.position);sun.target.position.copy(old.target);renderer.shadowMap.type=old.type;c.updateProjectionMatrix();shadow.needsUpdate=true;renderer.shadowMap.needsUpdate=true;exterior=false;}return;}
  if(exterior!==true){Object.assign(c,{left:-18,right:18,top:18,bottom:-18,near:1,far:120});shadow.mapSize.set(4096,4096);shadow.bias=-.0002;shadow.normalBias=.015;renderer.shadowMap.type=THREE.PCFSoftShadowMap;c.updateProjectionMatrix();renderer.shadowMap.needsUpdate=true;exterior=true;last.set(Infinity,Infinity,Infinity);}
  const snap=v=>Math.round(v/step)*step,q=right.clone().multiplyScalar(snap(p.dot(right))).addScaledVector(up,snap(p.dot(up))).addScaledVector(direction,snap(p.dot(direction)));
  if(q.distanceToSquared(last)>1e-12){last.copy(q);sun.target.position.copy(q);sun.position.copy(q).addScaledVector(direction,60);sun.target.updateMatrixWorld(true);sun.updateMatrixWorld(true);shadow.needsUpdate=true;}
 }
 return {update,dispose(){renderer.shadowMap.type=old.type;renderer.shadowMap.needsUpdate=true;}};
}
