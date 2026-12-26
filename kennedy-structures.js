// Industrial detail pass for the historical Apollo transfer. No interaction
// geometry or player routes are changed. Instanced rivets and gussets keep
// the numerous structural details inexpensive on ordinary school computers.
import {THREE} from './engine.js?v=5.25';
import {terrainHeight} from './kennedy-layout.js?v=1.52';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export function detailKennedyStructures(root,tower,k,m,{tw,td,th,TOP}){
 const {b,cyl,rod,group,mesh,slab}=k;
 const red=m.red,dark=m.redDark,steel=m.galv,black=m.dark;
 const rubber=k.M(0x303436,{roughness:.82});
 const cream=k.M(0xc9cac0,{roughness:.72,metalness:.14});
 const tank=k.M(0xb9c0c0,{roughness:.43,metalness:.55});
 const anchor=k.M(0x515047,{roughness:.66,metalness:.55});
 // Web plates and flange strips on each of the four vertical load-bearing
 // members. The original tower geometry still defines collision clearances.
 for(const x of [-tw/2,tw/2])for(const z of [-td/2,td/2]){
  for(const d of [-1,1]){b(tower,.055,th,.64,red,x+d*.26,th/2,z);b(tower,.64,th,.055,red,x,th/2,z+d*.26);}
 }
 const plates=[],rivets=[],dummy=new THREE.Object3D();
 const addPlate=(x,y,z,sx,sy,sz,ang=0)=>plates.push({x,y,z,sx,sy,sz,ang});
 const addBolt=(x,y,z,axis)=>rivets.push({x,y,z,axis});
 for(let y=4;y<th;y+=4){
  for(const x of [-tw/2,tw/2])for(const z of [-td/2,td/2]){
   addPlate(x,y,z+Math.sign(z)*.30,.79,.79,.045);
   addPlate(x+Math.sign(x)*.30,y,z,.79,.79,.045,Math.PI/2);
   for(const u of [-.27,.27])for(const v of [-.27,.27]){
    addBolt(x+u,y+v,z+Math.sign(z)*.331,'z');
    addBolt(x+Math.sign(x)*.331,y+v,z+u,'x');
   }
  }
  // Cable trays and pipe saddles follow vertical steel, never the lift car.
  if(y%8===4){
   b(tower,.56,.12,.32,steel,tw/2+.1,y,.88);
   b(tower,.56,.12,.32,steel,tw/2+.1,y,-.88);
   b(tower,.31,.15,.44,black,tw/2+.18,y+.09,0);
  }
 }
 for(const z of [-.85,.85]){
  rod(tower,V(tw/2+.22,1,z),V(tw/2+.22,th-1,z),.065,black);
  rod(tower,V(tw/2+.34,1,z+.17),V(tw/2+.34,th-1,z+.17),.043,steel);
 }
 // Underdeck stiffeners, a continuous lower service line and bolted inspection
 // covers. All are within the already non-walkable launcher footprint.
 for(const z of [-9.2,9.2])for(let x=-7.7;x<=7.7;x+=1.55){
  b(root,.11,2.12,.19,steel,x,1.20,z+Math.sign(z)*1.77);
  b(root,.49,.13,.27,black,x,.27,z+Math.sign(z)*1.77);
 }
 for(const x of [-9,9])for(let z=-8;z<=8;z+=1.65){
  b(root,.20,2.05,.12,steel,x+Math.sign(x)*2.38,1.20,z);
  addPlate(x+Math.sign(x)*2.39,1.48,z,.38,.41,.04,Math.PI/2);
 }
 for(const x of [-10.1,10.1]){
  rod(root,V(x,.48,-8.8),V(x,.48,8.8),.095,steel);
  rod(root,V(x,.70,-8.8),V(x,.70,8.8),.057,black);
 }
 // Connection elements on the tower are batched. Separate deck detailing has
 // world coordinates, so it is kept in its own geometry below.
 const towerPlates=plates.filter(p=>Math.abs(p.x)<5);
 const worldPlates=plates.filter(p=>Math.abs(p.x)>=5);
 function packPlates(parent,list){const batch=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),dark,list.length);batch.name='Verstärkungs- und Knotenbleche';list.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.ang,0);dummy.scale.set(p.sx,p.sy,p.sz);dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix);});batch.castShadow=true;batch.receiveShadow=true;batch.computeBoundingSphere();parent.add(batch);}
 // Plates on instances use the same photo paint. The photo shader handles
 // instance transforms in the vertex stage (otherwise would repeat by plate).
 packPlates(tower,towerPlates);packPlates(root,worldPlates);
 const bolts=new THREE.InstancedMesh(new THREE.CylinderGeometry(.054,.054,.048,6),steel,rivets.length);
 rivets.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(p.axis==='z'?Math.PI/2:0,0,p.axis==='x'?Math.PI/2:0);dummy.scale.set(1,1,1);dummy.updateMatrix();bolts.setMatrixAt(i,dummy.matrix);});
 bolts.name='Sechskantschrauben';bolts.receiveShadow=true;bolts.computeBoundingSphere();tower.add(bolts);
 // Visible deck reinforcement beneath the access arms; open trussed sides.
 for(const y of [19,34,49,66,82,94]){
  const len=y<66?7.8:10.5,x0=-tw/2+.05;
  for(const z of [-.76,.28]){
   rod(tower,V(x0,y-.39,z),V(x0-len,y-.39,z),.065,dark);
   for(let x=0;x<len-1;x+=1.3)rod(tower,V(x0-x,y-.39,z),V(x0-x-1.2,y+.05,z),.036,red);
  }
 }
 // Distinct support infrastructure beyond the walking area. 1960s-style
 // tanks and service buildings, not today's Falcon/Starship structures.
 const utility=group(root,-76,terrainHeight(-76,-32),-32);
 b(utility,11.7,.18,8.9,m.concrete,0,.08,0);
 b(utility,11.3,3.65,8.4,cream,0,1.91,0);
 const roof=mesh(utility,new THREE.BoxGeometry(11.8,.19,8.9),steel,0,3.85,0);roof.rotation.z=.015;
 for(const x of [-3.8,0,3.8]){
  b(utility,2.3,2.6,.09,steel,x,1.42,4.25);
  for(let y=.30;y<2.55;y+=.27)b(utility,2.31,.035,.075,black,x,y,4.30);
 }
 for(const x of [-5.65,5.65]){for(let z=-3.9;z<4;z+=.31)b(utility,.055,3.55,.034,steel,x,1.89,z);}
 const yard=group(root,73,terrainHeight(73,-93),-93);
 b(yard,23,.18,13,m.concrete,0,.09,0);
 for(const z of [-3.8,3.8]){
  const t=group(yard,0,2.07,z);const shell=cyl(t,1.72,10.8,tank,0,0,0,'x');
  for(const x of [-5.4,5.4]){const cap=mesh(t,new THREE.SphereGeometry(1.72,24,16),tank,x,0,0);cap.scale.x=.55;}
  for(const x of [-3.6,3.6]){b(t,1.15,1.8,3.5,black,x,-1.0,0);b(t,1.55,.18,4.1,steel,x,-1.89,0);}
  for(const x of [-2.9,0,2.9]){const torus=mesh(t,new THREE.TorusGeometry(1.72,.038,8,42),steel,x,0,0);torus.rotation.y=Math.PI/2;}
 }
 // Deluge / water tank beside the apron, on its own steel trestle.
 const wt=group(root,71,terrainHeight(71,42),42),height=25;
 for(const x of [-2.4,2.4])for(const z of [-2.4,2.4]){
  rod(wt,V(x,0,z),V(x*.65,height-3,z*.65),.13,steel);
  for(let y=1;y<height-5;y+=4){
   rod(wt,V(x,y,z),V(-x,y+4,z),.045,steel);rod(wt,V(x,y,z),V(x,y+4,-z),.045,steel);
  }
 }
 cyl(wt,3.9,5.1,tank,0,height,0,'y');
 const cap=mesh(wt,new THREE.SphereGeometry(3.9,40,20),tank,0,height+2.55,0);cap.scale.y=.27;
 const bottom=mesh(wt,new THREE.SphereGeometry(3.9,32,16),tank,0,height-2.55,0);bottom.scale.y=.44;
 rod(wt,V(.6,.3,0),V(.6,height-3,0),.24,steel);
 for(let y=1;y<height-3;y+=.34)rod(wt,V(-.4,y,-2.5),V(.1,y,-2.5),.028,steel);
 // Protective perimeter fence: fine wires, posts and braces viewed from lift.
 // Avoids the drive route and all collision-accessible surfaces.
 const paths=[[[-150,-190],[139,-190]],[[139,-190],[215,-115]],[[215,-115],[215,175]],[[-216,-120],[-216,154]],[[-216,154],[-132,238]],[[-132,238],[91,238]]];
 const lines=[];
 for(const [a,b] of paths){
  const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),num=Math.ceil(l/4);
  for(let i=0;i<=num;i++){const x=a[0]+dx*i/num,z=a[1]+dz*i/num,h=terrainHeight(x,z);lines.push(x,h,z,x,h+2.10,z);
   if(i>0){const px=a[0]+dx*(i-1)/num,pz=a[1]+dz*(i-1)/num,ph=terrainHeight(px,pz);for(const y of [.2,.65,1.1,1.55,2.0])lines.push(px,ph+y,pz,x,h+y,z);}}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(lines,3));
 const fence=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0x767d7b,transparent:true,opacity:.60}));fence.name='KSC · Sicherheitszaun';root.add(fence);
}

