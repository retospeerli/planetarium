// Shared, metre-scale launch-tower construction. Rendering only: the caller
// owns the existing lift timeline, player collision, route and mission logic.
import {THREE} from './engine.js?v=5.25';
import {makeLiftDisplay} from './launch-audio196.js?v=1.96';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const PI=Math.PI;
const mix=THREE.MathUtils.lerp;
const clamp=THREE.MathUtils.clamp;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};

function canvasTexture(n,fn){
 const c=document.createElement('canvas');c.width=c.height=n;
 const g=c.getContext('2d'),im=g.createImageData(n,n);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4,v=fn(x,y,n);im.data[i]=v[0];im.data[i+1]=v[1];im.data[i+2]=v[2];im.data[i+3]=255;
 }
 g.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;t.colorSpace=THREE.NoColorSpace;return t;
}
function hash(x,y){let a=Math.imul(x,374761393)^Math.imul(y,668265263);a=Math.imul(a^(a>>>13),1274126177);return ((a^(a>>>16))>>>0)/4294967295;}
function treadMaterials(base){
 // Raised alternating lozenges in the rolled steel, actual normal gradients
 // and roughness. 1 repeat is a 24 cm square, not an enormous painted pattern.
 const n=256,h=new Float32Array(n*n);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x/n*4,v=y/n*4,i=Math.floor(u),j=Math.floor(v);
  const a=u-i-.5,b=v-j-.5,s=(i+j)%2?-1:1;
  const along=(a+b*s)*.7071,across=(a-b*s)*.7071;
  const d=Math.abs(along)/.39+Math.abs(across)/.11;
  h[y*n+x]=.74*(1-smooth((d-.68)/.32))+.045*hash(x,y);
 }
 const normal=canvasTexture(n,(x,y)=>{
  const dx=(h[y*n+(x+1)%n]-h[y*n+(x+n-1)%n])*3.8,dy=(h[((y+1)%n)*n+x]-h[((y+n-1)%n)*n+x])*3.8,d=Math.hypot(dx,dy,1);
  return [128-127*dx/d,128+127*dy/d,128+127/d];
 });
 const rough=canvasTexture(n,(x,y)=>{const v=clamp(182-h[y*n+x]*52+22*(hash(x,y)-.5),0,255);return [v,v,v];});
 const albedo=canvasTexture(n,(x,y)=>{
  const i=y*n+x,r=h[i],v=119+32*r+9*(hash(x,y)-.5)+12*(h[y*n+(x+1)%n]-h[y*n+(x+n-1)%n]);
  return [v*.98,v*1.016,v*1.03];
 });albedo.colorSpace=THREE.SRGBColorSpace;
 const tread=new THREE.MeshStandardMaterial({color:0xd1d4d5,map:albedo,metalness:.59,roughness:.89,normalMap:normal,roughnessMap:rough,normalScale:new THREE.Vector2(1.1,1.1)});
 const coated=new THREE.MeshStandardMaterial({color:0x343f43,metalness:.44,roughness:.66,normalMap:base.galv.normalMap,roughnessMap:base.galv.roughnessMap,normalScale:new THREE.Vector2(.31,.31)});
 const zinc=new THREE.MeshStandardMaterial({color:0xa9b3b6,metalness:.72,roughness:.66,normalMap:base.galv.normalMap,roughnessMap:base.galv.roughnessMap,normalScale:new THREE.Vector2(.32,.32)});
 const stripe=canvasTexture(256,(x,y)=>{const a=((x+y)%128)<64,v=hash(x,y)*.055+.945;return a?[232*v,174*v,37*v]:[31*v,32*v,29*v];});
 stripe.colorSpace=THREE.SRGBColorSpace;stripe.repeat.set(2,1);
 const warning=new THREE.MeshStandardMaterial({map:stripe,color:0xffffff,roughness:.77,metalness:.05,normalMap:base.galv.normalMap,normalScale:new THREE.Vector2(.14,.14)});
 return {tread,coated,zinc,warning};
}

