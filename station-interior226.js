// Procedural pressure cabin lining. Visual-only batches; never register collision or interaction.
import * as T from 'three';
const PI=Math.PI, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const tex=(c,srgb=false)=>{const t=new T.CanvasTexture(c);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=8;return t;};
let cached;
function surface(kind){
 const n=1024,c=canvas(n,n),ctx=c.getContext('2d'),nc=canvas(n,n),rc=canvas(n,n),h=new Float32Array(n*n),a=ctx.createImageData(n,n),ni=nc.getContext('2d').createImageData(n,n),ri=rc.getContext('2d').createImageData(n,n);
 let seed=458;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const clamp=x=>Math.max(0,Math.min(255,x));
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=y*n+x,j=i*4,noise=rnd()-.5;let v,q,r;
  if(kind==='quilt'){
   const d=Math.min(Math.abs(Math.sin((x+y)*PI/128)),Math.abs(Math.sin((x-y)*PI/128)));
   const stitch=Math.exp(-d*d*260),puff=1-Math.exp(-d*d*10);
   v=.13*puff-.035*stitch+.006*Math.sin(x*2.6)*Math.sin(y*2.7)+noise*.008;q=218+12*puff-37*stitch+noise*12;r=223+noise*9;
  }else if(kind==='floor'){
   const xx=x%64-32,yy=y%64-32,slot=Math.max(Math.abs(xx)/9,Math.abs(yy)/22);
   const bead=Math.exp(-(((slot-1)*5)**2)),hole=slot<.84?1:0;
   const seam=Math.min(x%256,y%256,255-x%256,255-y%256)<3?1:0;
   v=.055*bead-.11*hole-.04*seam+noise*.004;q=101-61*hole-35*seam+20*bead+noise*10;r=149+65*hole+noise*12;
  }else{v=.005*Math.sin(y*2.3+x*.018)+.004*Math.sin(y*1.07)+noise*.004;q=183+9*Math.sin(y*2.3+x*.018)+noise*13;r=140+noise*20;}
  h[i]=v;for(let k=0;k<3;k++){a.data[j+k]=clamp(q+(kind==='quilt'?[7,4,-3][k]:[0,3,8][k]));ri.data[j+k]=clamp(r);}a.data[j+3]=ri.data[j+3]=255;
 }
 const at=(x,y)=>h[((y+n)%n)*n+(x+n)%n];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const dx=(at(x-1,y-1)+2*at(x-1,y)+at(x-1,y+1)-at(x+1,y-1)-2*at(x+1,y)-at(x+1,y+1))*2,dy=(at(x-1,y+1)+2*at(x,y+1)+at(x+1,y+1)-at(x-1,y-1)-2*at(x,y-1)-at(x+1,y-1))*2,l=Math.hypot(dx,dy,1),i=(y*n+x)*4;ni.data[i]=127.5*(1+dx/l);ni.data[i+1]=127.5*(1+dy/l);ni.data[i+2]=127.5*(1+1/l);ni.data[i+3]=255;}
 ctx.putImageData(a,0,0);nc.getContext('2d').putImageData(ni,0,0);rc.getContext('2d').putImageData(ri,0,0);
 return {map:tex(c,true),normalMap:tex(nc),roughnessMap:tex(rc)};
}
function panelTexture(type){
 const c=canvas(1024,1024),x=c.getContext('2d');x.fillStyle='#202830';x.fillRect(0,0,1024,1024);
 const names=['POWER DISTRIBUTION','THERMAL CONTROL','DATA / AVIONICS','ATMOSPHERE','PAYLOAD SERVICES','LOGISTICS'];const colors=['#d8a934','#6fbbcf','#76aa91','#d5bd85','#8b9dcf','#ca9e77'];
 x.fillStyle='#75818a';x.fillRect(12,12,1000,1000);x.fillStyle='#29353e';x.fillRect(30,30,964,964);
 x.fillStyle=colors[type];x.fillRect(48,48,928,100);x.fillStyle='#17232b';x.font='bold 48px Arial';x.fillText(names[type],75,113);
 x.fillStyle='#101a20';x.fillRect(62,175,900,210);x.strokeStyle='#526d73';x.lineWidth=3;for(let i=0;i<6;i++){x.beginPath();x.moveTo(82,205+i*28);x.lineTo(940,205+i*28);x.stroke();}
 x.strokeStyle='#8fd6b3';x.lineWidth=5;x.beginPath();for(let i=0;i<44;i++){const y=275+Math.sin(i*1.71+type)*10+Math.sin(i*.38)*36;x.lineTo(85+i*19,y);}x.stroke();
 x.font='bold 28px monospace';x.fillStyle='#b8e9db';x.fillText('SYS '+String(type+1).padStart(2,'0')+'   NOMINAL',82,356);
 for(let j=0;j<3;j++){const yy=430+j*165;x.fillStyle='#142029';x.fillRect(60,yy,910,146);for(let i=0;i<5;i++){const xx=91+i*177;x.fillStyle='#d6d9d5';x.font='21px monospace';x.fillText(['BUS','PUMP','AUX','LINK','SAFE'][i],xx,yy+30);x.fillStyle=i===4?'#d3a756':'#72c7a0';x.fillRect(xx,yy+51,28,12);x.strokeStyle='#70808a';x.strokeRect(xx,yy+83,115,41);}}
 x.font='20px monospace';x.fillStyle='#b9c8d1';x.fillText('SERVICE ACCESS  /  28 VDC   •   ISOLATE BEFORE OPENING',64,967);
 return tex(c,true);
}
function gaugeTexture(){const c=canvas(256,256),x=c.getContext('2d');x.fillStyle='#e2e5dc';x.fillRect(0,0,256,256);x.strokeStyle='#202a31';x.lineWidth=3;for(let i=0;i<=30;i++){const a=(.75+i/30*1.5)*PI;x.beginPath();x.moveTo(128+Math.cos(a)*101,128+Math.sin(a)*101);x.lineTo(128+Math.cos(a)*(i%5===0?82:92),128+Math.sin(a)*(i%5===0?82:92));x.stroke();}x.strokeStyle='#b13d29';x.lineWidth=6;x.beginPath();x.moveTo(128,128);x.lineTo(186,60);x.stroke();x.fillStyle='#26333b';x.beginPath();x.arc(128,128,9,0,PI*2);x.fill();x.textAlign='center';x.font='bold 24px Arial';x.fillText('kPa',128,184);return tex(c,true);}
function stripeTexture(){const c=canvas(256,64),x=c.getContext('2d');x.fillStyle='#deb844';x.fillRect(0,0,256,64);x.fillStyle='#252a31';for(let i=-64;i<320;i+=64){x.beginPath();x.moveTo(i,64);x.lineTo(i+27,64);x.lineTo(i+91,0);x.lineTo(i+64,0);x.closePath();x.fill();}return tex(c,true);}
function cargoLabel(){const c=canvas(256,128),x=c.getContext('2d');x.fillStyle='#e3e1d4';x.fillRect(0,0,256,128);x.fillStyle='#26323a';x.font='bold 33px monospace';x.fillText('CTB',12,38);x.font='18px monospace';x.fillText('LOGISTICS',12,65);x.fillText('SECURE LOAD',12,88);for(let i=0;i<20;i++){x.fillRect(12+i*11,99,i%3===1?5:2,19);}return tex(c,true);}
function materialSet(){
 if(cached)return cached;
 const std=(color,metalness=.25,roughness=.6,opt={})=>new T.MeshStandardMaterial({color,metalness,roughness,fog:false,...opt});
 const quilt=surface('quilt'),steel=surface('steel'),floor=surface('floor');
 const m={dark:std(0x232730,.48,.46),shadow:std(0x111a21,.2,.79),steel:std(0xd0d4d8,.71,.38,{...steel,normalScale:new T.Vector2(.4,.4)}),cream:std(0xf5f2ea,.02,.86,{...quilt,normalScale:new T.Vector2(.75,.75)}),flat:std(0xc2c4bb,.28,.57),gold:std(0xc8841e,.79,.38),blue:std(0x277eaf,.58,.35),copper:std(0xb76b3a,.75,.36),yellow:std(0xe6b737,.26,.51),red:std(0xb93530,.35,.43),black:std(0x22262b,.04,.83),green:std(0x48c78d,.1,.42,{emissive:0x319d69,emissiveIntensity:.8}),led:std(0xe6f5ff,.1,.3,{emissive:0x9dd5ed,emissiveIntensity:1.8}),amber:std(0xdba344,.1,.36,{emissive:0xdc801f,emissiveIntensity:.7}),stripe:std(0xffffff,.1,.58,{map:stripeTexture()}),cargo:std(0xffffff,.05,.8,{map:cargoLabel()}),dial:new T.MeshBasicMaterial({map:gaugeTexture(),toneMapped:false}),floor:std(0xffffff,.43,.65,floor),panels:Array.from({length:6},(_,i)=>std(0xffffff,.13,.53,{map:panelTexture(i)}))};
 return cached=m;
}
export function stationFloor(){const m=materialSet().floor.clone();for(const k of ['map','normalMap','roughnessMap']){m[k]=m[k].clone();m[k].wrapS=m[k].wrapT=T.RepeatWrapping;m[k].repeat.set(5,5);m[k].needsUpdate=true;}return m;}
export function stationLiner(){return materialSet().cream.clone();}
function roundedUnit(){const g=new T.BoxGeometry(1,1,1,8,8,8),p=g.attributes.position,r=.16;for(let i=0;i<p.count;i++){const v=V(p.getX(i),p.getY(i),p.getZ(i)),q=v.clone().clampScalar(-.5+r,.5-r);v.sub(q).normalize().multiplyScalar(r).add(q);p.setXYZ(i,v.x,v.y,v.z);}g.computeVertexNormals();return g;}
const geometries={box:new T.BoxGeometry(1,1,1),bag:roundedUnit(),cyl:new T.CylinderGeometry(.5,.5,1,12),bolt:new T.CylinderGeometry(.5,.5,1,6),ring:new T.TorusGeometry(.5,.10,6,24),disc:new T.CircleGeometry(.5,32),plane:new T.PlaneGeometry(1,1)};
export function stationBatch(parent){
 const materials={...materialSet(),led:materialSet().led.clone()},data=new Map(),dummy=new T.Object3D(),q=new T.Quaternion(),v=V(),s=V(),world=new T.Matrix4();let pose=new T.Matrix4();
 const add=(kind,mat,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{const m=typeof mat==='string'?materials[mat]:mat,key=kind+':'+m.uuid;if(!data.has(key))data.set(key,{kind,m,matrices:[]});dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(w,h,d);dummy.updateMatrix();data.get(key).matrices.push(new T.Matrix4().multiplyMatrices(pose,dummy.matrix));};
 const box=(mat,x,y,z,w,h,d)=>add('box',mat,x,y,z,w,h,d);
 function rod(mat,a,b,r){v.set(...b).sub(V(...a));const l=v.length();if(l<.0001)return;const mid=V(...a).lerp(V(...b),.5);q.setFromUnitVectors(V(0,1,0),v.normalize());s.set(r*2,l,r*2);world.compose(mid,q,s);const m=materials[mat],key='cyl:'+m.uuid;if(!data.has(key))data.set(key,{kind:'cyl',m,matrices:[]});data.get(key).matrices.push(new T.Matrix4().multiplyMatrices(pose,world));}
 function at(x,y,z,yaw=0){pose=new T.Matrix4().makeRotationY(yaw);pose.setPosition(x,y,z);}
 function flush(){const group=new T.Group();group.name='ISPR · gebatchte Druckkabinen-Verkleidung';parent.add(group);for(const {kind,m,matrices} of data.values()){const o=new T.InstancedMesh(geometries[kind],m,matrices.length);matrices.forEach((a,i)=>o.setMatrixAt(i,a));o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();o.castShadow=false;o.receiveShadow=kind==='box'||kind==='bag';o.userData.noCollider=true;o.raycast=()=>{};group.add(o);}data.clear();return group;}
 return {at,add,box,rod,flush,m:materials};
}
// Local +Z points into the cabin. Window and existing media recesses are preserved.
export function rackWall(b,{x=0,y=0,z=0,yaw=0,width,height=2.45,depth=.20,windows=[],reserve=[],overhead=true,seed=0}){
 // Tall museum hulls are assembled from human-scale bays in tiers,
 // never a five-metre-high stretched control panel.
 if(height>2.85){const count=Math.ceil(height/2.60),hh=height/count;for(let j=0;j<count;j++)rackWall(b,{x,y:y+j*hh,z,yaw,width,height:hh,depth,windows:windows.map(r=>({...r,y:r.y-j*hh})),reserve:reserve.map(r=>({...r,y:r.y-j*hh})),overhead,seed:(seed+j*2)%6});return;}
 b.at(x,y,z,yaw);const {box:B,add:A,rod:R,m}=b;const N=Math.max(1,Math.ceil(width/1.13)),w=width/N,D=depth,front=Math.min(D,.16),base=.009;
 const reserved=(xx,yy,ww,hh)=>reserve.some(r=>Math.abs(xx-r.x)<(ww+r.w)/2&&Math.abs(yy-r.y)<(hh+r.h)/2);
 const isWindow=(xx,yy,ww,hh)=>windows.some(r=>Math.abs(xx-r.x)<ww/2+r.r&&Math.abs(yy-r.y)<hh/2+r.r);
 const safe=(xx,yy,ww,hh)=>!reserved(xx,yy,ww,hh)&&!isWindow(xx,yy,ww,hh);
 const panel=(mat,xx,yy,ww,hh,dd=base)=>{if(hh>.04&&ww>.03&&!isWindow(xx,yy,ww,hh))B(mat,xx,yy,dd/2,ww,hh,dd);};
 for(let i=0;i<N;i++){
  const xx=-width/2+w*(i+.5),ww=w-.025,t=(i+seed)%6,top=height>=2.1&&overhead?Math.min(.53,height*.20):0,low=height<1.1?height*.25:.36,mid=height-top-low-.12;
  // Full backing, with smaller divided pieces around actual glazed holes.
  const rows=Math.ceil(height/.22),cols=Math.ceil(w/.22);
  if(!isWindow(xx,height/2,w,height))panel('dark',xx,height/2,w,height);else for(let a=0;a<cols;a++)for(let j=0;j<rows;j++)panel('dark',xx-w/2+(a+.5)*w/cols,(j+.5)*height/rows,w/cols+.002,height/rows+.002);
  if(safe(xx,low/2,ww,low)){B('steel',xx,low/2,front*.34,ww,low-.055,front*.55);B('shadow',xx,low*.75,front*.67,ww*.69,.018,.012);if(height>1.1)B('stripe',xx,low*.18,front*.67,ww*.88,.042,.012);}
  // The centre is a modular bay; use independent service subpanels around windows.
  const yy=low+mid/2;
  if(safe(xx,yy,ww,mid)){
   B('steel',xx,yy,front*.36,ww,mid,front*.63);B('shadow',xx,yy,front*.72,ww-.085,mid-.08,.035);
   if(height>=1.1&&w>.38){
    if(t===5){A('bag','cream',xx,yy,front,ww*.79,mid*.82,Math.max(.035,D*.7));for(const k of [-1,1])B('yellow',xx+k*ww*.24,yy,front+D*.38,.026,mid*.84,.012);}
    else if(t===4){B('gold',xx,yy,front+.014,ww-.115,mid-.11,.028);for(const k of [-1,0,1]){const px=xx+k*ww*.22;R(k===0?'copper':k<0?'blue':'steel',[px,yy-mid*.38,front+.052],[px,yy+mid*.38,front+.052],.029);A('ring',k===0?'red':'yellow',px,yy+mid*.13,front+.076,.12,.12,.055);for(const q of [-1,1])B('steel',px,yy+q*mid*.28,front+.05,.09,.027,.07);}}else{A('plane',m.panels[t],xx,yy,front+.023,ww-.12,mid-.13,1);
     const gy=yy+mid*.14,rad=Math.min(.12,ww*.115,mid*.16);
     for(const k of [-1,1]){A('ring','steel',xx+k*ww*.23,gy,front+.035,rad*2,rad*2,.06);A('disc','dial',xx+k*ww*.23,gy,front+.047,rad*1.74,rad*1.74,1);}
     for(let k=0;k<4;k++){const px=xx+(k-1.5)*ww*.18;A('cyl','black',px,yy-mid*.21,front+.047,.048,.045,.048,PI/2);A('cyl','steel',px,yy-mid*.21,front+.075,.025,.025,.025,PI/2);B(k===2?'amber':'green',px,yy-mid*.115,front+.044,.022,.018,.013);}
    }
   }else{B('flat',xx,yy,front+.008,ww*.85,Math.max(.1,mid*.76),.026);B('stripe',xx,yy+mid*.22,front+.023,ww*.76,.042,.018);for(let k=0;k<4;k++)B('shadow',xx,yy-mid*.15+k*.04,front+.023,ww*.48,.012,.018);}
  }else{
   // Reserve the full window/screen envelope; flanking metal instrument panels, not a false wall.
   for(let j=0;j<4;j++){const cy=low+(j+.5)*mid/4;if(safe(xx,cy,ww,mid/4))B(j%2?'cream':'steel',xx,cy,.025,ww-.03,mid/4-.025,.04);}
  }
  if(top>.12&&safe(xx,height-top/2,ww,top)){
   const cy=height-top/2;B('shadow',xx,cy,D*.33,ww,top-.04,D*.62);B('steel',xx,cy-top*.42,D*.56,ww,.052,D*.9);
   for(let k=0;k<2;k++){const px=xx+(k-.5)*ww*.45;A('bag','cream',px,cy,D*.54,ww*.40,top*.72,D*.88);B('yellow',px,cy,D*.99,ww*.037,top*.76,.014);A('plane','cargo',px+ww*.085,cy+top*.10,D*1.01,ww*.16,top*.16,1);}
   B('steel',xx,cy+top*.40,D*.60,ww,.035,D*.7);
  }
  const railX=xx-w/2+.025;
  for(let j=0;j<Math.ceil(height/.25);j++){const cy=(j+.5)*height/Math.ceil(height/.25);if(safe(railX,cy,.06,.18)){B('steel',railX,cy,D*.45,.036,height/Math.ceil(height/.25),.045);A('bolt','dark',railX,cy,D*.46+.03,.022,.015,.022,PI/2);}}
  if(height>1.1&&safe(xx+w*.40,yy,.08,.45)&&D>=.09){const px=xx+w*.40;R('blue',[px,yy-.18,front*.64],[px,yy+.18,front*.64],.018);for(const k of [-1,1])R('steel',[px,yy+k*.18,front*.64],[px,yy+k*.18,.015],.019);}
 }
 // Parallel service pipes and mounts. Run them only where the wall has clearance.
 if(height>1.4)for(const [cy,mat,r] of [[.085,'copper',.018],[height-.055,'blue',.018],[height-.102,'steel',.015]]){
  for(let i=0;i<N;i++){const a=-width/2+i*w+.02,bx=a+w-.04;if(!safe((a+bx)/2,cy,bx-a,.07))continue;R(mat,[a,cy,D*.71],[bx,cy,D*.71],r);A('cyl','steel',a+.06,cy,D*.71,r*3,.035,r*3,0,0,PI/2);if(i%5===1&&height>2)A('ring','red',(a+bx)/2,cy,D*.76,.10,.10,.035);}
 }
}
export function fixedCabinet(w,d,h){
 const g=new T.Group(),b=stationBatch(g);b.at(0,0,0);
 b.box('dark',0,h*.47,0,w-.025,h*.94,d-.035);
 b.box('steel',0,h-.035,0,w,.07,d);
 b.box('shadow',0,.038,0,w,.076,d);const rr=Math.min(.37,w*.32);b.rod('yellow',[-rr,.11,d/2-.035],[rr,.11,d/2-.035],.019);for(const k of [-1,1])b.rod('yellow',[k*rr,.035,d/2-.035],[k*rr,.11,d/2-.035],.017);
 for(let i=0;i<Math.max(1,Math.floor(w/.55));i++){const n=Math.max(1,Math.floor(w/.55)),ww=w/n,x=-w/2+(i+.5)*ww;b.box('flat',x,h*.46,d/2-.007,ww-.052,h*.76,.024);b.box('shadow',x,h*.72,d/2+.006,ww*.59,.028,.015);for(let k=0;k<5;k++)b.box('dark',x,h*.21+k*.027,d/2+.009,ww*.66,.012,.015);}
 b.flush();
 // Engine.meshBounds uses individual non-instanced meshes; the visual batches
 // explicitly opt out. One hidden proxy retains the exact footprint/worktop.
 const proxy=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({visible:false}));proxy.position.y=h/2;proxy.visible=false;proxy.name='Kollisionskörper · Arbeitsfläche';proxy.raycast=()=>{};g.add(proxy);
 return g;
}
export function floorGuides(b,x,z,w,d,y=0){b.at(x,y,z);for(const side of [-1,1]){const xx=side*(w/2-.20);b.box('dark',xx,.012,0,.09,.022,d-.28);b.box('led',xx,.023,0,.018,.009,d-.38);}}
export function cabinCeiling(b,cx,z0,z1,floor,half=3.15,rise=1.4,height=2.45){
 b.at(cx,floor,(z0+z1)/2);const len=z1-z0;
 for(const side of [-1,1]){
  const x=side*(half-.63),yy=height+rise*.48;
  b.box('shadow',x,yy,0,.63,.36,len-.26);b.box('steel',x,yy-.19,0,.63,.055,len-.23);
  const n=Math.ceil(len/.72);for(let i=0;i<n;i++){const z=-len/2+(i+.5)*len/n;b.add('bag','cream',x,yy,z,.52,.30,len/n-.068);b.box('yellow',x,yy-.16,z,.55,.022,.038);b.box('steel',x,yy,z+len/n*.46,.65,.35,.038);}
  b.rod('copper',[x-side*.40,yy+.12,-len/2+.16],[x-side*.40,yy+.12,len/2-.16],.035);
  b.rod('blue',[x-side*.30,yy+.20,-len/2+.16],[x-side*.30,yy+.20,len/2-.16],.028);
  b.box('led',x-side*.39,yy-.16,0,.064,.025,len-.35);
 }
 const count=Math.max(2,Math.round(len/2.25));for(let i=0;i<=count;i++){const z=-len/2+.12+i*(len-.24)/count;for(let j=0;j<24;j++){const a=j*PI/24,c=(j+1)*PI/24;b.rod('steel',[Math.cos(a)*(half-.13),height+Math.sin(a)*(rise-.10),z],[Math.cos(c)*(half-.13),height+Math.sin(c)*(rise-.10),z],.045);}}
}
// The astronomy platforms deliberately have open star panoramas. Dress only
// their existing parapets/walls, never create a ceiling or close their sky.
export function dressExhibition(engine,level){
 const spec={0:[10,10,10,7.5,7.5,7.5,.115],1:[8.5,8.5,8.5,.85,.85,.85,.123],2:[9,9,9,1,1,1,.123],3:[20,20.5,20.5,3.1,7.5,3.7,.126],5:[15,16.8,14.4,7.8,7.8,7.8,.085]}[level];if(!spec)return;
 const [hx,front,back,sh,bh,fh,offset]=spec,root=engine.levelRoot;
 root.updateWorldMatrix(true,true);
 // Preserve existing near-wall displays down to their exact visible envelope.
 const objects=[];root.traverse(o=>{if(!o.isMesh||!o.visible||o.isInstancedMesh||!o.geometry)return;const p=o.geometry.parameters;if(p&&p.width>10&&p.height>2)return;const bb=new T.Box3().setFromObject(o);if(bb.isEmpty())return;const size=bb.getSize(V());if(size.x>12||size.z>12||size.y>9||Math.max(size.x,size.y,size.z)<.1)return;objects.push(bb);});
 const b=stationBatch(root),mid=(back-front)/2,len=front+back;
 function wall(x,z,yaw,w,h,seed){
  const inverse=new T.Matrix4().makeRotationY(yaw);inverse.setPosition(x,0,z);inverse.invert();const reserve=[];
  for(const ob of objects){const bb=ob.clone().applyMatrix4(inverse),size=bb.getSize(V()),c=bb.getCenter(V());if(bb.min.z<.22&&bb.max.z>-.10&&bb.max.y>.15&&bb.min.y<h&&Math.abs(c.x)<(w+size.x)/2&&size.x<w*.95&&size.y<h*.98&&size.z<2.1){reserve.push({x:c.x,y:c.y,w:size.x+.10,h:size.y+.10});}}
  rackWall(b,{x,z,yaw,width:w,height:h,depth:h<1.1?.08:.11,reserve,seed,overhead:h>2});
 }
 wall(-hx+offset,mid,PI/2,len,sh,0);wall(hx-offset,mid,-PI/2,len,sh,2);wall(0,back-offset,PI,hx*2,bh,4);
 const opening=3.1,w=hx-opening/2;for(const s of [-1,1])wall(s*(opening/2+w/2),-front+offset,0,w,fh,s>0?3:1);
 // Ceilings of enclosed labs only. Keep overhead projectors and real lights.
 if(level===0||level===5){
  const h=bh-.13;b.at(0,0,mid);for(let z=-len/2+1;z<len/2;z+=2.6){b.box('steel',0,h,z,hx*2-.36,.11,.15);for(const side of [-1,1]){b.box('dark',side*(hx-.41),h-.29,z,.58,.36,1.98);b.box('led',side*(hx-.71),h-.47,z,.052,.05,1.88);}}
 }
 const group=b.flush();group.name='Modulare ISPR-Wandverkleidung · '+level;
 // Keep crater holes and original floor UV layout, change only walkable lab floor materials.
 const floorM=stationFloor();root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o===group||!o.geometry?.parameters)return;const p=o.geometry.parameters;if((p.height===.20||p.height===.22)&&p.width>1&&p.depth>3&&o.position.y>=-.112&&o.position.y<=-.098){o.material=floorM;}});
}
