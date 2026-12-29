// Render-only upgrade for Level 4's three original repair stations.
// All original mission roots, hit proxies, collision boxes, connector and hatch
// transforms, GLB articulation nodes, and the damaged/intact swap are retained.
import * as THREE from 'three';
import {createSolarMaps} from './moon-solar-textures220.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),PI=Math.PI,TAU=2*PI;
function bevelBox(w,h,d,r=.025){
 r=Math.min(r,w*.18,h*.18,d*.18);
 const x=w/2-r,y=h/2-r,s=new THREE.Shape();
 s.moveTo(-x,-y);s.lineTo(x,-y);s.lineTo(x,y);s.lineTo(-x,y);s.closePath();
 const g=new THREE.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:2,steps:1,curveSegments:1});
 g.translate(0,0,-d/2+r);g.computeVertexNormals();return g;
}
export function upgradeMoonSolar(level,renderer,envMap){
 const units=level.solar.units,entrySet=new Set(units.flatMap(u=>[u.ex,u.good]).filter(Boolean));
 const maps=createSolarMaps(renderer),materials=[],geometries=new Set(),groups=[],originals=new Map(),displays=[],attached=new Set();let disposed=false;
 function material(name,color,metalness,roughness,texture=null,extra={}){
  const m=new THREE.MeshPhysicalMaterial({color,metalness,roughness,envMap,envMapIntensity:1.15,...texture,...extra});
  m.name=name;materials.push(m);return m;
 }
 function cells(name,texture){
  const m=material(name,0x162b4d,.85,.14,texture,{clearcoat:1,clearcoatRoughness:.06,iridescence:.65,iridescenceIOR:1.4,iridescenceThicknessRange:[170,385],normalScale:new THREE.Vector2(.42,.42)});
  // Full measured-looking pigment already lives in the atlas. Avoid double
  // tinting its silver buses with the nominal blue base colour.
  m.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
    vec4 solarTexel=texture2D(map,vMapUv);
    diffuseColor.rgb=solarTexel.rgb;
    diffuseColor.a*=solarTexel.a;
   `).replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.indirectDiffuse+=diffuseColor.rgb*.035;');
  };
  m.customProgramCacheKey=()=> 'moon220-triple-junction';return m;
 }
 const solarSmall=cells('GaAs-Solarzellen · Deckglas / Antireflex',maps.small),solarLarge=cells('GaAs · einzelne Solarmodule',maps.large);
 const carbon=material('Kohlefaser / eloxierter Rahmen',0x2a2e35,.82,.32,maps.carbon,{normalScale:new THREE.Vector2(.6,.6)});
 const titanium=material('Titan · gebürstet',0xa3afb7,.85,.30,maps.metal,{normalScale:new THREE.Vector2(.42,.42)});
 const silver=material('Edelstahl · Steckverbinder und Achse',0xc0c8ce,.88,.25,maps.metal,{normalScale:new THREE.Vector2(.35,.35)});
 const dark=material('Eloxiertes Antriebsgehäuse',0x3e464e,.78,.34,maps.metal);
 const dusty=material('Basisflansch · Regolithstaub',0x77746d,.08,.91,maps.metal);
 const damaged=material('Mechanisch beschädigte Struktur',0x554b44,.63,.54,maps.metal);
 const gold=material('Kapton · MLI-Unterseite',0xd19332,.83,.29,maps.foil,{clearcoat:.28,normalScale:new THREE.Vector2(.58,.58)});
 const braid=material('Geflochtener Hochstrom-Kabelmantel',0x303338,.33,.54,maps.braid,{normalScale:new THREE.Vector2(.7,.7)});
 const rubber=material('Dichtung / Isolator',0x15191b,.03,.81);
 const warning=material('EVA · Griff / Anschlussmarkierung',0xe6aa45,.32,.43);
 // Preserve all the original repair raycast shapes. Three.js raycasts a mesh
 // whose *material* is invisible (as with the original GLB hit proxy).
 const invisible=new THREE.MeshBasicMaterial({visible:false});materials.push(invisible);
 function change(o,m,g=null){
  if(!originals.has(o))originals.set(o,{material:o.material,geometry:o.geometry});
  if(g){o.geometry=g;geometries.add(g);}o.material=m;
 }
 function hide(o){change(o,invisible);}
 function group(parent,name){const g=new THREE.Group();g.name=name;parent.add(g);groups.push(g);return g;}
 function mesh(parent,g,m,x=0,y=0,z=0){const o=new THREE.Mesh(g,m);geometries.add(g);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;o.raycast=()=>{};parent.add(o);return o;}
 function box(p,w,h,d,m,x=0,y=0,z=0,r=0){return mesh(p,r?bevelBox(w,h,d,r):new THREE.BoxGeometry(w,h,d),m,x,y,z);}
 function cyl(p,r,h,m,x=0,y=0,z=0,axis='y',segments=40,r2=r){
  const o=mesh(p,new THREE.CylinderGeometry(r2,r,h,segments),m,x,y,z);if(axis==='z')o.rotation.x=PI/2;if(axis==='x')o.rotation.z=PI/2;return o;
 }
 function rod(p,a,b,r,m,segments=16){const d=b.clone().sub(a),o=cyl(p,r,d.length(),m,...a.clone().lerp(b,.5).toArray(),'y',segments);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o;}
 function pipe(p,points,r,m){return mesh(p,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),48,r,10,false),m);}
 function ring(p,inner,outer,m,x,y,z,axis='z'){const o=mesh(p,new THREE.RingGeometry(inner,outer,64),m,x,y,z);if(axis==='y')o.rotation.x=-PI/2;return o;}
 function bolt(p,x,y,z,axis='z',r=.08){
  cyl(p,r*1.32,r*.27,dark,x,y,z,axis,16);cyl(p,r,r*.55,silver,x+(axis==='x'?r*.34:0),y+(axis==='y'?r*.34:0),z+(axis==='z'?r*.34:0),axis,6);
 }
 function replaceSmall(ex){
  const node=ex.modelHolder.getObjectByName('SolarPanel_Panel'),body=ex.modelHolder.getObjectByName('SolarPanel_Body'),foundation=ex.modelHolder.getObjectByName('SolarPanel_Foundation');
  if(!node||!body||!foundation){console.warn('Mondsolar: kleine Original-Artikulation nicht gefunden');return false;}
  // Source GLB uses centimetre-like local axes (Z is up for pedestal, +Z
  // normal for moving wing). Its original exact hinge and fit stay untouched.
  for(const g of [node,body,foundation])g.traverse(o=>{if(o.isMesh)hide(o);});
  const wing=group(node,'GaAs · schlanker Kohlefaserflügel');
  box(wing,18,14,.48,carbon,0,0,.55,.095);
  const panel=mesh(wing,new THREE.PlaneGeometry(17.64,13.64),solarSmall,0,0,.803);panel.castShadow=false;
  // Fine rim, drainage-free glass tray and rear structural spars.
  for(const x of [-8.91,8.91])box(wing,.18,13.99,.67,titanium,x,0,.58,.035);
  for(const y of [-6.91,6.91])box(wing,17.82,.18,.67,titanium,0,y,.58,.035);
  for(let i=-3;i<=3;i++)box(wing,.31,13.55,.30,carbon,i*2.39,0,.19,.035);
  for(const y of [-5.4,-1.8,1.8,5.4])box(wing,17.6,.30,.32,dark,0,y,.11,.04);
  for(const x of [-7.8,-4.8,4.8,7.8])for(const y of [-6.90,6.9])bolt(wing,x,y,.83,'z',.075);
  // Moving-side yoke and cable strain relief attached to the original hinge.
  box(wing,6.4,.7,.68,titanium,0,0,-.20,.085);
  for(const x of [-2.6,2.6])cyl(wing,.58,.50,silver,x,0,-.20,'x',32);
  pipe(wing,[V(1.6,0,-.27),V(2.1,-.8,-.20),V(2.95,-1.45,.0),V(3.2,-3.0,.08)],.105,braid);
  const base=group(foundation,'Runde verschraubte SADA-Fundamentplatte');
  cyl(base,8.0,.85,dark,0,0,.425,'z',80);cyl(base,7.85,.16,titanium,0,0,.93,'z',80);
  ring(base,7.42,7.98,dusty,0,0,1.017);
  for(let i=0;i<12;i++){const a=i*TAU/12;bolt(base,7.24*Math.cos(a),7.24*Math.sin(a),1.04,'z',.24);}
  cyl(base,2.28,.32,titanium,0,0,1.13,'z',64);
  const stand=group(node.parent,'2-Achsen SADA · Drehkranz und Gabel');
  cyl(stand,2.10,.45,dark,0,0,1.35,'z',64);cyl(stand,1.92,.27,silver,0,0,1.69,'z',64);
  // The original pivot is Z=7; at 25° solar elevation the old broad shoulder
  // projected through the active face (local Z=.803). Taper below the hinge.
  cyl(stand,1.65,3.12,titanium,0,0,3.36,'z',48,1.15);
  cyl(stand,1.77,.15,dark,0,0,2.05,'z',48);
  cyl(stand,1.35,.15,dark,0,0,4.80,'z',48);
  cyl(stand,1.10,.15,dark,0,0,5.25,'z',48);
  cyl(stand,1.15,.78,titanium,0,0,5.28,'z',48,.78);
  cyl(stand,.83,.68,dark,0,0,5.66,'z',48);cyl(stand,.60,.27,silver,0,0,6.13,'z',40);
  cyl(stand,.54,.66,titanium,0,0,6.40,'z',40,.40);
  for(const side of [-1,1]){
   rod(stand,V(side*1.12,0,4.58),V(side*3.3,0,6.76),.48,titanium,24);
   cyl(stand,.48,.64,dark,side*3.32,0,6.95,'x',40);
   cyl(stand,.37,.72,silver,side*3.45,0,6.95,'x',40);
   for(const z of [2.5,3.95])rod(stand,V(side*.90,0,z),V(side*3.65,0,1.05),.15,titanium);
  }
  cyl(stand,.39,7.25,silver,0,0,6.98,'x',32);
  pipe(stand,[V(0,-2.8,1.05),V(1.9,-1.7,1.25),V(1.55,-.5,3.6),V(.85,-.38,5.45),V(2.8,-.30,6.16),V(3.3,-.12,6.75)],.13,braid);
  for(const [x,z] of [[1.65,2.4],[1.46,3.8],[1.05,5.1]])box(stand,.48,.29,.20,silver,x,-.42,z,.045);
  return true;
 }
 function solarFace(uv,i){const x=uv.getX(i),y=uv.getY(i);return x>=.001&&x<=.158&&y>=.592&&y<=.750;}
 function replaceLarge(ex,broken){
  const selected=ex.modelHolder.getObjectByName(broken?'LargeSolarPanelArrayDamaged':'FoundationElement');
  if(!selected){console.warn('Mondsolar: grosser Originalknoten fehlt');return false;}
  selected.traverse(o=>{
   if(!o.isMesh)return;
   if(!(/SolarPanelArray_LargeSolarPanelArray/.test(o.name)||/LargeSolarPanelArrayDamaged_/.test(o.name))){change(o,titanium);return;}
   // The original atlas has a precisely identified square cell island. Split
   // the original intact/damaged geometry by UV island; all bent faces, missing
   // leaves, rotation axes and fit remain exactly where the source puts them.
   const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(),uv=g.attributes.uv;
   if(!uv){g.dispose();return;}
   const fixed=[],active=[];
   for(let i=0;i<uv.count;i+=3){
    if(solarFace(uv,i)&&solarFace(uv,i+1)&&solarFace(uv,i+2)){
     for(let j=i;j<i+3;j++){uv.setXY(j,THREE.MathUtils.clamp((uv.getX(j)-.0015)/.15574,0,1),THREE.MathUtils.clamp(1-(uv.getY(j)-.59305)/.15574,0,1));active.push(j);}
    }else fixed.push(i,i+1,i+2);
   }
   if(!active.length){g.dispose();change(o,broken?damaged:carbon);return;}
   g.clearGroups();g.setIndex(fixed.concat(active));g.addGroup(0,fixed.length,0);g.addGroup(fixed.length,active.length,1);uv.needsUpdate=true;
   // Existing frame geometry and all individual module edges are retained.
   change(o,[broken?damaged:carbon,solarLarge],g);
   o.userData.solarCells220=active.length/6;
  });
  if(!broken){
   const foundation=selected.getObjectByName('FoundationElement_LargeSolarPanelArray_0');
   if(foundation){const g=group(foundation.parent,'SADA · geschraubter Fundamentflansch');
    cyl(g,.67,.075,dark,0,0,.045,'z',64);ring(g,.60,.67,dusty,0,0,.084);
    for(let i=0;i<10;i++){const a=i*TAU/10;bolt(g,.55*Math.cos(a),.55*Math.sin(a),.086,'z',.047);}
    pipe(g,[V(.31,-.39,.14),V(.44,-.32,1.1),V(.44,-.35,3.3),V(.31,-.23,4.06)],.045,braid);
    for(const z of [.5,1.6,2.7,3.7])box(g,.10,.075,.09,silver,.44,-.35,z,.014);
   }
  }
  return true;
 }
 function makeDisplay(hatch,index){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=400;const ctx=canvas.getContext('2d'),texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());materials.push({dispose:()=>texture.dispose()});
  const face=new THREE.MeshBasicMaterial({map:texture,toneMapped:false});materials.push(face);
  box(hatch,.67,.28,.032,dark,.48,.177,-.027,.012);
  const o=mesh(hatch,new THREE.PlaneGeometry(.629,.246),face,.48,.177,-.045);o.rotation.y=PI;o.castShadow=false;o.receiveShadow=false;
  let old='';
  return (phase,unit)=>{
   const key=phase==='repair'?'repair-'+(unit.time<2.1?'open':'test'):phase;if(key===old)return;old=key;
   const ok=phase==='done',repair=phase==='repair',c=ok?'#6cf5ba':repair?'#ffd485':'#ff7c6c';
   ctx.fillStyle='#06151b';ctx.fillRect(0,0,1024,400);
   ctx.strokeStyle='#224551';ctx.lineWidth=6;ctx.strokeRect(9,9,1006,382);
   ctx.font='600 48px monospace';ctx.fillStyle='#b3d6dd';ctx.fillText('PDCU 0'+(index+1),42,76);
   ctx.fillStyle=c;ctx.font='700 57px monospace';ctx.fillText(ok?'ONLINE':repair?'SERVICE':'FAULT',42,156);
   ctx.fillStyle='#e9f7fa';ctx.font='600 61px monospace';ctx.fillText(ok?'28.0 V  '+(index===1?'4.8 kW':'1.2 kW'):repair?'VERBINDUNG PRÜFEN':'0.0 V     0 W',42,246);
   ctx.fillStyle=c;ctx.font='500 34px monospace';ctx.fillText(ok?'SOLAR ARRAY / OK':repair?'CONNECTOR / CHECK':'STECKVERBINDUNG OFFEN',42,324);ctx.fillStyle='#77909a';ctx.font='27px monospace';ctx.fillText('SIM',904,355);
   texture.needsUpdate=true;
  };
 }
 function service(u,index){
  const base=u.boxBody,cabinet=base.parent,hatch=u.hatch;
  // Keep the old body and door hit geometry, but render only the new housing.
  base.children.filter(o=>o.isMesh&&o.geometry.type==='BoxGeometry').forEach(hide);
  [...hatch.children].filter(o=>o.isMesh).forEach(hide);
  const shell=group(cabinet,'PDCU · gefrästes Avionik-Gehäuse');
  box(shell,.93,.12,.70,gold,0,.15,0,.026);
  box(shell,.88,.68,.087,titanium,0,.56,.30,.027);
  for(const x of [-.405,.405]){
   box(shell,.11,.72,.63,titanium,x,.56,0,.019);
   // Thin parallel heatsink fins, entirely inside the old cabinet envelope.
   for(let j=0;j<10;j++)box(shell,.055,.042,.47,dark,Math.sign(x)*.441,.30+j*.057,.025,.009);
   for(const y of [.285,.86])bolt(shell,x,y,.333,'z',.018);
  }
  box(shell,.94,.105,.70,dark,0,.944,0,.024);box(shell,.86,.065,.65,titanium,0,1.010,0,.013);
  box(shell,.85,.07,.58,carbon,0,.225,0,.012);
  for(const x of [-.39,.39]){box(shell,.06,.09,.68,silver,x,.16,0,.012);bolt(shell,x,.94,-.324,'y',.022);}
  // Retain the original recess, electrical socket, animated connector and loom.
  base.children.filter(o=>o.isMesh&&o.geometry.type==='CylinderGeometry'&&o.material!==u.led&&o.material.color!==u.led.color).forEach(o=>change(o,silver));
  u.connector.traverse(o=>{if(o.isMesh)change(o,o.geometry.type==='TorusGeometry'?rubber:silver);});
  const plug=group(u.connector,'Verriegelungsring / Hochstromstecker');cyl(plug,.066,.048,titanium,0,0,-.055,'z',16);cyl(plug,.056,.020,gold,0,0,-.083,'z',24);
  change(u.cable,braid);
  for(const c of u.root.children)if(c.isMesh&&c.geometry.type==='TubeGeometry')change(c,braid);
  // All the new door parts rotate with the original 1.40 rad hinge.
  const door=group(hatch,'PDCU · mechanische Serviceklappe');
  box(door,.93,.72,.06,titanium,.48,0,.004,.018);
  box(door,.86,.64,.014,dark,.48,0,-.031,.009);
  for(const x of [.055,.905])for(const y of [-.31,.31])bolt(door,x,y,-.037,'z',.017);
  for(const y of [-.22,.23])cyl(door,.034,.105,silver,0,y,.025,'y',18);
  // U-shaped glove handle, safely within old handle depth.
  rod(door,V(.31,-.18,-.032),V(.31,-.18,-.067),.017,silver);
  rod(door,V(.31,-.18,-.067),V(.65,-.18,-.067),.022,warning);
  rod(door,V(.65,-.18,-.067),V(.65,-.18,-.032),.017,silver);
  box(door,.085,.10,.019,titanium,.82,-.17,-.047,.008);
  const red=material('FAULT',0x56201b,.1,.35,null,{emissive:0xff432a,emissiveIntensity:0});
  const green=material('ONLINE',0x173e2a,.1,.35,null,{emissive:0x45ff94,emissiveIntensity:0});
  cyl(door,.022,.018,red,.12,-.06,-.046,'z',24);cyl(door,.022,.018,green,.20,-.06,-.046,'z',24);
  const screen=makeDisplay(door,index);
  // External cable glands are visual only and use the existing cable route.
  cyl(shell,.071,.067,silver,0,.16,.35,'z',16);
  displays.push(()=>{screen(u.phase,u);red.emissiveIntensity=u.phase==='fault'?.9:u.phase==='repair'?.30:0;green.emissiveIntensity=u.phase==='done'?1.1:0;});
  if(u.turntable){
   // Original turntable and all collision bounds retain their geometry.
   for(const o of u.turntable.children)if(o.isMesh)change(o,o.geometry.type==='CylinderGeometry'&&o.geometry.parameters.radiusTop<.07?silver:dark);
   for(const o of u.turntable.parent.children)if(o.isMesh)change(o,dark);
   ring(group(u.turntable,'Staubsaum · Drehkranz'),1.87,1.94,dusty,0,.003,0,'y');
  }
 }
 units.forEach(service);
 function attach(ex){
  if(disposed||attached.has(ex)||!entrySet.has(ex)||!ex.modelHolder)return;
  const unit=units.find(u=>u.ex===ex||u.good===ex);
  const ok=unit.good?replaceLarge(ex,unit.ex===ex):replaceSmall(ex);
  if(ok)attached.add(ex);
 }
 function update(){if(!disposed)for(const f of displays)f();}
 update();
 return {owns:ex=>entrySet.has(ex),attach,update,get attached(){return attached.size;},dispose(){
  if(disposed)return;disposed=true;
  for(const [o,state] of originals){o.material=state.material;o.geometry=state.geometry;delete o.userData.solarCells220;}
  for(const g of groups)g.removeFromParent();
  for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const set of Object.values(maps))for(const t of Object.values(set))t.dispose();
  originals.clear();attached.clear();
 }};
}
