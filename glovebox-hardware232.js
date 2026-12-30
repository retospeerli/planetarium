// Original procedural white/silver vacuum laboratory housing, metre scale.
// Static detail batches are local to each station, therefore selectable and
// frustum-cullable without changing the work camera or interaction object.
import {THREE as T,box} from './engine.js?v=5.25';
import {mergeStaticMeshes,freezeStaticTree} from './render-budget232.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),PI=Math.PI;
let materials;
function makeMaterials(){
 if(materials)return materials;
 const std=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.46,...opts});
 const c=document.createElement('canvas');c.width=c.height=256;const d=c.getContext('2d');d.fillStyle='#8080ff';d.fillRect(0,0,256,256);
 for(let y=0;y<256;y++){const a=128+6*Math.sin(y*2.31);d.fillStyle='rgb(128,'+Math.round(a)+',255)';d.fillRect(0,y,256,1);}
 const n=new T.CanvasTexture(c);n.wrapS=n.wrapT=T.RepeatWrapping;
 const steel=std(0xbac4cb,{metalness:.77,roughness:.29,normalMap:n,normalScale:new T.Vector2(.13,.13)});
 const white=std(0xf0f2f3,{metalness:.17,roughness:.32}),dark=std(0x343b40,{metalness:.45}),rubber=std(0x1e2126,{roughness:.45}),seal=std(0x242a2d,{roughness:.78});
 const glass=new T.MeshPhysicalMaterial({color:0xdff2ff,transparent:true,opacity:0.22,roughness:0.06,metalness:0.1,clearcoat:1.0,clearcoatRoughness:0.05,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
 const em=std(0xf0faff,{emissive:0xd6efff,emissiveIntensity:1.5});
 return materials={steel,white,dark,rubber,seal,glass,em,red:std(0xb82524,{roughness:.36}),yellow:std(0xe8bc32),gray:std(0x80929e,{metalness:.54}),black:std(0x17252b)};
}
function mesh(g,geo,m,x=0,y=0,z=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=false;g.add(o);return o;}
const B=(g,m,w,h,d,x,y,z)=>mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z);
const C=(g,m,r,h,x,y,z,axis='y')=>{const o=mesh(g,new T.CylinderGeometry(r,r,h,32),m,x,y,z);if(axis==='z')o.rotation.x=PI/2;if(axis==='x')o.rotation.z=PI/2;return o;};
const R=(g,m,r,t,x,y,z)=>mesh(g,new T.TorusGeometry(r,t,10,40),m,x,y,z);
function rod(g,m,a,b,r){const v=b.clone().sub(a),c=mesh(g,new T.CylinderGeometry(r,r,v.length(),16),m);c.position.copy(a).lerp(b,.5);c.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return c;}
function tube(g,m,pts,r){return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts),36,r,10,false),m);}
function instances(g,geo,m,poses){const o=new T.InstancedMesh(geo,m,poses.length),q=new T.Object3D();poses.forEach(([x,y,z,rx=0,ry=0,rz=0],i)=>{q.position.set(x,y,z);q.rotation.set(rx,ry,rz);q.updateMatrix();o.setMatrixAt(i,q.matrix);});o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();o.castShadow=o.receiveShadow=false;g.add(o);return o;}
const decals=new Map();
export function resetGloveHardwareCache(){materials=null;decals.clear();}
function label(g,w,h,x,y,z,key,draw){let m=decals.get(key);if(!m){const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);const ctx=c.getContext('2d');draw(ctx,c.width,c.height);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;m=new T.MeshBasicMaterial({map:tex,toneMapped:false});decals.set(key,m);}return mesh(g,new T.PlaneGeometry(w,h),m,x,y,z);}
function gauge(g,m,x,y,z,r=.054){C(g,m.steel,r+.006,.025,x,y,z,'z');label(g,r*1.85,r*1.85,x,y,z+.014,'vacuum-gauge',(c,W,H)=>{c.fillStyle='#f1f3f0';c.fillRect(0,0,W,H);c.translate(W/2,H/2);c.strokeStyle='#263638';for(let i=0;i<=24;i++){const a=-PI*.78+i*PI*1.56/24;c.lineWidth=i%4===0?5:2;c.beginPath();c.moveTo(Math.sin(a)*W*.38,-Math.cos(a)*H*.38);c.lineTo(Math.sin(a)*W*.46,-Math.cos(a)*H*.46);c.stroke();}c.strokeStyle='#bd3531';c.lineWidth=7;c.beginPath();c.moveTo(0,0);c.lineTo(-W*.23,-H*.25);c.stroke();c.fillStyle='#32424b';c.font='bold 55px sans-serif';c.textAlign='center';c.fillText('VAC',0,H*.29);});}
function roundedRect(w,h,r){const s=new T.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;}
export function buildGloveHardware(g,boxRoot,{x,z,hatchX=x,hatchWallZ=z+.95,w=1.42}={}){
 const m=makeMaterials(),{steel,white,dark,rubber,seal,glass,em}=m,h=.79,d=1,staticBase=new T.Group(),staticBox=new T.Group();g.add(staticBase);boxRoot.add(staticBox);
 // The entire load-bearing cabinet is grounded; thin painted panels over a
 // steel frame, recessed bottom service bay, individual hinge and lock details.
 const bench=new T.Group();bench.name='Tragender Vakuum-Laborunterschrank';g.add(bench);
 B(bench,white,w,.65,.94,0,.425,-.018);B(bench,steel,w,.045,.99,0,.877,0);
 for(const xx of [-.61,.61])for(const zz of [-.40,.40]){C(bench,steel,.056,.09,xx,.047,zz);B(bench,dark,.12,.018,.12,xx,.011,zz);}
 B(staticBase,steel,w-.03,.05,.91,0,.102,-.01);
 for(const xx of [-.34,.34]){
  const shape=roundedRect(.652,.56,.018),geo=new T.ExtrudeGeometry(shape,{depth:.024,bevelEnabled:true,bevelThickness:.004,bevelSize:.004,bevelSegments:2,steps:1,curveSegments:8});
  mesh(staticBase,geo,white,xx,.509,.46);B(staticBase,dark,.013,.55,.008,xx+.326,.509,.465);
  const sign=Math.sign(xx);rod(staticBase,steel,V(xx-sign*.22,.43,.508),V(xx-sign*.22,.64,.508),.013);for(const y of [.43,.64])B(staticBase,steel,.023,.03,.039,xx-sign*.22,y,.491);
  for(const y of [.30,.70])C(staticBase,steel,.017,.078,xx+sign*.31,y,.487,'y');
 }
 // Lifeless pedestal blocks are avoided: visible motor in the lower open
 // service niche, with ribbed aluminium housing and a flexible bellows hose.
 B(staticBase,seal,w-.13,.18,.08,0,.165,.35);
 B(staticBase,m.gray,.40,.10,.21,-.27,.166,.41);
 C(staticBase,steel,.072,.19,-.41,.167,.41,'x');
 const fins=[];for(let i=0;i<11;i++)fins.push([-.31+i*.024,.168,.415]);instances(staticBase,new T.BoxGeometry(.010,.14,.235),steel,fins);
 C(staticBase,dark,.045,.045,-.08,.19,.43,'z');
 const hosePts=[V(-.08,.19,.45),V(.04,.30,.49),V(.25,.27,.49),V(.43,.14,.47)];
 tube(staticBase,steel,hosePts,.022);const hoseCurve=new T.CatmullRomCurve3(hosePts),corr=new T.InstancedMesh(new T.TorusGeometry(.023,.006,7,16),steel,30),dummy=new T.Object3D();
 for(let i=0;i<30;i++){const f=i/29;dummy.position.copy(hoseCurve.getPoint(f));dummy.quaternion.setFromUnitVectors(V(0,0,1),hoseCurve.getTangent(f));dummy.updateMatrix();corr.setMatrixAt(i,dummy.matrix);}corr.instanceMatrix.needsUpdate=true;corr.computeBoundingSphere();staticBase.add(corr);
 B(staticBase,white,.27,.31,.09,.535,.738,.45);C(staticBase,m.yellow,.038,.017,.535,.77,.509,'z');C(staticBase,m.red,.025,.025,.535,.77,.53,'z');
 label(staticBase,.12,.10,.535,.65,.506,'warning-electric',(c,W,H)=>{c.fillStyle='#e7eced';c.fillRect(0,0,W,H);c.fillStyle='#f3cb33';c.strokeStyle='#1c252b';c.lineWidth=12;c.beginPath();c.moveTo(W*.5,H*.07);c.lineTo(W*.95,H*.92);c.lineTo(W*.05,H*.92);c.closePath();c.fill();c.stroke();c.fillStyle='#222';c.beginPath();c.moveTo(W*.55,H*.25);c.lineTo(W*.37,H*.57);c.lineTo(W*.52,H*.57);c.lineTo(W*.39,H*.80);c.lineTo(W*.69,H*.43);c.lineTo(W*.52,H*.43);c.closePath();c.fill();});
 // Body and slanted glass, genuine circular cut-outs around the arm ports.
 B(staticBox,steel,w,.045,d,0,.022,0);B(staticBox,white,w,.075,d,0,h,0);
 const rear=new T.Shape();rear.moveTo(-w/2,0);rear.lineTo(w/2,0);rear.lineTo(w/2,h);rear.lineTo(-w/2,h);rear.closePath();const opening=new T.Path();opening.absarc(-.10,.29,.197,0,PI*2,true);rear.holes.push(opening);
 const rearGeo=new T.ExtrudeGeometry(rear,{depth:.035,bevelEnabled:false,curveSegments:32});mesh(staticBox,rearGeo,white,0,0,-.53);
 // Interior shelf rails at the rear, not intruding on the work area.
 B(staticBox,steel,.27,.018,.13,.40,.32,-.40);B(staticBox,steel,.27,.018,.13,.40,.64,-.40);
 for(const s of [-1,1])B(staticBox,glass,.022,h-.10,.93,s*(w/2-.021),h/2,-.025);
 const fg=new T.Group();fg.position.set(0,.34,.522);fg.rotation.x=-.11;staticBox.add(fg);
 const shape=new T.Shape();shape.moveTo(-w/2+.035,.063-.34);shape.lineTo(w/2-.035,.063-.34);shape.lineTo(w/2-.035,h-.05-.34);shape.lineTo(-w/2+.035,h-.05-.34);shape.closePath();
 const handPorts=[-.39,.39];for(const xx of handPorts){const p=new T.Path();p.absarc(xx,0,.123,0,PI*2,true);shape.holes.push(p);}
 mesh(fg,new T.ShapeGeometry(shape,40),glass);
 for(const xx of [-w/2+.022,w/2-.022])B(fg,steel,.046,h-.095,.048,xx,h/2-.34,0);
 for(const yy of [.06,h-.05])B(fg,steel,w,.068,.053,0,yy-.34,0);
 for(const xx of [-w/2+.025,w/2-.025])B(staticBox,white,.052,h,.055,xx,h/2,-.50);
 const ports=[];for(const xx of handPorts){
  R(fg,steel,.137,.024,xx,0,.018);R(fg,seal,.112,.015,xx,0,.026);R(fg,steel,.152,.007,xx,0,.024);
  for(let i=0;i<12;i++){const a=i*PI/6;ports.push([xx+.151*Math.cos(a),.151*Math.sin(a),.042,PI/2,0,0]);}
 }
 for(const xx of [-w/2+.025,w/2-.025])for(let y=.10;y<h-.08;y+=.104)ports.push([xx,y-.34,.032,PI/2,0,0]);
 instances(fg,new T.CylinderGeometry(.009,.009,.010,6),steel,ports);
 B(staticBox,em,1.28,.025,.10,0,h-.057,-.19);
 // Rear flange and rigid vacuum tunnel follow the EXISTING hatch coordinate,
 // even where the cabinet must be offset clear of the sidewall porthole.
 const tunnel=new T.Group();tunnel.name='Vakuum-Transfer · Aussenluke';boxRoot.add(tunnel);
 const a=V(-.10,.28,-.53),b=V(x-hatchX,.28,z-hatchWallZ);
 const dir=b.clone().sub(a),len=dir.length(),mid=a.clone().lerp(b,.5),axis=dir.clone().normalize();
 const barrel=mesh(tunnel,new T.CylinderGeometry(.230,.230,len,48,1,true),white);barrel.position.copy(mid);barrel.quaternion.setFromUnitVectors(V(0,1,0),axis);
 const inner=mesh(tunnel,new T.CylinderGeometry(.205,.205,len,48,1,true),new T.MeshStandardMaterial({color:0x7b8b94,roughness:.32,metalness:.64,side:T.BackSide}));inner.position.copy(mid);inner.quaternion.copy(barrel.quaternion);
 // Flush transverse end plates, with true open bores and bolted clamp rings.
 for(const p of [a,b]){const f=new T.Group();f.position.copy(p);tunnel.add(f);R(f,steel,.226,.032,0,0,0);R(f,seal,.198,.008,0,0,.02);const bolts=[];for(let i=0;i<12;i++){const t=i*PI/6;bolts.push([.24*Math.cos(t),.24*Math.sin(t),.022,PI/2,0,0]);}instances(f,new T.CylinderGeometry(.011,.011,.014,6),steel,bolts);}
 R(tunnel,steel,.238,.018,mid.x,mid.y,mid.z).quaternion.setFromUnitVectors(V(0,0,1),axis);
 const gaugePos=mid.clone().add(V(0,.30,.015));rod(tunnel,steel,mid.clone().add(V(0,.20,0)),gaugePos,.014);gauge(tunnel,m,gaugePos.x,gaugePos.y,gaugePos.z);
 const handwheel=a.clone().add(V(.23,.16,.035));R(tunnel,steel,.066,.010,handwheel.x,handwheel.y,handwheel.z);for(let i=0;i<3;i++){const q=i*PI*2/3;rod(tunnel,steel,handwheel,handwheel.clone().add(V(.06*Math.cos(q),.06*Math.sin(q),0)),.006);}
 // Separate touch panel, recessed into the upper casing above the glass.
 B(staticBox,white,.25,.17,.045,.555,.718,.476);B(staticBox,steel,.228,.142,.012,.555,.719,.504);
 label(staticBox,.213,.128,.555,.719,.512,'workstation-touch',(c,W,H)=>{c.fillStyle='#10222b';c.fillRect(0,0,W,H);c.fillStyle='#afdcdf';c.font='bold 42px sans-serif';c.fillText('VACUUM CONTROL',18,50);c.fillStyle='#86d4a0';c.font='bold 60px monospace';c.fillText('SYSTEM READY',18,130);c.fillStyle='#618897';c.fillRect(18,H*.63,W*.91,2);c.font='34px monospace';c.fillText('P / O₂ / H₂O',18,H*.85);});
 // Only large structure receives shadows. Detail geometry is never a shadow caster.
 bench.traverse(o=>{if(o.isMesh){o.castShadow=o.geometry.parameters?.height>.5;o.receiveShadow=o.castShadow;}});
 for(const root of [staticBase,staticBox,tunnel]){root.userData.staticRenderRoot=true;mergeStaticMeshes(root,{min:2,allowInteractive:true,local:true});freezeStaticTree(root);}bench.userData.staticRenderRoot=true;mergeStaticMeshes(bench,{min:2,local:true});freezeStaticTree(bench);
 return {...m,bench,handPorts,tunnel,wallEnd:b.clone(),boxStart:a.clone()};
}
