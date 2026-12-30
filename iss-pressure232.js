// Level 4 only. All dimensions in metres. Physical pressure reveal, one leaf,
// real porthole, mechanically linked radial bolts. Existing gate state drives
// all motion; this module introduces no task/permission state.
import * as T from 'three';
import {freezeStaticTree,batchFixedChildren} from './render-budget232.js';
import {issMaterials,issBatch} from './iss-interior232.js';
export const LEAF_WIDTH=.80,LEAF_HEIGHT=1.80,APERTURE_WIDTH=.83,APERTURE_HEIGHT=1.85,REVEAL_DEPTH=.36;
export const CLEAR_CENTER=APERTURE_WIDTH/2-.22; // unchanged player radius
const PI=Math.PI,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const smooth=t=>{t=T.MathUtils.clamp(t,0,1);return t*t*(3-2*t);};
function round(w,h,r){
 const s=new T.Shape(),x=w/2,y=h/2;
 s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);s.closePath();return s;
}
const ringShape=(w,h,r,iw,ih,ir,oy=0)=>{const s=round(w,h,r);const hole=new T.Path();hole.setFromPoints(round(iw,ih,ir).getPoints(24).reverse().map(p=>p.add(new T.Vector2(0,oy))));s.holes.push(hole);return s;};
function extrusion(s,depth,bevel=0){const g=new T.ExtrudeGeometry(s,{depth:depth-2*bevel,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:24});g.translate(0,0,-depth/2+bevel);return g;}
const group=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p?.add(g);return g;};
function mesh(p,geo,m,x=0,y=0,z=0){const a=new T.Mesh(geo,m);a.position.set(x,y,z);a.castShadow=false;a.receiveShadow=true;a.userData.noCollider=true;a.raycast=()=>{};p.add(a);return a;}
const box=(p,w,h,d,m,x=0,y=0,z=0)=>mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);
const cyl=(p,r,h,m,x=0,y=0,z=0,axis='y')=>{const o=mesh(p,new T.CylinderGeometry(r,r,h,20),m,x,y,z);if(axis==='z')o.rotation.x=PI/2;if(axis==='x')o.rotation.z=PI/2;return o;};
function rod(p,a,b,r,m){const v=V(...b).sub(V(...a)),o=cyl(p,r,v.length(),m);o.position.copy(V(...a).lerp(V(...b),.5));o.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return o;}
const ring=(p,r,t,m,x,y,z)=>mesh(p,new T.TorusGeometry(r,t,9,48),m,x,y,z);
function sign(parent,w,h,text,x,y,z,flip=false){
 const c=document.createElement('canvas');c.width=1024;c.height=256;const q=c.getContext('2d');
 q.fillStyle='#e9edf1';q.fillRect(0,0,1024,256);q.strokeStyle='#71899c';q.lineWidth=5;q.strokeRect(5,5,1014,246);
 q.fillStyle='#255f8d';q.fillRect(0,0,1024,20);q.fillStyle='#243c50';q.textAlign='center';q.textBaseline='middle';
 const rows=Array.isArray(text)?text:[text];rows.forEach((s,i)=>{let fs=rows.length===1?98:66;q.font='bold '+fs+'px Arial';while(q.measureText(s).width>966&&fs>22)q.font='bold '+(--fs)+'px Arial';q.fillText(s,512,22+217*(i+.5)/rows.length);});
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const o=mesh(parent,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,toneMapped:false}),x,y,z);o.rotation.y=flip?PI:0;return o;
}
function bolts(b,x,y,z,points,r=.011){b.at(x,y,z);for(const [a,c,d,f] of points)b.add('bolt','silver',a,c,d,r*2,.015,r*2,f<0?-PI/2:PI/2);}
function actuator(parent,x,y,z,side,m){
 // Visible hydraulic opening spindle and clevises on stationary jamb.
 cyl(parent,.043,.43,m.silver,x,y,z);cyl(parent,.023,.36,m.bright,x,y+.28,z);
 for(const q of [-1,1]){cyl(parent,.053,.036,m.frame,x,y+q*.22,z);box(parent,.105,.065,.075,m.silver,x,y+q*.25,z-side*.045);}
 const a=[x,y+.46,z],b=[x+.11,y+.53,z],c=[x+.11,y+.65,z];rod(parent,a,b,.014,m.cable2);rod(parent,b,c,.014,m.cable2);
}
export function pressureHatch(parent,{width=2.18,height=2.24,frameWidth=.20,label='AIRLOCK',face=1,direction=1,open=false,route=null}={}){
 const m=issMaterials(),frame=group(parent);frame.name='ISS Druckkörper-Laibung · 36 cm';
 // Former structural opening is retained as the outer envelope, filled by a
 // pressure bulkhead with a true central aperture. Interior and exterior have
 // the same massive 36 cm wall depth, separately from the moving door.
 const ow=width+frameWidth*2,oh=Math.max(height+.13,2.20),cy=(oh-.04)/2,hy=APERTURE_HEIGHT/2;
 const s=ringShape(ow,oh+.04,.09,APERTURE_WIDTH,APERTURE_HEIGHT,.060,hy-cy);
 const wall=mesh(frame,extrusion(s,REVEAL_DEPTH,.008),m.silver,0,cy,0);wall.name='Massiver Druckkörper · echte Öffnung 0.83 × 1.85 m';wall.castShadow=true;
 // Welded chamfer collar and sealing ring, open all the way through.
 for(const f of [-1,1]){
  const collar=ringShape(1.04,2.02,.10,.83,1.85,.06,-.055);
  const c=mesh(frame,extrusion(collar,.060,.009),m.bright,0,.980,f*.185);
  c.name='Abgeschrägte Drucklaibung';
  const seal=ringShape(.855,1.876,.065,.785,1.806,.063,0);
  mesh(frame,extrusion(seal,.023,.003),m.rubber,0,.925,f*.146);
 }
 const fb=issBatch(frame);fb.at(0,0,0);
 for(const f of [-1,1]){
  for(const side of [-1,1]){
   const x=side*(APERTURE_WIDTH/2+.085);
   for(let y=.16;y<1.82;y+=.19)fb.add('bolt','silver',x,y,f*.221,.024,.015,.024,PI/2);
   // Blue grab rails, no collision or shadow.
   const gx=side*(APERTURE_WIDTH/2+.22),gz=f*.255;
   fb.rod('blue',[gx,.63,gz],[gx,1.23,gz],.020);
   for(const y of [.63,1.23])fb.rod('silver',[gx,y,gz],[gx,y,f*.198],.018);
   // Light panel side infills with shallow vertical reinforcement.
   const px=side*(APERTURE_WIDTH/2+(ow-APERTURE_WIDTH)/4);
   if(Math.abs(px-gx)>.1)fb.box('bright',px,1.03,f*.192,Math.max(.08,(ow-APERTURE_WIDTH)/2-.18),1.74,.028);
  }
  for(let x=-.34;x<=.35;x+=.17)fb.add('bolt','silver',x,1.94,f*.221,.026,.016,.026,PI/2);
  const text=route?['AKTUELLES KAPITEL:', '4. Der Mond']:[label];
  sign(frame,Math.min(ow-.21,1.30),.18,text,0,Math.min(oh-.14,2.15),f*.214,f<0);
 }
 fb.flush('ISS · Druckschott-Rahmenbolzen');
 actuator(frame,-.58,1.06,.23,1,m);actuator(frame,-.58,1.06,-.23,-1,m);
 // Jacked-up hinge knuckles, fixed to the pressure rim.
 for(const y of [.34,1.38]){cyl(frame,.038,.18,m.silver,-LEAF_WIDTH/2-.013,y,0);cyl(frame,.019,.23,m.bright,-LEAF_WIDTH/2-.013,y,0);}
 const hinge=group(parent,-LEAF_WIDTH/2,0,0);hinge.name='Hydraulischer Drehpunkt';
 const leaf=group(hinge,LEAF_WIDTH/2,.017,0);leaf.name='Einteiliges Türblatt · 0.80 × 1.80 m';
 // Bevel is included in the requested exact outer dimensions.
 const bevel=.008,eye=1.60-.017,holeR=.105,shape=round(LEAF_WIDTH-2*bevel,LEAF_HEIGHT-2*bevel,.075),hole=new T.Path();
 hole.absarc(0,eye-LEAF_HEIGHT/2,holeR,0,2*PI,true);shape.holes.push(hole);
 const panel=mesh(leaf,extrusion(shape,.135,bevel),m.silver,0,LEAF_HEIGHT/2,0);panel.name='Edelstahl-Türblatt · exakt 800 × 1800 mm';panel.castShadow=true;
 const glass=new T.MeshPhysicalMaterial({color:0xdff2ff,transparent:true,opacity:0.22,roughness:0.06,metalness:0.1,clearcoat:1.0,clearcoatRoughness:0.05,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
 const window=cyl(leaf,holeR-.006,.041,glass,0,eye,0,'z');window.name='Druck-Bullauge · y = 1.60 m';window.receiveShadow=false;
 const lb=issBatch(leaf);lb.at(0,0,0);
 const rotors=[],links=[];
 for(const f of [-1,1]){
  ring(leaf,.118,.021,m.bright,0,eye,f*.071);ring(leaf,.101,.010,m.rubber,0,eye,f*.092);
  for(let i=0;i<12;i++){const a=i*2*PI/12;lb.add('bolt','silver',.129*Math.cos(a),eye+.129*Math.sin(a),f*.094,.018,.012,.018,PI/2);}
  // Molded pressed cross-bracing and exposed central handwheel.
  for(const s of [-1,1]){lb.box('bright',s*.22,.43,f*.081,.055,.64,.033);lb.box('frame',s*.22,.43,f*.102,.018,.54,.013);}
  const wheelY=.92,rotor=group(leaf,0,wheelY,f*.109);rotors.push(rotor);
  cyl(rotor,.037,.065,m.frame,0,0,f*.019,'z');ring(rotor,.117,.017,m.bright,0,0,f*.049);
  for(let i=0;i<4;i++){const a=i*PI/2;rod(rotor,[0,0,f*.049],[Math.cos(a)*.105,Math.sin(a)*.105,f*.049],.009,m.silver);}
  cyl(rotor,.027,.034,m.silver,0,0,f*.071,'z');
  // Four actuated radial locking rods; upper rod runs beside the real
  // sight glass and terminates at the top jamb, leaving the glass clear.
  const defs=[{p:[-.14,wheelY,f*.087],q:[-.427,wheelY,f*.087],dir:[-1,0,0]},
              {p:[.14,wheelY,f*.087],q:[.427,wheelY,f*.087],dir:[1,0,0]},
              {p:[.145,wheelY+.075,f*.087],q:[.145,1.825,f*.087],dir:[0,1,0]},
              {p:[0,wheelY-.14,f*.087],q:[0,-.024,f*.087],dir:[0,-1,0]}];
  for(const [i,d] of defs.entries()){
   const move=group(leaf),start=V(...d.p),end=V(...d.q);
   rod(move,d.p,d.q,.012,m.bright);const v=V(...d.dir);
   const bolt=rod(move,end.clone().addScaledVector(v,-.09).toArray(),end.toArray(),.023,m.silver);
   bolt.name='Radialer Schliessbolzen '+(i+1);links.push({move,dir:v});
   const c=start.clone().lerp(end,.72);box(leaf,.062,.060,.035,m.frame,c.x,c.y,f*.083);
  }
  rod(leaf,[.06,wheelY+.08,f*.093],[.145,wheelY+.16,f*.093],.011,m.silver);
  sign(leaf,.52,.135,route?['NÄCHSTES KAPITEL','5. Meteoriten und Asteroiden']:[open?'COMPARTMENT':'PRESSURE HATCH'],0,.61,f*.096,f<0);
 }
 lb.flush('ISS · Bullaugen- und Türblattbolzen');
 const lights=[];
 for(const f of [-1,1]){const lm=new T.MeshStandardMaterial({color:0xc66142,emissive:0xff3429,emissiveIntensity:.85,roughness:.45});cyl(frame,.039,.026,lm,.66,1.94,f*.223,'z');ring(frame,.047,.008,m.silver,.66,1.94,f*.236);lights.push(lm);}
 // An existing gate's 0→1 movement contains unlock and swing. No changes
 // to airlock/interlock state timing. At the original 0.92 threshold the
 // leaf is already fully out of the walkable aperture.
 let lastP=NaN,lastReady=null;
 function update(progress,ready=progress>0){
  const p=open?1:T.MathUtils.clamp(progress,0,1);if(p===lastP&&ready===lastReady)return;lastP=p;lastReady=ready;const unlocked=smooth(p/.20),swing=smooth((p-.20)/.70);
  hinge.rotation.y=direction*PI*.5*swing;
  for(const w of rotors)w.rotation.z=-PI*.70*unlocked;
  for(const l of links)l.move.position.copy(l.dir).multiplyScalar(-.065*unlocked);
  for(const lm of lights){lm.color.setHex(ready||open?0x4ab67e:0xc66142);lm.emissive.setHex(ready||open?0x35c87a:0xff372c);}
 }
 // Side wall volumes only. No collider is attached to the permanently
 // open leaf, glass, handles, frame or threshold.
 const sideFills=[-1,1].map(s=>new T.Box3(V(s<0?-ow/2:APERTURE_WIDTH/2,0,-REVEAL_DEPTH/2),V(s<0?-APERTURE_WIDTH/2:ow/2,oh,REVEAL_DEPTH/2)));
 freezeStaticTree(frame);for(const o of leaf.children)if(!rotors.includes(o)&&!links.some(l=>l.move===o))freezeStaticTree(o);
 batchFixedChildren(frame,null,{partition:false});batchFixedChildren(leaf,null,{partition:false});
 for(const rotor of rotors){for(const o of rotor.children)freezeStaticTree(o);batchFixedChildren(rotor,null,{partition:false});}
 for(const l of links)for(const o of l.move.children)freezeStaticTree(o);
 update(open?1:0,open);
 return {frame,hinge,leaves:[leaf],panel,window,links,sideFills,update,clearHalf:CLEAR_CENTER};
}