// Batch immutable, unregistered geometry by material and spatial region.
// Never batch lift, vehicle, capsule hatch, rocket, lights or instanced plants.
// This keeps the detailed bracing and road markings at low draw-call counts.
export function batchKennedyStatics(root,excluded){
 root.updateMatrixWorld(true);
 const inv=new THREE.Matrix4().copy(root.matrixWorld).invert(),groups=new Map(),center=new THREE.Vector3();
 function visit(o){
  if(excluded.has(o))return;
  if(o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&!Array.isArray(o.material)&&!o.material.isShaderMaterial&&!o.material.transparent&&!o.geometry.morphAttributes.position&&o.geometry.index){
   center.setFromMatrixPosition(o.matrixWorld);
   const g=o.geometry,attrs=Object.keys(g.attributes).sort();
   const key=[o.material.uuid,o.castShadow,o.receiveShadow,Math.floor((center.x+45)/100),Math.floor((center.y+4)/28),Math.floor((center.z+45)/100),...attrs.map(k=>k+':'+g.attributes[k].itemSize+':'+g.attributes[k].array.constructor.name+':'+g.attributes[k].normalized)].join('/');
   if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o);
  }
  for(const c of o.children)visit(c);
 }
 visit(root);
 const disposals=new Set();
 for(const list of groups.values()){
  if(list.length<3)continue;
  const sample=list[0],attrs=Object.keys(sample.geometry.attributes),sizes=Object.fromEntries(attrs.map(k=>[k,sample.geometry.attributes[k].itemSize]));
  const count=list.reduce((n,o)=>n+o.geometry.attributes.position.count,0),indices=list.reduce((n,o)=>n+o.geometry.index.count,0);
  const arrays=Object.fromEntries(attrs.map(k=>[k,new sample.geometry.attributes[k].array.constructor(count*sizes[k])]));
  const idx=new Uint32Array(indices);
  let nv=0,ni=0;
  for(const o of list){
   const g=o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld));
   for(const k of attrs)arrays[k].set(g.attributes[k].array,nv*sizes[k]);
   for(let i=0;i<g.index.count;i++)idx[ni+i]=nv+g.index.getX(i);
   nv+=g.attributes.position.count;ni+=g.index.count;g.dispose();
   disposals.add(o.geometry);o.removeFromParent();
  }
  const g=new THREE.BufferGeometry();
  for(const k of attrs)g.setAttribute(k,new THREE.BufferAttribute(arrays[k],sizes[k],sample.geometry.attributes[k].normalized));
  g.setIndex(new THREE.BufferAttribute(idx,1));g.computeBoundingSphere();
  const merged=new THREE.Mesh(g,sample.material);merged.castShadow=sample.castShadow;merged.receiveShadow=sample.receiveShadow;merged.name='KSC · statische Stahl- und Geländedetails';root.add(merged);
 }
 root.traverse(o=>{if(o.geometry)disposals.delete(o.geometry);});for(const g of disposals)g.dispose();
}

