// Shared station title and completion tracking for the first two laboratories.
// A visit is NOT a solved task: only the explicit successful action marks it.
import {THREE,box} from './engine.js?v=5.25';
import {nearestTask} from './task-guidance.js?v=1.29';
export function stationTitle(parent,title,{width=2.5,y=2.77,half=8.5,wall=.20,support=false,x=0}={}){
 const distance=(Math.abs(Math.sin(parent.rotation.y))>.5?half-Math.abs(parent.position.x):half-Math.abs(parent.position.z));
 const z=-distance+wall;
 const root=new THREE.Group();root.name='Wandtitel · '+title;root.position.set(x,y,z);parent.add(root);
 const h=.33,canvas=document.createElement('canvas');canvas.width=1440;canvas.height=Math.round(1440*h/width);
 const ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
 const bg=ctx.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#243b49');bg.addColorStop(1,'#111f2c');
 ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);ctx.fillStyle='#86c6ec';ctx.fillRect(0,0,W,Math.max(4,H*.038));
 ctx.strokeStyle='#688798';ctx.lineWidth=3;ctx.strokeRect(2,2,W-4,H-4);
 ctx.font='650 '+Math.floor(H*.54)+'px system-ui';ctx.fillStyle='#f0f6fa';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(title,W/2,H*.52,W*.91);
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
 const plate=new THREE.Mesh(new THREE.PlaneGeometry(width,h),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));plate.position.z=.016;plate.raycast=()=>{};root.add(plate);
 const frame=new THREE.MeshStandardMaterial({color:0x344650,metalness:.38,roughness:.50});
 const back=box(width+.018,h+.018,.026,frame,0,0,-.003);back.castShadow=false;back.raycast=()=>{};root.add(back);
 if(support){// Planetarium: fix the slim wall plate to the existing parapet.
  const length=y-h/2-1.025;for(const s of [-1,1]){const leg=box(.035,length,.035,frame,s*(width/2-.16),-h/2-length/2,-.014);leg.castShadow=false;leg.raycast=()=>{};root.add(leg);}
 }
 return root;
}
export function approachPoint(parent,front=0){
 const q=new THREE.Vector3(0,0,front).applyAxisAngle(new THREE.Vector3(0,1,0),parent.rotation.y).add(parent.position);
 return {x:q.x,z:q.z};
}
export function createStationGuide(){
 const stations=[],byKey=new Map();
 function add(key,{x,z,title}){
  if(byKey.has(key))return byKey.get(key);
  const steps=[];const s={x,z,title,steps,done:()=>steps.length>0&&steps.every(t=>t.done()),text:()=>steps.find(t=>!t.done())?.text??title};
  stations.push(s);byKey.set(key,s);return s;
 }
 function task(station,text,check){
  let completed=false;
  const t={text,done:check??(()=>completed),mark(){completed=true;}};station.steps.push(t);return t.mark;
 }
 function summary(position,fallback='Gehe zur Ausgangstür.'){
  const solved=stations.filter(s=>s.done()).length;
  return solved===stations.length?solved+' / '+stations.length+' Stationen gelöst · '+fallback:solved+' / '+stations.length+' Stationen gelöst · '+nearestTask(position,stations,fallback);
 }
 return {stations,add,task,summary,get count(){return stations.filter(s=>s.done()).length;},get complete(){return stations.length>0&&stations.every(s=>s.done());}};
}
