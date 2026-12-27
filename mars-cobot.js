import {THREE} from './engine.js?v=5.25';
import {V,PI,ease} from './mars-render.js?v=1.67';
import {COMMANDS,validateProgram,executionSteps,snapCandidate} from './mars-program.js?v=1.46';
// Original Mars console: free pointer dragging, stack splitting and magnetic
// connectors. No predetermined slots; position and order are independent.
export function openProgram(engine,initial,onRun,onSave=()=>{}){
 const program={stacks:(initial?.stacks||[]).map(s=>({x:s.x,y:s.y,ids:[...s.ids]}))};
 engine.dialogOpen=true;engine.releaseMouse();engine.syncHUD();
 const overlay=document.createElement('div');overlay.style.cssText='position:fixed;inset:0;z-index:9999;background:#101d26e8;display:grid;place-items:center;font:15px system-ui;color:#172b36';
 const css=document.createElement('style');css.textContent=`
 .mp-shell{width:min(1180px,97vw);height:min(850px,95vh);display:flex;flex-direction:column;background:#edf2f4;border-radius:13px;overflow:hidden;box-shadow:0 18px 70px #0009}
 .mp-head,.mp-footer{display:flex;align-items:center;gap:12px;padding:14px 20px;background:#213e4b;color:#edf9fb}.mp-head h2,.mp-footer p{flex:1;margin:0;font-size:16px}.mp-head h2{font-size:20px}
 .mp-body{display:grid;grid-template-columns:320px 1fr;flex:1;min-height:0}.mp-palette{padding:16px;overflow:auto;background:#e2eaee;border-right:1px solid #b9cad0}
 .mp-work{position:relative;background:white;overflow:auto;touch-action:none}.mp-grid{position:relative;min-width:780px;min-height:730px;background-image:radial-gradient(#b8c9d24f 1px,transparent 1px);background-size:20px 20px}
 .mp-stack{position:absolute;width:max-content;min-width:160px;pointer-events:auto}.mp-stack.moving{z-index:30;filter:drop-shadow(0 6px 6px #0005);pointer-events:none}
 .mp-block{position:relative;display:block;box-sizing:border-box;width:max-content;max-width:none;white-space:nowrap;height:42px;padding:0 14px 0 16px;border:0;border-radius:5px 7px 7px 5px;color:#fff;font:600 13px system-ui;cursor:grab;touch-action:none;text-align:left;box-shadow:inset 0 -3px #0002}
 .mp-block:after{content:'';position:absolute;left:19px;bottom:-5px;width:26px;height:8px;background:inherit;border-radius:0 0 4px 4px;z-index:2}.mp-block.end:after{display:none}
 .mp-block.motion{background:#326a99}.mp-block.sensor{background:#217e76}.mp-block.control{background:#895b9c}.mp-block.branch{margin-left:22px;border-left:4px solid #56346b}.mp-palette .mp-block{margin:6px 0 11px;max-width:100%;font-size:12px}
 .mp-palette .mp-block:after{display:none}.mp-footer button,.mp-head button{border:0;background:#35758a;color:white;padding:10px 16px;border-radius:6px;font:600 14px system-ui;cursor:pointer}.mp-footer{background:#dce9ed;color:#1f3744}
 .mp-snap{position:absolute;height:5px;width:135px;background:#31ad92;border-radius:4px;pointer-events:none;z-index:50;box-shadow:0 0 7px #31ad92}.mp-help{margin:0 0 14px;color:#4a606b;font-size:13px}
 `;
 const shell=document.createElement('section');shell.className='mp-shell';shell.innerHTML='<header class="mp-head"><h2>Sojourner · Cobot-Programm</h2><button data-close>Schliessen</button></header><div class="mp-body"><aside class="mp-palette"><strong>Befehle</strong><p class="mp-help">Ziehe Blöcke frei auf die weisse Fläche. Nahe Verbinder rasten ein. Ziehe Blöcke zurück, um sie zu entfernen.</p><div data-palette></div></aside><main class="mp-work"><div class="mp-grid"></div></main></div><footer class="mp-footer"><p role="status">Ordne die Befehle. Prüfe beide Fälle.</p><button data-reset>Leeren</button><button data-run>▶ Testen und ausführen</button></footer>';
 overlay.append(css,shell);document.body.append(overlay);
 const grid=shell.querySelector('.mp-grid'),work=shell.querySelector('.mp-work'),palette=shell.querySelector('[data-palette]'),status=shell.querySelector('[role=status]');
 let closed=false,drag=null,marker=null;
 function close(resume=true){if(closed)return;closed=true;onSave(program);overlay.remove();window.removeEventListener('keydown',key,true);engine.dialogOpen=false;engine.syncHUD();if(resume)engine.captureMouse();}
 function key(e){if(e.key==='Escape'){e.stopImmediatePropagation();close();}}
 window.addEventListener('keydown',key,true);
 function point(e){const r=grid.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};}
 function block(id){const q=document.createElement('button');q.type='button';q.className='mp-block '+COMMANDS[id].kind+(id==='end'?' end':'');q.textContent=COMMANDS[id].label;return q;}
 function stackNode(s){const el=document.createElement('div');el.className='mp-stack';el.style.left=s.x+'px';el.style.top=s.y+'px';let branch=false;
  s.ids.forEach((id,i)=>{if(['otherwise','end'].includes(id))branch=false;const q=block(id);if(branch)q.classList.add('branch');if(['condition','otherwise'].includes(id))branch=true;q.onpointerdown=e=>begin(e,s,i);el.append(q);});return el;
 }
 function render(){palette.replaceChildren();grid.replaceChildren();const used=new Set(program.stacks.flatMap(s=>s.ids));for(const id of Object.keys(COMMANDS))if(!used.has(id)){const q=block(id);q.onpointerdown=e=>begin(e,null,0,id);palette.append(q);}for(const s of program.stacks)grid.append(stackNode(s));}
 function begin(e,s,i,id){if(e.button!==0||drag)return;engine.audio.play('key');e.preventDefault();const pt=point(e),r=e.currentTarget.getBoundingClientRect(),ox=e.clientX-r.left+(s?e.currentTarget.offsetLeft:0),oy=e.clientY-r.top;
  let moving;if(s){moving={x:s.x,y:s.y+i*42,ids:s.ids.splice(i)};if(!s.ids.length)program.stacks.splice(program.stacks.indexOf(s),1);}else moving={x:pt.x-ox,y:pt.y-oy,ids:[id]};
  program.stacks.push(moving);render();let el=grid.lastElementChild;el.classList.add('moving');drag={s:moving,el,ox,oy,pid:e.pointerId};overlay.setPointerCapture(e.pointerId);move(e);
 }
 function move(e){if(!drag)return;const pt=point(e);drag.s.x=pt.x-drag.ox;drag.s.y=pt.y-drag.oy;drag.el.style.left=drag.s.x+'px';drag.el.style.top=drag.s.y+'px';marker?.remove();marker=null;const target=snapCandidate(program.stacks,drag.s);if(target){marker=document.createElement('div');marker.className='mp-snap';marker.style.left=target.s.x+'px';marker.style.top=(target.s.y+target.i*42-2)+'px';grid.append(marker);}}
 function end(e){if(!drag)return;const s=drag.s,box=work.getBoundingClientRect(),inside=e.clientX>=box.left&&e.clientX<=box.right&&e.clientY>=box.top&&e.clientY<=box.bottom;const snap=inside?snapCandidate(program.stacks,s):null;
  if(snap)engine.audio.play('key');
  if(!inside||snap){program.stacks.splice(program.stacks.indexOf(s),1);if(snap){if(snap.above&&snap.s.y>=s.ids.length*42)snap.s.y-=s.ids.length*42;snap.s.ids.splice(snap.i,0,...s.ids);}}else{s.x=Math.max(0,s.x);s.y=Math.max(0,s.y);}
  if(overlay.hasPointerCapture(drag.pid))overlay.releasePointerCapture(drag.pid);drag=null;marker=null;render();
 }
 overlay.onpointermove=move;overlay.onpointerup=end;overlay.onpointercancel=end;
 shell.querySelector('[data-close]').onclick=()=>close();shell.querySelector('[data-reset]').onclick=()=>{program.stacks=[];render();status.textContent='Ordne die Befehle. Prüfe beide Fälle.';};
 shell.querySelector('[data-run]').onclick=()=>{if(!validateProgram(program)){status.textContent='Programm noch nicht ausführbar. Prüfe Verbindung, Reihenfolge und Verzweigung.';return;}onRun(program);close();};
 render();return ()=>close(false);
}
// Orange industrial robot, reconstructed from the supplied 6-axis reference.
// All dimensions in metres. J1 is the vertical base, J2/3 the parallel
// shoulder/elbow, J4/5 the perpendicular wrist hinges, J6 the tool flange.
export function buildCobot(k,bench,status){
 const {M,mesh,group,cyl,ring,slab}=k,root=group(bench,.66,.93,-.06);
 root.name='Cobot · 6 Achsen';
 const orange=new THREE.MeshPhysicalMaterial({color:0xf07a08,metalness:.27,roughness:.28,clearcoat:.75,clearcoatRoughness:.20,fog:false});
 const black=new THREE.MeshPhysicalMaterial({color:0x1c2125,metalness:.55,roughness:.25,clearcoat:.45,fog:false});
 const rubber=M(0x111417,{roughness:.74,fog:false}),silver=M(0xc6cbcc,{metalness:.87,roughness:.26,fog:false});
 const lens=M(0x122a37,{metalness:.6,roughness:.12,fog:false}),lamp=M(0x54f4cb,{emissive:0x40efad,emissiveIntensity:1.6,fog:false});
 const L1=.72,L2=.66,A=.090,B=.100,C=.095,D=B+C,H=.34,tool=A+D;
 // Smooth lathed metal casings with real radial profiles rather than bars
 // or boxes. The slim black bands are seals between the moving housings.
 function lathe(parent,profile,m,ax='y',at=V()){
  const q=mesh(parent,new THREE.LatheGeometry(profile.map(([y,r])=>new THREE.Vector2(r,y)),48),m,...at.toArray());
  if(ax==='x')q.rotation.z=-PI/2;if(ax==='z')q.rotation.x=PI/2;return q;
 }
 function screws(parent,rad,y,n=6,r=.006){
  for(let i=0;i<n;i++){const a=i*2*PI/n+PI/6;const screw=mesh(parent,new THREE.CylinderGeometry(r,r,.004,6),silver,Math.cos(a)*rad,y,Math.sin(a)*rad);screw.rotation.y=PI/6;}
 }
 // The transverse motor can be oriented without changing any joint axes.
 function motor(parent,r,w,axis='x'){
  const body=group(parent);if(axis==='x')body.rotation.z=-PI/2;else if(axis==='z')body.rotation.x=PI/2;
  const h=w/2;
  lathe(body,[[-h,0],[-h,r*.81],[-h+.008,r*.94],[-h+.020,r], [h-.020,r],[h-.008,r*.94],[h,r*.81],[h,0]],orange);
  for(const sign of [-1,1]){
   const cap=group(body,0,sign*h,0);if(sign<0)cap.rotation.x=PI;
   lathe(cap,[[0,r*.82],[.003,r*.94],[.009,r*.98],[.019,r*.96],[.027,r*.88],[.030,r*.76],[.030,0]],black);
   cyl(cap,r*.73,.003,rubber,0,.031,0);
   ring(cap,r*.89,.0027,silver,0,.004,0,'y');
   screws(cap,r*.61,.034,6,Math.max(.004,r*.063));
  }
  return body;
 }
 function armLink(parent,length,r0,r1){
  const f=length,profile=[[.025,0],[.025,r0*.67],[.038,r0*.89],[.057,r0],[.085,r0],[f*.46,(r0+r1)/2],[f-.085,r1],[f-.056,r1],[f-.038,r1*.90],[f-.025,r1*.67],[f-.025,0]];
  lathe(parent,profile,orange);
  // Recessed collars at the two ends, as in the orange/black reference.
  for(const [y,r] of [[.072,r0],[f-.071,r1]]){
   cyl(parent,r*1.008,.018,black,0,y,0);
   ring(parent,r*1.009,.0022,silver,0,y+.011,0,'y');
  }
 }
 // Joint 1: stationary bolted foot and the rotating orange tower.
 lathe(root,[[0,0],[0,.154],[.008,.160],[.026,.160],[.036,.151],[.044,.130],[.044,0]],black);
 screws(root,.137,.037,8,.009);
 cyl(root,.123,.015,silver,0,.049,0);
 cyl(root,.117,.034,black,0,.070,0);
 const yaw=group(root,0,.087,0);yaw.name='J1 · Basisdrehung';
 lathe(yaw,[[0,0],[0,.111],[.015,.119],[.032,.120],[.154,.118],[.181,.111],[.212,.090],[.212,0]],orange);
 cyl(yaw,.111,.018,black,0,.016,0);ring(yaw,.115,.0026,silver,0,.028,0,'y');
 // Rounded motor tower cover and a mechanical saddle into the second axis.
 lathe(yaw,[[.169,.094],[.173,.114],[.193,.119],[.207,.113],[.211,.098],[.211,0]],black);
 const saddle=mesh(yaw,new THREE.SphereGeometry(.109,32,20),orange,0,.215,0);saddle.scale.set(1,.70,.94);
 const shoulder=group(yaw,0,H-.087,0);shoulder.name='J2 · Schulter';
 motor(yaw,.105,.166,'x').position.y=H-.087;
 armLink(shoulder,L1,.082,.073);
 // Joint 3: the elbow, a second parallel rotary axis.
 const elbow=group(shoulder,0,L1,0);elbow.name='J3 · Ellbogen';
 motor(shoulder,.096,.159,'x').position.y=L1;
 armLink(elbow,L2,.074,.061);
 // J4, J5 and J6 form the three-dimensional wrist with two cross axes.
 const wristPitch=group(elbow,0,L2,0);wristPitch.name='J4 · Handgelenk';
 motor(elbow,.069,.115,'x').position.y=L2;
 const neck=mesh(wristPitch,new THREE.SphereGeometry(.064,24,16),orange,0,A*.47,0);neck.scale.set(.88,1.18,.88);
 const wristSide=group(wristPitch,0,A,0);wristSide.name='J5 · Seitliche Neigung';
 motor(wristPitch,.063,.100,'z').position.y=A;
 const jointNeck=mesh(wristSide,new THREE.SphereGeometry(.053,24,16),orange,0,B*.46,0);jointNeck.scale.set(.95,1.15,.95);
 cyl(wristSide,.047,.032,orange,0,B-.025,0);ring(wristSide,.047,.0024,silver,0,B-.010,0,'y');
 const flange=group(wristSide,0,B,0);flange.name='J6 · Werkzeugdrehung';
 lathe(flange,[[0,0],[0,.050],[.006,.055],[.021,.055],[.029,.049],[.033,.043],[.033,0]],black);
 cyl(flange,.040,.007,silver,0,.036,0);screws(flange,.032,.040,6,.004);
 // Mission-specific optical inspection head and small parallel gripper.
 // These are at the END of axis 6, not fused to a previous motor casing.
 cyl(flange,.027,.023,silver,0,.052,0);
 slab(flange,.083,.029,.059,black,0,.066,0,.012);
 cyl(flange,.020,.006,lens,0,.083,0);
 ring(flange,.021,.0025,silver,0,.086,0,'y');
 cyl(flange,.004,.004,lamp,-.029,.083,0);
 const jaws=[];
 for(const s of [-1,1]){
  const jaw=group(flange,s*.046,0,0);jaws.push(jaw);
  slab(jaw,.014,.019,.032,silver,0,.070,0,.004);
  slab(jaw,.010,.022,.025,rubber,0,.083,0,.004);
 }
 const jawOpen=f=>jaws.forEach((j,i)=>j.position.x=(i?1:-1)*(.022+.028*f));
 jawOpen(1);
 const tip=group(flange,0,C,0);tip.name='Werkzeugspitze (TCP)';
 const joints=[yaw,shoulder,elbow,wristPitch,wristSide,flange];
 const S=V(0,H,0),home=V(-.22,.91,.18),park=home.clone().applyAxisAngle(V(0,1,0),PI/2);
 let job=null,index=0,time=0,box=null,safetyBoxes=[],lastPose=null,lastTarget=null,holding=null,lastStatus='';
 const PANEL_W=.145,PANEL_L=.30,GRIP=.048;
 const cell=M(0x142d49,{metalness:.36,roughness:.26,fog:false}),cell2=M(0x1f4265,{metalness:.44,roughness:.31,fog:false});
 const panels=[];
 for(const [i,x] of [-.28,.30].entries()){
  const stand=group(bench,x,.93,-.54);slab(stand,.19,.105,.33,black,0,.049,0,.016);
  const panel=group(bench,x,1.045,-.54);panel.name='Neue Solarzellen '+(i+1);
  slab(panel,PANEL_W,.016,PANEL_L,silver,0,.008,0,.006);
  for(let j=0;j<6;j++)for(let k=0;k<2;k++)slab(panel,.064,.003,.044,(j+k)%3?cell:cell2,(k-.5)*.070,.018,(j-2.5)*.048,.002);
  // Central service tab, the exact point clasped by the parallel jaws.
  slab(panel,.042,.023,.025,silver,0,.032,0,.003);
  panels.push(panel);
 }
 const highLight=M(0xd0402d,{emissive:0x50140b,emissiveIntensity:.35,fog:false});
 const repairSocket=group(bench);repairSocket.visible=false;repairSocket.name='Motoranschluss · Reparatur';
 cyl(repairSocket,.024,.025,silver,0,.013,0);const socketCap=cyl(repairSocket,.017,.019,highLight,0,.035,0);slab(socketCap,.032,.008,.009,black,0,.013,0,.002);


 function pose(a,target){
  yaw.rotation.y=a[0];shoulder.rotation.x=a[1];elbow.rotation.x=a[2];
  wristPitch.rotation.x=a[3];wristSide.rotation.z=a[4];flange.rotation.y=a[5];
  lastPose=a.slice();lastTarget=target.clone();
 }
 // Test the swept links and housings against conservative clearance
 // volumes in root coordinates. A slab intersection catches even very
 // short contacts, unlike relying on a handful of sample points.
 function sphereSafe(p,r){return safetyBoxes.every(b=>b.distanceToPoint(p)>r);}
 function segmentSafe(a,b,r){return safetyBoxes.every(obstacle=>segmentBoxSafe(a,b,r,obstacle));}
 function segmentBoxSafe(a,b,r,obstacle){
  const bb=obstacle.clone().expandByScalar(r),d=b.clone().sub(a);
  let lo=0,hi=1;
  for(const key of ['x','y','z']){
   if(Math.abs(d[key])<1e-10){if(a[key]<bb.min[key]||a[key]>bb.max[key])return true;continue;}
   const t0=(bb.min[key]-a[key])/d[key],t1=(bb.max[key]-a[key])/d[key];
   lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));if(lo>hi)return true;
  }
  return false;
 }
 // Analytic IK for the actual 6R chain. J4 keeps the wrist facing down;
 // J5 tilts the sensor in its perpendicular plane. The horizontal
 // displacement caused by this tilt is included in the position solve.
 // J6 then rolls the tool around its own axis without moving the TCP.
 function solve(t,tilt=0,spin=0,contact=false){
  const shift=D*Math.sin(tilt),rad=Math.hypot(t.x,t.z);
  if(rad<Math.abs(shift)+.001)return null;
  const h=Math.sqrt(rad*rad-shift*shift);
  const a=Math.atan2(t.x,t.z)+Math.atan2(shift,h);
  const v=t.y+A+D*Math.cos(tilt)-H,reach=Math.hypot(h,v);
  if(reach>=L1+L2-.003||reach<=Math.abs(L1-L2)+.003)return null;
  const b=Math.acos(THREE.MathUtils.clamp((reach*reach-L1*L1-L2*L2)/(2*L1*L2),-1,1));
  // One continuous elbow-up branch: the arm may not flip through the rover.
  const q=Math.atan2(h,v)-Math.atan2(L2*Math.sin(b),L1+L2*Math.cos(b)),p=PI-q-b;
  const e=S.clone().add(V(Math.sin(a)*Math.sin(q)*L1,Math.cos(q)*L1,Math.cos(a)*Math.sin(q)*L1));
  const w=V(Math.sin(a)*h,H+v,Math.cos(a)*h),j5=w.clone().add(V(0,-A,0));
  const j6=j5.clone().lerp(t,B/D);
  if(!sphereSafe(S,.158)||!segmentSafe(S,e,.085)||!sphereSafe(e,.139)||!segmentSafe(e,w,.075)||!sphereSafe(w,.108)||!segmentSafe(w,j5,.069)||!sphereSafe(j5,.097)||!segmentSafe(j5,j6,.056)||!sphereSafe(j6,.060)||!segmentSafe(j6,t,contact?.018:.057))return null;
  // Do not sweep through the bench. Envelopes include joint caps.
  if(Math.min(e.y-.139,w.y-.108,j5.y-.097,j6.y-.060,t.y-(contact?.018:.057))<.025)return null;
  return [a,q,b,p,tilt,spin];
 }
 function sample(step,f){
  const u=ease(f),t=step.arc?step.from.clone().applyAxisAngle(V(0,1,0),step.arc*u):step.from.clone().lerp(step.to,u);
  const tilt=THREE.MathUtils.lerp(step.tilt0,step.tilt1,u);
  // The wrist counter-rotates J1 while carrying a panel: horizontal
  // workpiece remains aligned with its receiving pads.
  const spin=step.align?Math.atan2(t.x,t.z):THREE.MathUtils.lerp(step.spin0,step.spin1,u);
  return {t,tilt,spin};
 }
 function start(program,rover,finish){
  if(!executionSteps(program,true)||!executionSteps(program,false)||!rover||job)return false;
  root.updateWorldMatrix(true,true);rover.updateWorldMatrix(true,true);
  const inverse=root.matrixWorld.clone().invert();
  box=new THREE.Box3().setFromObject(rover).applyMatrix4(inverse);if(box.isEmpty())return false;
  const c=box.getCenter(V()),dim=box.getSize(V());
  if(dim.x>.68||dim.z>.80||dim.y>.70)return false;
  // The supplied Sojourner GLB has a horizontal solar deck at 0.343 m
  // and a single narrow antenna extending to 0.541 m; derive collision
  // volumes for that projection from the actual mesh vertices.
  const deck=box.min.y+dim.y*.635;
  const body=box.clone();body.max.y=deck+.009;safetyBoxes=[body];
  rover.traverse(o=>{
   const p=o.geometry?.attributes?.position;if(!o.isMesh||!p)return;
   const tx=inverse.clone().multiply(o.matrixWorld),b=new THREE.Box3();
   for(let i=0;i<p.count;i++){const v=V().fromBufferAttribute(p,i).applyMatrix4(tx);if(v.y>deck+.014)b.expandByPoint(v);}
   if(!b.isEmpty()){b.min.y=Math.min(b.min.y,deck+.009);safetyBoxes.push(b);}
  });
  // Four sides and the top: the scanner physically travels around the
  // model at close range, then visits the replacement-module holders.
  const high=box.max.y+.15,scan=V(c.x,high,c.z);
  const side=[
   V(box.max.x+.135,deck+.14,c.z),
   V(c.x,deck+.14,box.min.z-.135),
   V(box.min.x-.135,deck+.14,c.z),
   V(c.x,deck+.14,box.max.z+.135)
  ];
  const steps=[];let from=park.clone(),tilt0=0,spin0=0;
  function add(id,to,duration=1,tilt1=0,spin1=0,arc=0,opts={}){
   steps.push({id,from:from.clone(),to:to.clone(),duration,tilt0,tilt1,spin0,spin1,arc,...opts});from=to.clone();tilt0=tilt1;spin0=spin1;
  }
  function above(t,y=high){return V(t.x,y,t.z);}
  function visit(id,t,tilt=0,spin=0){
   add(id,above(t),.85);add(id,t,.72,tilt,spin);
   add(id,t,.50,tilt,spin+.22);add(id,above(t),.72);
  }
  add('init',park,.55);add('turn',home,1.5,0,0,-PI/2);
  add('lower',scan,1.25);
  for(let i=0;i<side.length;i++)visit('scan',side[i],i%2?.10:-.10,i%2?.3:-.3);
  // Approach and pick each module, lift it, move to the measured deck,
  // lower into contact, open jaws, and attach it to the rover itself.
  for(let i=0;i<2;i++){
   const panel=panels[i],pickup=root.worldToLocal(panel.getWorldPosition(V())).add(V(0,GRIP,0));
   const placed=V(c.x+(i?.080:-.080),deck+GRIP+.001,c.z);
   const alignment=t=>Math.atan2(t.x,t.z);
   add('panel',above(pickup),.85,0,alignment(pickup),0,{align:true});
   add('panel',pickup,.85,0,alignment(pickup),0,{align:true,contact:true});
   add('panel',pickup,.48,0,alignment(pickup),0,{align:true,contact:true,action:'grip',panel});
   add('panel',above(pickup),.95,0,alignment(pickup),0,{align:true,contact:true,carry:true});
   add('panel',above(placed),1.45,0,alignment(placed),0,{align:true,carry:true});
   add('panel',placed,1.15,0,alignment(placed),0,{align:true,contact:true,carry:true});
   add('panel',placed,.52,0,alignment(placed),0,{align:true,contact:true,action:'release',panel});
   add('panel',above(placed),.85,0,0,0,{contact:true});
  }
  // Service the accessible drive connection on the near side. A real
  // socket rotates as J6 fastens it, and changes state after tightening.
  const socket=V(box.max.x-.045,box.min.y+dim.y*.60,c.z+.16);
  const motorTarget=socket.clone().add(V(0,.063,0));
  add('motor',above(motorTarget),.85);add('motor',motorTarget,.85,0,0,0,{contact:true});
  add('motor',motorTarget,1.1,0,1.4,0,{contact:true,action:'motor'});
  add('motor',above(motorTarget),.85,0,0,0,{contact:true});
  add('scan',scan,.85);add('scan',V(c.x,box.max.y+.10,c.z),.65);add('scan',scan,.7);
  add('confirm',home,1.25);add('confirm',park,1.5,0,0,PI/2);
  // Analyse the entire path BEFORE changing the scene. Bound checks remain
  // active during every frame; larger or shifted assets fail safely.
  for(const step of steps){
   const n=Math.max(20,Math.ceil(step.duration*40));
   for(let i=0;i<=n;i++){const {t,tilt,spin}=sample(step,i/n);if(!solve(t,tilt,spin,step.contact)){console.warn('Cobot: Wegpunkt ausserhalb Sicherheitsbereich',step.id,step.to.toArray(),t.toArray());return false;}}
  }
  const first=solve(park);if(!first)return false;
  repairSocket.position.copy(bench.worldToLocal(root.localToWorld(socket.clone())));repairSocket.visible=true;rover.attach(repairSocket);
  pose(first,park);job={steps,finish,rover,repairDone:false};index=0;time=0;lastStatus='';return true;
 }
 // The initial rest pose is the same as the first planned pose; no jump
 // when the student starts the programme.
 pose(solve(park),park);
 return {root,joints,tip,get panels(){return panels;},get angles(){return lastPose.slice();},get actuatorPose(){return [...lastPose,jaws[0].position.x*20,socketCap.rotation.y];},get target(){return lastTarget.clone();},start,update(dt){
  if(!job)return;
  // Advance in small time slices, keeping the actual six-axis FK and IK
  // consistent at every displayed frame. 
  let left=Math.max(0,dt);while(job&&left>1e-9){
   const step=job.steps[index],part=Math.min(left,step.duration-time);time+=part;left-=part;
   const {t,tilt,spin}=sample(step,time/step.duration),a=solve(t,tilt,spin,step.contact);
   if(!a){job=null;status.set('COBOT · SICHERHEITSSTOPP',['ABSTAND ZUM ROVER']);return;}
   pose(a,t);
   const f=ease(time/step.duration);
   if(step.action==='grip')jawOpen(1-f);else if(step.action==='release')jawOpen(f);
   else if(step.action==='motor'){socketCap.rotation.y=f*1.4;highLight.color.setHex(0xc5442d);}
   const progress=(index+time/step.duration)/job.steps.length;
   const label=step.id+'|'+Math.round(progress*50)+'|'+job.repairDone;
   if(lastStatus!==label){lastStatus=label;status.set('COBOT · '+COMMANDS[step.id].label.toUpperCase(),['FORTSCHRITT '+Math.round(progress*100)+' %',step.id==='scan'?(job.repairDone?'KEIN SCHADEN':'SCHADEN ERKANNT'):step.action==='grip'?'GREIFER SCHLIESST':step.action==='release'?'MODUL MONTIERT':'WERKZEUG IN BEWEGUNG']);}
   if(time>=step.duration-1e-9){
    if(step.action==='grip'){tip.updateWorldMatrix(true,false);tip.attach(step.panel);holding=step.panel;}
    if(step.action==='release'){job.rover.attach(step.panel);holding=null;}
    if(step.action==='motor'){highLight.color.setHex(0x4eac73);highLight.emissive.setHex(0x216235);job.repairDone=true;}
    time=0;index++;if(index>=job.steps.length){const done=job.finish;job=null;done();}}
  }
 }};
}
