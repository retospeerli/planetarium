import {THREE} from './engine.js?v=5.25';
import {V,PI} from './mars-render.js?v=1.42';
import {RADIO_SITE as SITE,RADIO_TARGET,RADIO_INITIAL,RADIO_STAIR,radioFloor,alignment} from './mars-layout.js?v=1.62';
// Reference installation: 34 m reflector. The uploaded game asset has no
// audited physical dimensions; its width is normalised to this reference.
export function buildRadioStation(engine,world,k,mission,notice,wearing){
 const {mat,M,b,cyl,group,rod,screen,slab,collider}=k;const root=group(world.root,SITE.x,world.height(SITE.x,SITE.z),SITE.z),s=RADIO_STAIR;
 // An open steel service stair, with 20 cm risers and anti-slip grating;
 // all steps and the control deck have real walking heights.
 const deck=group(root);b(deck,4.4,.13,2.65,mat.edge,11.80,s.rise-.065,-1.325);
 for(let i=0;i<s.steps;i++){const top=(i+1)*s.rise/s.steps,z=s.z1-(i+.5)*(s.z1-s.z0)/s.steps;b(deck,s.width,.055,(s.z1-s.z0)/s.steps+.01,mat.edge,s.x,top-.0275,z);
  for(let j=0;j<7;j++)b(deck,s.width-.08,.012,.014,mat.gasket,s.x,top+.005,z+(j-3)*.038);
 }
 for(const side of [-1,1]){
  const x=s.x+side*(s.width*.5+.055);rod(deck,V(x,0,s.z1+.05),V(x,s.rise-.13,0),.075,mat.steel);
  rod(deck,V(x,1.06,s.z1+.05),V(x,s.rise+1.06,0),.037,mat.steel);
  rod(deck,V(x,.55,s.z1+.05),V(x,s.rise+.55,0),.022,mat.steel);
  for(let i=0;i<=s.steps;i+=4){const y=i*s.rise/s.steps,z=s.z1-i*(s.z1-s.z0)/s.steps;rod(deck,V(x,y-.05,z),V(x,y+1.06,z),.031,mat.steel);}
 }
 for(const [a,c] of [[V(9.6,s.rise+1,-2.65),V(14,s.rise+1,-2.65)],[V(9.6,s.rise+1,-2.65),V(9.6,s.rise+1,0)],[V(14,s.rise+1,-2.65),V(14,s.rise+1,0)],[V(9.6,s.rise+1,0),V(s.x-s.width/2,s.rise+1,0)]]){
  rod(deck,a,c,.038,mat.steel);rod(deck,a.clone().add(V(0,-.48,0)),c.clone().add(V(0,-.48,0)),.024,mat.steel);
  for(let i=0;i<=Math.ceil(a.distanceTo(c));i++){const p=a.clone().lerp(c,i/Math.ceil(a.distanceTo(c)));rod(deck,p.clone().add(V(0,-1,0)),p,.032,mat.steel);}
 }
 for(const x of [9.85,13.65])for(const z of [-2.3,-.3]){rod(deck,V(x,0,z),V(x,s.rise,z),.065,mat.edge);rod(deck,V(x,0,z),V(11.3,s.rise,z),.035,mat.steel);}
 const control=group(root,11.4,s.rise,-1.95);slab(control,1.42,.92,.52,mat.shell,0,.46,0,.05);b(control,1.52,.055,.62,mat.edge,0,.94,0);collider(control);
 const display=screen(control,1.28,.63,0,1.39,-.16,'FUNK · ERDE',['STEUERUNG']);display.root.rotation.x=-.09;
 const buttons=[];let az=RADIO_INITIAL.az,el=RADIO_INITIAL.el,angle=az,elevation=el,auto=false,elapsed=0,azPivot,pitchPivot,loaded=false,moving=false;
 const target=()=>({az:RADIO_TARGET.az+(auto?Math.sin(elapsed*.025)*7:0),el:RADIO_TARGET.el+(auto?Math.sin(elapsed*.018)*3:0)});
 function interact(deltaAz,deltaEl,automatic=false){
  if(!wearing()||!mission.field){notice('Funkstation','Aussenwartung erst nach dem Sandsturm im Raumanzug.');return;}
  if(!loaded){notice('Funkstation','Das Antennenmodell wird noch geladen.');return;}
  if(automatic){if(auto){notice('Funkstation','Automatischer Nachführbetrieb ist aktiv.');return;}if(!alignment(angle,elevation).ok){notice('Funkstation','Richte die Antenne zuerst auf das simulierte Erdsignal aus.');return;}auto=mission.enableRadio();if(auto)notice('Funkstation','Erdsignal erfasst · automatische Nachführung aktiv. Funksignale brauchen je nach Entfernung mehrere Minuten.');return;}
  if(auto)return;az=(az+deltaAz+360)%360;el=THREE.MathUtils.clamp(el+deltaEl,21,78);
 }
 const controls=[['AZ −',-5,0],['AZ +',5,0],['EL −',0,-5],['EL +',0,5],['AUTO',0,0,true]];
 for(let i=0;i<controls.length;i++){const [label,da,de,a]=controls[i],button=group(control,(i-2)*.285,1.0,.18),m=M(a?0x34866a:0x41606e,{emissive:a?0x22633e:0x183c48,emissiveIntensity:.6,fog:true});cyl(button,.093,.053,m,0,0,0);const cv=document.createElement('canvas');cv.width=256;cv.height=128;const c=cv.getContext('2d');c.fillStyle='#18232b';c.fillRect(0,0,256,128);c.font='bold 50px system-ui';c.fillStyle='#e9f4f6';c.textAlign='center';c.textBaseline='middle';c.fillText(label,128,64);const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;const labelMesh=new THREE.Mesh(new THREE.PlaneGeometry(.235,.117),new THREE.MeshBasicMaterial({map:tex,fog:true}));labelMesh.rotation.x=-PI/2;labelMesh.position.set(0,.028,.15);button.add(labelMesh);buttons.push({button,m,t:0});
  engine.register(button,{interactive:true,solid:false,hoverHint:label,onClick(){buttons[i].t=.22;interact(da,de,a);}});
 }
 function attach(ex){
  const model=ex.modelHolder,rot=model.getObjectByName('prot_satellite_rotat'),dish=model.getObjectByName('prot_satellite_dish');
  if(!rot||!dish){notice('Funkstation','Die Drehbaugruppen im Originalmodell fehlen.');return;}
  ex.pivot.updateWorldMatrix(true,true);const joint=ex.pivot.worldToLocal(dish.getWorldPosition(V()));
  azPivot=group(ex.pivot,joint.x,0,joint.z);azPivot.attach(rot);
  pitchPivot=group(azPivot,0,joint.y,0);pitchPivot.attach(dish);loaded=true;
 }
 function update(dt){
  if(auto){elapsed+=dt;const t=target();az=t.az;el=t.el;}
  const approach=(a,b)=>a+Math.sign(b-a)*Math.min(Math.abs(b-a),dt*14);
  const oldAngle=angle,oldElevation=elevation;
  angle=(approach(angle,angle+((az-angle+540)%360)-180)+360)%360;elevation=approach(elevation,el);
  moving=loaded&&(Math.abs(((angle-oldAngle+540)%360)-180)>1e-7||Math.abs(elevation-oldElevation)>1e-7);
  if(loaded){azPivot.rotation.y=(angle*PI/180)-SITE.yaw;pitchPivot.rotation.x=PI/2-elevation*PI/180;}
  const a=alignment(angle,elevation,target()),signal=Math.max(0,100-Math.round(Math.hypot(a.da,a.de)*3.1));
  display.set('FUNK · ERDSIGNAL',[('AZ '+angle.toFixed(0)+'° / SOLL '+target().az.toFixed(0)+'°'),('EL '+elevation.toFixed(0)+'° / SOLL '+target().el.toFixed(0)+'°'),('SIGNAL '+signal+' %'),auto?'AUTOMATIK AKTIV':a.ok?'SIGNAL ERFASST · AUTO':'MANUELL · SIMULATION']);
  buttons.forEach((v,i)=>{v.t=Math.max(0,v.t-dt);v.button.position.y=1.0-(v.t>0?.018:0);if(i===4&&auto){v.m.emissive.setHex(0x5fe797);v.m.emissiveIntensity=1.4;}});
 }
 return {attach,update,motorState:()=>({id:"radio-dish",type:"dish",moving,position:root.position.clone().add(V(0,4.5,0))}),floorAt:(x,z,h)=>radioFloor(x,z,h),blocked(x,z,feet){const lx=x-SITE.x,lz=z-SITE.z,gy=root.position.y;
 if(lx>-8.54&&lx<9.32&&lz>-8.50&&lz<9.18&&feet<gy+16.3)return true;
 // prevent falling through guardrails (but keep stair entrance and junction clear)
 if(feet>gy+.16&&feet<gy+s.rise+1.4){
  if(lz>.10&&lz<s.z1-.10&&Math.abs(Math.abs(lx-s.x)-s.width/2)<.20)return true;
  if(lz>=-2.85&&lz<=.12&&(Math.abs(lx-9.6)<.20||Math.abs(lx-14)<.20))return true;
  if(lx>9.6&&lx<14&&Math.abs(lz+2.65)<.20)return true;
  if(lx>9.6&&lx<s.x-s.width/2&&Math.abs(lz)<.20)return true;
 }return false;},controller:{x:SITE.x+11.4,z:SITE.z-1.95}};
}