// Modern pads have a different service layout and steel finish. Use the
// same high-resolution surface projection and environmental lighting,
// without putting Apollo's red umbilical arms on a Starship tower.
export function detailModernLaunchStructures(root,tower,k,m,{tw,td,th,TOP,starship}){
 const {b,rod,cyl,mesh,group}=k,steel=m.galv,dark=m.dark,concrete=m.concrete;
 const white=k.M(0xd2d5d0,{roughness:.46,metalness:.27});
 for(const x of [-tw/2,tw/2])for(const z of [-td/2,td/2]){
  for(const d of [-1,1]){b(tower,.065,th,.75,steel,x+d*.26,th/2,z);b(tower,.75,th,.065,steel,x,th/2,z+d*.26);}
  for(let y=4;y<th;y+=4){b(tower,.88,.76,.075,dark,x,y,z+Math.sign(z)*.33);b(tower,.075,.76,.88,dark,x+Math.sign(x)*.33,y,z);}
 }
 for(let y=4;y<th-3;y+=12){
  for(const z of [-td/2+.20,td/2-.20]){
   for(let x=-tw/2+.12;x<tw/2-.1;x+=.35)b(tower,.055,.055,1.60,dark,x,y+.105,z);
   rod(tower,V(-tw/2,y+1.10,z),V(tw/2,y+1.10,z),.035,steel);
  }
  // Ladder along the outside frame, not across the player entrance.
  const x=tw/2+.32;
  for(const z of [-.32,.32])rod(tower,V(x,y,z),V(x,y+11.8,z),.05,steel);
  for(let j=0;j<35;j++)rod(tower,V(x,y+j*.34,-.32),V(x,y+j*.34,.32),.024,steel);
 }
 for(const z of [-1.2,.15,1.3]){
  rod(tower,V(tw/2+.48,1,z),V(tw/2+.48,th-4,z),.10,steel);
  for(let y=4;y<th-4;y+=8)b(tower,.42,.145,.33,dark,tw/2+.35,y,z);
 }
 // Deluge pipes and cryogenic tank group adjacent to each launch apron.
 const y0=starship?1.1:.75;
 for(const z of [-13.3,13.3]){
  rod(root,V(-18,y0,z),V(-4,y0,z),.31,steel);
  rod(root,V(-18,y0,z),V(-18,y0,0),.31,steel);
  for(let x=-16;x<-4;x+=3)b(root,.55,.64,1.1,concrete,x,.32,z);
 }
 const x0=starship?-82:-70,z0=-61,utility=group(root,x0,terrainHeight(x0,z0),z0);
 b(utility,24,.22,14,concrete,0,.10,0);
 for(const x of [-8,0,8]){
  cyl(utility,2.3,7.8,white,x,4.1,0);
  const cap=mesh(utility,new THREE.SphereGeometry(2.3,28,16),white,x,8,0);cap.scale.y=.42;
  b(utility,4.8,.34,4.8,concrete,x,.27,0);rod(utility,V(x,1,0),V(x,1,5),.16,steel);
 }
 rod(utility,V(-10,1,5),V(10,1,5),.19,steel);
 // SLS: lightning-protection towers like those surrounding LC-39B.
 // Outside the walkable area, slender lattice towers and fine top cables.
 if(!starship){
  const positions=[[-57,-49],[60,-46],[-19,74]],height=145;
  for(const [x,z] of positions){
   const g=group(root,x,terrainHeight(x,z),z);
   for(const a of [0,Math.PI*2/3,Math.PI*4/3]){
    const bx=Math.cos(a)*2.8,bz=Math.sin(a)*2.8;
    rod(g,V(bx,0,bz),V(bx*.32,height-16,bz*.32),.13,steel);
    const next=a+Math.PI*2/3;
    for(let y=2;y<height-20;y+=6){
     const d=1-.68*y/(height-16),d2=1-.68*(y+6)/(height-16);
     rod(g,V(bx*d,y,bz*d),V(Math.cos(next)*2.8*d2,y+6,Math.sin(next)*2.8*d2),.048,steel);
     rod(g,V(bx*d,y,bz*d),V(Math.cos(next)*2.8*d,y,Math.sin(next)*2.8*d),.055,steel);
    }
   }
   rod(g,V(0,height-20,0),V(0,height,0),.12,steel);
   const lamp=k.M(0x8f2316,{emissive:0xea3820,emissiveIntensity:1.3});cyl(g,.11,.16,lamp,0,height+.1,0);
  }
  for(let i=0;i<3;i++){const [x,z]=positions[i],[ex,ez]=positions[(i+1)%3];for(let j=0;j<14;j++){const point=t=>V(x+(ex-x)*t,height+terrainHeight(x,z)*(1-t)+terrainHeight(ex,ez)*t-3.5*Math.sin(Math.PI*t),z+(ez-z)*t);rod(root,point(j/14),point((j+1)/14),.021,steel);}}
 }
}
