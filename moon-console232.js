// Level 4 only: slim wall-integrated ECLSS and live energy readout.
import * as T from 'three';
import {issMaterials,issBatch,labTable} from './iss-interior232.js';
import {pressureHatch} from './iss-pressure237.js';
export {labTable as anchoredBench};
export {ruggedMonitor} from './moon-hardware226.js';
const P=Math.PI;
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const tex=c=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;};
const mesh=(p,geom,mat,x,y,z)=>{const o=new T.Mesh(geom,mat);o.position.set(x,y,z);o.castShadow=false;o.receiveShadow=true;p.add(o);return o;};
const box=(p,w,h,d,m,x,y,z)=>mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);
export function compartmentBulkhead(root,x,z,floor,engine){
 const g=new T.Group();g.name='Offenes Compartment-Schott';g.position.set(x,floor,z);g.rotation.y=P/2;root.add(g);
 const door=pressureHatch(g,{width:2.55,height:2.10,frameWidth:.18,label:'COMPARTMENT',open:true,direction:x<0?1:-1});
 // These are the actual wall side infills, not colliders for the moving leaf
 // or the opening itself. The center passage stays clear at floor height.
 if(engine){g.updateWorldMatrix(true,true);for(const b of door.sideFills)engine.furniture.push(b.clone().applyMatrix4(g.matrixWorld));}
 return g;
}
export function pressureDoor(group,id){return pressureHatch(group,{width:2.18,height:2.32,frameWidth:.20,label:id===0?'AIRLOCK 01 · AUSSEN':'AIRLOCK 02 · INNEN',labelText:id===0?'PRESSURE HATCH · AIRLOCK 01':'PRESSURE HATCH · AIRLOCK 02',direction:id===0?1:-1});}
export function createECLSSConsole(engine,command,lights,emissives,notice){
 const m=issMaterials(),b=issBatch(command);b.at(0,0,0);
 // A thin instrument rack against the actual wall, with no solid floor plinth.
 b.box('silver',0,1.47,-.068,2.39,1.66,.14);
 b.box('cloth',0,1.47,.007,2.32,1.60,.023);
 b.box('bright',0,1.52,.041,2.28,1.12,.073);
 b.box('silver',0,.91,.10,2.29,.075,.29);
 b.box('silver',0,.72,.034,2.28,.25,.14);
 for(const s of [-1,1]){b.rod('blue',[s*1.15,1.05,.16],[s*1.15,1.85,.16],.022);for(const y of [1.05,1.85])b.rod('silver',[s*1.15,y,.16],[s*1.15,y,.015],.018);}
 for(let i=0;i<14;i++){b.add('bolt','silver',(i-6.5)*.158,2.24,.026,.022,.013,.022,P/2);b.add('bolt','silver',(i-6.5)*.158,.70,.116,.022,.013,.022,P/2);}
 for(let i=0;i<6;i++){b.add('cyl','silver',.29+i*.12,.76,.124,.045,.032,.045,P/2);b.add('cyl','frame',.29+i*.12,.76,.145,.022,.025,.022,P/2);}
 for(let i=0;i<2;i++){b.box('edge',.57+i*.16,.86,.140,.055,.060,.034);b.add('cyl','bright',.57+i*.16,.88,.163,.025,.062,.025,0,0,.33);}
 b.add('disc','blue',.13,.755,.126,.065,.065,1);b.flush('ECLSS · helles, wandintegriertes Instrumenten-Rack');
 function screen(x,w,h){
  const holder=new T.Group();holder.position.set(x,1.57,.09);holder.rotation.x=-.065;command.add(holder);
  box(holder,w+.035,h+.035,.024,m.silver,0,0,0);
  const c=canvas(1280,900),texture=tex(c),o=mesh(holder,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,toneMapped:false}),0,0,.013);
  return {c,ctx:c.getContext('2d'),texture,o};
 }
 const left=screen(-.535,1.13,.797),right=screen(.613,1.035,.728);
 let mode=0,count=0,total=3,power=63;
 const names=['NORMALBETRIEB · 100 %','ARBEITSLICHT · 50 %','NOTFALL-ROTLICHT'];
 const captured=new Map(),ems=new Map();
 function title(ctx,label,sub){ctx.fillStyle='#f0f3f6';ctx.fillRect(0,0,1280,900);ctx.fillStyle='#244f74';ctx.fillRect(0,0,1280,113);ctx.fillStyle='#fff';ctx.font='bold 58px Arial';ctx.fillText(label,38,72,1200);ctx.fillStyle='#5b7284';ctx.font='30px Arial';ctx.fillText(sub,38,155,1200);}
 let paintedMode=-1;
 function paintEnv(){
  if(paintedMode===mode)return;paintedMode=mode;
  const ctx=left.ctx;title(ctx,'UMWELT / ECLSS','MONDBASIS · BEISPIELWERTE');
  const rows=[['TEMPERATUR · INNEN','+21.4 °C','−130 °C bis +120 °C'],['LUFTDRUCK · INNEN','101.3 kPa','VAKUUM'],['MONDGRAVITATION','1.62 m/s²','16.6 % der Erdgravitation'],['SONNENWIND','412 km/s','Protonenfluss nominal']];
  rows.forEach(([a,v,d],i)=>{const x=35+i%2*610,y=181+Math.floor(i/2)*237;ctx.fillStyle='#ffffff';ctx.fillRect(x,y,596,220);ctx.strokeStyle='#bdcbd5';ctx.lineWidth=3;ctx.strokeRect(x,y,596,220);ctx.fillStyle='#497490';ctx.font='bold 34px Arial';ctx.fillText(a,x+20,y+54,552);ctx.fillStyle='#20394d';ctx.font='bold 62px Arial';ctx.fillText(v,x+20,y+123,552);ctx.fillStyle='#627582';ctx.font='33px Arial';ctx.fillText((i<2?'AUSSEN: ':'')+d,x+20,y+176,552);});
  ctx.fillStyle='#405d73';ctx.font='bold 29px Arial';ctx.fillText('INNENLICHT',36,704);
  ['NORMAL','GEDIMMT','NOTFALL · ROT'].forEach((s,i)=>{const x=35+i*408;ctx.fillStyle=i===mode?(i===2?'#a83b36':'#266e94'):'#d1dae1';ctx.fillRect(x,730,394,132);ctx.fillStyle=i===mode?'#fff':'#344d61';ctx.font='bold 35px Arial';ctx.textAlign='center';ctx.fillText(s,x+197,807,378);ctx.textAlign='left';});
  left.texture.needsUpdate=true;
 }
 function paintPower(){
  const ctx=right.ctx;title(ctx,'BASIS-ENERGIE','SOLAR ARRAY · LIVE');
  const ok=power===100,color=ok?'#25815d':'#b77b15';
  ctx.fillStyle='#fff';ctx.fillRect(35,187,1210,458);
  ctx.fillStyle=color;ctx.font='bold 225px Arial';ctx.textAlign='center';ctx.fillText(power+' %',640,435,1150);
  ctx.fillStyle='#dbe3e9';ctx.fillRect(103,499,1074,74);ctx.fillStyle=color;ctx.fillRect(103,499,1074*power/100,74);
  for(let i=1;i<10;i++){ctx.fillStyle='#ffffffaa';ctx.fillRect(103+i*107.4-1,499,2,74);}
  ctx.fillStyle=ok?'#def2e8':'#fff2c7';ctx.fillRect(35,668,1210,110);ctx.fillStyle=ok?'#176345':'#79520c';ctx.font='bold 44px Arial';ctx.fillText(ok?'OPTIMAL POWER · 100 %':'SOLAR ARRAY OUTPUT REDUCED',640,735,1160);
  ctx.textAlign='left';ctx.fillStyle='#36556c';ctx.font='bold 36px Arial';ctx.fillText('SOLARPANELE REPARIERT: '+count+' / '+total,40,850);
  right.texture.needsUpdate=true;
 }
 const lamps=names.map((_,i)=>new T.MeshStandardMaterial({color:0xd8e2e9,emissive:i===2?0xff372b:0x4ce5a4,emissiveIntensity:i===0?1.8:0,roughness:.35}));
 function apply(force=false){
  for(const l of lights){if(!captured.has(l))captured.set(l,{color:l.color.clone(),intensity:l.intensity});const old=captured.get(l);l.color.copy(mode===2?new T.Color(0xff3325):old.color);l.intensity=old.intensity*(mode===1?.50:mode===2?.25:1);}
  for(const mat of emissives){if(!ems.has(mat))ems.set(mat,{color:mat.emissive.clone(),intensity:mat.emissiveIntensity});const old=ems.get(mat);mat.emissive.copy(mode===2?new T.Color(0xff2419):old.color);mat.emissiveIntensity=old.intensity*(mode===1?.50:mode===2?.45:1);}
  lamps.forEach((l,i)=>{l.emissiveIntensity=i===mode?1.8:0;});paintEnv();if(!force)notice('Innenbeleuchtung',names[mode]);
 }
 function setMode(i){const next=T.MathUtils.clamp(Math.round(i),0,2);if(next===mode){notice('Innenbeleuchtung',names[mode]);return;}mode=next;apply();}
 function setPower(n,t=3){
  t=Math.max(1,Math.floor(t));n=T.MathUtils.clamp(Math.floor(n),0,t);const next=Math.round(63+37*n/t);
  if(next===power&&n===count&&t===total)return;power=next;count=n;total=t;paintPower();
 }
 names.forEach((name,i)=>{
  const g=new T.Group();g.position.set(-.89+i*.36,.93,.15);command.add(g);
  box(g,.29,.055,.19,m.bright,0,0,0);const cap=mesh(g,new T.CylinderGeometry(.052,.052,.035,24),lamps[i],0,.040,0);cap.receiveShadow=false;
  const c=canvas(512,128),q=c.getContext('2d');q.fillStyle='#dfe7ed';q.fillRect(0,0,512,128);q.fillStyle='#314d66';q.font='bold 52px Arial';q.textAlign='center';q.fillText(['NORMAL','50 %','ALARM'][i],256,83);
  mesh(g,new T.PlaneGeometry(.26,.065),new T.MeshBasicMaterial({map:tex(c),toneMapped:false}),0,.005,.099);
  engine.register(g,{solid:false,interactive:true,hoverHint:name,onClick:()=>setMode(i)});
 });
 engine.register(left.o,{solid:false,interactive:true,hoverHint:'ECLSS · Lichtmodus wählen',onClick(){const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(0,0),engine.camera);const hit=ray.intersectObject(left.o)[0];if(hit?.uv&&(1-hit.uv.y)*900>=730)setMode(Math.floor((hit.uv.x*1280-35)/408));}});
 paintEnv();paintPower();return {setMode,setPower,get mode(){return mode;},get power(){return power;},get repaired(){return count;},addLights(list,mats=[]){lights.push(...list);emissives.push(...mats);apply(true);}};
}
