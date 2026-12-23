import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const src=read('level2.js'),index=read('index.html');
assert(src.includes("from './engine.js?v=5.25'"));
assert(src.includes("from './wall-video.js?v=1.15'"));
assert(index.includes("import('./level2.js?v=1.18')"));
assert(index.includes("engine.canvas.addEventListener('eclipse-info',openEclipseInfo)")&&index.includes("level!==2||engine.dialogOpen"));
assert(src.includes("engine.canvas.dispatchEvent(new Event('eclipse-info'))"));
assert(!/Licht- und Optik-Wiki|TÜRKIS: KERNSCHATTEN|BERNSTEIN: HALBSCHATTEN/.test(src));
assert(src.includes('engine.completeLevel()')&&src.includes('floorEarthMarker.position.set(earth.position.x,0,earth.position.z)'));
assert(src.includes('physicalSurface:true')&&src.includes('rays.visible=on&&!started'));
assert(src.includes('inner?0xe9b66c:0x72dcd6'));
class Vec {
 constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z});}
 clone(){return new Vec(this.x,this.y,this.z);}
 add(v){this.x+=v.x;this.y+=v.y;this.z+=v.z;return this;}
 addScaledVector(v,s){return this.add(v.clone().multiplyScalar(s));}
 multiplyScalar(s){this.x*=s;this.y*=s;this.z*=s;return this;}
 divideScalar(s){return this.multiplyScalar(1/s);}
 negate(){return this.multiplyScalar(-1);}
 dot(v){return this.x*v.x+this.y*v.y+this.z*v.z;}
 length(){return Math.hypot(this.x,this.y,this.z);}
 distanceTo(v){return this.clone().addScaledVector(v,-1).length();}
}
const {P,pose,contact}=Function('Vec','const PI=Math.PI,TAU=2*PI,RAD=PI/180;const V=(...a)=>new Vec(...a);'+src.slice(src.indexOf('export const ECLIPSE_TABLE='),src.indexOf('// Gemeinsame Kugeltangenten')).replaceAll('export ','')+';return {P:ECLIPSE_TABLE,pose:eclipseTablePose,contact:eclipseTableContact};')(Vec);
const half=9, earthX=P.sunX+P.distance;
assert.equal(P.tableWidth,4.90);assert.equal(P.tableDepth,2.45);
assert(earthX>P.tableWidth/4&&earthX+P.orbit+P.moonRadius<P.tableWidth/2);
assert(P.sunX-P.sunRadius>-P.tableWidth/2&&P.orbit+P.moonRadius<P.tableDepth/2);
assert(P.tableX-P.tableDepth/2>-half+.85,'Gehstreifen West');
assert(P.tableX+P.tableDepth/2<-(3.8+.95)-.75,'Gehstreifen zum Hauptmodell');
assert(P.tableZ-P.tableWidth/2>-half+1.5);
const origin=new Vec(earthX,P.height,0);
const close=(a,b,tol=1e-9)=>assert(Math.abs(a-b)<tol,`${a} != ${b}`);
for(const mode of ['solar','lunar']){
 const start=pose(P,0,mode,origin),mid=pose(P,P.duration/2,mode,origin),end=pose(P,P.duration,mode,origin);
 close((end.days-start.days)*24,8);close(end.earthSpin-start.earthSpin,2*Math.PI*(8/24)/P.earthSpin);
 close(end.mean-start.mean,2*Math.PI*(8/24)/P.moonMonth);
 close(end.a-start.a,2*Math.PI*(8/24)/P.year);
 assert(!contact(P,start,mode)&&contact(P,mid,mode)&&!contact(P,end,mode));
 assert(mid.earth.distanceTo(origin)<1e-10);
 assert(mode==='solar'?mid.moon.x<mid.earth.x:mid.moon.x>mid.earth.x);
 let count=0;
 for(let i=0;i<=800;i++){
  const t=P.duration*i/800, p=pose(P,t,mode,origin);
  close(p.earth.distanceTo(p.moon),P.orbit);close(p.physicalEarth.distanceTo(p.physicalMoon),p.moonDistance,1e-6);
  assert(p.moonDistance>350000&&p.moonDistance<370000);
  if(contact(P,p,mode))count++;
 }
 const hours=count/800*8;assert(hours>1&&hours<8);
 console.log(`PASS V1.18: ${mode} – globale Kontaktphase ca. ${hours.toFixed(2)} h; 8 h gemeinsamer Zeitmassstab, Keplerbahn, Erdrotation, Erdumlauf, reale Schattengeometrie.`);
}
console.log('PASS V1.18: neue Tischgeometrie, Rundgang, Info-Dialog, Schattenlinien, bisheriger Ausgang und Level-2-Integration.');