function parts(k,m,modern){
 const {b,cyl,group,mesh}=k,steel=modern?m.galv:m.red,brace=modern?m.dark:m.redDark;
 const beam=(p,a,z,w,d=w,mat=steel,name='Stahlprofil')=>{
  const axis=z.clone().sub(a),length=axis.length();if(length<1e-5)return null;
  const o=b(p,w,length,d,mat);o.position.copy(a).lerp(z,.5);
  o.quaternion.setFromUnitVectors(V(0,1,0),axis.normalize());o.name=name;return o;
 };
 const boxes=(p,list,mat,name,shadow=true)=>{
  if(!list.length)return;
  const o=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),mat,list.length),dummy=new THREE.Object3D();
  list.forEach((v,i)=>{dummy.position.set(v[0],v[1],v[2]);dummy.scale.set(v[3],v[4],v[5]);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix);});
  o.name=name;o.castShadow=shadow;o.receiveShadow=true;o.computeBoundingSphere();p.add(o);return o;
 };
 const bolts=(p,list,mat=m.galv,name='Sichtbare Sechskantanker')=>{
  if(!list.length)return;
  const o=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,6),mat,list.length),dummy=new THREE.Object3D();
  list.forEach(([x,y,z,r,h,axis='y'],i)=>{dummy.position.set(x,y,z);dummy.scale.set(r,h,r);dummy.rotation.set(axis==='z'?PI/2:0,0,axis==='x'?PI/2:0);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix);});
  o.name=name;o.receiveShadow=true;o.computeBoundingSphere();p.add(o);return o;
 };
 const foot=(p,x,z,width=1.36,post=.52)=>{
  b(p,width,.24,width,m.concrete,x,.12,z).name='Fundament · Stahlbeton';
  b(p,width*.84,.095,width*.84,m.dark,x,.2875,z).name='Verschraubte Fussplatte';
  const list=[];for(const a of [-1,1])for(const c of [-1,1]){list.push([x+a*width*.32,.35,z+c*width*.32,.075,.06]);list.push([x+a*width*.32,.39,z+c*width*.32,.045,.045]);}
  bolts(p,list);return .335;
 };
 const grate=(p,x,y,z,w,d,mat=m.galv)=>{
  if(w<=.07||d<=.07)return;
  // True open steel grids with captured ends and bearing bars. Top is y.
  const a=[];const nz=Math.max(2,Math.ceil(d/.085)),nx=Math.max(2,Math.ceil(w/.17));
  for(let i=0;i<=nz;i++)a.push([x,y-.039,z-d/2+i*d/nz,w,.078,.022]);
  for(let i=0;i<=nx;i++)a.push([x-w/2+i*w/nx,y-.018,z,.018,.036,d]);
  boxes(p,a,mat,'Gitterrost · tragende Stege');
  for(const s of [-1,1]){b(p,w+.06,.13,.055,m.dark,x,y-.065,z+s*(d/2+.02));b(p,.055,.13,d,m.dark,x+s*(w/2+.02),y-.065,z);}
 };
 const rail=(p,a,c,y,mat=m.galv)=>{
  const d=c.clone().sub(a);d.y=0;const len=d.length(),n=Math.max(1,Math.ceil(len/1.0));d.normalize();
  // Footboard, two horizontal rails, posts attached to deck edge.
  // Footboard oriented with a vertical face, regardless of span direction.
  const toe=b(p,len,.14,.045,m.dark,(a.x+c.x)/2,y+.07,(a.z+c.z)/2);toe.rotation.y=Math.atan2(-d.z,d.x);
  for(const h of [.53,1.06])beam(p,a.clone().add(V(0,y+h,0)),c.clone().add(V(0,y+h,0)),.048,.048,mat,'Sicherheitsgeländer');
  for(let i=0;i<=n;i++){const q=a.clone().lerp(c,i/n);beam(p,V(q.x,y,q.z),V(q.x,y+1.06,q.z),.045,.045,mat);}
 };
 return {b,cyl,group,mesh,steel,brace,beam,boxes,bolts,foot,grate,rail};
}

