import {createSpacecraftAirlockDoor} from './spacecraft-airlock224.js';
import {LAUNCH_QUIZ} from './mars-launch-quiz.js?v=1.46';
import {shuffledOptions} from './solar-mission.js?v=1.33';
import {greenhouseAccess} from './mars-greenhouse238.js';
import {THREE} from './engine.js?v=5.25';
import {buildRoundPressureDoor} from './moon-airlock-hardware.js?v=1.68';
import {V,PI,ease} from './mars-render.js?v=1.67';
import {DOMES,DOME_CROPS,SOLAR_SITES,LAUNCH,LANDER} from './mars-layout.js?v=1.67';
export function buildGreenhouses(engine,world,k,mission,notice,wearing){
 const {mat,mesh,b,slab,cyl,ring,rod,tube,group,aabb,light}=k,plantSites=[],access=[];
 const domeGlass=mat.glass.clone();Object.assign(domeGlass,{transmission:0,transparent:true,opacity:.24,roughness:.08,clearcoat:.9,depthWrite:false,forceSinglePass:true});domeGlass.envMapIntensity=.70;domeGlass.fog=true;
 for(let di=0;di<DOMES.length;di++){
  const {x,z,r}=DOMES[di],g=group(world.root,x,world.height(x,z),z);g.name='Druckgewächshaus '+(di+1);
  cyl(g,r,.30,mat.edge,0,.15,0);cyl(g,r-.12,.07,mat.floor,0,.33,0);
  for(const [yy,rr,mm] of [[.36,.065,mat.steel],[.45,.045,mat.gasket]]){const arc=mesh(g,new THREE.TorusGeometry(r-.06,rr,12,96,2*PI-.48),mm,0,yy,0);arc.rotation.x=-PI/2;arc.rotation.z=PI/2+.24;}
  // Continuous hemispherical glass skin; the ribs follow the pressure dome,
  // not the polygons of an opaque object or a transparent box.
  const shellGeo=new THREE.SphereGeometry(r,96,48,0,2*PI,0,PI/2);
  const pa=shellGeo.attributes.position,idx=shellGeo.index.array,keep=[];
  for(let i=0;i<idx.length;i+=3){let x=0,y=0,z=0;for(let j=0;j<3;j++){x+=pa.getX(idx[i+j])/3;y+=pa.getY(idx[i+j])/3;z+=pa.getZ(idx[i+j])/3;}if(z<0&&Math.abs(x)<1.08&&y<2.30)continue;keep.push(idx[i],idx[i+1],idx[i+2]);}
  shellGeo.setIndex(keep);
  const glass=mesh(g,shellGeo,domeGlass,0,.36,0);
  glass.castShadow=false;glass.receiveShadow=false;
  for(let j=0;j<12;j++){
   const a=2*PI*j/12,points=[];for(let i=0;i<=(j===9?16:24);i++){const p=i*(PI/2)/24;points.push(V(r*Math.sin(p)*Math.cos(a),.36+r*Math.cos(p),r*Math.sin(p)*Math.sin(a)));}
   tube(g,points,.035,mat.steel);cyl(g,.065,.10,mat.edge,r*Math.cos(a),.35,r*Math.sin(a));
  }
  for(const p of [PI/8,PI/4])ring(g,r*Math.sin(p),.027,mat.edge,0,.36+r*Math.cos(p),0,'y');
  cyl(g,.22,.12,mat.edge,0,r+.36,0);cyl(g,.10,.30,mat.steel,0,r+.51,0);
  // Raised pressurised crop beds, water and nutrient lines, not exposed plants.
  const beds=[-r*.67,-r*.30,r*.30,r*.67];
  for(let j=0;j<beds.length;j++){
   const xx=beds[j],d=2*Math.sqrt((r-.54)**2-xx*xx)-.55,w=r*.22;
   slab(g,w,.40,d,mat.edge,xx,.57,0,.06);aabb(x+xx,world.height(x,z)+.65,z,w,.58,d);slab(g,w-.15,.04,d-.14,mat.deepSoil,xx,.80,0,.035);for(const s of [-1,1])b(g,.035,.034,d-.22,mat.steel,xx+s*(w/2-.10),.83,0);
   tube(g,[V(xx,.85,-d/2+.1),V(xx,.85,0),V(xx,.85,d/2-.1)],.016,mat.teal);
   const crop=DOME_CROPS[di][j],height=crop==='corn'?1.72:crop==='tomato'?1.04:.46;
   // Maize and tomatoes form staggered, recognisable single rows; potatoes
   // use two offset rows of individual variants from the four-plant GLB.
   const step=crop==='corn'?.74:crop==='tomato'?.80:.80,rows=crop==='potato'?[-1,1]:[0];
   for(const sx of rows)for(let zz=-d/2+.48+(sx===1?step*.45:0);zz<d/2-.38;zz+=step){
    plantSites.push({model:crop,position:V(x+xx+sx*w*.22,world.height(x,z)+.83,z+zz),size:height*(.94+.09*Math.sin(j*7+zz*3)),fit:'height',yaw:((j+zz)*1.11)%PI});
   }
   if(crop==='tomato'){
    // Thin plant stakes and support wires, without blocking the dome view.
    for(let zz=-d/2+.50;zz<d/2-.22;zz+=1.58)rod(g,V(xx+.24,.82,zz),V(xx+.24,1.99,zz),.012,mat.edge);
    rod(g,V(xx+.24,1.84,-d/2+.36),V(xx+.24,1.84,d/2-.36),.009,mat.edge);
   }
  }
  access.push(greenhouseAccess(engine,world,k,g,r,di,mission,notice,wearing));
  for(const xx of [-r*.3,r*.3]){b(g,.07,.045,r*1.2,mat.grow,xx,2.72,0);for(const zz of [-r*.36,r*.36])rod(g,V(xx,2.72,zz),V(xx,.38+Math.sqrt(r*r-xx*xx-zz*zz),zz),.012);}
  light(g,0,2.8,0,17,0xffecde,9);
 }
 return {plantSites,access,update:dt=>access.forEach(a=>a.update(dt)),floorAt:(x,z,h)=>access.reduce((v,a)=>a.floorAt(x,z,v),h),blocked:(x,z,y)=>access.some(a=>a.blocked(x,z,y)),zone:(x,z)=>access.map(a=>a.zone(x,z)).find(Boolean),task:(x,z)=>access.map(a=>a.task(x,z)).find(Boolean)};
}
// Solar modules: individual glass-covered cells, real frames, two-axis
// tracking. Service enclosure is stationary and never enters swept volume.
function cellTexture(){
 const cv=document.createElement('canvas');cv.width=1024;cv.height=640;const c=cv.getContext('2d'),g=c.createLinearGradient(0,0,1024,640);g.addColorStop(0,'#233a56');g.addColorStop(.48,'#102435');g.addColorStop(.85,'#243b57');g.addColorStop(1,'#111c2e');
 c.fillStyle='#bbc0b9';c.fillRect(0,0,1024,640);const w=1024/12,h=640/7;
 for(let row=0;row<7;row++)for(let col=0;col<12;col++){const x=col*w,y=row*h;c.fillStyle=g;c.fillRect(x+2,y+2,w-4,h-4);c.strokeStyle='#8394a5';c.lineWidth=.9;for(let j=1;j<15;j++){c.beginPath();c.moveTo(x+4,y+j*h/15);c.lineTo(x+w-4,y+j*h/15);c.stroke();}c.strokeStyle='#c2c5c4';c.lineWidth=2;for(let j=1;j<4;j++){c.beginPath();c.moveTo(x+j*w/4,y+2);c.lineTo(x+j*w/4,y+h-2);c.stroke();}}
 const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;return t;
}
export function buildMarsSolar(engine,world,k,mission,notice,wearing,canService=()=>true){
 const {mat,M,mesh,b,slab,cyl,ring,rod,tube,group,collider,bolt}=k;
 const cells=new THREE.MeshPhysicalMaterial({map:cellTexture(),metalness:.38,roughness:.22,clearcoat:1,clearcoatRoughness:.12,side:THREE.DoubleSide});
 const units=[];let powered=false;
 for(let i=0;i<SOLAR_SITES.length;i++){
  const site=SOLAR_SITES[i],g=group(world.root,site.x,world.height(site.x,site.z),site.z);g.name='Solarfeld '+(i+1);
  const foot=cyl(g,1.03,.25,mat.edge,0,.125,0);collider(foot);for(let j=0;j<12;j++){const a=j*PI/6;bolt(g,.90*Math.cos(a),.257,.90*Math.sin(a),'y',.036);}
  const turn=group(g,0,.25,0,site.yaw);cyl(turn,.83,.16,mat.steel,0,.08,0);cyl(turn,.145,1.89,mat.edge,0,1.105,0);ring(turn,.151,.035,mat.dark,0,.29,0,'y');
  // Axle and fixed mast stay BEHIND the entire panel plane, at every tilt.
  const hinge=group(turn,0,2.10,0);hinge.rotation.x=.95;const frame=group(hinge,0,.34,0);
  cyl(turn,.10,.24,mat.steel,0,2.10,0,'x');
  cyl(hinge,.075,.76,mat.steel,0,0,0,'x');
  for(const x of [-.28,.28])rod(hinge,V(x,0,0),V(x,.23,0),.051,mat.steel);
  // 4 x 2 photovoltaic modules, thin aluminium and silver busbars.
  const dust=M(0xaf8969,{transparent:true,opacity:.44,depthWrite:false,roughness:1,side:THREE.DoubleSide});
  for(let col=0;col<4;col++)for(let row=0;row<2;row++){
   const xx=(col-1.5)*1.32,zz=(row-.5)*1.08;
   b(frame,1.30,.055,1.06,mat.steel,xx,0,zz);
   const p=mesh(frame,new THREE.PlaneGeometry(1.23,.99),cells,xx,.032,zz);p.rotation.x=-PI/2;
   const q=mesh(frame,new THREE.PlaneGeometry(1.23,.99),dust,xx,.036,zz);q.rotation.x=-PI/2;q.castShadow=false;q.receiveShadow=false;q.raycast=()=>{};
  }
  rod(frame,V(-2.64,-.096,0),V(2.64,-.096,0),.050,mat.edge);
  // No vertical strut crosses the rotating array's swept volume.
  // Static service cabinet safely outside the 2.85 m swept array radius.
  const service=group(g,0,0,-3.52);
  // Hollow stationary enclosure; the connector and the cable bend remain
  // within its front plane, even during connection and door closure.
  collider(b(service,.94,.10,.72,mat.edge,0,.12,0));
  b(service,.94,.80,.07,mat.edge,0,.56,.325);
  for(const x of [-.435,.435])b(service,.07,.80,.65,mat.edge,x,.56,0);
  b(service,.94,.09,.72,mat.edge,0,.96,0);b(service,1.01,.055,.78,mat.white,0,1.025,0);
  k.aabb(site.x,g.position.y+.53,site.z-3.52,.96,1.0,.76);
  // Cable enters from beneath, no wire passes through the swinging door.
  const outerCable=[V(0,.16,-3.52),V(.24,.055,-3.32),V(.38,.055,-2.0),V(.35,.055,-1.05),V(.21,.18,0)];
  for(const q of outerCable)q.y+=world.height(site.x+q.x,site.z+q.z)-g.position.y;
  tube(g,outerCable,.032,mat.gasket);
  const lid=group(service,-.48,.56,-.38);b(lid,.96,.76,.055,mat.shell,.48,0,0);rod(lid,V(.78,-.10,-.06),V(.78,.12,-.06),.023,mat.steel);
  const socket=cyl(service,.075,.10,mat.dark,-.14,.61,.20,'z');
  const plug=group(service,-.14,.41,-.105);cyl(plug,.052,.15,mat.steel,0,0,0,'z');ring(plug,.054,.014,mat.gasket,0,0,-.04);
  const gland=V(.23,.22,.12);cyl(service,.046,.09,mat.dark,gland.x,gland.y,gland.z,'y');
  // Its very last vertex is always attached to the plug's moving cable tail.
  function cableCurve(){const tail=plug.position.clone().add(V(0,0,-.075));return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([gland.clone(),V(.23,.28,-.04),V(.07,.32,-.20),tail.clone().add(V(.05,-.055,-.025)),tail]),30,.023,10,false);}
  const cable=mesh(service,cableCurve(),mat.gasket);cable.raycast=()=>{};
  const led=M(0xb83e25,{emissive:0x7e160a,emissiveIntensity:1.2});cyl(service,.032,.024,led,.30,.963,-.37,'z');
  const u={site,g,turn,hinge,frame,service,lid,plug,cable,cableCurve,led,dust,opened:false,clean:false,connected:false,cleanTime:-1,connectTime:-1,angleTime:-1,lidAngle:0,yawMoving:false,tiltMoving:false};units.push(u);
  function allowed(){if(!wearing()){notice('Solarfeld','Alle Aussenarbeiten erfolgen im Raumanzug.');return false;}if(!canService()){notice('Solarfeld','Erst nach dem Sandsturm können die Aussenanlagen gewartet werden.');return false;}return true;}
  function open(){if(!allowed()||u.connected)return;u.opened=true;notice('Solarfeld','Das Servicegehäuse ist offen. Die Verbindung ist lose. Klicke den Stecker im Gehäuse an.');}
  function connect(){if(!allowed())return;if(!u.opened){open();return;}if(u.lidAngle<1.05)return;if(u.connectTime>=0||u.connected)return;u.connectTime=0;notice('Solarfeld','Steckverbindung wird gesichert.');}
  function clean(){if(!allowed())return;if(u.cleanTime>=0||u.clean)return;u.cleanTime=0;notice('Solarfeld','Feinen Staub von den Solarzellen entfernen.');}
  engine.register(lid,{interactive:true,solid:false,hoverHint:'',onClick:open});
  engine.register(plug,{interactive:true,solid:false,hoverHint:'',onClick:connect});
  engine.register(socket,{interactive:true,solid:false,hoverHint:'',onClick:connect});
  engine.register(frame,{interactive:true,solid:false,hoverHint:'',onClick:clean});
  // Camera can reach the lower edge before and after tracking; no floating switches.
  u.task=()=>!u.clean?'Klicke auf die Solarzellen, um sie vom Staub zu befreien.':!u.opened?'Öffne das Servicegehäuse des Solarpanels.':!u.connected?'Klicke auf den losen Stecker im Servicegehäuse.':'Warte, bis sich das Panel zur Sonne ausgerichtet hat.';
 }
 function update(dt){
  for(let i=0;i<units.length;i++){
   const u=units[i],oldYaw=u.turn.rotation.y,oldTilt=u.hinge.rotation.x,target=u.opened&&!u.connected?1.40:0;u.lidAngle=THREE.MathUtils.lerp(u.lidAngle,target,1-Math.exp(-dt*4.3));u.lid.rotation.y=u.lidAngle;
   if(u.cleanTime>=0&&!u.clean){u.cleanTime+=dt;u.dust.opacity=.44*(1-ease(u.cleanTime/1.6));if(u.cleanTime>=1.6){u.clean=true;u.dust.opacity=0;}}
   if(u.connectTime>=0&&!u.connected){u.connectTime+=dt;const t=ease(u.connectTime/1.1);u.plug.position.set(-.14,.41+.20*t,-.105+.180*t);u.cable.geometry.dispose();u.cable.geometry=u.cableCurve();if(u.connectTime>=1.1)u.connected=true;}
   if(u.clean&&u.connected&&u.angleTime<0){u.angleTime=0;u.startYaw=u.turn.rotation.y;const s=world.sunDirection;u.endYaw=Math.atan2(s.x,s.z);u.endYaw=u.startYaw+Math.atan2(Math.sin(u.endYaw-u.startYaw),Math.cos(u.endYaw-u.startYaw));u.endTilt=Math.atan2(Math.hypot(s.x,s.z),s.y);}
   if(u.angleTime>=0&&!mission.solar[i]){
    u.angleTime+=dt;u.turn.rotation.y=THREE.MathUtils.lerp(u.startYaw,u.endYaw,ease(u.angleTime/2.3));
    u.hinge.rotation.x=THREE.MathUtils.lerp(.95,u.endTilt,ease((u.angleTime-2.3)/2.6));
    if(u.angleTime>=4.9){u.led.color.setHex(0x39b774);u.led.emissive.setHex(0x239b59);mission.repair(i);notice('Solarfeld','Stromproduktion wiederhergestellt ('+mission.solar.filter(Boolean).length+'/3).');}
   }
   u.yawMoving=Math.abs(u.turn.rotation.y-oldYaw)>1e-7;u.tiltMoving=Math.abs(u.hinge.rotation.x-oldTilt)>1e-7;
  }
  if(!powered&&mission.solar.every(Boolean)){powered=true;notice('Marsbasis','Die Solarstationen liefern wieder Energie.');}
 }
 return {units,update,motorStates:()=>units.flatMap((u,i)=>[{id:"solar-yaw-"+i,type:"solar",moving:u.yawMoving,position:V(u.site.x,u.g.position.y+1,u.site.z)},{id:"solar-tilt-"+i,type:"solar",moving:u.tiltMoving,position:V(u.site.x,u.g.position.y+2.1,u.site.z)}])};
}
// Fictional launch infrastructure: an equipped ascent tower, ground-level
// pressurised transfer capsule, fuel/umbilical hardware and landing area.
export function buildMarsLaunch(engine,world,k,notice,wearing,ready,solarReady=ready){
 const {mat,M,mesh,b,slab,cyl,ring,rod,tube,group,collider,aabb,bolt,light}=k;
 const g=group(world.root,LAUNCH.x,world.height(LAUNCH.x,LAUNCH.z),LAUNCH.z);g.name='Mars · Startrampe';
 const concrete=world.terrain.material.clone();concrete.vertexColors=false;
 cyl(g,LAUNCH.r,.24,concrete,0,.12,0);cyl(g,6.1,.75,mat.dark,0,.54,0);cyl(g,5.8,.12,mat.edge,0,.98,0);
 // Engine exhaust channels, steel gantry and open lattice tower.
 for(const side of [-1,1]){b(g,2.2,.68,8,mat.gasket,side*4.0,.40,0);b(g,2.4,.14,8,mat.edge,side*4.0,.82,0);}
 // A single integrated steel launch tower around the lift, not a second tower.
 const lamps=[];aabb(LAUNCH.x,.6,LAUNCH.z,12.0,1.2,12.0);
 // Horizontal tanks plus trunk line to pad.
 for(const x of [8.1,10.0]){const tank=cyl(g,.75,3.1,mat.shell,x,.94,-3.8,'z');for(const z of [-5.35,-2.25]){const sphere=mesh(g,new THREE.SphereGeometry(.75,24,16),mat.shell,x,.94,z);sphere.scale.z=.45;}for(const z of [-4.6,-3.1])b(g,1.42,.24,.18,mat.dark,x,.24,z);collider(tank);}
 tube(g,[V(9,.30,-1.8),V(7,.26,-1.0),V(6.9,.4,1.1),V(5.6,.50,1.1)],.065,mat.steel);
 // Open, unpressurised launch service hall. The suit remains mandatory.
 const cabin=group(g,0,0,13.0),h=3.2,W=5.8,D=5.5,top=65;
 b(cabin,W,.20,D,mat.edge,0,.14,0);
 for(const s of [-1,1]){b(cabin,.18,h,D,mat.shell,s*(W/2-.09),h/2,0);collider(cabin.children.at(-1));}
 b(cabin,W,h,.18,mat.shell,0,h/2,-D/2+.09);collider(cabin.children.at(-1));
 // Open portal, roof with aperture over lift, structural corners.
 for(const s of [-1,1]){b(cabin,1.7,h,.18,mat.shell,s*2.05,h/2,D/2-.09);collider(cabin.children.at(-1));b(cabin,1.65,.16,D,mat.shell,s*2.08,h,0);}
 b(cabin,2.5,.16,1.3,mat.shell,0,h,-2.05);b(cabin,2.5,.16,1.1,mat.shell,0,h,2.15);
 // Welded steel lattice around the lift shaft. Clear openings at ground
 // and boarding levels; cross-braces are on the outside, never in the car.
 const steelRed=k.exterior.material(M(0x9a3832,{metalness:.18,roughness:.61}),'paint'),paint=k.exterior.material(M(0xb94b42,{metalness:.12,roughness:.60}),'paint'),tw=4.7,td=4.5,th=top+3.0;
 for(const x of [-tw/2,tw/2])for(const z of [-td/2,td/2]){
  b(cabin,.28,th,.28,steelRed,x,th/2,z);b(cabin,.64,.18,.64,mat.edge,x,.18,z);
  for(const dx of [-.22,.22])for(const dz of [-.22,.22])bolt(cabin,x+dx,.29,z+dz,'y',.052);
 }
 for(let y=3.4;y<th;y+=3.4){
  for(const side of [-1,1]){
   b(cabin,tw+.28,.22,.20,paint,0,y,side*td/2);b(cabin,.20,.22,td+.28,paint,side*tw/2,y,0);
   if(y+3.4<=th){for(const face of [-1,1])rod(cabin,V(side*tw/2,y,face*td/2),V(side*tw/2,y+3.4,-face*td/2),.06,steelRed);
    if(y<top-3.4)for(const face of [-1,1])rod(cabin,V(face*tw/2,y,side*td/2),V(-face*tw/2,y+3.4,side*td/2),.055,steelRed);}
   b(cabin,.44,.30,.44,mat.edge,side*tw/2,y,td/2);
  }
  if(Math.round(y/3.4)%3===0){
   const m=M(0x7e776a,{emissive:0x000000,emissiveIntensity:0});
   b(cabin,.25,.19,.19,mat.dark,tw/2,y-.18,-td/2);
   b(cabin,.20,.12,.075,m,tw/2,y-.18,-td/2-.11);lamps.push({m,l:light(cabin,tw/2,y-.15,-td/2-.25,0,0xffc28c,12)});
  }
 }
 for(const x of [-2.3,2.3]){rod(cabin,V(x,0,2.1),V(x,3.4,2.1),.13,steelRed);}
 // Service bridge cantilever and truss connect directly to the lift structure.
 for(const x of [-1.08,1.08]){
  rod(cabin,V(x,top-.38,-2.0),V(x,top-.38,-10.16),.095,steelRed);
  rod(cabin,V(x,top-2.4,-2.0),V(x,top-.38,-10.16),.075,paint);
 }
 const lx=0,lz=-.15,L=2.18,lift=group(cabin,lx,.24,lz);
 slab(lift,L,.16,L,mat.edge,0,-.08,0,.04);
 // Unpressurised windowed lift cage, in which the astronaut remains suited.
 const glass=mat.glass.clone();glass.transmission=.72;glass.opacity=.64;glass.transparent=true;glass.depthWrite=false;
 for(const side of [-1,1]){
  const x=side*(L/2-.035);
  b(lift,.07,.36,L,mat.shell,x,.18,0);b(lift,.07,.26,L,mat.shell,x,2.20,0);
  for(const zz of [-L/2+.035,L/2-.035])rod(lift,V(x,0,zz),V(x,2.31,zz),.048,mat.steel);
  b(lift,.035,1.69,L-.16,glass,x,1.22,0);
  rod(lift,V(x,.95,-L/2+.035),V(x,.95,L/2-.035),.026,mat.steel);
 }
 b(lift,L,.10,L,mat.shell,0,2.35,0);
 function liftGate(z){const root=group(lift,0,0,z);for(const yy of [.42,1.15,2.12])rod(root,V(-L/2+.05,yy,0),V(L/2-.05,yy,0),.033,mat.steel);for(const x of [-.96,.96])rod(root,V(x,0,0),V(x,2.18,0),.031,mat.steel);return root;}
 const rear=liftGate(-L/2),barrier=liftGate(L/2);barrier.visible=false;
 for(const side of [-1,1])for(const zz of [-1.22,1.22]){rod(cabin,V(side*1.23,.16,lz+zz),V(side*1.23,top+1.6,lz+zz),.063,mat.steel);for(let yy=3;yy<top;yy+=3.0)rod(cabin,V(side*1.23,yy,lz+zz),V(side*1.23,yy+.1,lz),.035,mat.edge);}
 // Elevated boarding bridge reaches the upper payload section; the door
 // is simulated at the end of the service gantry, not cut into the source GLB.
 const endZ=-10.16,doorZ=-9.26,bridge=group(cabin,0,top,0),startZ=lz-L/2+.08;
 b(bridge,2.18,.13,startZ-endZ,mat.edge,0,-.065,(startZ+endZ)/2);
 for(const side of [-1,1]){
  rod(bridge,V(side*1.09,.99,endZ),V(side*1.09,.99,startZ),.04,mat.steel);
  for(let zz=endZ;zz<=startZ;zz+=.64)rod(bridge,V(side*1.09,0,zz),V(side*1.09,.99,zz),.03,mat.steel);
 }
 const terminal=group(cabin,-2.10,.24,1.15);slab(terminal,.77,.92,.49,mat.shell,0,.46,0,.05);const qscreen=k.screen(terminal,.78,.46,.24,1.20,0,'STARTKONTROLLE',['AUFZUG']);qscreen.root.rotation.y=PI/2;collider(terminal);
 let reviewed=false,moving=false,arrived=false,height=.24,atTop=false,exitRequested=false,doorOpen=0;
 const controls=group(lift,.77,1.25,.05);slab(controls,.20,.40,.12,mat.dark,0,0,0,.025);
 const liftLamp=M(0x98622c,{emissive:0xaa5c1e,emissiveIntensity:1.1});cyl(controls,.07,.065,liftLamp,0,.06,.085,'z');cyl(controls,.043,.065,mat.steel,0,-.10,.085,'z');controls.rotation.y=-PI/2;
 const liftDisplay=k.screen(lift,.68,.27,0,1.94,-1.04,'AUFZUG',['EBENE 0']);
 const entry=group(bridge,0,0,doorZ);
 const art=createSpacecraftAirlockDoor(6,7,{width:1.86,height:2.20,frameWidth:.14,headerWidth:2.12,headerHeight:.32,headerY:2.57});
 entry.add(art.frame);
 const hatch=group(entry,-.93,0,0);art.leaves[0].position.x=.93;hatch.add(art.leaves[0]);
 const exit=group(entry,.72,1.34,.34);slab(exit,.28,.40,.085,mat.dark,0,0,0,.035);const exitLamp=M(0x97794c,{emissive:0x885822,emissiveIntensity:1});cyl(exit,.076,.065,exitLamp,0,0,.065,'z');
 function local(x,z){return {x:x-LAUNCH.x,z:z-LAUNCH.z-13.0};}
 function onLift(x,z){const p=local(x,z);return Math.abs(p.x)<L/2-.12&&Math.abs(p.z-lz)<L/2-.12;}
 function available(){return ready()||engine.state==='escaping';}
 engine.register(controls,{interactive:true,solid:false,allowAfterComplete:true,hoverHint:'Aufzug',onClick(){
  const p=engine.camera.position;if(!wearing()&&engine.state!=='escaping')return;
  if(!available()){notice('Aufzug','Schliesse zuerst die Feldmissionen und die Auswertung ab.');return;}
  if(!onLift(p.x,p.z)){notice('Aufzug','Betritt die Kabine.');return;}if(moving)return;
  moving=true;atTop=height<1;barrier.visible=true;rear.visible=true;
 }});
 engine.register(exit,{interactive:true,solid:false,allowAfterComplete:true,hoverHint:'Einstieg · Startquiz',onClick(){
  if(!arrived||height<top-.1)return;
  if(reviewed||engine.state==='escaping'){reviewed=true;return;}
  engine.requestQuiz({title:'Mars · Startkontrolle',items:shuffledOptions(LAUNCH_QUIZ),source:exit,check:answers=>{reviewed=answers.length===LAUNCH_QUIZ.length&&LAUNCH_QUIZ.every((q,i)=>answers[i]===q.correct);return reviewed?{ok:true,message:'Einstieg freigegeben. Schau dich noch um. Gehe durch die Tür, wenn du bereit bist.'}:{ok:false,message:'Überprüfe deine Antworten.'};}});
 }});
 const baseY=g.position.y;let liftMotorMoving=false,hatchMotorMoving=false;
 return {motorStates:()=>[{id:"launch-lift",type:"lift",moving:liftMotorMoving,position:V(LAUNCH.x,baseY+height,LAUNCH.z+13)},{id:"launch-hatch",type:"door",moving:hatchMotorMoving,position:V(LAUNCH.x,baseY+top,LAUNCH.z+13)}],rocketPosition:V(LAUNCH.x,baseY+1.04,LAUNCH.z),
  floorAt(x,z,h){const p=local(x,z);if(onLift(x,z))return Math.max(h,baseY+height);if((height>=top-.01||engine.camera.position.y>=baseY+top)&&Math.abs(p.x)<1.05&&p.z>endZ&&p.z<lz-.8)return Math.max(h,baseY+top);if(Math.abs(p.x)<W/2&&Math.abs(p.z)<D/2)return Math.max(h,baseY+.24);return h;},
  blocked(x,z,feet){const p=local(x,z);if(Math.abs(p.x)<1.25&&Math.abs(p.z-lz)<1.28&&height>1&&feet<baseY+height-.36)return true;
   const was=onLift(engine.camera.position.x,engine.camera.position.z);if(moving&&was&&!onLift(x,z))return true;
   if(feet>baseY+h&&Math.abs(p.x)>L/2-.17&&Math.abs(p.x)<L/2+.35&&Math.abs(p.z-lz)<1.3)return true;
   if(feet>baseY+h&&p.z<endZ+.18&&p.z>endZ-.25&&Math.abs(p.x)<1.35)return true;
   if(feet>baseY+h&&p.z<lz-.8&&p.z>endZ-.2&&Math.abs(p.x)>.87&&Math.abs(p.x)<1.45)return true;
   if(feet>baseY+h&&p.z>lz+L/2-.17&&p.z<lz+L/2+.35&&Math.abs(p.x)<1.35)return true;
   if(feet<baseY+h&&p.z<lz-L/2+.1&&p.z>lz-L/2-.35&&Math.abs(p.x)<1.35)return true;
   if(feet>baseY+top-.45&&Math.abs(p.z-doorZ)<.25&&Math.abs(p.x)<1.1&&doorOpen<.95)return true;
   return false;},
  update(dt){const oldHeight=height,oldDoor=doorOpen;const unlocked=available();qscreen.set('STARTKONTROLLE',[unlocked?'AUFZUG FREI':'MISSION AUSSTEHEND','MARSDRUCK · ANZUG']);liftLamp.emissive.setHex(unlocked?0x44c68b:0xaa5c1e);
   for(const {m,l} of lamps){const powered=solarReady();m.emissive.setHex(powered?0xffae68:0x000000);m.emissiveIntensity=powered?2.0:0;l.intensity=powered?30:0;}
   if(moving){const p=engine.camera.position,old=height,target=atTop?top:.24;height+=Math.sign(target-height)*Math.min(Math.abs(target-height),dt*5.2);lift.position.y=height;if(onLift(p.x,p.z))p.y+=height-old;
    if(height===target){moving=false;barrier.visible=atTop;arrived=atTop;rear.visible=!arrived;}}
   const p=engine.camera.position,loc=local(p.x,p.z);
   if(reviewed){doorOpen=Math.min(1,doorOpen+dt*1.2);hatch.rotation.y=doorOpen*PI/2;exitLamp.emissive.setHex(0x28ad75);}
   art.setState(reviewed,Math.min(1,doorOpen*7));
   if(reviewed&&doorOpen>.95&&p.y>baseY+top&&loc.z<doorZ-.35&&loc.z>endZ&&Math.abs(loc.x)<.87){if(engine.state==='playing')engine.completeLevel();exitRequested=true;}
   liftMotorMoving=Math.abs(height-oldHeight)>1e-6;hatchMotorMoving=Math.abs(doorOpen-oldDoor)>1e-6;
   liftDisplay.set('AUFZUG',[Math.round(height)+' m',moving?'FAHRT':arrived?'EINSTIEGSEBENE':'EBENE 0']);
   if(exitRequested&&engine.state==='escaping'&&engine.doorOpen)engine.beginExit();
  },get open(){return reviewed||engine.state==='escaping';},task(x,z){const p=local(x,z);if(Math.abs(p.x)>3.3||p.z<endZ-.5||p.z>4.3)return null;return moving?'Der Aufzug fährt.':arrived?(reviewed?'Sieh dich um. Gehe durch die Einstiegstür, wenn du bereit bist.':'Gehe über den Steg zur Einstiegstür und löse das Quiz.'):available()?'Betritt den Aufzug und drücke den Taster.':'Schliesse die Feldmissionen und die Auswertung ab.';}
 };
}
