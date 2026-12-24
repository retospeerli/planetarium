import {THREE} from './engine.js?v=5.25';
import {buildRoundPressureDoor} from './moon-airlock-hardware.js?v=1.39';
import {V,PI,ease} from './mars-render.js?v=1.42';
import {DOMES,DOME_CROPS,SOLAR_SITES,LAUNCH,LANDER} from './mars-layout.js?v=1.43';
export function buildGreenhouses(engine,world,k){
 const {mat,mesh,b,slab,cyl,ring,rod,tube,group,aabb,light}=k,plantSites=[];
 const domeGlass=mat.glass.clone();domeGlass.roughness=.028;domeGlass.transmission=.99;domeGlass.thickness=.035;domeGlass.envMapIntensity=.70;domeGlass.fog=true;
 for(let di=0;di<DOMES.length;di++){
  const {x,z,r}=DOMES[di],g=group(world.root,x,world.height(x,z),z);g.name='Druckgewächshaus '+(di+1);
  cyl(g,r,.30,mat.edge,0,.15,0);cyl(g,r-.12,.07,mat.floor,0,.33,0);
  ring(g,r-.06,.065,mat.steel,0,.36,0,'y');ring(g,r-.06,.045,mat.gasket,0,.45,0,'y');
  // Continuous hemispherical glass skin; the ribs follow the pressure dome,
  // not the polygons of an opaque object or a transparent box.
  const glass=mesh(g,new THREE.SphereGeometry(r,72,38,0,2*PI,0,PI/2),domeGlass,0,.36,0);
  glass.castShadow=false;glass.receiveShadow=false;
  for(let j=0;j<12;j++){
   const a=2*PI*j/12,points=[];for(let i=0;i<=24;i++){const p=i*(PI/2)/24;points.push(V(r*Math.sin(p)*Math.cos(a),.36+r*Math.cos(p),r*Math.sin(p)*Math.sin(a)));}
   tube(g,points,.035,mat.steel);cyl(g,.065,.10,mat.edge,r*Math.cos(a),.35,r*Math.sin(a));
  }
  for(const p of [PI/8,PI/4,PI*3/8])ring(g,r*Math.sin(p),.027,mat.edge,0,.36+r*Math.cos(p),0,'y');
  cyl(g,.22,.12,mat.edge,0,r+.36,0);cyl(g,.10,.30,mat.steel,0,r+.51,0);
  // Raised pressurised crop beds, water and nutrient lines, not exposed plants.
  const beds=[-r*.52,-r*.18,r*.18,r*.52];
  for(let j=0;j<beds.length;j++){
   const xx=beds[j],d=2*Math.sqrt((r-.54)**2-xx*xx)-.55,w=r*.27;
   slab(g,w,.40,d,mat.edge,xx,.57,0,.06);slab(g,w-.15,.04,d-.14,mat.deepSoil,xx,.80,0,.035);for(const s of [-1,1])b(g,.035,.034,d-.22,mat.steel,xx+s*(w/2-.10),.83,0);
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
  // Airlock vestibule is exterior greenhouse hardware; greenhouse interior
  // is sealed, view through glass only, not accidentally walk into vessels.
  const entry=group(g,0,.35,-r+.27);b(entry,1.65,2.20,1.10,mat.shell,0,1.10,0);
  cyl(entry,.74,.14,mat.steel,0,1.08,-.60,'z');ring(entry,.68,.033,mat.gasket,0,1.08,-.70);cyl(entry,.43,.06,mat.glass,0,1.15,-.695,'z');
  ring(entry,.16,.021,mat.steel,-.39,.92,-.75);cyl(entry,.15,.68,mat.steel,.97,.45,.06);
  tube(g,[V(r-.28,.35,0),V(r+.4,.30,0),V(r+.65,.47,.3),V(r+.65,.50,1.4)],.062,mat.dark);
  for(let j=0;j<2;j++){const xx=r+.75+j*.42;cyl(g,.22,1.32,mat.steel,xx,.66,1.48);ring(g,.20,.027,mat.dark,xx,1.28,1.48,'y');}
  // Conservatively block the sealed circular dome, but not the square corners.
  // The walking physics uses AABBs: narrow slices approximate the circle.
  for(let j=-7;j<=7;j++){const zz=j*r/7,h=r/7+0.08,ww=Math.sqrt(Math.max(0,r*r-Math.max(0,Math.abs(zz)-h/2)**2))*2; if(ww>0)aabb(x,1.75+world.height(x,z),z+zz,ww,3.5,h);}
  aabb(x,1.4+world.height(x,z),z-r-.10,1.8,2.6,1.2);
  for(const xx of [-r*.3,r*.3]){b(g,.07,.045,r*1.2,mat.grow,xx,2.72,0);for(const zz of [-r*.36,r*.36])rod(g,V(xx,2.72,zz),V(xx,.38+Math.sqrt(r*r-xx*xx-zz*zz),zz),.012);}
  light(g,0,2.8,0,17,0xffecde,9);
 }
 return plantSites;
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
  const u={site,g,turn,hinge,frame,service,lid,plug,cable,cableCurve,led,dust,opened:false,clean:false,connected:false,cleanTime:-1,connectTime:-1,angleTime:-1,lidAngle:0};units.push(u);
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
   const u=units[i],target=u.opened&&!u.connected?1.40:0;u.lidAngle=THREE.MathUtils.lerp(u.lidAngle,target,1-Math.exp(-dt*4.3));u.lid.rotation.y=u.lidAngle;
   if(u.cleanTime>=0&&!u.clean){u.cleanTime+=dt;u.dust.opacity=.44*(1-ease(u.cleanTime/1.6));if(u.cleanTime>=1.6){u.clean=true;u.dust.opacity=0;}}
   if(u.connectTime>=0&&!u.connected){u.connectTime+=dt;const t=ease(u.connectTime/1.1);u.plug.position.set(-.14,.41+.20*t,-.105+.180*t);u.cable.geometry.dispose();u.cable.geometry=u.cableCurve();if(u.connectTime>=1.1)u.connected=true;}
   if(u.clean&&u.connected&&u.angleTime<0){u.angleTime=0;u.startYaw=u.turn.rotation.y;const s=world.sunDirection;u.endYaw=Math.atan2(s.x,s.z);u.endYaw=u.startYaw+Math.atan2(Math.sin(u.endYaw-u.startYaw),Math.cos(u.endYaw-u.startYaw));u.endTilt=Math.atan2(Math.hypot(s.x,s.z),s.y);}
   if(u.angleTime>=0&&!mission.solar[i]){
    u.angleTime+=dt;u.turn.rotation.y=THREE.MathUtils.lerp(u.startYaw,u.endYaw,ease(u.angleTime/2.3));
    u.hinge.rotation.x=THREE.MathUtils.lerp(.95,u.endTilt,ease((u.angleTime-2.3)/2.6));
    if(u.angleTime>=4.9){u.led.color.setHex(0x39b774);u.led.emissive.setHex(0x239b59);mission.repair(i);notice('Solarfeld','Stromproduktion wiederhergestellt ('+mission.solar.filter(Boolean).length+'/3).');}
   }
  }
  if(!powered&&mission.solar.every(Boolean)){powered=true;notice('Marsbasis','Die Solarstationen liefern wieder Energie.');}
 }
 return {units,update};
}
// Fictional launch infrastructure: an equipped ascent tower, ground-level
// pressurised transfer capsule, fuel/umbilical hardware and landing area.
export function buildMarsLaunch(engine,world,k,notice,wearing,ready){
 const {mat,M,mesh,b,slab,cyl,ring,rod,tube,group,collider,aabb,bolt,light}=k;
 const g=group(world.root,LAUNCH.x,world.height(LAUNCH.x,LAUNCH.z),LAUNCH.z);g.name='Mars · Startrampe';
 const concrete=world.terrain.material.clone();concrete.vertexColors=false;
 cyl(g,LAUNCH.r,.24,concrete,0,.12,0);cyl(g,6.1,.75,mat.dark,0,.54,0);cyl(g,5.8,.12,mat.edge,0,.98,0);
 // Engine exhaust channels, steel gantry and open lattice tower.
 for(const side of [-1,1]){b(g,2.2,.68,8,mat.gasket,side*4.0,.40,0);b(g,2.4,.14,8,mat.edge,side*4.0,.82,0);}
 const tower=group(g,-8.5,0,0),tw=2.9,th=60;
 for(const x of [-tw/2,tw/2])for(const z of [-tw/2,tw/2])rod(tower,V(x,.27,z),V(x,th,z),.105,mat.steel);
 for(let y=.45;y<th;y+=3.3){
  for(const s of [-1,1]){
   rod(tower,V(-tw/2,y,s*tw/2),V(tw/2,y,s*tw/2),.060,mat.edge);
   rod(tower,V(s*tw/2,y,-tw/2),V(s*tw/2,y,tw/2),.060,mat.edge);
   if(y+3.3<th){rod(tower,V(-tw/2,y,s*tw/2),V(tw/2,y+3.3,s*tw/2),.035);rod(tower,V(tw/2,y,s*tw/2),V(-tw/2,y+3.3,s*tw/2),.035);}
  }
  if(Math.round(y/3.3)%3===0){b(tower,tw+.32,.12,tw+.32,mat.dark,0,y,0);for(const s of [-1,1])rod(tower,V(s*1.63,y+.90,-1.63),V(s*1.63,y+.90,1.63),.028);}
 }
 for(const y of [14,29,46,60]){rod(g,V(-8.5,y,0),V(-3.9,y,.1),.17,mat.steel);rod(g,V(-8.5,y-2.2,0),V(-3.9,y,.1),.105,mat.edge);}
 const lamps=[];for(let y=3;y<th;y+=6){const m=M(0x48413a,{emissive:0x000000,emissiveIntensity:0});cyl(tower,.11,.16,m,1.50,y,-1.50);lamps.push(m);}
 aabb(LAUNCH.x-8.5,30,LAUNCH.z,3.2,60,3.2);aabb(LAUNCH.x,.6,LAUNCH.z,12.0,1.2,12.0);
 // Horizontal tanks plus trunk line to pad.
 for(const x of [8.1,10.0]){const tank=cyl(g,.75,3.1,mat.shell,x,.94,-3.8,'z');for(const z of [-5.35,-2.25]){const sphere=mesh(g,new THREE.SphereGeometry(.75,24,16),mat.shell,x,.94,z);sphere.scale.z=.45;}for(const z of [-4.6,-3.1])b(g,1.42,.24,.18,mat.dark,x,.24,z);collider(tank);}
 tube(g,[V(9,.30,-1.8),V(7,.26,-1.0),V(6.9,.4,1.1),V(5.6,.50,1.1)],.065,mat.steel);
 // Ground-level crew transport hatch: a sealed gateway to the next level,
 // not an impossible jump into the rocket's 70 m upper stage.
 const cabin=group(g,0,0,10.9);const h=2.9;
 b(cabin,3.9,.16,3.4,mat.edge,0,.08,.25);b(cabin,3.9,.17,3.4,mat.shell,0,h,.25);
 for(const s of [-1,1]){b(cabin,.20,h,3.4,mat.shell,s*1.91,h/2,.25);aabb(LAUNCH.x+s*1.91,h/2,LAUNCH.z+11.15,.26,h,3.4);}
 b(cabin,3.9,h,.20,mat.shell,0,h/2,-1.43);aabb(LAUNCH.x,h/2,LAUNCH.z+9.47,3.9,h,.25);
 const gateway=group(cabin,0,.16,1.96);
 const hatch=buildRoundPressureDoor(gateway,{steel:mat.steel,dark:mat.gasket,foam:mat.shell});
 for(const side of [-1,1])b(gateway,.60,2.55,.22,mat.shell,side*1.61,1.28,0);
 b(gateway,3.9,.30,.22,mat.shell,0,2.69,0);
 const doorLight=M(0xa13d31,{emissive:0x7d1007,emissiveIntensity:1.4});cyl(gateway,.07,.045,doorLight,1.40,1.95,.15,'z');const rails=group(cabin);
 for(const s of [-1,1])rod(rails,V(s*1.68,.20,2.7),V(s*1.68,.20,1.35),.035,mat.steel);
 let requested=false,t=0;
 engine.register(gateway,{interactive:true,solid:false,hoverHint:'',allowAfterComplete:true,onClick(){
  if(!wearing()){notice('Transferkabine','Der Zutritt zur Startrampe erfolgt im Raumanzug.');return;}
  if(!ready()&&engine.state!=='escaping'){notice('Transferkabine','Repariere die Solaranlagen und schliesse die Rover-Auswertung ab.');return;}
  if(engine.state==='playing')engine.completeLevel();
  if(engine.state==='escaping')requested=true;
 }});
 return {rocketPosition:V(LAUNCH.x,world.height(LAUNCH.x,LAUNCH.z)+1.04,LAUNCH.z),
  blocked(x,z){const dx=x-LAUNCH.x,dz=z-(LAUNCH.z+12.86);return Math.abs(dx)<1.95&&Math.abs(dz)<.28&&(!requested||t<1||Math.abs(dx)>.76);},
  update(dt){const available=ready()||engine.state==='escaping';doorLight.color.setHex(available?0x40b57b:0xa13d31);doorLight.emissive.setHex(available?0x237b4a:0x7d1007);
   if(available)for(const m of lamps){m.emissive.setHex(0xffae68);m.emissiveIntensity=2.0;}
   if(requested&&engine.state==='escaping'){t=Math.min(1,t+dt/1.25);hatch.update(t);const p=engine.camera.position;if(t>=1&&engine.doorOpen&&Math.abs(p.x-LAUNCH.x)<.82&&p.z<LAUNCH.z+12.60&&p.z>LAUNCH.z+10.2)engine.beginExit();}
  }, get open(){return requested&&t>=1;}
 };
}