export function buildLaunchTower206(root,k,m,{tx,tw,td,th,TOP,modern,starship,shuttle,falcon,mountY,marsSls=false}){
 const p=parts(k,m,modern),{b,cyl,group,steel,brace,beam,boxes,bolts,foot,grate,rail}=p;
 const tower=group(root,tx,0,0);tower.name='Startturm · verschraubtes Stahlfachwerk';
 const X=tw/2,Z=td/2;
 // Four continuous wide-flange steel columns, from the top of the
 // bolted foot plates to the top chord (no floating auxiliary columns).
 for(const x of [-X,X])for(const z of [-Z,Z]){
  const bottom=foot(tower,x,z);const y=(th+bottom)/2,h=th-bottom;
  b(tower,.16,h,.55,steel,x,y,z).name='H-Profil · durchgehende Hauptstütze';
  for(const s of [-1,1])b(tower,.60,h,.083,steel,x,y,z+s*.235);
  for(const s of [-1,1])b(tower,.13,.40,.39,brace,x+s*.145,.535,z);
 }
 // Exact portal head and sill nodes preserve the pre-existing car and
 // crew bridge opening. No cross brace can intersect either entry.
 const nodes=[.335,3.05,TOP,TOP+2.85,th-.18];
 for(let y=7.05;y<th-.3;y+=4.0)if(Math.abs(y-TOP)>2.9)nodes.push(y);
 const ys=[...new Set(nodes.filter(y=>y<=th&&y>=.335))].sort((a,b)=>a-b);
 const fasteners=[],gussets=[];
 for(const y of ys){
  for(const z of [-Z,Z])beam(tower,V(-X,y,z),V(X,y,z),.29,.32,steel,'Fachwerk · Querriegel');
  for(const x of [-X,X]){
   if(x>0&&y<.5)continue;
   const yy=x<0&&Math.abs(y-TOP)<.001?y-.23:y;
   beam(tower,V(x,yy,-Z),V(x,yy,Z),.29,.32,steel,'Fachwerk · Querriegel');
  }
  // Both floor slabs are passable at their threshold heights; the sill
  // below the door opening is kept below the running surface.
  for(const x of [-X,X])for(const z of [-Z,Z]){
   gussets.push([x,y,z+Math.sign(z)*.294,.78,.69,.055],[x+Math.sign(x)*.32,y,z,.055,.69,.76]);
   for(const a of [-1,1])for(const d of [-1,1]){
    fasteners.push([x+a*.24,y+d*.215,z+Math.sign(z)*.336,.038,.035,'z'],[x+Math.sign(x)*.365,y+d*.215,z+a*.24,.038,.035,'x']);
   }
  }
 }
 for(let i=0;i<ys.length-1;i++){
  const y=ys[i],h=ys[i+1];
  if(h-y<.8)continue;
  for(const z of [-Z,Z]){
   beam(tower,V(-X,y,z),V(X,h,z),.17,.19,brace,'Fachwerk · Diagonale');
   beam(tower,V(X,y,z),V(-X,h,z),.15,.18,brace,'Fachwerk · Gegendiagonale');
  }
  for(const x of [-X,X]){
   // Open east at ground and west at boarding height; braces are
   // otherwise connected at exact corner node heights without gaps.
   if(x>0&&y<3||x<0&&y<TOP+2.75&&h>TOP+.02)continue;
   beam(tower,V(x,y,-Z),V(x,h,Z),.16,.18,brace,'Fachwerk · Diagonale');
   beam(tower,V(x,y,Z),V(x,h,-Z),.15,.18,brace,'Fachwerk · Gegendiagonale');
  }
 }
 boxes(tower,gussets,brace,'Fachwerk · Knotenbleche');
 bolts(tower,fasteners);
 // Maintenance galleries with actual open grids rather than solid metal
 // panels. Keep the entire moving car envelope free to full height.
 const half=1.74;
 function gallery(y,boarding=false){
  for(const z of [-1,1]){
   const d=Z-half;if(d>.095){
    grate(tower,0,y,z*(half+d/2),tw+.04,d);
    beam(tower,V(-X,y-.15,z*half),V(X,y-.15,z*half),.18,.25,brace);
    for(const x of [-X,X])beam(tower,V(x,y-.15,z*Z),V(x,y-.15,z*half),.22,.23,steel);
    for(const x of [-X*.76,0,X*.76])beam(tower,V(x,y-.15,z*Z),V(x,y-.15,z*half),.11,.16,brace);
    rail(tower,V(-X,0,z*Z),V(X,0,z*Z),y);
   }
  }
  for(const x of [-1,1]){
   const w=X-half;if(w<.095)continue;
   beam(tower,V(x*half,y-.15,-Z),V(x*half,y-.15,Z),.18,.24,brace);
   for(const z of [-Z,Z,-half,half])beam(tower,V(x*X,y-.15,z),V(x*half,y-.15,z),.16,.19,steel);

   // At boarding height the western gallery spans up to the lift sill
   // without railing across the bridge portal.
   if(boarding&&x<0){grate(tower,x*(half+w/2),y,0,w,2*half);for(const z of [-1,1])rail(tower,V(-X,0,z*Z),V(-X,0,z*1.17),y);}
   else{grate(tower,x*(half+w/2),y,0,w,2*half);rail(tower,V(x*X,0,-Z),V(x*X,0,Z),y);}
  }
 }
 for(let y=7.05;y<th-3;y+=12)if(Math.abs(y-TOP)>3.4)gallery(y);
 gallery(TOP,true);
 // Continuous rear-wall elevator T rails with rigid brackets tied to
 // the rear truss on every node. They terminate on their own anchors.
 const railTop=TOP+2.78,railZ=-1.34;const railXs=[-.94,.94];
 for(const x of railXs){
  b(tower,.31,.115,.28,m.dark,x,.0575,railZ-.035);
  b(tower,.15,railTop-.115,.075,m.galv,x,(railTop+.115)/2,railZ-.055).name='Aufzug · durchgehende T-Führung';
  b(tower,.056,railTop-.115,.115,m.galv,x,(railTop+.115)/2,railZ+.022);
  for(const y of ys.filter(y=>y<railTop)){
   beam(tower,V(x,y,-Z),V(x,y,railZ-.09),.13,.15,brace,'Führungsschienen · Konsole');
   b(tower,.25,.19,.11,m.dark,x,y,railZ-.123);
   bolts(tower,[[x-.085,y,railZ-.058,.031,.035,'z'],[x+.085,y,railZ-.058,.031,.035,'z']]);
  }
 }
 // Twin guide terminations fixed to a rear crossbar.
 beam(tower,V(-X,railTop,-Z),V(X,railTop,-Z),.23,.25,steel);
 for(const x of railXs)beam(tower,V(x,railTop,-Z),V(x,railTop,railZ),.12,.13,brace);
 // Industrial rack-and-pinion hoist spine, between the two T rails.
 // It stays outside the cabin and is connected to the rear crossbeam.
 b(tower,.45,.20,.42,m.concrete,0,.10,-1.44);
 b(tower,.18,railTop-.20,.09,m.dark,0,(railTop+.20)/2,-1.45);
 const teeth=[];for(let y=.24;y<railTop-.02;y+=.095)teeth.push([0,y,-1.383,.12,.041,.055]);
 boxes(tower,teeth,m.galv,'Zahnstange · durchgehender Aufzugsantrieb',false);
 for(const y of ys.filter(y=>y<railTop))beam(tower,V(0,y,-Z),V(0,y,-1.49),.16,.17,brace);
 // At rest the cabin underframe seats on two low rubber buffer pads
 // recessed in the flat concrete apron. Player floor height stays 0.20.
 for(const x of [-.75,.75])b(tower,.38,.044,.63,m.dark,x,.022,0);
 // Covered cryogenic risers: foundation -> continuous vertical manifold
 // -> closed flanged end. Saddles are attached to the column, not air.
 const pipe=k.M(0xb8bbba,{metalness:.57,roughness:.54,normalMap:m.galv.normalMap,roughnessMap:m.galv.roughnessMap,normalScale:new THREE.Vector2(.23,.23)});
 const px=X+.38,pipeZs=[-Z+.26,Z-.26];
 for(let i=0;i<pipeZs.length;i++){
  const z=pipeZs[i],r=i?.137:.19,top=th-.70;
  b(tower,.63,.22,.63,m.concrete,px,.11,z);cyl(tower,r+.12,.07,m.dark,px,.255,z);
  cyl(tower,r,top-.29,pipe,px,(top+.29)/2,z).name='Kryo-Steigleitung · isoliert';
  cyl(tower,r+.07,.12,brace,px,top-.03,z);cyl(tower,r+.07,.06,pipe,px,top+.06,z);
  for(const y of ys.filter(y=>y<top&&y>2)){
   b(tower,.65,.14,.32,brace,X+.15,y,z);
   cyl(tower,r+.046,.10,m.galv,px,y,z);
   if(Math.round(y)%2===1)cyl(tower,r+.07,.07,m.dark,px,y+.36,z);
  }
  // Ground elbow drops into a supported, sealed service duct.
  const horizontalEnd=px+1.25;
  k.rod(tower,V(px,.42,z),V(horizontalEnd,.42,z),r,pipe);
  cyl(tower,r+.06,.09,m.galv,px,.42,z,'x');
  cyl(tower,r+.055,.10,m.dark,horizontalEnd,.42,z,'x');
  b(tower,.42,.30,.49,m.concrete,horizontalEnd-.30,.15,z);
 }
 // Rigged tower cap; a real platform supports the central crane mast.
 if(!starship&&!falcon){
  for(const z of [-Z,Z])beam(tower,V(0,th-.22,0),V(0,th-.22,z),.55,.48,steel);
  for(const x of [-X,X])beam(tower,V(0,th-.22,0),V(x,th-.22,0),.55,.48,steel);
  b(tower,2.1,.26,2.1,brace,0,th,0);b(tower,1.35,5,1.35,steel,0,th+2.5,0);
  for(const x of [-X,X])for(const z of [-Z,Z])beam(tower,V(x,th-.18,z),V(0,th+1.2,0),.18,.20,brace);
  const boom=marsSls?group(tower,0,0,0,PI):tower;
  beam(boom,V(0,th+4,0),V(-15,th+4,0),.37,.39,steel);
  beam(boom,V(0,th+5,0),V(-15,th+4,0),.12,.12,brace);
  for(let x=0;x>-14.5;x-=1.5)beam(boom,V(x,th+4,0),V(x-1.5,th+5+(x-1.5)/15,0),.075,.075,brace);
  k.rod(boom,V(-14.5,th+4,0),V(-14.5,th-2,0),.025,m.dark);
  cyl(boom,.18,.33,m.dark,-14.5,th-2.12,0);
 }
 // Service arms: no freestanding cantilevers. Each rests in a braced
 // crosshead fixed to the main west-side truss.
 const slsServiceArms=[];
 for(const y of starship||falcon?[]:shuttle?[13,48]:modern?[18,34,52,69,81]:[19,34,49,66,82,94]){
  const x=-X+.04;
  const len=marsSls?Math.max(.7,tx+x-(y<55?5.75:y<73?4.70:y<87?3.13:1.45)):modern?(y<52?7.2:12.3):(y<66?7.8:10.5);
  beam(tower,V(-X,y,-Z),V(-X,y,Z),.42,.38,steel);
  beam(tower,V(-X,y-1.45,-Z),V(-X,y-1.45,Z),.3,.29,brace);
  if(marsSls){
   const arm=group(tower,x,y,0);arm.name='SLS · schwenkbarer Versorgungsarm';slsServiceArms.push(arm);
   grate(arm,-len/2,0,-.24,len,1.12);
   for(const z of [-.80,.32]){beam(arm,V(0,-1.45,z),V(-len,-.15,z),.22,.22,brace);rail(arm,V(0,0,z),V(-len,0,z),0);}
  }else{
   grate(tower,x-len/2,y,-.24,len,1.12);
   for(const z of [-.80,.32]){
    beam(tower,V(x,y-1.45,z),V(x-len,y-.15,z),.22,.22,brace);
    rail(tower,V(x,0,z),V(x-len,0,z),y);
   }
  }
 }
 if(marsSls)tower.userData.slsServiceArms=slsServiceArms;
 if(starship){
  const y=mountY+62;
  for(const z of [-3.05,3.05]){
   const x=-X-.30;foot(tower,x,z,1.05);
   beam(tower,V(x,.335,z),V(x,th-.15,z),.36,.36,m.galv);
   for(const h of ys)beam(tower,V(-X,h,Math.sign(z)*Z),V(x,h,z),.22,.22,brace);
  }
  const carriage=group(tower,-X-.85,y,0);
  // Carriage spans the two vertical guides. Arm geometry is the
  // previous parked arrangement with a continuous bearing connection.
  b(carriage,1.9,6.2,tw+1.1,m.galv);
  for(const side of [-1,1]){
   const arm=group(carriage,-.45,0,side*5.5);arm.rotation.y=side*.14;
   b(arm,15.2,.85,1.2,m.galv,-7.6,.32,0);b(arm,15.2,.58,1.0,brace,-7.6,-1.5,0);
   for(let x=-.7;x>-14.5;x-=1.65){for(const z of [-.53,.53])beam(arm,V(x,-1.5,z),V(x-1.55,.32,z),.18,.18,m.galv);b(arm,.17,1.8,1.18,m.galv,x,-.55,0);}
   b(arm,4.3,.44,1.18,brace,-12.5,.97,0);beam(carriage,V(.2,-2.5,side*3.2),V(-4.3,-.7,side*5.5),.34,.34,m.galv);
  }
  const feed=group(tower,-X,mountY+68,-3.2);
  beam(tower,V(-X,mountY+68,-Z),V(-X,mountY+68,Z),.36,.36,steel);
  beam(tower,V(-X,mountY+65.6,-Z),V(-X,mountY+65.6,Z),.28,.28,brace);
  b(feed,12,.92,1.35,brace,-6,0,0);beam(feed,V(0,-2.4,0),V(-12,0,0),.28,.29,m.galv);b(feed,1.6,1.6,1.65,m.galv,-12,0,0);
 }
 tower.userData.construction206={columns:4,baseY:.335,railTop,railXs,railZ,portalTop:TOP,variant:starship?'starship':falcon?'falcon':shuttle?'shuttle':modern?'sls':'saturn'};
 return tower;
}

