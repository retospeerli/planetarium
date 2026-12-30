// Level 4 only: actual light ISS-style pressure lining, varied logistics bays,
// hardware and open tables. Never touches the floor, level tasks, or exterior.
import * as T from 'three';
import {compactISSBatches,freezeStaticTree} from './render-budget231.js';
const PI=Math.PI,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const tex=(c,srgb=false)=>{const t=new T.CanvasTexture(c);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=8;return t;};
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
let cache;
function surface(kind){
 const n=512,c=canvas(n,n),nc=canvas(n,n),rc=canvas(n,n),a=c.getContext('2d'),b=nc.getContext('2d'),r=rc.getContext('2d'),ai=a.createImageData(n,n),bi=b.createImageData(n,n),ri=r.createImageData(n,n),h=new Float32Array(n*n),rand=rng(4201);
 const clamp=v=>Math.max(0,Math.min(255,v)),rows=Float32Array.from({length:n},()=>rand()-.5);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=y*n+x,j=i*4,noise=rand()-.5;
  let z,col,rough;
  if(kind==='fabric'){
   // Four repeating diagonal quilt cells. Depressed stitching, raised woven
   // threads, a fine ripstop grid and softly warped, low-amplitude fabric folds.
   const wx=x+2.2*Math.sin(y*PI/64),wy=y+1.6*Math.sin(x*PI/64);
   const d=Math.min(Math.abs(Math.sin((wx+wy)*PI/128)),Math.abs(Math.sin((wx-wy)*PI/128)));
   const seam=Math.exp(-d*d*450),pad=1-Math.exp(-d*d*7),stitch=seam*Math.pow(.5+.5*Math.sin((x+y)*PI/3),5);
   const warp=.5*Math.sin(x*PI*.5)*Math.cos(y*PI*.5),weft=.5*Math.sin(y*PI*.5)*Math.cos(x*PI*.5);
   const rip=(Math.cos(x*PI/8)**16+Math.cos(y*PI/8)**16)*.5;
   const fold=Math.sin(x*PI/64+y*PI/128)*Math.sin(y*PI/128);
   z=.15*pad-.024*seam+.015*stitch+.007*(warp+weft)+.004*rip+.016*fold+noise*.003;
   col=248-12*seam+5*stitch-3*rip+noise*4+fold*2;
   rough=229+8*seam+noise*7;
  }else{
   z=.007*rows[y]+.003*Math.sin(y*2.1+x*.012)+noise*.002;
   col=246+9*rows[y]+noise*5;rough=196+19*rows[y]+noise*10;
  }
  h[i]=z;
  for(let q=0;q<3;q++){ai.data[j+q]=clamp(col);ri.data[j+q]=clamp(rough);}
  ai.data[j+3]=ri.data[j+3]=255;
 }
 const at=(x,y)=>h[((y+n)%n)*n+(x+n)%n];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const dx=(at(x-1,y-1)+2*at(x-1,y)+at(x-1,y+1)-at(x+1,y-1)-2*at(x+1,y)-at(x+1,y+1))*2.1;
  const dy=(at(x-1,y+1)+2*at(x,y+1)+at(x+1,y+1)-at(x-1,y-1)-2*at(x,y-1)-at(x+1,y-1))*2.1;
  const l=Math.hypot(dx,dy,1),i=(y*n+x)*4;
  bi.data[i]=127.5*(1+dx/l);bi.data[i+1]=127.5*(1+dy/l);bi.data[i+2]=127.5*(1+1/l);bi.data[i+3]=255;
 }
 a.putImageData(ai,0,0);b.putImageData(bi,0,0);r.putImageData(ri,0,0);
 return {map:tex(c,true),normalMap:tex(nc),roughnessMap:tex(rc)};
}
function cargoTag(name,i){
 const c=canvas(512,256),x=c.getContext('2d');
 x.fillStyle='#f4f5f3';x.fillRect(0,0,512,256);x.strokeStyle='#87929c';x.lineWidth=3;x.strokeRect(6,6,500,244);
 x.fillStyle='#245d8d';x.fillRect(17,16,478,25);
 x.fillStyle='#344657';x.font='bold 46px Arial';x.fillText(name,22,95,466);
 x.font='24px monospace';x.fillText('CTB / LUNAR  ·  '+String(i+1).padStart(2,'0'),22,132);
 const rand=rng(i+81);for(let j=0,pos=24;j<56&&pos<480;j++){const w=2+Math.floor(rand()*6);x.fillRect(pos,156,w,63);pos+=w+2+Math.floor(rand()*3);}
 return tex(c,true);
}
function technicalTag(title,type){
 const c=canvas(512,256),x=c.getContext('2d');
 x.fillStyle='#e3e8eb';x.fillRect(0,0,512,256);x.fillStyle='#466681';x.fillRect(0,0,512,51);
 x.fillStyle='#fff';x.font='bold 28px Arial';x.fillText(title,15,35,482);
 if(type===0){x.fillStyle='#172f3a';x.fillRect(20,68,472,110);x.strokeStyle='#b9d8cf';x.lineWidth=3;x.beginPath();for(let i=0;i<44;i++){const y=125+Math.sin(i*.8)*8+Math.sin(i*.27)*17;i?x.lineTo(28+i*10,y):x.moveTo(28,y);}x.stroke();x.fillStyle='#cfece5';x.font='19px monospace';x.fillText('NOMINAL  /  BUS A',32,163);}
 else{x.fillStyle='#425669';x.font='22px monospace';for(let i=0;i<3;i++)x.fillText(['SERVICE LOOP','28 VDC   /   AUX','ISOLATE TO OPEN'][i],26,91+36*i);}
 x.fillStyle='#486274';x.font='19px monospace';x.fillText('HABITAT EQUIPMENT · ISS SYSTEMS',18,237,476);
 return tex(c,true);
}
function gauge(){
 const c=canvas(256,256),x=c.getContext('2d');x.fillStyle='#eef0ec';x.fillRect(0,0,256,256);x.strokeStyle='#465966';x.lineWidth=3;
 for(let i=0;i<=24;i++){const a=(.75+i/24*1.5)*PI;x.beginPath();x.moveTo(128+Math.cos(a)*110,128+Math.sin(a)*110);x.lineTo(128+Math.cos(a)*(i%4===0?89:100),128+Math.sin(a)*(i%4===0?89:100));x.stroke();}
 x.strokeStyle='#9b4133';x.lineWidth=5;x.beginPath();x.moveTo(128,128);x.lineTo(178,66);x.stroke();x.fillStyle='#506171';x.font='20px Arial';x.textAlign='center';x.fillText('kPa',128,186);
 return tex(c,true);
}
export function issMaterials(){
 if(cache)return cache;
 const fabric=surface('fabric'),steel=surface('steel'),std=(color,metalness,roughness,extra={})=>new T.MeshStandardMaterial({color,metalness,roughness,fog:false,...extra});
 const m={
  cloth:std(0xe6e8ec,.015,.92,{...fabric,normalScale:new T.Vector2(.85,.85),emissive:0xd4dce5,emissiveIntensity:.045}),
  cargo:std(0xeaedf2,.015,.87,{...fabric,normalScale:new T.Vector2(.55,.55)}),
  silver:std(0xc4cad2,.48,.46,{...steel,normalScale:new T.Vector2(.40,.40),emissive:0xc4cad2,emissiveIntensity:.035}),
  bright:std(0xe8ecf0,.34,.42,{...steel,normalScale:new T.Vector2(.32,.32)}),
  frame:std(0xaeb9c4,.38,.52,{emissive:0xaeb9c4,emissiveIntensity:.02}),
  recess:std(0xa6b3bd,.14,.72),
  ice:std(0xf4f5f7,.05,.68),edge:std(0x889ba9,.22,.58),
  blue:std(0x1e6bb8,.45,.36),strap:std(0x2469a7,.05,.84),
  cord:std(0x647b91,.04,.91),cable:std(0xe2e6e9,.04,.81),cable2:std(0xbfc9d2,.08,.76),
  velcro:std(0xaebac5,.02,.97),rubber:std(0x252f36,.01,.85),red:std(0xb83432,.24,.47),
  amber:std(0xe6aa42,.1,.55),green:std(0x409875,.1,.42,{emissive:0x42b786,emissiveIntensity:.60}),
  led:std(0xeaf5ff,.05,.45,{emissive:0xd4eaff,emissiveIntensity:1.5}),
  tags:['FOOD','WATER','SPARE PARTS','TOOLS'].map((s,i)=>new T.MeshBasicMaterial({map:cargoTag(s,i),toneMapped:false})),
  instruments:['ECLSS / AIR','DATA BUS','THERMAL CONTROL','WATER LOOP'].map((s,i)=>new T.MeshBasicMaterial({map:technicalTag(s,i%2),toneMapped:false})),
  gauge:new T.MeshBasicMaterial({map:gauge(),toneMapped:false})
 };
 return cache=m;
}
export function issLiner(){return issMaterials().cloth.clone();}
function roundedUnit(){
 const g=new T.BoxGeometry(1,1,1,8,8,8),p=g.attributes.position,r=.16;
 for(let i=0;i<p.count;i++){const v=V(p.getX(i),p.getY(i),p.getZ(i)),q=v.clone().clampScalar(-.5+r,.5-r);v.sub(q).normalize().multiplyScalar(r).add(q);p.setXYZ(i,v.x,v.y,v.z);}
 g.computeVertexNormals();return g;
}
const geom={box:new T.BoxGeometry(1,1,1),bag:roundedUnit(),cyl:new T.CylinderGeometry(.5,.5,1,12),bolt:new T.CylinderGeometry(.5,.5,1,6),ring:new T.TorusGeometry(.5,.10,6,20),disc:new T.CircleGeometry(.5,24),plane:new T.PlaneGeometry(1,1)};
export function issBatch(parent){
 const m={...issMaterials(),led:issMaterials().led.clone()},data=new Map(),dummy=new T.Object3D(),q=new T.Quaternion();let pose=new T.Matrix4(),room=0;
 function put(kind,mat,matrix,color=null){const material=typeof mat==='string'?m[mat]:mat,key=kind+':'+material.uuid+':'+room;if(!data.has(key))data.set(key,{kind,material,room,items:[]});data.get(key).items.push({matrix:new T.Matrix4().multiplyMatrices(pose,matrix),color});}
 function add(kind,mat,x,y,z,w,h,d,rx=0,ry=0,rz=0,color=null){dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(w,h,d);dummy.updateMatrix();put(kind,mat,dummy.matrix,color);}
 const box=(mat,x,y,z,w,h,d)=>add('box',mat,x,y,z,w,h,d);
 function rod(mat,a,b,r){const v=V(...b).sub(V(...a)),l=v.length();if(l<.0001)return;q.setFromUnitVectors(V(0,1,0),v.divideScalar(l));put('cyl',mat,new T.Matrix4().compose(V(...a).lerp(V(...b),.5),q,V(r*2,l,r*2)));}
 function at(x,y,z,yaw=0){pose=new T.Matrix4().makeRotationY(yaw);pose.setPosition(x,y,z);room=parent.name==='Mondbasis'?(x<-3.15?-1:x>3.15?1:0):0;}
 function flush(name='ISS · gebatchte Innenausstattung'){
  const group=new T.Group();group.name=name;parent.add(group);
  for(const {kind,material,items,room} of data.values()){const o=new T.InstancedMesh(geom[kind],material,items.length);const colored=items.some(i=>i.color!=null);
   items.forEach((a,i)=>{o.setMatrixAt(i,a.matrix);if(colored)o.setColorAt(i,new T.Color(a.color??0xffffff));});
   o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true;o.computeBoundingSphere();o.castShadow=false;o.receiveShadow=false;o.userData.roomZone=room;o.userData.noCollider=true;o.raycast=()=>{};group.add(o);
  }data.clear();return name==='ISS · gebatchte Innenausstattung'?compactISSBatches(group):freezeStaticTree(group);
 }
 return {m,at,add,box,rod,flush};
}
const cargoColors=[0xffffff,0xe4e9f0,0xf8f9fa];
function bag(b,x,y,z,w,h,d,i,strap=true){
 const {box:B,add:A,m}=b;
 A('bag','cargo',x,y,z,w,h,d,0,0,0,cargoColors[i%3]);
 // Zip track and fabric pull tabs, subdued seams and readable inventory label.
 B('velcro',x,y+h*.37,z+d*.501,w*.75,.012,.01);
 B('edge',x+w*.27,y+h*.37,z+d*.513,.013,.037,.015);
 A('plane',m.tags[i%4],x-w*.12,y+h*.045,z+d*.506,w*.55,Math.min(h*.34,w*.28),1);
 if(strap){const dx=w*.32;B('strap',x+dx,y,z+d*.522,.025,h*.91,.012);B('silver',x+dx,y-h*.14,z+d*.535,.035,.043,.015);}
}
function rail(b,x,y,z,len,horizontal=false){
 const {rod:R,box:B}=b,r=.021,dx=horizontal?len*.5:0,dy=horizontal?0:len*.5;
 R('blue',[x-dx,y-dy,z],[x+dx,y+dy,z],r);
 for(const s of [-1,1]){R('silver',[x+s*dx,y+s*dy,z],[x+s*dx,y+s*dy,z-.046],.017);B('silver',x+s*dx,y+s*dy,z-.053,.056,.053,.023);}
}
export function issWall(b,{x=0,y=0,z=0,yaw=0,width,height=2.45,depth=.16,windows=[],reserve=[],overhead=true,seed=0}){
 if(width<.12||height<.12)return;
 b.at(x,y,z,yaw);const {box:B,add:A,rod:R,m}=b,rnd=rng(1234+Math.round(seed*71+x*103+z*137+height*27)),D=depth;
 const safe=(xx,yy,w,h)=>!reserve.some(r=>Math.abs(xx-r.x)<(w+r.w)/2+.025&&Math.abs(yy-r.y)<(h+r.h)/2+.025)&&!windows.some(r=>Math.abs(xx-r.x)<w/2+r.r+.035&&Math.abs(yy-r.y)<h/2+r.r+.035);
 const component=(xx,yy,w,h,fn)=>{if(w>.05&&h>.05&&safe(xx,yy,w,h))fn();};
 // A light textile surface is the default, with real separate soft cushions,
 // not a dark full backing panel. Segment around both physical windows and screens.
 const nx=Math.ceil(width/.67),ny=Math.ceil(height/.64),pw=width/nx,ph=height/ny;
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
  const xx=-width/2+(i+.5)*pw,yy=(j+.5)*ph;
  component(xx,yy,pw,ph,()=>{
   A('bag','cloth',xx,yy,.020,pw-.012,ph-.015,.038);
   for(const s of [-1,1]){B('velcro',xx+s*(pw*.5-.045),yy,.046,.044,ph*.72,.008);A('ring','silver',xx+s*(pw*.5-.048),yy+ph*.34,.051,.030,.030,.021);}
  });
 }
 // Variable bay widths, heights and uses, distinct in every room.
 const widths=[];let remain=width;while(remain>.001){const target=.72+rnd()*.67,w=remain-target<.44?remain:target;widths.push(w);remain-=w;}
 const top=height>1.95&&overhead?.51:0,base=height>1.25?.26:.065,mid=height-base-top-.075;
 let left=-width*.5;
 widths.forEach((w,i)=>{
  const xx=left+w/2;left+=w;const ww=w-.055,yy=base+mid/2;
  const type=(i+Math.floor(rnd()*7)+seed)%6,front=Math.min(.20,D*.86);
  const under=()=>{B('silver',xx,base*.5,D*.32,ww,Math.max(.035,base-.045),D*.53);B('edge',xx,base*.61,D*.67,ww*.68,.019,.012);};
  component(xx,base*.5,ww,base,under);
  component(xx,yy,ww,mid,()=>{
   if(mid<.45||w<.5){B('bright',xx,yy,D*.36,ww,mid-.025,D*.55);for(let j=0;j<3;j++)B('edge',xx,yy+(j-1)*mid*.18,D*.67,ww*.50,.012,.014);return;}
   if(type===0||type===3||height<1.25){
    // Open rack: rear light fabric, depth-bearing shelves, individual pouches.
    const levels=mid>1?2:1,sh=mid/levels;
    B('recess',xx,yy,.048,ww,mid,.045);
    for(const s of [-1,1])B('silver',xx+s*(ww/2-.019),yy,D*.55,.038,mid,D*.83);
    for(let j=0;j<=levels;j++)B('silver',xx,yy-mid/2+j*sh,D*.60,ww,.042,D*.88);
    for(let j=0;j<levels;j++){
     const cy=yy-mid/2+(j+.5)*sh,n=(i+j+seed)%3===0?1:2;
     for(let k=0;k<n;k++){
      const bw=(ww-.10)/n*(.83+rnd()*.12),bh=(sh-.075)*(.68+rnd()*.26),px=xx+(k-(n-1)/2)*(ww-.08)/n,py=cy-(sh-bh)*.25;
      bag(b,px,py,D*.54,bw,bh,D*.94,i+j+k+seed,true);
     }
     if(type===3){const zz=D*1.08,y0=cy-sh*.38,y1=cy+sh*.38;
      for(let k=0;k<3;k++){const a=xx-ww*.45+k*ww*.45,c=xx+ww*.45-k*ww*.45;R('cord',[a,y0,zz],[c,y1,zz],.007);R('cord',[a,y1,zz],[c,y0,zz],.007);}
     }
    }
   }else if(type===1){
    // Tall zippered Nomex equipment cover with retention handles.
    A('bag','cloth',xx,yy,D*.54,ww-.055,mid-.06,D*.83);
    B('velcro',xx,yy+mid*.31,D*.98,ww*.70,.055,.013);B('edge',xx+ww*.30,yy,D*.98,.018,mid*.72,.014);
    rail(b,xx,yy-mid*.30,D*1.03,Math.min(.38,ww*.63),true);
    A('plane',m.tags[(i+seed)%4],xx,yy+mid*.17,D*.995,ww*.46,.13,1);
   }else if(type===2){
    // Light metal service drawer stack, slim vented fronts and mechanical pulls.
    const n=mid>1?3:2,hh=mid/n;
    B('frame',xx,yy,D*.33,ww,mid,D*.55);
    for(let j=0;j<n;j++){const cy=yy-mid/2+(j+.5)*hh;
     B(j===1?'bright':'silver',xx,cy,D*.72,ww-.04,hh-.022,D*.30);
     rail(b,xx,cy+hh*.22,D*.99,Math.min(.29,ww*.52),true);
     if(j===0)for(let k=0;k<5;k++)B('edge',xx,cy-hh*.18+k*.027,D*.89,ww*.52,.009,.006);
     else A('plane',m.tags[(i+j)%4],xx-ww*.17,cy-hh*.16,D*.895,ww*.34,.10,1);
    }
   }else if(type===4){
    // Sparse technical insert within a WHITE equipment rack.
    B('bright',xx,yy,D*.46,ww,mid,D*.68);
    const tx=xx,ty=yy+mid*.28;A('plane',m.instruments[(i+seed)%4],tx,ty,D*.82,ww*.84,Math.min(.34,mid*.35),1);
    const gy=yy+mid*.025,rad=Math.min(.108,ww*.115,mid*.12);
    for(const s of [-1,1]){A('ring','silver',xx+s*ww*.20,gy,D*.84,rad*2,rad*2,.029);A('disc',m.gauge,xx+s*ww*.20,gy,D*.86,rad*1.74,rad*1.74,1);}
    for(let k=0;k<4;k++){const xx2=xx+(k-1.5)*ww*.18;A('cyl','frame',xx2,yy-mid*.21,D*.87,.052,.032,.052,PI/2);A('cyl','silver',xx2,yy-mid*.21,D*.89,.027,.025,.027,PI/2);B(k===3?'amber':'green',xx2,yy-mid*.12,D*.866,.019,.014,.011);}
   }else{
    // Different maintenance bay: exposed white and grey flexible service loops.
    B('silver',xx,yy,D*.31,ww,mid,D*.53);
    for(let k=0;k<3;k++){const px=xx+(k-1)*ww*.23,zq=D*.85,low=yy-mid*.36,high=yy+mid*.36;
     R(k===1?'cable2':'cable',[px,low+.08,zq],[px,high-.10,zq],.022+k*.004);
     R('silver',[px,high-.10,zq],[px+.07,high,zq],.023);B('frame',px,yy+.10,zq,.087,.032,.06);
     if(k===1){A('ring','blue',px,yy-.13,zq+.03,.095,.095,.035);A('cyl','silver',px,yy-.13,zq+.018,.03,.05,.03,PI/2);}
    }
    A('plane',m.instruments[(i+seed)%4],xx,yy+mid*.39,D*.82,ww*.61,.12,1);
   }
  });
  // Smaller quilted panels around reserved envelopes stay clear of all controls.
  if(top>.1)component(xx,height-top/2,ww,top,()=>{
   const cy=height-top/2;B('recess',xx,cy,.045,ww,top-.05,.065);B('silver',xx,cy-top*.42,D*.64,ww,.040,D*.85);
   const bags=(i+seed)%3===0?1:2;for(let k=0;k<bags;k++){const bw=(ww-.07)/bags*.91,bh=top*(.65+.10*rnd());bag(b,xx+(k-(bags-1)/2)*(ww-.06)/bags,cy,D*.54,bw,bh,D*.93,i+k+seed,true);}
   for(const s of [-1,1])B('silver',xx+s*(ww/2-.018),cy,D*.53,.035,top-.045,D*.82);
  });
  const rx=xx-w*.5+.035;
  for(let j=0;j<Math.ceil(height/.26);j++){
   const cy=(j+.5)*height/Math.ceil(height/.26);
   component(rx,cy,.065,.17,()=>{B('frame',rx,cy,D*.37,.036,height/Math.ceil(height/.26),.040);A('bolt','silver',rx,cy,D*.51,.024,.015,.024,PI/2);});
  }
  if(height>1.1){component(xx+w*.40,yy,.085,.45,()=>rail(b,xx+w*.40,yy,D*1.05,.36));}
 });
 // Actual cable bundles with discrete clamping saddles. Avoid openings.
 if(height>1.25)for(const [cy,mat,r] of [[height-.055,'cable',.012],[height-.096,'cable2',.014],[.085,'cable',.013]]){
  for(let i=0;i<nx;i++){const a=-width/2+i*pw+.02,c=a+pw-.04;component((a+c)/2,cy,c-a,.06,()=>{R(mat,[a,cy,D*.62],[c,cy,D*.62],r);B('silver',a+.035,cy,D*.62,.035,.048,.045);});}
 }
}
export function issCeiling(b,cx,z0,z1,floor,half=3.15,rise=1.4,height=2.45){
 b.at(cx,floor,(z0+z1)/2);const len=z1-z0,{box:B,rod:R,add:A}=b,rnd=rng(Math.round(cx*17+182));
 for(const s of [-1,1]){
  const x=s*(half-.56),yy=height+rise*.48;
  // Bright, open aluminum skeleton, not a heavy dark overhead block.
  B('silver',x,yy-.19,0,.60,.043,len-.26);
  B('frame',x+s*.25,yy+.04,0,.035,.38,len-.26);
  const n=Math.ceil(len/.86);
  for(let i=0;i<n;i++){const z=-len/2+(i+.5)*len/n;
   B('silver',x,yy,z+len/n*.48,.61,.34,.038);
   const w=.47+.06*rnd(),h=.23+.065*rnd(),d=len/n*(.63+.23*rnd());
   A('bag','cargo',x,yy-.015,z,w,h,d,0,0,0,cargoColors[(i+(cx>0?1:0))%3]);
   B('strap',x,yy-.16,z,.53,.023,.028);
   if(i%3===0)B('strap',x,yy-.16,z+.20,.53,.023,.028);
  }
  for(let k=0;k<3;k++){const px=x-s*(.32+k*.055);R(k===1?'cable2':'cable',[px,yy+.12,-len/2+.15],[px,yy+.12,len/2-.15],.016);}
  B('led',x-s*.32,yy-.16,0,.044,.021,len-.35);
 }
 const count=Math.max(2,Math.round(len/2.25));for(let i=0;i<=count;i++){const z=-len/2+.12+i*(len-.24)/count;for(let j=0;j<24;j++){const a=j*PI/24,c=(j+1)*PI/24;R('silver',[Math.cos(a)*(half-.13),height+Math.sin(a)*(rise-.10),z],[Math.cos(c)*(half-.13),height+Math.sin(c)*(rise-.10),z],.039);}}
}
export function labTable(w,d,h){
 const g=new T.Group();g.name='ISS · offener Labortisch, 30 mm Edelstahl';
 const b=issBatch(g),{box:B,rod:R,add:A}=b;b.at(0,0,0);
 B('silver',0,h-.015,0,w,.030,d);
 const xx=w/2-.075,zz=d/2-.075;
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const x=sx*xx,z=sz*zz;R('silver',[x,.032,z],[x,h-.030,z],.024);
  A('cyl','frame',x,.018,z,.075,.036,.075);B('bright',x,h-.052,z,.075,.042,.075);
 }
 for(const sx of [-1,1]){R('silver',[sx*xx,h*.28,-zz],[sx*xx,h*.28,zz],.015);R('frame',[sx*xx,h*.25,-zz],[sx*xx,h*.68,zz],.011);}
 R('silver',[-xx,h*.27,-zz],[xx,h*.27,-zz],.016);
 R('frame',[-xx,h*.27,-zz],[xx,h*.70,-zz],.010);
 // Perforated edge rail: dark recessed round holes (not painted black panels).
 for(const s of [-1,1])for(let i=0;i<Math.floor(w/.057);i++){
  const x=-w/2+.034+i*.057;A('disc','edge',x,h-.015,s*(d/2+.0004),.012,.012,1,0,s<0?PI:0,0);
 }
 b.flush('ISS · filigranes Vierbein-Rohrgestell');
 // Preserve the original worktop height, footprint and collision envelope.
 const proxy=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({visible:false}));proxy.position.y=h/2;proxy.visible=false;proxy.raycast=()=>{};g.add(proxy);
 return g;
}
