// Procedural LCD hardware. All information is driven by the existing mission state.
import {THREE,box} from './engine.js?v=5.25';
const colors={normal:'#d7e7ed',green:'#66e5a1',orange:'#ffc270',muted:'#8aa3b2'};
export function makeLCD(parent,{x=0,y=0,z=0,yaw=0,w=1,h=.60,desk=false,name='Telemetrie'}={}){
 const root=new THREE.Group();root.name=name;root.position.set(x,y,z);root.rotation.y=yaw;parent.add(root);
 const shell=new THREE.MeshStandardMaterial({color:0x27343b,metalness:.62,roughness:.35,fog:false});
 const trim=new THREE.MeshStandardMaterial({color:0x84949b,metalness:.85,roughness:.34,fog:false});
 const dark=new THREE.MeshStandardMaterial({color:0x090f14,metalness:.3,roughness:.45,fog:false});
 root.add(box(w+.07,h+.07,.075,shell,0,0,0),box(w+.028,h+.028,.016,trim,0,0,.043),box(w+.014,h+.014,.012,dark,0,0,.052));
 for(const a of [-1,1])for(const b of [-1,1]){const screw=new THREE.Mesh(new THREE.CylinderGeometry(.007,.007,.006,12),trim);screw.rotation.x=Math.PI/2;screw.position.set(a*(w/2+.022),b*(h/2+.022),.043);root.add(screw);}
 if(desk){root.add(box(.11,.18,.085,trim,0,-h/2-.10,-.025),box(.38,.035,.25,shell,0,-h/2-.19,.005));}
 const cv=document.createElement('canvas');cv.width=1280;cv.height=Math.round(cv.width*h/w);const c=cv.getContext('2d'),texture=new THREE.CanvasTexture(cv);
 texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
 const panel=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:texture,toneMapped:false,fog:false}));panel.position.z=.060;root.add(panel);
 const led=new THREE.Mesh(new THREE.SphereGeometry(.007,12,8),new THREE.MeshBasicMaterial({color:0x50e5a1,toneMapped:false}));led.position.set(w/2+.020,-h/2-.020,.052);root.add(led);
 let old='';
 function set(title,rows,footer=''){
  const key=JSON.stringify([title,rows,footer]);if(key===old)return;old=key;
  const W=cv.width,H=cv.height,margin=54,head=H*.18,tail=footer?H*.105:0,row=(H-head-tail-20)/rows.length;
  const bg=c.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#10222e');bg.addColorStop(1,'#060f18');c.fillStyle=bg;c.fillRect(0,0,W,H);
  c.fillStyle='#1b3546';c.fillRect(0,0,W,head);c.fillStyle='#8ed2ed';c.fillRect(0,head-4,W,4);
  c.textBaseline='middle';c.textAlign='left';c.fillStyle='#e0f4fb';c.font='600 '+Math.floor(head*.40)+'px system-ui';c.fillText(title,margin,head*.48,W-2*margin);
  rows.forEach((r,i)=>{const yy=head+10+row*i;c.fillStyle=i%2?'#132330':'#0e1d28';c.fillRect(20,yy,W-40,row-5);
   c.textAlign='left';c.fillStyle=colors.muted;c.font='600 '+Math.floor(Math.min(53,row*.28))+'px system-ui';c.fillText(r[0],margin,yy+row*.49,W*.50);
   c.textAlign='right';c.fillStyle=colors[r[2]]??colors.normal;c.font='600 '+Math.floor(Math.min(115,row*.59))+'px ui-monospace, monospace';c.fillText(r[1],W-margin,yy+row*.49,W*.53);
  });
  if(footer){c.textAlign='left';c.fillStyle='#7198ac';c.font='500 '+Math.floor(tail*.53)+'px system-ui';c.fillText(footer,margin,H-tail*.47,W-2*margin);}
  // Faint anti-reflective glass sheen, deliberately never over the readings.
  const reflection=c.createLinearGradient(0,0,W,H);reflection.addColorStop(0,'rgba(220,244,255,.065)');reflection.addColorStop(.55,'rgba(220,244,255,0)');c.fillStyle=reflection;c.fillRect(0,0,W,H);texture.needsUpdate=true;
 }
 return {root,set};
}
export const cabinTemperature=21;
export const marsExteriorTemperature=-63;
export function airlockDisplay(parent,options){
 const screen=makeLCD(parent,{name:'Schleusen-Telemetrie',w:.91,h:.58,...options});
 return {root:screen.root,update(air,kpa,temperature,moon=false){
  const transition=!!air.cycle,press=air.pressure,phase=transition?'DRUCKAUSGLEICH LÄUFT':press<.001?(moon?'VAKUUM':'MARSDRUCK'): 'KABINENDRUCK';
  screen.set('LUFTSCHLEUSE',[['DRUCK',kpa.toFixed(2)+' kPa',transition?'orange':'green'],[moon&&press<.001?'KAMMERWAND':'TEMPERATUR',(temperature>=0?'+':'')+temperature.toFixed(0)+' °C',transition?'orange':'green']],phase);
 }};
}
export function solClock(seconds){const sol=88775.244,elapsed=seconds+sol/3,d=Math.floor(elapsed/sol),minutes=Math.floor(elapsed%sol/sol*1440);return ['SOL '+String(d+1).padStart(3,'0'),String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')];}
export function missionLCDs(parent){
 const climate=makeLCD(parent,{x:-.54,y:1.35,z:-.26,w:.99,h:.58,desk:true,name:'Basis · Klima und Marszeit'});
 const energy=makeLCD(parent,{x:.54,y:1.35,z:-.26,w:.99,h:.58,desk:true,name:'Basis · Energie, Funk und Rückflug'});
 return {setTelemetry(mission,elapsed,report){
  const [day,time]=solClock(elapsed),count=mission.solar.filter(Boolean).length,total=mission.solar.length,solar=Math.round(100*count/Math.max(1,total));
  climate.set('BASIS · KLIMA',[['INNEN','+21 °C','green'],['AUSSEN','−63 °C','normal'],[day,time,'normal']],'SIMULIERTE MARSZEIT · LOKALE MISSION');
  energy.set('BASIS · SYSTEME',[['SOLAR '+count+'/'+total,solar+' %',solar===100?'green':'orange'],['ERDE',mission.radioReady?'100 %':'0 %',mission.radioReady?'green':'orange'],['RÜCKFLUG',mission.complete?'READY':'WARTET',mission.complete?'green':'orange']],report);
 }};
}
