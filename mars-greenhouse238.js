import {THREE,EYE} from './engine.js?v=5.25';
import {V,PI} from './mars-render.js?v=1.67';
import {lunarAirlockState} from './moon-airlock.js?v=1.48';
import {buildDoorButton,buildPressureLever} from './moon-airlock-hardware.js?v=1.99';
import {pressureAt} from './mars-atmosphere.js?v=1.46';
// Surface paint: the label is part of the existing lintel's outward
// face material (no plate, post, separate board or collision).
export function greenhouseMarkMaterial(k,di){
 const cv=document.createElement('canvas');cv.width=1024;cv.height=160;const c=cv.getContext('2d');
 c.fillStyle='#ccd1cf';c.fillRect(0,0,1024,160);
 c.fillStyle='#263d4c';c.font='bold 123px Arial,sans-serif';c.textAlign='left';c.textBaseline='middle';c.fillText(String(di+1),69,82);
 // NASA worm-style wordmark, painted directly onto the pressure shell.
 c.save();c.translate(655,43);c.scale(1.15,1.15);c.strokeStyle='#bc392f';c.lineWidth=10;c.lineCap='round';c.lineJoin='round';
 const path=(a)=>{c.beginPath();c.moveTo(a[0][0],a[0][1]);for(const p of a.slice(1))c.lineTo(p[0],p[1]);c.stroke();};
 path([[0,60],[0,1],[48,60],[48,1]]);
 path([[62,60],[88,1],[114,60]]);
 c.beginPath();c.moveTo(173,2);c.lineTo(144,2);c.quadraticCurveTo(123,2,123,16);c.quadraticCurveTo(123,29,148,30);c.quadraticCurveTo(174,30,174,45);c.quadraticCurveTo(174,60,150,60);c.lineTo(123,60);c.stroke();
 path([[188,60],[214,1],[240,60]]);c.restore();
 // A few fine abrasions baked into the paint; the common weathering shader
 // adds larger chips and martian dust at the same world scale as the frame.
 let seed=1977+di;c.globalAlpha=.25;c.fillStyle='#e9e8e2';for(let i=0;i<95;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=seed%1024;seed=(Math.imul(seed,1664525)+1013904223)>>>0;c.fillRect(x,seed%160,1+seed%7,1);}c.globalAlpha=1;
 const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
 const painted=k.M(0xffffff,{map:tex,metalness:.12,roughness:.73,fog:true});
 return k.exterior.material(painted,'mark');
}
// A vestibule through the glass shell. Doors interlock at cabin/Mars pressure;
// the astronaut keeps their protective suit on for the greenhouse operation.
export function greenhouseAccess(engine,world,k,g,r,di,mission,notice,wearing){
 const {mat,M,b,slab,cyl,group,rod,tube,screen,mesh,collider,light}=k;
 const air=lunarAirlockState(0),y=g.position.y,outer=-r-2.8,inner=-r+.65,half=.85;
 const local=(x,z)=>({x:x-g.position.x,z:z-g.position.z});
 const inLock=(x,z)=>{const p=local(x,z);return Math.abs(p.x)<half&&p.z>=outer&&p.z<=inner;};
 const inDome=(x,z)=>{const p=local(x,z);return Math.hypot(p.x,p.z)<r-.10&&p.z>inner;};
 const vestibule=group(g,0,0,(outer+inner)/2),depth=inner-outer;
 b(vestibule,1.96,.19,depth,mat.edge,0,.265,0);
 b(vestibule,1.96,.15,depth+1.80,mat.shell,0,2.66,0);
 for(const s of [-1,1]){b(vestibule,.15,2.4,depth+1.80,mat.shell,s*.93,1.49,0);rod(vestibule,V(s*.97,.42,-depth/2),V(s*.97,.42,depth/2),.038,mat.steel);}
 const ramp=b(g,1.72,.10,1.10,mat.edge,0,.15,outer-.55);ramp.rotation.x=-Math.atan2(.36,1.1);
 const doors=[],controls=[];
 for(const [i,z] of [outer,inner].entries()){
  const frame=group(g,0,.36,z);for(const s of [-1,1])b(frame,.16,2.34,.22,mat.edge,s*.91,1.17,0);
  const header=b(frame,1.99,.31,.25,mat.shell,0,2.255,0);
  if(i===0){const painted=greenhouseMarkMaterial(k,di);header.material=[mat.shell,mat.shell,mat.shell,mat.shell,mat.shell,painted];header.name='Aufgemalte Gewächshausnummer '+(di+1)+' · NASA';}
  const leaves=[-1,1].map(s=>{const q=group(frame,s*.43,0,0);slab(q,.86,2.10,.13,mat.steel,0,1.05,0,.05);slab(q,.69,1.81,.035,mat.shell,0,1.05,.09,.04);return q;});doors.push(leaves);
  // Controls stand clear of the shell and the moving door leaves on BOTH sides.
  for(const side of [-1,1]){
   const zz=z+side*.71,xx=.819;
   // Flush, wall-mounted enclosure on the extended pressure wall.
   const button=buildDoorButton(engine,g,{x:xx,y:1.66,z:zz,yaw:-PI/2,label:'Gewächshaus · Türtaster',door:air.doors[i],allowed:()=>!air.cycle&&(i?air.pressure>.999:air.pressure<.001)&&air.doors[1-i].open<.001,action(){engine.audio.play('click');if(!wearing()){notice('Gewächshaus','Zutritt im Raumanzug.');return;}const q=air.request(i);if(!q.ok)notice('Gewächshaus-Schleuse',q.reason);}});
   engine.objects.get(button.root).allowAfterComplete=true;controls.push(button);
  }
 }
 const leverParent=vestibule;
 const lever=buildPressureLever(engine,leverParent,{floor:.36,air,mount:{wallX:-.855,leverX:-.83,leverZ:.68,displayZ:-.50,beaconZ:.68,ceiling:2.585},environment:f=>pressureAt(f).toFixed(2)+' kPa',action(){const p=engine.camera.position,q=air.togglePressure({inside:inLock(p.x,p.z),worn:wearing()});if(!q.ok)notice('Gewächshaus-Schleuse',q.reason);}});
 engine.objects.get(lever.root).allowAfterComplete=true;
 light(vestibule,0,2.45,0,5,0xdef2ff,3);
 // Central aisle terminates at an irrigation manifold with pressure, flow
 // sensors and a single test button. Each greenhouse must be tested separately.
 const pump=group(g,0,.36,r-1.02);slab(pump,1.12,.72,.48,mat.shell,0,.36,0,.05);cyl(pump,.15,.40,mat.steel,-.33,.91,0,'x');tube(pump,[V(-.33,.91,0),V(-.58,.91,0),V(-.58,.20,.08)],.052,mat.teal);tube(pump,[V(.3,.75,0),V(.54,.75,0),V(.54,.20,.08)],.045,mat.steel);const monitor=screen(pump,.82,.39,0,1.26,-.19,'BEWÄSSERUNG',['TEST AUSSTEHEND']);monitor.root.rotation.y=PI;
 const test=group(pump,.32,.79,-.27),led=M(0xc38432,{emissive:0x9e6120,emissiveIntensity:1});cyl(test,.078,.06,mat.dark,0,0,0,'z');cyl(test,.056,.07,led,0,0,-.04,'z');
 collider(pump);let testing=0;const water=[];
 for(const x of [-r*.67,-r*.30,r*.30,r*.67])for(let z=-r*.40;z<=r*.40;z+=.85){const drop=mesh(g,new THREE.SphereGeometry(.015,8,6),new THREE.MeshStandardMaterial({color:0x79d2ef,transparent:true,opacity:.8,roughness:.15}),x,.96,z);drop.scale.y=1.8;drop.visible=false;water.push({drop,phase:Math.random()});}
 engine.register(test,{interactive:true,solid:false,hoverHint:'Bewässerung testen',onClick(){
  const p=engine.camera.position;if(!inDome(p.x,p.z)||!wearing()||!mission.field){notice('Bewässerung','Prüfe die Anlage im Gewächshaus nach dem Sandsturm.');return;}
  if(!mission.irrigation[di]&&!testing)testing=.001;
 }});
 function floorAt(x,z,h){const p=local(x,z);if(inDome(x,z)||inLock(x,z))return y+.36;if(Math.abs(p.x)<half&&p.z>=outer-1.1&&p.z<outer)return Math.max(h,y+.36*(p.z-outer+1.1)/1.1);return h;}
 function blocked(x,z,feet){
  const p=local(x,z),d=Math.hypot(p.x,p.z),radius=.22,glassMargin=radius+.035;
  const corridor=Math.abs(p.x)<=half-radius&&p.z>=outer-.95&&p.z<=inner+.95;
  // Continuous cylindrical exclusion band. The swept movement steps are
  // at most .075 m, so even a jump cannot tunnel across the shell.
  // The only exception is the physical south vestibule.
  if(p.z>outer-.90&&p.z<inner+.90&&Math.abs(p.x)>half-radius&&Math.abs(p.x)<.93+.075+radius)return true;
  const head=Math.max(0,feet+EYE+.12-y-.36);
  const innerRadius=Math.max(0,Math.sqrt(Math.max(0,r*r-head*head))-glassMargin);
  if(d>=innerRadius&&d<=r+glassMargin&&!corridor)return true;
  if(corridor){
   if(feet>y+.86&&Math.abs(d-r)<=glassMargin)return true;
   for(const [i,z] of [outer,inner].entries())if(Math.abs(p.z-z)<.28&&(air.doors[i].open<.94||!wearing()))return true;
  }
  return false;
 }
 function ceilingAt(x,z,feet){
  const p=local(x,z),d=Math.hypot(p.x,p.z);
  if(Math.abs(p.x)<1.0&&p.z>=outer-.90&&p.z<=inner+.90&&feet<y+2.585)return y+2.585;
  if(d<r-.04&&feet<y+.36+Math.sqrt(Math.max(0,r*r-d*d)))return y+.36+Math.sqrt(Math.max(0,r*r-d*d))-.035;
  return Infinity;
 }
 function update(dt){
  const p=engine.camera.position,q=local(p.x,p.z);air.update(dt,i=>Math.abs(q.x)<1.1&&Math.abs(q.z-[outer,inner][i])<.48,q,[outer,inner]);
  doors.forEach((leaves,i)=>leaves.forEach((o,j)=>o.position.x=(j?1:-1)*(.43+.89*air.doors[i].open)));
  lever.update(dt);
  for(const button of controls)button.update(dt);
  if(testing){testing+=dt;monitor.set('BEWÄSSERUNG',['DURCHFLUSS '+Math.min(100,Math.round(testing/3*100))+' %','DRUCK  160 kPa']);for(const {drop,phase} of water){drop.visible=true;drop.position.y=.99-((testing*1.8+phase)%1)*.16;}if(testing>=3){testing=0;mission.checkIrrigation(di);for(const {drop} of water)drop.visible=false;led.emissive.setHex(0x27bd79);led.color.setHex(0x37c989);monitor.set('BEWÄSSERUNG',['DURCHFLUSS OK','DRUCK  160 kPa']);notice('Gewächshaus '+(di+1),'Bewässerung geprüft.');}}
 }
 return {air,motorState:()=>({id:"irrigation-"+di,type:"pump",moving:testing>0,position:pump.getWorldPosition(V())}),doorPositions:[V(g.position.x,y+1.35,g.position.z+outer),V(g.position.x,y+1.35,g.position.z+inner)],controls,update,floorAt,blocked,ceilingAt,inLock,inDome,zone(x,z){return inLock(x,z)?{pressure:air.pressure}:inDome(x,z)?{pressure:1}:null;},task(x,z){if(inDome(x,z))return mission.irrigation[di]?'Verlasse das Gewächshaus durch die Schleuse.':'Prüfe die Bewässerung am Pumpenmodul.';if(inLock(x,z))return 'Schliesse beide Türen, gleiche den Druck an und öffne den passenden Taster.';return null;}};
}
