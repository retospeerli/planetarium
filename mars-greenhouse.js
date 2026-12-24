import {THREE} from './engine.js?v=5.25';
import {V,PI} from './mars-render.js?v=1.42';
import {lunarAirlockState} from './moon-airlock.js?v=1.45';
import {pressureAt} from './mars-atmosphere.js?v=1.45';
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
 b(vestibule,1.96,.15,depth,mat.shell,0,2.66,0);
 for(const s of [-1,1]){b(vestibule,.15,2.4,depth,mat.shell,s*.93,1.49,0);rod(vestibule,V(s*.97,.42,-depth/2),V(s*.97,.42,depth/2),.038,mat.steel);}
 const ramp=b(g,1.72,.10,1.10,mat.edge,0,.15,outer-.55);ramp.rotation.x=-Math.atan2(.36,1.1);
 const doors=[],controls=[],display=screen(vestibule,.59,.36,-.80,1.9,0,'DRUCK',['101.33 kPa']);display.root.rotation.y=PI/2;
 for(const [i,z] of [outer,inner].entries()){
  const frame=group(g,0,.36,z);for(const s of [-1,1])b(frame,.16,2.34,.22,mat.edge,s*.91,1.17,0);
  b(frame,1.99,.25,.23,mat.shell,0,2.22,0);
  const leaves=[-1,1].map(s=>{const q=group(frame,s*.43,0,0);slab(q,.86,2.10,.13,mat.steel,0,1.05,0,.05);slab(q,.69,1.81,.035,mat.shell,0,1.05,.09,.04);return q;});doors.push(leaves);
  for(const side of [-1,1]){
   const button=group(frame,1.02,1.26,side*.24);const m=M(0x40837d,{emissive:0x1e736b,emissiveIntensity:.7});cyl(button,.09,.06,mat.dark,0,0,0,'z');cyl(button,.065,.07,m,0,0,side*.025,'z');controls.push({m,i});
   engine.register(button,{interactive:true,solid:false,allowAfterComplete:true,hoverHint:'Schleusentaster',onClick(){if(!wearing()){notice('Gewächshaus','Zutritt im Raumanzug.');return;}const q=air.request(i);if(!q.ok)notice('Gewächshaus-Schleuse',q.reason);}});
  }
 }
 // Pressure equalisation switch with visible lever movement.
 const lever=group(vestibule,.77,1.40,0,-PI/2);slab(lever,.24,.44,.12,mat.dark,0,0,0,.035);const handle=group(lever,0,0,.12);rod(handle,V(0,0,0),V(0,.19,.04),.024,mat.steel);cyl(handle,.046,.14,mat.orange,0,.20,.04,'x');
 engine.register(lever,{interactive:true,solid:false,allowAfterComplete:true,hoverHint:'Druckausgleich',onClick(){const p=engine.camera.position,q=air.togglePressure({inside:inLock(p.x,p.z),worn:wearing()});if(!q.ok)notice('Gewächshaus-Schleuse',q.reason);}});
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
  const p=local(x,z),d=Math.hypot(p.x,p.z),corridor=Math.abs(p.x)<half-.10&&p.z>=outer-.4&&p.z<=inner+.3;
  if(feet>y+2.95)return false;
  if(p.z>outer-.10&&p.z<inner+.12&&Math.abs(p.x)>=half-.10&&Math.abs(p.x)<1.19)return true;
  if(Math.abs(d-r)<.24&&!corridor)return true;
  if(corridor)for(const [i,z] of [outer,inner].entries())if(Math.abs(p.z-z)<.28&&(air.doors[i].open<.94||!wearing()))return true;
  return false;
 }
 function update(dt){
  const p=engine.camera.position,q=local(p.x,p.z);air.update(dt,i=>Math.abs(q.x)<1.1&&Math.abs(q.z-[outer,inner][i])<.48,q,[outer,inner]);
  doors.forEach((leaves,i)=>leaves.forEach((o,j)=>o.position.x=(j?1:-1)*(.43+.89*air.doors[i].open)));
  handle.rotation.x=THREE.MathUtils.lerp(handle.rotation.x,air.cycle?(air.cycle.to===0?PI:0):air.pressure<.5?PI:0,Math.min(1,dt*4));display.set('DRUCK',[pressureAt(air.pressure).toFixed(2)+' kPa',air.cycle?'AUSGLEICH LÄUFT':air.pressure<.001?'MARSDRUCK':'KULTURDRUCK']);
  for(const {m,i} of controls){const ready=!air.cycle&&(i?air.pressure>.999:air.pressure<.001)&&air.doors[1-i].open<.001;m.color.setHex(ready?0x4bba8a:0x9b5632);}
  if(testing){testing+=dt;monitor.set('BEWÄSSERUNG',['DURCHFLUSS '+Math.min(100,Math.round(testing/3*100))+' %','DRUCK  160 kPa']);for(const {drop,phase} of water){drop.visible=true;drop.position.y=.99-((testing*1.8+phase)%1)*.16;}if(testing>=3){testing=0;mission.checkIrrigation(di);for(const {drop} of water)drop.visible=false;led.emissive.setHex(0x27bd79);led.color.setHex(0x37c989);monitor.set('BEWÄSSERUNG',['DURCHFLUSS OK','DRUCK  160 kPa']);notice('Gewächshaus '+(di+1),'Bewässerung geprüft.');}}
 }
 return {air,update,floorAt,blocked,inLock,inDome,zone(x,z){return inLock(x,z)?{pressure:air.pressure}:inDome(x,z)?{pressure:1}:null;},task(x,z){if(inDome(x,z))return mission.irrigation[di]?'Verlasse das Gewächshaus durch die Schleuse.':'Prüfe die Bewässerung am Pumpenmodul.';if(inLock(x,z))return 'Schliesse beide Türen, gleiche den Druck an und öffne den passenden Taster.';return null;}};
}