export function buildIndustrialLift206(root,k,m,{tx,START,rocketName,indicator}){
 const {b,cyl,group,mesh}=k,L=2.45,H=2.45,p=parts(k,m,true),{boxes,bolts,beam}=p;
 const {tread,coated,zinc,warning}=treadMaterials(m);
 const wire=k.M(0x737e80,{metalness:.34,roughness:.83});
 const car=group(root,tx,START,0);car.name='Industrie-Warenaufzug · fahrender Stahlrahmen';
 // Floor top is exactly at the pre-existing floorAt height.
 b(car,L,.16,L,coated,0,-.08,0);
 const floor=mesh(car,new THREE.PlaneGeometry(L-.08,L-.08),tread,0,.003,0);floor.rotation.x=-PI/2;floor.geometry.attributes.uv.array.forEach((v,i,a)=>a[i]=v*(L-.08)/.24);floor.geometry.attributes.uv.needsUpdate=true;
 for(const z of [-1.18,1.18]){b(car,L,.14,.10,zinc,0,-.077,z);b(car,L-.13,.065,.055,warning,0,.045,z);}
 for(const x of [-1.18,1.18]){
  b(car,.105,.16,L,zinc,x,-.08,0);b(car,.085,.012,L-.18,warning,x,.009,0);
  for(const z of [-1.16,1.16]){
   b(car,.105,H,.105,coated,x,H/2,z);b(car,.151,.14,.151,zinc,x,.07,z);b(car,.151,.14,.151,zinc,x,H-.07,z);
   bolts(car,[[x,.14,z+Math.sign(z)*.075,.025,.028,'z'],[x,H-.16,z+Math.sign(z)*.075,.025,.028,'z']]);
  }
 }
 // Fine actual stainless safety mesh, not translucent blue glass.
 // The wire pitch allows an unobstructed outside view and shadows are
 // deliberately disabled on wires to prevent aliasing over the scene.
 function wireGrid(parent,axis,x,y,z,w,h){
  const a=[],nw=Math.ceil(w/.095),nh=Math.ceil(h/.095);
  for(let i=0;i<=nw;i++){const u=(i/nw-.5)*w;a.push(axis==='x'?[x,y,z+u,.008,h,.006]:[x+u,y,z,.006,h,.008]);}
  for(let i=0;i<=nh;i++){const v=(i/nh-.5)*h;a.push(axis==='x'?[x,y+v,z,.008,.006,w]:[x,y+v,z,w,.006,.008]);}
  const o=boxes(parent,a,wire,'Feines Sicherheitsdrahtgitter',false);o.receiveShadow=false;return o;
 }
 for(const z of [-1.176,1.176]){
  b(car,L-.12,.26,.075,coated,0,.15,z);b(car,L-.10,.10,.08,coated,0,H-.05,z);
  wireGrid(car,'z',0,1.33,z,L-.14,2.04);
  // Horizontal interior handrail and contrasting knee rail.
  for(const yy of [.95,1.08]){k.rod(car,V(-1.05,yy,z-Math.sign(z)*.085),V(1.05,yy,z-Math.sign(z)*.085),.025,zinc);}
  for(const x of [-.80,0,.80])b(car,.045,.055,.12,zinc,x,1.08,z-Math.sign(z)*.043);
 }
 // Roof-framed open grating, with two genuinely lit LED work strips.
 for(const x of [-1.18,1.18])b(car,.13,.16,L,coated,x,H,0);
 for(const z of [-1.18,1.18])b(car,L,.16,.13,coated,0,H,z);
 const gr=[];for(let i=0;i<=15;i++)gr.push([0,H,(-.5+i/15)*2.28,2.28,.035,.024]);
 for(let i=0;i<=10;i++)gr.push([(-.5+i/10)*2.28,H+.012,0,.024,.035,2.28]);
 boxes(car,gr,zinc,'Dachgitter · Stahl');
 const lamp=k.M(0xe9f4ff,{emissive:0xdceeff,emissiveIntensity:.64,roughness:.44});
 for(const z of [-.67,.67]){
  b(car,1.55,.065,.14,coated,0,H-.07,z);b(car,1.45,.018,.075,lamp,0,H-.11,z);
 }
 const light=new THREE.PointLight(0xe2efff,3.8,3.2,2);light.position.set(0,H-.20,0);car.add(light);
 // Visible guide shoes and rollers, rigidly attached to the car rear
 // and aligned with the fixed T rails at x=±.94, z=-1.34.
 for(const x of [-.94,.94])for(const y of [.12,H-.16]){
  b(car,.23,.22,.17,coated,x,y,-1.235);
  for(const dx of [-.072,.072])cyl(car,.046,.055,zinc,x+dx,y,-1.34,'x');
  b(car,.17,.10,.07,zinc,x,y-.10,-1.31);
 }
 // Gearbox and rack pinion fixed to the moving floor frame.
 b(car,.34,.24,.22,coated,0,.10,-1.27);
 cyl(car,.092,.12,zinc,0,.105,-1.396,'x');
 b(car,.21,.17,.25,coated,.245,.10,-1.29);
 for(const dx of [-.10,.10])bolts(car,[[dx,.185,-1.387,.028,.03,'z']]);
 // Biparting, two-stage telescopic industrial doors, with the leaves
 // stacking along the outside of each side frame. Extended overhead
 // tracks keep the sliding panels mechanically supported even fully open.
 const gates=[-1,1].map(s=>{
  const g=group(car,s*(L/2+.018),0,0);g.name=s<0?'Schiebetür · Steg':'Schiebetür · Bodeneinstieg';
  const span=2.29,leafW=span/4,travel=1.37,leaves=[];
  for(const side of [-1,1]){
   for(let n=0;n<2;n++){
    const closedZ=side*(leafW*(n+.5)),openZ=side*(travel+n*.018),x=s*(.010+n*.048);
    const leaf=group(g,x,0,closedZ);leaf.name='Teleskop-Gittertür · Flügel '+(n+1);
    for(const z of [-leafW/2+.022,leafW/2-.022])b(leaf,.045,H-.20,.044,coated,0,1.20,z);
    for(const y of [.13,1.03,H-.14])b(leaf,.045,.05,leafW,coated,0,y,0);
    b(leaf,.045,.17,leafW,coated,0,.13,0);
    wireGrid(leaf,'x',0,1.245,0,leafW-.052,H-.42);
    // Bearing trolley in the head rail, rather than floating leaves.
    b(leaf,.075,.105,.095,zinc,0,H-.03,0);
    if(!n)b(leaf,.064,.28,.035,warning,0,1.055,-side*(leafW/2-.044));
    leaves.push({leaf,closedZ,openZ});
   }
  }
  const trackL=2*(travel+leafW/2+.045);
  b(g,.185,.145,trackL,coated,s*.044,H+.02,0);
  for(const z of [-1.28,1.28])beam(car,V(s*1.11,H,z*.89),V(s*1.38,H,z),.10,.10,zinc);
  g.userData.leaves=leaves;g.userData.trackLength=trackL;
  return g;
 });
 function gate(g,closed){const open=smooth(1-clamp(closed,0,1));for(const {leaf,closedZ,openZ} of g.userData.leaves)leaf.position.z=mix(closedZ,openZ,open);g.userData.closed=clamp(closed,0,1);}
 // A compact industrial console within the original clickable control
 // region. Only the green travel button is registered by the caller.
 const panel=group(car,.66,1.18,-1.065);
 b(panel,.34,.49,.10,coated,0,0,-.04);
 const frame=group(panel,0,-.02,.025);
 b(frame,.31,.45,.035,zinc);
 const control=group(frame,0,.065,.027);
 b(control,.19,.13,.035,coated);
 cyl(control,.076,.044,zinc,0,0,.031,'z');cyl(control,.058,.043,indicator,0,0,.056,'z');
 const label=(p,w,h,x,y,z,txt,bg='#1c2529',fg='#d7e3e6')=>{
  const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');
  g.fillStyle=bg;g.fillRect(0,0,512,128);g.fillStyle=fg;g.font='bold 57px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,256,65,488);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  const o=mesh(p,new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}),x,y,z);o.castShadow=false;return o;
 };
 label(frame,.245,.047,0,.175,.021,'FAHRT');
 const eStop=k.M(0xbc2523,{roughness:.52}),yellow=k.M(0xe2ab25,{roughness:.65});
 cyl(frame,.063,.023,yellow,0,-.104,.030,'z');cyl(frame,.043,.045,eStop,0,-.104,.061,'z');cyl(frame,.061,.030,eStop,0,-.104,.090,'z');
 label(frame,.23,.045,0,-.194,.021,'NOT-AUS','#e0b02c','#252525');
 // Existing height display and rocket-name content, still updated by the
 // unmodified lift timeline on the same frame callback.
 const display=makeLiftDisplay(car,rocketName);
 label(car,.73,.085,-.43,.43,-1.128,'SICHERHEITSABSTAND','#20282b','#e7c043');
 return {car,L,H,gates,gate,control,display};
}

