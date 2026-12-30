import {issBatch as stationBatch,issWall as rackWall} from './iss-interior230.js';
import {pressureHatch,CLEAR_CENTER} from './iss-pressure230.js';
import {THREE,box,EYE} from './engine.js?v=5.25';
import {LUNAR_QUIZZES,createDepartureQuiz} from './lunar-quiz.js?v=1.94';
import {shuffledOptions} from './solar-mission.js?v=1.29';
import {tableQuestionButton} from './table-buttons182.js';
import {buildDoorButton} from './moon-airlock-hardware.js?v=1.68';
import {LAUNCH as L,departureFloor,upperFloor,transferLock} from './lunar-expedition.js?v=1.26';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),PI=Math.PI;
const M=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.68,...extra});
const tubeMetal=M(0xaab8bc,{metalness:.42,roughness:.44}),foam=M(0xdde3e3),dark=M(0x29363d,{metalness:.35}),steel=M(0x78878c,{metalness:.68,roughness:.44}),rim=M(0x4a5960,{metalness:.66}),amber=M(0xdba649,{metalness:.24}),lightMat=M(0xe2f3fa,{emissive:0xc6e9ff,emissiveIntensity:0});
function addBox(root,w,h,d,m,x,y,z){const o=box(w,h,d,m,x,y,z);root.add(o);return o;}
function beam(root,a,b,r,m=steel){const d=b.clone().sub(a),o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),8),m);o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());o.castShadow=o.receiveShadow=true;root.add(o);return o;}
function ring(root,r,t,m,x,y,z,yaw=0){const o=new THREE.Mesh(new THREE.TorusGeometry(r,t,8,56),m);o.position.set(x,y,z);o.rotation.y=yaw;o.castShadow=true;root.add(o);return o;}
function collision(engine,o){o.updateWorldMatrix(true,true);engine.furniture.push(new THREE.Box3().setFromObject(o));}
function rivets(root,points,r=.023){
 const geo=new THREE.SphereGeometry(r,8,6),mesh=new THREE.InstancedMesh(geo,steel,points.length),mat=new THREE.Matrix4();points.forEach((v,i)=>mesh.setMatrixAt(i,mat.makeTranslation(v.x,v.y,v.z)));mesh.instanceMatrix.needsUpdate=true;root.add(mesh);return mesh;
}
// Pressurized stair tower, isolated two-door transfer chamber and long raised
// corridor. It ends in a sealed boarding vestibule at the launch tower;
// no transition can happen on the outside lunar surface.
export function buildLunarDeparture(engine,world,base,{wearingSuit,notice,missionReady}){
 const root=new THREE.Group();root.name='Druckgang zur Startrampe';world.root.add(root);
 const F=base.floorAt(0,27),U=upperFloor(F),zw=L.centerZ,h=L.halfWidth,roof=U+2.68,lock=transferLock();
 const exterior=o=>{o.userData.lunarExterior=true;return o;};
 const walls=(w,height,d,x,y,z,m=foam)=>{const o=addBox(root,w,height,d,m,x,y,z);collision(engine,o);return exterior(o);};
 const floor=(x,z,w,d,y,raised=false)=>{const slab=addBox(root,w,.22,d,dark,x,y-.11,z);const cover=addBox(root,w-.06,.014,d-.06,rim,x,y+.007,z);if(raised){collision(engine,slab);collision(engine,cover);engine.furnitureParts.push(...engine.meshBounds(slab),...engine.meshBounds(cover));}};
 const ribPoints=[],poweredLights=[],corridorLamp=lightMat.clone();let powered=false;
 function setPowered(value){powered=!!value;corridorLamp.emissiveIntensity=powered?1.4:0;for(const l of poweredLights)l.intensity=powered?19:0;}
 // Lower landing and 14 real, individually rendered tread/riser units.
 floor(0,34.42,2*h,.84,F);
 for(let i=0;i<L.steps;i++){
  const z=L.stairStart+.35*i+.175,y=F+L.riser*(i+1);
  addBox(root,2.60,L.riser,.35,rim,0,y-L.riser*.5,z);
  addBox(root,2.58,.022,.345,tubeMetal,0,y-.011,z);
  addBox(root,2.58,.018,.035,amber,0,y+.009,z+.15);
  for(const x of [-1.24,1.24]){ribPoints.push(V(x,y+.015,z));beam(root,V(x,y,z),V(x,y+.90,z),.023);}
 }
 floor(0,(L.stairEnd+zw+h)/2,2*h,zw+h-L.stairEnd,U);
 for(const x of [-1.22,1.22])beam(root,V(x,F+1.1,L.stairStart-.12),V(x,U+1.06,L.stairEnd),.037,tubeMetal);
 // Tall stair tower with a closed roof and the only entrance from the base.
 walls(.20,roof+.12,zw+h-34,-h-.10,roof*.5,(34+zw+h)/2,tubeMetal);
 walls(.20,roof+.12,zw-h-34,h+.10,roof*.5,(34+zw-h)/2,tubeMetal);
 walls(2*h+.4,roof+.12,.20,0,roof*.5,zw+h+.10,tubeMetal);
 exterior(addBox(root,2*h+.42,.20,zw+h-34,foam,0,roof+.10,(34+zw+h)/2));
 // Seal the stair tower above the base's existing doorway.
 walls(2*h+.30,roof-(F+2.45),.22,0,(roof+F+2.45)/2,34.07,tubeMetal);
 // Long straight, raised passage with structural rings and genuine windows.
 floor((h+L.boardingEnd)/2,zw,L.boardingEnd-h,2*h,U,true);
 const tint=new THREE.MeshStandardMaterial({color:0x9bc5d3,metalness:.12,roughness:.16,transparent:true,opacity:.13,depthWrite:false,side:THREE.DoubleSide});
 const r0=h,r1=L.boardingEnd;
 for(const s of [-1,1]){
  const z=zw+s*(h+.10);
  walls(r1-r0,1.00,.20,(r0+r1)/2,U+.50,z,tubeMetal);
  walls(r1-r0,.55,.20,(r0+r1)/2,roof-.275,z,tubeMetal);
  for(let x=r0+.32;x<r1;x+=2.05){
   const end=Math.min(r1,x+2.05),w=end-x;
   walls(.25,1.13,.21,x,U+1.565,z,steel);
   if(w>.6){
    const g=walls(w-.26,1.13,.09,x+w*.5,U+1.565,z,tint);g.castShadow=false;
    addBox(root,w-.28,.055,.25,rim,x+w*.5,U+1.02,z);addBox(root,w-.28,.055,.25,rim,x+w*.5,U+2.11,z);
   }
   // Visible seam fasteners and track conduits along metal structure.
   for(const y of [U+.15,U+.88,U+2.23])ribPoints.push(V(x,y,z-s*.13));
  }
  walls(.24,1.13,.20,r1-.12,U+1.565,z,steel);
  beam(root,V(r0,U+.19,zw+s*(h-.04)),V(r1,U+.19,zw+s*(h-.04)),.035,amber);
 }
 walls(.23,roof-U,2*h+.35,L.boardingEnd+.10,(roof+U)/2,zw,tubeMetal);
 // Arched cladding above the flat, sealed ceiling.
 exterior(addBox(root,r1-r0,.17,2*h+.35,tubeMetal,(r0+r1)/2,roof+.08,zw));
 const positions=[],indices=[];
 for(let i=0;i<=40;i++){const a=i*PI/40,y=roof+.18+1.60*Math.sin(a),z=zw+1.60*Math.cos(a);positions.push(r0,y,z,r1,y,z);if(i<40){const k=2*i;indices.push(k,k+1,k+2,k+1,k+3,k+2);}}
 const arcGeo=new THREE.BufferGeometry();arcGeo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));arcGeo.setIndex(indices);arcGeo.computeVertexNormals();
 const shell=new THREE.Mesh(arcGeo,new THREE.MeshStandardMaterial({color:0xaab8bc,metalness:.42,roughness:.44,side:THREE.DoubleSide}));shell.castShadow=true;shell.receiveShadow=true;root.add(exterior(shell));
 for(let x=2.2;x<r1;x+=3.7){
  const g=new THREE.Group();g.position.set(x,roof+.18,zw);g.rotation.y=PI/2;root.add(exterior(g));
  const a=new THREE.CatmullRomCurve3(Array.from({length:17},(_,i)=>V(1.58*Math.cos(i*PI/16),1.58*Math.sin(i*PI/16),0)));
  const q=new THREE.Mesh(new THREE.TubeGeometry(a,24,.055,8,false),steel);q.castShadow=true;g.add(q);
  // Raised tunnel is supported by real ground pylons.
  for(const z of [zw-1.05,zw+1.05]){const gy=world.height(x,z);const post=exterior(addBox(root,.37,U-gy,.37,steel,x,(U+gy)/2-.10,z));collision(engine,post);engine.furnitureParts.push(...engine.meshBounds(post));exterior(beam(root,V(x-.75,gy+.2,z),V(x+.75,U-.25,z),.07,rim));}
  addBox(root,.70,.065,.42,corridorLamp,x,roof-.05,zw);
  if(x<5||x>12&&x<16||x>22){const l=new THREE.PointLight(0xeaf9ff,0,8,2);l.position.set(x,roof-.28,zw);root.add(l);poweredLights.push(l);}
 }
 for(const z of [35.8,39.2,43.5]){const l=new THREE.PointLight(0xf4f7ef,0,7,2);l.position.set(0,roof-.35,z);root.add(l);poweredLights.push(l);addBox(root,.78,.065,.24,corridorLamp,0,roof-.09,z);}
 rivets(root,ribPoints);
 // Raised gallery: rack fascias beneath the real windows and overhead
 // bays above them. Stair railings, quiz points and the pressure gates remain.
 const lining=stationBatch(root),length=r1-r0;
 for(const side of [-1,1]){
  const z=zw+side*(h-.007),yaw=side<0?0:PI;
  rackWall(lining,{x:(r0+r1)/2,y:U+.025,z,yaw,width:length-.08,height:.94,depth:.045,overhead:false,seed:1});
  rackWall(lining,{x:(r0+r1)/2,y:roof-.535,z,yaw,width:length-.08,height:.51,depth:.055,overhead:false,seed:4});
  // Flush wall-mounted supply tracks in stairwell, nothing in the quiz height.
  const sw=zw+h-34,sz=(zw+h+34)/2;
  rackWall(lining,{x:side*(h-.008),y:roof-.68,z:sz,yaw:-side*PI/2,width:side<0?sw-.06:sw-2*h-.06,height:.60,depth:.07,overhead:false,seed:3});
 }
 lining.flush();
 // Two mutually interlocked transfer doors and the final boarding hatch.
 // Both sides are pressurized, so no venting into vacuum and no suit needed.
 const passed=[false,false,false],quiz=createDepartureQuiz();let prev=null,finished=false,pulse=0;
 const axis=[{x:0,z:L.gateA,yaw:0},{x:0,z:L.gateB,yaw:0},{x:L.tubeEnd,z:zw,yaw:PI/2}];
 const canUse=i=>!wearingSuit()&&(i===0||passed[i-1])&&(engine.doorOpen||missionReady()&&quiz.solved[i]);
 // Each question mark is on the side wall, before its corresponding gate.
 // It never occupies or replaces the independently clickable door switch.
 const marks=axis.map((a,i)=>{
  const data=LUNAR_QUIZZES[i];
  const pos=i<2?V(-h+.006,U+1.63,a.z-.85):V(a.x-.90,U+1.63,zw-h-.049);
  const control=tableQuestionButton(engine,root,{x:pos.x,y:pos.y,z:pos.z,title:data.title,hoverHint:'Lernquiz · '+data.title,action:(source,markDone)=>{
   if(wearingSuit()||!quiz.available(i,missionReady(),passed))return;
   engine.requestQuiz({title:data.title,items:shuffledOptions(data.items),source,checkQuestion:(j,answer)=>quiz.available(i,missionReady(),passed)&&data.items[j]?.correct===answer,completed:quiz.solved[i]?{ok:true,message:'Quiz bestanden.'}:null,check:answers=>{
    if(!quiz.submit(i,answers,missionReady(),passed))return {ok:false,message:'Noch nicht ganz richtig. Überprüfe deine Antworten.'};
    markDone();return {ok:true,message:'Quiz bestanden. Betätige den Türschalter.'};
   }});
  }});
  // Same housing, blue cap, question mark and pulse as Levels 1–3,
  // rotated into the respective corridor wall; physical door buttons remain.
  const mark=control.root;
  if(i<2)mark.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0,0,-1),V(1,0,0),V(0,-1,0)));else mark.rotation.x=PI/2;
  mark.visible=false;engine.objects.get(mark).interactive=false;
  return {...control,mark};
 });
 function task(){const i=quiz.solved.findIndex((s,j)=>!s||!passed[j]);return i<0?'Gehe in die Transferkabine zur Startrampe.':!missionReady()?'Erledige zuerst alle Pflichtmissionen in der Mondbasis.':quiz.solved[i]?'Öffne die nächste Drucktür mit dem Taster.':'Beantworte das Quiz am leuchtenden Fragezeichen.';}
 const gates=axis.map(({x,z,yaw},i)=>{
  const g=new THREE.Group();g.name=i===2?'Einstieg Transferkabine':'Transfer-Drucktür '+(i+1);g.position.set(x,U,z);g.rotation.y=yaw;root.add(g);
  const art=pressureHatch(g,{width:2.12,height:2.55,face:-1,frameWidth:.29,route:[4,5],direction:1});
  const leaves=art.leaves;
  const d=lock.doors[i],buttons=[];
  for(const s of [-1,1]){
   const point=g.localToWorld(V(s*1.17,1.24,s*.27));
   const b=buildDoorButton(engine,root,{x:point.x,y:point.y,z:point.z,yaw:yaw+(s<0?PI:0),label:g.name+' · Taster',door:d,
    action(){if(!lock.request(i,canUse(i))){notice('Druckgang',wearingSuit()?'Lege den Raumanzug zuvor in der Hauptschleuse ab.':!engine.doorOpen&&!missionReady()?'Die Mondmission ist noch nicht abgeschlossen.':!engine.doorOpen&&!quiz.solved[i]?'Löse zuerst das Quiz am Fragezeichen.':'Die andere Drucktür muss geschlossen sein.');return;}
     engine.audio.play('click');},allowed:()=>d.target===1||canUse(i)&&lock.doors.every((o,j)=>j===i||o.open<.001&&!o.target)});
   engine.objects.get(b.root).allowAfterComplete=true;buttons.push(b);
  }
  return {g,leaves,art,buttons};
 });
 const transverse=(p,i)=>i===2?Math.abs(p.z-zw):Math.abs(p.x);
 const along=(p,i)=>i===2?p.x-L.tubeEnd:p.z-axis[i].z;
 function blocked(x,z,feet){if(feet<U-.34)return false;return axis.some((_,i)=>transverse({x,z},i)<1.38&&Math.abs(along({x,z},i))<.36&&(lock.doors[i].open<.92||transverse({x,z},i)>CLEAR_CENTER));}
 function update(dt){
  pulse+=dt;marks.forEach((control,i)=>{
   const visible=quiz.available(i,missionReady(),passed),done=quiz.solved[i];
   control.mark.visible=visible;engine.objects.get(control.mark).interactive=visible;
   control.update(pulse,done);if(!visible)control.halo.intensity=0;
  });
  // Finish only after the final quiz dialog has closed; keep the engine's
  // normal quiz submit / cancel lifecycle and physical final switch intact.
  if(quiz.complete&&missionReady()&&!engine.dialogOpen&&engine.state==='playing')engine.completeLevel();
  const p=engine.camera.position,onUpper=p.y>U+1.1;
  if(prev&&onUpper)for(let i=0;i<3;i++){
   const a=along(prev,i),b=along(p,i);
   if(lock.doors[i].open>.92&&transverse(p,i)<.94&&transverse(prev,i)<.94&&a*b<=0&&Math.abs(a-b)>.0001&&Math.abs(a-b)<.75){
    if(b>a&&(i===0||passed[i-1]))passed[i]=true;
    lock.doors[i].target=0;
   }
  }
  lock.tick(dt,i=>onUpper&&transverse(p,i)<1.35&&Math.abs(along(p,i))<.53);
  gates.forEach(({leaves,buttons,art},i)=>{const d=lock.doors[i];art.update(d.open,powered&&(d.target===1||d.open>.92||canUse(i)&&lock.doors.every((o,j)=>j===i||o.open<.001&&!o.target)));buttons.forEach(b=>b.update(dt));});
  if(!finished&&engine.state==='escaping'&&engine.doorOpen&&passed.every(Boolean)&&prev&&prev.x<=26.05&&p.x>26.05&&Math.abs(p.z-zw)<.9&&onUpper){finished=true;engine.beginExit();}
  prev={x:p.x,z:p.z};
 }
 // Wrap the old terrain queries without altering Mars. The exposed lunar
 // surface cannot satisfy the boarding trigger.
 const oldFloor=base.floorAt,oldCeil=base.ceilingAt,oldBlocked=base.blocked;
 const towerAt=(x,z)=>Math.abs(x)<h&&z>=34&&z<=zw+h;
 const bridgeAt=(x,z)=>x>=h&&x<=L.boardingEnd&&Math.abs(z-zw)<h;
 // Only the stair tower has a single floor. On the bridge, a player on
 // the lunar surface remains below the visible deck, not inside it.
 const onDeck=feet=>feet>=U-.26;
 const contains=(x,z,feet=engine.camera.position.y-EYE)=>towerAt(x,z)||bridgeAt(x,z)&&onDeck(feet);
 base.floorAt=(x,z,feet=engine.camera.position.y-EYE)=>towerAt(x,z)?(z<=L.stairEnd?departureFloor(z,F):U):bridgeAt(x,z)&&onDeck(feet)?U+.014:oldFloor(x,z,feet);
 base.ceilingAt=(x,z,feet=engine.camera.position.y-EYE)=>contains(x,z,feet)?roof:bridgeAt(x,z)?Math.min(U-.22,oldCeil(x,z,feet)):oldCeil(x,z,feet);
 base.blocked=(x,z,feet)=>blocked(x,z,feet)||oldBlocked(x,z,feet);
 return {root,lock,gates,passed,quiz,marks,task,setPowered,update,contains,upper:U,get powered(){return powered;}};
}

