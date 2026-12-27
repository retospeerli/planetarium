// Four independent seasonal photographs, borrowed from the same image bank as
// the main Earth. Only the day/night sphere gets clouds and the real night map.
import {THREE} from './engine.js?v=5.25';
import {litMaterial} from './astro-room.js?v=1.68';
import {softenTerminator} from './level1-exhibit169.js?v=1.79';
import {exhibitLabel} from './exhibit-controls174.js?v=1.80';
export const SEASON_DISPLAY=Object.freeze([
 {name:'Winter',month:0},{name:'Frühling',month:3},{name:'Sommer',month:5},{name:'Herbst',month:8}
]);
function sphere(r,mat){const o=new THREE.Mesh(new THREE.SphereGeometry(r,96,64),mat);o.castShadow=false;o.receiveShadow=false;return o;}
function sunDirection(table){return new THREE.Vector3(-.82,.20,.61).normalize().applyAxisAngle(new THREE.Vector3(0,1,0),table.rotation.y);}
export function seasonGlobes(table,bank){
 const globes=[],r=.30,dir=sunDirection(table);
 for(const [i,s] of SEASON_DISPLAY.entries()){
  const material=litMaterial(bank.get(new Date(2004,s.month,15,12)),{earth:true,earthExhibit:true});
  material.uniforms.sunDir.value.copy(dir);
  const globe=sphere(r,material);globe.name='Erde · '+s.name+' · ohne Wolken';globe.position.set((i-1.5)*.96,.835+r,-.17);globe.rotation.set(0,.3,.18);table.add(globe);globes.push(globe);
  exhibitLabel(table,s.name,(i-1.5)*.96,.809,.26,.78,.145);
 }
 function update(dt){for(const g of globes)g.rotation.y+=dt*.16;}
 return {globes,update};
}
export function dayNightGlobe(table,bank,cloudMap,night){
 const root=new THREE.Group();root.name='Erde · Tag und Nacht · freier Globus';root.position.set(.28,1.23,-.08);table.add(root);
 const radius=.40,dir=sunDirection(table);
 const body=softenTerminator(litMaterial(bank.get(new Date()),{earth:true,night})),cloud=softenTerminator(litMaterial(bank.get(new Date()),{cloud:cloudMap,cloudOnly:true}));
 body.uniforms.sunDir.value.copy(dir);cloud.uniforms.sunDir.value.copy(dir);cloud.uniforms.alpha.value=.82;
 const globe=sphere(radius,body),clouds=sphere(radius*1.008,cloud);globe.name='Erde · Tageskarte und Nachtlichter';clouds.name='Erde · Original-Wolkenkarte';clouds.renderOrder=1;root.add(globe,clouds);
 root.rotation.z=-23.5*Math.PI/180;let time=0;
 function update(dt){globe.rotation.y+=dt*.19;clouds.rotation.y+=dt*.193;time+=dt;if(time>.65){body.uniforms.day.value=bank.get(new Date());time=0;}}
 return {root,globe,clouds,update};
}