export function buildCrewBridge206(root,k,m,{bridgeMin,bridgeMax,bridgeHalf,TOP,tx,tw,td,modern}){
 const {b,group}=k,p=parts(k,m,modern),{beam,grate,rail,steel,brace}=p;
 const bridge=group(root);bridge.name='Crew-Steg · Gitterrost und geschweisstes Fachwerk';
 const width=2*bridgeHalf,len=bridgeMax-bridgeMin,center=(bridgeMin+bridgeMax)/2;
 grate(bridge,center,TOP,0,len,width);
 for(const z of [-bridgeHalf,bridgeHalf]){
  rail(bridge,V(bridgeMin,0,z),V(bridgeMax,0,z),TOP);
  beam(bridge,V(bridgeMin,TOP-.20,z),V(bridgeMax,TOP-.20,z),.22,.26,steel);
  beam(bridge,V(bridgeMin,TOP-.86,z),V(bridgeMax,TOP-.86,z),.16,.20,brace);
  const n=Math.ceil(len/1.25);
  for(let i=0;i<=n;i++){
   const x=mix(bridgeMin,bridgeMax,i/n);beam(bridge,V(x,TOP-.20,z),V(x,TOP-.86,z),.10,.13,steel);
   if(i<n)beam(bridge,V(x,TOP-.86,z),V(mix(bridgeMin,bridgeMax,(i+1)/n),TOP-.20,z),.09,.11,brace);
  }
  // Structural tie back to the actual corner columns of the tower.
  const west=tx-tw/2;
  beam(bridge,V(west,TOP-.86,Math.sign(z)*td/2),V(west,TOP-.86,z),.31,.33,steel);
  beam(bridge,V(west,TOP-3.8,Math.sign(z)*td/2),V(Math.max(bridgeMin+1,west-3.9),TOP-.86,z),.24,.27,brace);
 }
 // End beams hold every bar, and the lift threshold is a solid plate.
 b(bridge,.32,.10,width,m.galv,bridgeMax-.16,TOP-.05,0);
 b(bridge,.20,.10,width,m.galv,bridgeMin+.10,TOP-.05,0);
 return bridge;
}

// Exactly the Saturn V launch-deck detailing; no surrounding site changes.
export function detailSlsLauncher(root,k,m){
 const {b,cyl,rod,group,mesh,slab}=k;
 const dark=m.redDark,steel=m.galv,black=m.dark;
 // The shared tower builder now owns all structural steel. Preserve the
 // original mobile-launcher detailing and separate site infrastructure.
 const plates=[],dummy=new THREE.Object3D();
 const addPlate=(x,y,z,sx,sy,sz,ang=0)=>plates.push({x,y,z,sx,sy,sz,ang});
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
 const batch=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),dark,plates.length);
 plates.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.ang,0);dummy.scale.set(p.sx,p.sy,p.sz);dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix);});
 batch.castShadow=true;batch.receiveShadow=true;batch.computeBoundingSphere();batch.name='Startplattform · Knotenbleche';root.add(batch);
}