// A visually detailed hypothetical lunar launch complex. This is an exhibit
// based on the user-provided Long March 5 model, not an operational vehicle.
export function buildLaunchPad(world,engine){
 const root=new THREE.Group();root.name='Startkomplex · Langer Marsch';world.root.add(root);
 const gx=world.height(L.x,L.z),Y=gx+L.deck,foundation=M(0x666a6a,{metalness:.12}),deck=M(0x464e52,{metalness:.30}),strut=M(0x89959b,{metalness:.64}),orange=M(0xd69a41,{roughness:.52});
 // Collision geometry follows each visible shape. No whole-complex AABB:
 // that would again make empty ground and the space beneath the corridor solid.
 const supports=[];
 const pushSurface=sample=>supports.push(sample);
 function polygonRadius(x,z,cx,cz,n){
  const dx=x-cx,dz=z-cz;
  let radius=-Infinity;for(let i=0;i<n;i++){const a=(i+.5)*2*PI/n;radius=Math.max(radius,dx*Math.sin(a)+dz*Math.cos(a));}
  return radius/Math.cos(PI/n);
 }
 function staticCollider(o){collision(engine,o);engine.furnitureParts.push(...engine.meshBounds(o));return o;}
 // For generic carried objects, use narrow strips of each actual convex
 // footprint. Player/experiment support uses the analytic shape, not strips.
 function objectFootprint(cx,cz,vertices,low,high){
  const xs=vertices.map(q=>q[0]+cx),zs=vertices.map(q=>q[1]+cz),xmin=Math.min(...xs),xmax=Math.max(...xs),n=Math.ceil((xmax-xmin)/.35);
  for(let i=0;i<n;i++){
   const a=xmin+(xmax-xmin)*i/n,b=xmin+(xmax-xmin)*(i+1)/n,m=(a+b)*.5,hits=[];
   for(let j=0;j<xs.length;j++){const k=(j+1)%xs.length;if((xs[j]<=m&&xs[k]>=m||xs[k]<=m&&xs[j]>=m)&&Math.abs(xs[k]-xs[j])>1e-9)hits.push(zs[j]+(zs[k]-zs[j])*(m-xs[j])/(xs[k]-xs[j]));}
   if(hits.length>=2)engine.furnitureParts.push(new THREE.Box3(V(a,low,Math.min(...hits)),V(b,high,Math.max(...hits))));
  }
 }
 const circleVertices=(r,n)=>Array.from({length:n},(_,i)=>[r*Math.sin(i*2*PI/n),r*Math.cos(i*2*PI/n)]);
 // Octagonal pad with bevelled perimeter, split service deck and central aperture.
 const g=new THREE.CylinderGeometry(12.4,13.3,.48,8);const slab=new THREE.Mesh(g,foundation);slab.position.set(L.x,gx+.24,L.z);slab.castShadow=slab.receiveShadow=true;root.add(slab);
 pushSurface((x,z)=>{const r=polygonRadius(x,z,L.x,L.z,8);return r>13.3?-Infinity:gx+.48*THREE.MathUtils.clamp((13.3-r)/.9,0,1);});
 for(let i=0;i<4;i++)objectFootprint(L.x,L.z,circleVertices(13.3-.9*(i+1)/4,8),gx+.12*i,gx+.12*(i+1));
 for(let i=0;i<8;i++){
  const a=i*PI/4,x=L.x+Math.cos(a)*7.9,z=L.z+Math.sin(a)*7.9;
  const p=addBox(root,6.0,.65,4.1,deck,x,Y-.37,z);p.rotation.y=-a;
  const c=Math.cos(a),s=Math.sin(a);
  pushSurface((px,pz)=>{const dx=px-x,dz=pz-z;return Math.abs(c*dx+s*dz)<=3&&Math.abs(-s*dx+c*dz)<=2.05?Y-.045:-Infinity;});
  objectFootprint(x,z,[[-3,-2.05],[3,-2.05],[3,2.05],[-3,2.05]].map(([u,v])=>[c*u-s*v,s*u+c*v]),Y-.695,Y-.045);
  addBox(root,.25,.15,.25,orange,x,Y+.02,z);
  beam(root,V(L.x+Math.cos(a)*5.8,gx+.38,L.z+Math.sin(a)*5.8),V(x,Y-.10,z),.18,strut);
 }
 const platform=new THREE.Mesh(new THREE.CylinderGeometry(6.2,6.5,.20,48),dark);platform.position.set(L.x,Y-.10,L.z);platform.castShadow=platform.receiveShadow=true;root.add(platform);
 pushSurface((x,z)=>{const r=polygonRadius(x,z,L.x,L.z,48);return r>6.5?-Infinity:Y-.20+.20*THREE.MathUtils.clamp((6.5-r)/.30,0,1);});
 for(let i=0;i<2;i++)objectFootprint(L.x,L.z,circleVertices(6.5-.30*(i+1)/2,48),Y-.20+.10*i,Y-.10+.10*i);
 // Structural access tower with cross bracing, service floors, railings,
 // pipes, cable baskets and a sealed transfer cabin at the corridor end.
 const tx=29.5,tz=L.z,tw=4.8,th=50;
 const towerLamp=M(0xffcc78,{emissive:0xe9b55c,emissiveIntensity:0}),towerLights=[];let powered=false;
 function setPowered(value){powered=!!value;towerLamp.emissiveIntensity=powered?2.8:0;for(const l of towerLights)l.intensity=powered?65:0;}
 for(const y of [4,12,20,28,36,44,49])for(const x of [tx-tw/2,tx+tw/2]){
  addBox(root,.24,.17,.24,towerLamp,x,y,tz-tw/2-.08);
  if(x<tx&&[4,20,36,49].includes(y)){const l=new THREE.PointLight(0xffdfb4,0,9,2);l.position.set(x-.20,y,tz-tw/2-.3);root.add(l);towerLights.push(l);}
 }
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const x=tx+sx*tw/2,z=tz+sz*tw/2;
  staticCollider(addBox(root,.34,th,.34,strut,x,th/2,z));staticCollider(addBox(root,1.25,.48,1.25,foundation,x,.24,z));
  for(let y=3;y<th-2;y+=4.0){
   beam(root,V(x,y,z),V(tx-sx*tw/2,y+4,z),.105,rim);
   beam(root,V(x,y,z),V(x,y+4,tz-sz*tw/2),.105,rim);
  }
 }
 for(let y=3;y<th;y+=4.0){
  staticCollider(addBox(root,tw+.38,.20,tw+.38,deck,tx,y,tz));
  for(const s of [-1,1]){
   beam(root,V(tx-tw/2,y+1,tz+s*tw/2),V(tx+tw/2,y+1,tz+s*tw/2),.045,orange);
   beam(root,V(tx+s*tw/2,y+1,tz-tw/2),V(tx+s*tw/2,y+1,tz+tw/2),.045,orange);
   beam(root,V(tx-tw/2,y,tz+s*tw/2),V(tx+tw/2,y,tz+s*tw/2),.15,strut);
   beam(root,V(tx+s*tw/2,y,tz-tw/2),V(tx+s*tw/2,y,tz+tw/2),.15,strut);
  }
 }
 staticCollider(addBox(root,2.15,th-2,2.15,dark,tx,th/2,tz));
 for(const i of [-1,0,1])beam(root,V(tx-1.3,.8,tz+i*.35),V(tx-1.3,th-1,tz+i*.35),.075,i===0?orange:strut);
 for(const y of [10,25,42]){
  addBox(root,5.3,.20,1.7,deck,tx+3.3,y,tz);
  for(const s of [-1,1]){beam(root,V(tx+1.2,y+1,tz+s*.84),V(tx+5.85,y+1,tz+s*.84),.055,strut);beam(root,V(tx+1.2,y-1.5,tz+s*.6),V(tx+5.6,y,tz+s*.6),.09,strut);}
 }
 // Service equipment at the pad edge and perimeter safety lamps.
 for(let i=0;i<5;i++){
  const a=PI*.22+i*.42,x=L.x+Math.cos(a)*10.8,z=L.z+Math.sin(a)*10.8;
  staticCollider(addBox(root,1.4,.84,.75,foundation,x,.65,z));for(let j=0;j<5;j++)addBox(root,.065,.52,.055,rim,x-.4+j*.18,.65,z+.398);
  addBox(root,.26,.16,.26,towerLamp,x,1.24,z);
 }
 return {root,rocketPosition:V(L.x,Y,L.z),setPowered,surfaceAt(x,z){let y=-Infinity;for(const sample of supports)y=Math.max(y,sample(x,z));return y;},get powered(){return powered;}};
}
