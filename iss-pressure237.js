// Reusable single-leaf pressure hatch. All dimensions in metres.
// The host supplies the existing gate progress and permission state.
// No timers, interactions, colliders or mission state are created here.
import * as T from 'three';
import {freezeStaticTree,batchFixedChildren} from './render-budget232.js?v=2.37';
import {issMaterials,issBatch} from './iss-interior232.js';
import {chapterTitle} from './spacecraft-airlock226.js';
export const LEAF_WIDTH=.95,LEAF_HEIGHT=1.95,CORNER_RADIUS=.18,APERTURE_WIDTH=.98,APERTURE_HEIGHT=2.00,REVEAL_DEPTH=.36;
const COLLISION_APERTURE=.83; // original v2.36 collision/trigger geometry
export const CLEAR_CENTER=COLLISION_APERTURE/2-.22;
const PI=Math.PI,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const smooth=t=>{t=T.MathUtils.clamp(t,0,1);return t*t*(3-2*t);};
function round(w,h,r){
 const s=new T.Shape(),x=w/2,y=h/2;
 r=Math.min(r,x,y);
 // Explicit tangent-continuous circular corners: no microscopic duplicate
 // vertices from absarc/lineTo at floating-point tangent junctions.
 const corners=[[x-r,-y+r,-PI/2],[x-r,y-r,0],[-x+r,y-r,PI/2],[-x+r,-y+r,PI]];
 let first=true;
 for(const [cx,cy,a] of corners)for(let i=0;i<=16;i++){
  const angle=a+i*PI/32,px=cx+r*Math.cos(angle),py=cy+r*Math.sin(angle);
  if(first){s.moveTo(px,py);first=false;}else s.lineTo(px,py);
 }
 s.closePath();return s;
}
function ringShape(w,h,r,iw,ih,ir,oy=0){
 const s=round(w,h,r),hole=new T.Path();
 hole.setFromPoints(round(iw,ih,ir).getPoints(20).reverse().map(p=>p.add(new T.Vector2(0,oy))));s.holes.push(hole);return s;
}
function extrusion(s,depth,bevel=0){
 const g=new T.ExtrudeGeometry(s,{depth:depth-2*bevel,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,curveSegments:16});
 g.translate(0,0,-depth/2+bevel);return g;
}
const group=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p?.add(g);return g;};
function mesh(p,geo,m,x=0,y=0,z=0){
 const a=new T.Mesh(geo,m);a.position.set(x,y,z);a.castShadow=a.receiveShadow=false;a.userData.noCollider=true;a.raycast=()=>{};p.add(a);return a;
}
const box=(p,w,h,d,m,x=0,y=0,z=0)=>mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);
const cyl=(p,r,h,m,x=0,y=0,z=0,axis='y')=>{const o=mesh(p,new T.CylinderGeometry(r,r,h,24),m,x,y,z);if(axis==='z')o.rotation.x=PI/2;if(axis==='x')o.rotation.z=PI/2;return o;};
function rod(p,a,b,r,m){
 const v=V(...b).sub(V(...a)),o=cyl(p,r,v.length(),m);o.position.copy(V(...a).lerp(V(...b),.5));o.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return o;
}
const ring=(p,r,t,m,x,y,z)=>mesh(p,new T.TorusGeometry(r,t,10,48),m,x,y,z);
const pipe=(p,points,r,m)=>mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q=>V(...q))),24,r,8,false),m);
function gasket(p,w,h,r,cy,z,material){
 const pts=round(w,h,r).getPoints(16),path=new T.CurvePath();
 for(let i=1;i<pts.length;i++)path.add(new T.LineCurve3(V(pts[i-1].x,pts[i-1].y,0),V(pts[i].x,pts[i].y,0)));
 return mesh(p,new T.TubeGeometry(path,160,.019,10,true),material,0,cy,z);
}
// One brushed metal palette / procedural reflection map per source material
// generation. The door is independently reusable without changing site lights.
const paletteCache=new WeakMap();
function hatchMaterials(){
 const m=issMaterials();
 if(paletteCache.has(m))return paletteCache.get(m);
 const c=document.createElement('canvas');c.width=512;c.height=256;const q=c.getContext('2d'),g=q.createLinearGradient(0,0,0,256);
 g.addColorStop(0,'#eaf2fa');g.addColorStop(.28,'#aebcca');g.addColorStop(.54,'#7b8794');g.addColorStop(1,'#414d5d');q.fillStyle=g;q.fillRect(0,0,512,256);
 for(const x of [12,140,268,396]){q.fillStyle='#f9fbff';q.fillRect(x,20,85,24);q.fillStyle='#c7d6e3';q.fillRect(x+8,48,68,9);}
 const env=new T.CanvasTexture(c);env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace;env.name='Druckschott · prozedurale Kabinenreflexion';
 const steel=m.silver.clone();steel.name='Gebürstetes Raumfahrt-Aluminium';steel.metalness=.82;steel.roughness=.32;steel.envMap=env;steel.envMapIntensity=.85;steel.emissive.setHex(0x000000);steel.normalScale.set(.34,.34);
 const trim=steel.clone();trim.color.setHex(0xe3e8ed);trim.normalScale.set(.20,.20);
 const rubber=new T.MeshStandardMaterial({color:0x13181b,roughness:.73,metalness:0});
 const socket=new T.MeshStandardMaterial({color:0x303b45,roughness:.56,metalness:.4});
 const chrome=trim.clone();chrome.roughness=.20;chrome.metalness=.88;
 const out={...m,steel,trim,rubber,socket,chrome};paletteCache.set(m,out);return out;
}
const signCache=new Map();
function sign(parent,w,h,text,x,y,z,flip=false,plaque=false){
 const rows=Array.isArray(text)?text:[text],key=(plaque?'plate:':'header:')+rows.join('\n');
 let mat=signCache.get(key);
 if(!mat){
  const c=document.createElement('canvas');c.width=plaque?512:1024;c.height=plaque?128:256;const q=c.getContext('2d'),W=c.width,H=c.height;
  if(plaque){
   const g=q.createLinearGradient(0,0,0,H);g.addColorStop(0,'#f4f7f8');g.addColorStop(.42,'#c4cdd3');g.addColorStop(.48,'#e3e9ed');g.addColorStop(1,'#aebac4');q.fillStyle=g;q.fillRect(0,0,W,H);
   q.strokeStyle='#748797';q.lineWidth=3;q.strokeRect(5,5,W-10,H-10);
   q.fillStyle='#293a49';
   for(const sx of [13,W-13])for(const sy of [13,H-13]){q.beginPath();q.arc(sx,sy,3,0,2*PI);q.fill();}
  }else{q.fillStyle='#e9edf1';q.fillRect(0,0,W,H);q.strokeStyle='#71899c';q.lineWidth=5;q.strokeRect(5,5,W-10,H-10);q.fillStyle='#255f8d';q.fillRect(0,0,W,20);q.fillStyle='#243c50';}
  q.textAlign='center';q.textBaseline='middle';
  rows.forEach((s,i)=>{let fs=plaque?(rows.length===1?34:39):(rows.length===1?98:66);q.font='bold '+fs+'px Arial';while(q.measureText(s).width>W-(plaque?44:58)&&fs>12)q.font='bold '+(--fs)+'px Arial';q.fillText(s,W/2,(plaque?0:22)+(H-(plaque?0:39))*(i+.5)/rows.length);});
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;mat=new T.MeshBasicMaterial({map:t,toneMapped:false});signCache.set(key,mat);
 }
 const o=mesh(parent,new T.PlaneGeometry(w,h),mat,x,y,z);o.rotation.y=flip?PI:0;o.name=rows.join(' · ');return o;
}
function plaque(parent,m,w,h,text,x,y,face){
 const z=face*.083;mesh(parent,extrusion(round(w+.008,h+.008,.012),.014,.002),m.trim,x,y,z);
 return sign(parent,w,h,text,x,y,face*.092,face<0,true);
}
// Actual recessed hexagonal bores, not painted silver hex-head cylinders.
function socketBolts(parent,points,m,r=.014){
 const s=new T.Shape();s.absarc(0,0,r,0,2*PI,false);const h=new T.Path();
 for(let i=0;i<6;i++){const a=-i*PI/3,x=r*.55*Math.cos(a),y=r*.55*Math.sin(a);i?h.lineTo(x,y):h.moveTo(x,y);}h.closePath();s.holes.push(h);
 const g=extrusion(s,.007,.001),back=new T.CircleGeometry(r*.56,12);
 const rims=new T.InstancedMesh(g,m.trim,points.length),bores=new T.InstancedMesh(back,m.socket,points.length),dummy=new T.Object3D();
 for(let i=0;i<points.length;i++){
  const [x,y,z,f]=points[i];dummy.rotation.set(0,f<0?PI:0,0);dummy.position.set(x,y,z);dummy.updateMatrix();rims.setMatrixAt(i,dummy.matrix);
  dummy.position.z-=f*.003;dummy.updateMatrix();bores.setMatrixAt(i,dummy.matrix);
 }
 for(const o of [rims,bores]){o.name='Versenkte Innensechskant-Bolzen';o.castShadow=o.receiveShadow=false;o.raycast=()=>{};o.userData.noCollider=true;o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();parent.add(o);}
}
function actuator(parent,x,y,z,face,m){
 // Cylinder, chrome piston rod, clevis, pressure ports and two real curved
 // feed/return lines; the piston follows the existing opening progress.
 cyl(parent,.043,.48,m.steel,x,y,z);
 for(const yy of [y-.24,y+.24]){cyl(parent,.055,.045,m.trim,x,yy,z);box(parent,.12,.07,.082,m.steel,x,yy,z-face*.045);}
 const piston=group(parent,x,y+.27,z);cyl(piston,.020,.32,m.chrome,0,.12,0);cyl(piston,.034,.038,m.trim,0,.29,0);box(piston,.085,.055,.06,m.steel,0,.33,0);
 for(const [i,yy] of [y-.17,y+.16].entries()){
  const px=x-.072,pz=z+face*.016;rod(parent,[x-.032,yy,z],[px,yy,pz],.020,m.trim);
  cyl(parent,.026,.042,m.socket,px,yy,pz,'x');
  pipe(parent,[[px-.022,yy,pz],[px-.085,yy+.02,pz],[px-.11,yy+.10,pz],[px-.11,y+.52+i*.08,pz],[px-.045,y+.58+i*.08,z-face*.01]],.011,i?m.cable2:m.rubber);
  cyl(parent,.023,.036,m.trim,px-.045,y+.58+i*.08,z-face*.01,'x');
 }
 return piston;
}
export function createPressureHatchDoor(labelText='PRESSURE HATCH · AIRLOCK 01',{parent=null,width=2.18,height=2.24,frameWidth=.20,label='AIRLOCK',face=1,direction=1,open=false,route=null}={}){
 const root=parent??new T.Group(),m=hatchMaterials(),frame=group(root);frame.name='ISS Druckkörper-Laibung · 36 cm';
 const ow=width+frameWidth*2,oh=Math.max(height+.13,2.20),cy=(oh-.04)/2,hy=APERTURE_HEIGHT/2;
 const s=ringShape(ow,oh+.04,.18,APERTURE_WIDTH,APERTURE_HEIGHT,.18,hy-cy);
 const wall=mesh(frame,extrusion(s,REVEAL_DEPTH,.008),m.steel,0,cy,0);wall.name='Massiver Druckkörper · echte Öffnung 0.98 × 2.00 m';wall.castShadow=wall.receiveShadow=true;
 const bolts=[],leafBolts=[],fb=issBatch(frame);fb.at(0,0,0);
 for(const f of [-1,1]){
  // Concentric 18 cm radius pressure opening, thick chamfer, soft neoprene
  // bulb in its groove. Window and door openings are actual geometry holes.
  const collar=ringShape(1.20,2.19,.25,.98,2.00,.18,-.05);
  mesh(frame,extrusion(collar,.064,.010),m.trim,0,1.05,f*.185).name='Abgeschrägte Drucklaibung';
  mesh(frame,extrusion(ringShape(1.035,2.055,.205,.935,1.955,.165),.021,.002),m.rubber,0,1.00,f*.150);
  gasket(frame,.981,2.001,.18,1.00,f*.169,m.rubber).name='Gewölbte Neopren-Vakuumdichtung';
  const pts=round(1.135,2.125,.222).getSpacedPoints(31);
  for(let i=0;i<pts.length-1;i++)bolts.push([pts[i].x,pts[i].y+1.05,f*.228,f]);
  for(const side of [-1,1]){
   const gx=side*.76,gz=f*.255;
   fb.rod('blue',[gx,.63,gz],[gx,1.23,gz],.020);
   for(const y of [.63,1.23])fb.rod('silver',[gx,y,gz],[gx,y,f*.198],.018);
   const px=side*(APERTURE_WIDTH/2+(ow-APERTURE_WIDTH)/4);
   if(Math.abs(px-gx)>.1)fb.box(m.trim,px,1.03,f*.192,Math.max(.08,(ow-APERTURE_WIDTH)/2-.18),1.74,.028);
  }
  sign(frame,Math.min(ow-.21,1.30),.18,route?['AKTUELLES KAPITEL:',chapterTitle(route[0])]:[label],0,Math.min(oh-.10,2.24),f*.225,f<0);
 }
 fb.flush('ISS · Druckschott-Rahmen');socketBolts(frame,bolts,m,.016);
 const pistons=[actuator(frame,-.65,1.06,.23,1,m),actuator(frame,-.65,1.06,-.23,-1,m)];
 for(const y of [.34,1.44]){cyl(frame,.041,.18,m.steel,-LEAF_WIDTH/2-.013,y,0);cyl(frame,.019,.23,m.chrome,-LEAF_WIDTH/2-.013,y,0);}
 const hinge=group(root,-LEAF_WIDTH/2,0,0);hinge.name='Hydraulischer Drehpunkt';
 const leaf=group(hinge,LEAF_WIDTH/2,.017,0);leaf.name='Einteiliges Türblatt · 0.95 × 1.95 m';
 const bevel=.008,eye=1.60-.017,holeR=.112,shape=round(LEAF_WIDTH-2*bevel,LEAF_HEIGHT-2*bevel,CORNER_RADIUS-bevel),hole=new T.Path();
 hole.absarc(0,eye-LEAF_HEIGHT/2,holeR,0,2*PI,true);shape.holes.push(hole);
 const panel=mesh(leaf,extrusion(shape,.135,bevel),m.steel,0,LEAF_HEIGHT/2,0);panel.name='Aluminium-Türblatt · exakt 950 × 1950 mm';panel.castShadow=true;
 const glass=new T.MeshPhysicalMaterial({color:0xdff2ff,transparent:true,opacity:.22,roughness:.06,metalness:.1,clearcoat:1,clearcoatRoughness:.05,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
 const window=cyl(leaf,holeR-.007,.029,glass,0,eye,0,'z');window.name='Druck-Bullauge · y = 1.60 m';
 const lb=issBatch(leaf);lb.at(0,0,0);const rotors=[],links=[];
 for(const f of [-1,1]){
  // Deep retaining collar, then internal and external neoprene seals.
  const windowCollar=new T.Shape();windowCollar.absarc(0,0,.151,0,2*PI,false);const windowHole=new T.Path();windowHole.absarc(0,0,.112,0,2*PI,true);windowCollar.holes.push(windowHole);
  mesh(leaf,extrusion(windowCollar,.043,.004),m.steel,0,eye,f*.069);
  ring(leaf,.135,.012,m.chrome,0,eye,f*.093);
  ring(leaf,.113,.010,m.rubber,0,eye,f*.080);
  ring(leaf,.105,.007,m.rubber,0,eye,f*.055);
  for(let i=0;i<12;i++){const a=i*2*PI/12;leafBolts.push([.135*Math.cos(a),eye+.135*Math.sin(a),f*.105,f]);}
  // Reinforcing channels below the plaque and out of the linkage path.
  for(const s of [-1,1]){lb.box(m.trim,s*.22,.31,f*.081,.052,.42,.029);lb.box(m.steel,s*.22,.31,f*.100,.015,.35,.010);}
  const wheelY=.92,rotor=group(leaf,0,wheelY,f*.109);rotors.push(rotor);
  cyl(rotor,.037,.065,m.steel,0,0,f*.019,'z');ring(rotor,.117,.017,m.chrome,0,0,f*.049);
  for(let i=0;i<4;i++){const a=i*PI/2;rod(rotor,[0,0,f*.049],[Math.cos(a)*.105,Math.sin(a)*.105,f*.049],.009,m.trim);}
  cyl(rotor,.027,.034,m.steel,0,0,f*.071,'z');
  const z=f*.087,upperX=.365,lowerX=route?-.365:0;
  // The two vertical drives bypass both the centred typeplate and the clear
  // 1.60 m window. Terminal bolts still retract axially from the frame.
  const defs=[
   {pts:[[-.14,wheelY,z],[-.501,wheelY,z]],dir:[-1,0,0]},
   {pts:[[.14,wheelY,z],[.501,wheelY,z]],dir:[1,0,0]},
   {pts:[[upperX,1.13,z],[upperX,1.72,z],[.245,1.83,z],[.245,1.986,z]],dir:[0,1,0]},
   {pts:route?[[lowerX,.79,z],[lowerX,.40,z],[-.24,.16,z],[-.24,-.024,z]]:[[0,wheelY-.14,z],[0,-.024,z]],dir:[0,-1,0]}
  ];
  for(const [i,d] of defs.entries()){
   const move=group(leaf),v=V(...d.dir),end=V(...d.pts[d.pts.length-1]);
   for(let j=1;j<d.pts.length;j++)rod(move,d.pts[j-1],d.pts[j],.012,m.chrome);
   const bolt=rod(move,end.clone().addScaledVector(v,-.09).toArray(),end.toArray(),.023,m.steel);
   bolt.name='Radialer Schliessbolzen '+(i+1);links.push({move,dir:v});
   const c=end.clone().addScaledVector(v,-.16);box(leaf,.062,.060,.035,m.steel,c.x,c.y,f*.083);
  }
  rod(leaf,[.06,wheelY+.08,f*.093],[upperX,1.13,f*.093],.011,m.trim);
  if(route)rod(leaf,[-.06,wheelY-.08,f*.093],[lowerX,.79,f*.093],.011,m.trim);
  plaque(leaf,m,.62,.155,labelText,0,1.29,f);
  if(route)plaque(leaf,m,.62,.155,['NÄCHSTES KAPITEL',chapterTitle(route[1])],0,.61,f);
 }
 lb.flush('ISS · Türblatt-Verstärkungen');socketBolts(leaf,leafBolts,m,.011);
 const lights=[];
 for(const f of [-1,1]){const lm=new T.MeshStandardMaterial({color:0xc66142,emissive:0xff3429,emissiveIntensity:.85,roughness:.45});cyl(frame,.039,.026,lm,.76,1.94,f*.223,'z');ring(frame,.047,.008,m.trim,.76,1.94,f*.236);lights.push(lm);}
 let lastP=NaN,lastReady=null;
 function update(progress,ready=progress>0){
  const p=open?1:T.MathUtils.clamp(progress,0,1);if(p===lastP&&ready===lastReady)return;
  lastP=p;lastReady=ready;const unlocked=smooth(p/.20),swing=smooth((p-.20)/.70);
  hinge.rotation.y=direction*PI*.5*swing;
  for(const w of rotors)w.rotation.z=-PI*.70*unlocked;
  for(const l of links)l.move.position.copy(l.dir).multiplyScalar(-.065*unlocked);
  for(const piston of pistons)piston.position.y=1.33+.085*swing;
  for(const lm of lights){lm.color.setHex(ready||open?0x4ab67e:0xc66142);lm.emissive.setHex(ready||open?0x35c87a:0xff372c);}
 }
 // Keep v2.36 collision volumes (including the originally authorised player
 // centre passage) byte-equivalent. The wider rounded opening is visual only.
 const sideFills=[-1,1].map(s=>new T.Box3(V(s<0?-ow/2:COLLISION_APERTURE/2,0,-REVEAL_DEPTH/2),V(s<0?-COLLISION_APERTURE/2:ow/2,oh,REVEAL_DEPTH/2)));
 for(const o of frame.children)if(!pistons.includes(o))freezeStaticTree(o);frame.updateMatrix();frame.matrixAutoUpdate=false;
 for(const piston of pistons){for(const o of piston.children)freezeStaticTree(o);batchFixedChildren(piston,null,{partition:false});}
 for(const o of leaf.children)if(!rotors.includes(o)&&!links.some(l=>l.move===o))freezeStaticTree(o);
 batchFixedChildren(frame,null,{partition:false});batchFixedChildren(leaf,null,{partition:false});
 for(const rotor of rotors){for(const o of rotor.children)freezeStaticTree(o);batchFixedChildren(rotor,null,{partition:false});}
 for(const l of links)for(const o of l.move.children)freezeStaticTree(o);
 update(open?1:0,open);
 return {root,frame,hinge,leaves:[leaf],panel,window,links,sideFills,update,clearHalf:CLEAR_CENTER};
}
// Existing callers and state machines keep their exact interface.
export function pressureHatch(parent,options={}){
 return createPressureHatchDoor(options.labelText??(options.route?'PRESSURE HATCH · TRANSFER':options.open?'PRESSURE HATCH · COMPARTMENT':'PRESSURE HATCH · AIRLOCK 01'),{...options,parent});
}
