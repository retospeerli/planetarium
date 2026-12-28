// Rosetta/Philae only: local nucleus, procedurally generated 3D plasma and dust.
// New surface and tail are generated in the browser, no external resources.
import {THREE,box} from './engine.js?v=5.25';
import {mat} from './astro-room.js?v=1.68';
import {createTail} from './rosetta-effects215.js';
const noise3=`
float roHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float roN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(roHash(i),roHash(i+vec3(1,0,0)),f.x),mix(roHash(i+vec3(0,1,0)),roHash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(roHash(i+vec3(0,0,1)),roHash(i+vec3(1,0,1)),f.x),mix(roHash(i+vec3(0,1,1)),roHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float roF(vec3 p){return .54*roN(p)+.28*roN(p*2.03+12.8)+.125*roN(p*4.13-9.6)+.055*roN(p*8.22+7.);}
float roPebble(vec3 p){float n=roN(p*49.);return pow(smoothstep(.43,.87,n),2.3);}
float roHeight(vec3 p){return .0032*roF(p*34.)+.0045*roPebble(p)+.00075*roN(p*287.);}
`;
// The original GLB is untextured. Preserve every triangle, add only a
// nucleus-local granular material (no UVs, no images, no artificial emissive).
function nucleusMaterial(transform){
 const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.93,metalness:0,envMapIntensity:.18,side:THREE.DoubleSide});
 m.name='67P · dunkles Regolith, Gestein und Eis';m.customProgramCacheKey=()=> 'rosetta-nucleus210';
 m.onBeforeCompile=s=>{
  s.uniforms.roTransform={value:transform};
  s.vertexShader='uniform mat4 roTransform; varying vec3 roP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nroP=(roTransform*vec4(position,1.)).xyz;');
  s.fragmentShader='varying vec3 roP;\n'+noise3+'\n'+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float broad=roF(roP*4.2),slabs=roN(roP*22.+vec3(4,7,3)),sand=roF(roP*75.),grain=roN(roP*315.);
   float ice=pow(smoothstep(.72,.94,roF(roP*12.)*.62+roN(roP*45.)*.38),2.0);
   float v=.038+.052*broad+.047*slabs+.038*sand+.018*grain+.041*roPebble(roP);
   diffuseColor.rgb*=mix(vec3(v*1.05,v,v*.94),vec3(.24,.25,.26),ice*.40);
  `);
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   float h=.0019*roF(roP*24.)+.0025*roPebble(roP)+.00037*roN(roP*315.);
   vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
   vec3 rx=cross(sy,normal),ry=cross(normal,sx);float det=dot(sx,rx);
   normal=normalize(abs(det)*normal-sign(det)*(dFdx(h)*rx+dFdy(h)*ry));
  `);
 };
 return m;
}
const TAU=2*Math.PI;
const v3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
// Front-edge control, separate from the rotating deck. The 2-mm inset
// display and physical switch both use the normal laboratory pick system.
function consoleControl(engine,group,w,d,h,toggle){
 const control=new THREE.Group();control.name='Rosetta · bündige Modus-Konsole';control.position.set(.08,h+.002,d/2-.145);group.add(control);
 const bezel=mat(0x29373e,{roughness:.37,metalness:.72}),trim=mat(0x597078,{roughness:.38,metalness:.83});
 const width=Math.min(w-.30,2.65),depth=.278;
 control.add(box(width,.018,depth,bezel,0,.009,0));
 control.add(box(width-.048,.004,depth-.036,trim,0,.020,0));
 const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=252;
 const ctx=canvas.getContext('2d'),texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(8,engine.renderer.capabilities.getMaxAnisotropy());
 const screen=new THREE.Mesh(new THREE.PlaneGeometry(width-.42,.241),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));
 screen.rotation.x=-Math.PI/2;screen.position.set(-.164,.023,0);control.add(screen);
 const switchX=width/2-.18;
 const ring=new THREE.Mesh(new THREE.CylinderGeometry(.089,.089,.018,40),trim);ring.position.set(switchX,.029,0);control.add(ring);
 const ringLit=new THREE.Mesh(new THREE.TorusGeometry(.073,.006,10,48),new THREE.MeshBasicMaterial({color:0x82d6ec,toneMapped:false}));ringLit.rotation.x=-Math.PI/2;ringLit.position.set(switchX,.043,0);control.add(ringLit);
 const rocker=new THREE.Mesh(new THREE.BoxGeometry(.089,.024,.081),mat(0x11191b,{roughness:.48,metalness:.36}));rocker.position.set(switchX,.047,0);control.add(rocker);
 const stripe=new THREE.Mesh(new THREE.BoxGeometry(.062,.004,.014),new THREE.MeshBasicMaterial({color:0x9bdded,toneMapped:false}));stripe.position.set(0,.015,-.014);rocker.add(stripe);
 function refresh(sun){
  const bg=ctx.createLinearGradient(0,0,0,252);bg.addColorStop(0,'#11232b');bg.addColorStop(1,'#071116');ctx.fillStyle=bg;ctx.fillRect(0,0,2048,252);
  ctx.strokeStyle=sun?'#d0a65d':'#47869a';ctx.lineWidth=5;ctx.strokeRect(5,5,2038,242);
  ctx.fillStyle=sun?'#ffdb9b':'#9de5f9';ctx.font='700 60px system-ui';ctx.textBaseline='top';ctx.fillText(sun?'MODUS: SONNENNÄHE (3D-SCHWEIF)':'MODUS: KERN-ANSICHT',35,17,1830);
  ctx.fillStyle='#e2ecf0';ctx.font='500 43px system-ui';ctx.fillText('Massstab: Kometenschweife können 10–100 Mio. km lang sein.',35,101,1940);
  ctx.fillStyle='#acc2c8';ctx.font='500 38px system-ui';ctx.fillText('Im Labor stark verkürzt  ·  Taster: Modus wechseln',35,160,1940);
  ctx.fillStyle=sun?'#ffcf71':'#8de3f7';ctx.beginPath();ctx.arc(1975,53,16,0,TAU);ctx.fill();texture.needsUpdate=true;
  const color=sun?0xffc36a:0x8de3f7;ringLit.material.color.setHex(color);stripe.material.color.setHex(color);rocker.rotation.x=sun?.37:-.37;
 }
 engine.register(control,{solid:false,interactive:true,hoverHint:'Rosetta · Kern / Sonnennähe umschalten',onClick:toggle,interactionReach:3.2});
 return {control,refresh,dispose(){control.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});texture.dispose();control.removeFromParent();}};
}
export function createRosettaSwitch(engine,group,pivot,w,d,h,tableMaterials=[]){
 const root=group.parent,scene=engine.scene;let sun=false,ready=false,tail=null,records=[],canPresent=()=>true;
 // Only the three private table/turntable materials are affected. Leave the
 // light sources, kernel, plasma, dust, other exhibits and console untouched.
 const suppressTable={value:0};
 for(const m of new Set(tableMaterials)){
  const prior=m.onBeforeCompile,cache=m.customProgramCacheKey();
  m.onBeforeCompile=function(s,r){prior.call(this,s,r);s.uniforms.rosettaLocalTable=suppressTable;
   s.fragmentShader='uniform float rosettaLocalTable;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    float localTablePeak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
    outgoingLight*=mix(1.,min(1.,.035/max(.0001,localTablePeak)),rosettaLocalTable);
    #include <opaque_fragment>`);
  };m.customProgramCacheKey=()=>cache+'-rosetta-table211';m.needsUpdate=true;
 }

 // Leave the existing exhibition spotlight alone in kernel mode. The sun
 // demonstration has its own controlled low-intensity key and fill.
 const localLights=new THREE.Group();localLights.name='Rosetta · Licht für Koma und Kern';localLights.visible=false;root.add(localLights);
 const key=new THREE.SpotLight(0xffe5bf,22,9,.39,.55,2),fill=new THREE.PointLight(0xa7cfff,4.0,4,2);
 localLights.add(key,key.target,fill);
 function refresh(){ui.refresh(sun);}
 function setSun(value){sun=!!value;suppressTable.value=sun?1:0;tail?.visible(sun);localLights.visible=sun;refresh();}
 function toggle(){if(!ready){engine.showInteractionNotice('Das Rosetta-Modell wird noch geladen.');return;}if(!sun&&!canPresent()){engine.showInteractionNotice('Beende zuerst den laufenden Einschlagversuch.');return;}setSun(!sun);}
 const ui=consoleControl(engine,group,w,d,h,toggle);
 refresh();
 // A render-scoped lighting transaction is independent of the existing
 // impact controller. No lasting changes to other exhibits' PBR materials,
 // their intensity/visibility or the renderer/quiz/mission state.
 function renderWithLighting(render){
  if(!sun||!ready||!canPresent())return render();
  const lights=[],materials=new Map(),hidden=[],uniforms=new Map(),baseEnv=scene.environmentIntensity;
  try{
   scene.traverse(o=>{
    if(o.isLight&&!localLights.children.includes(o)){lights.push([o,o.intensity]);o.intensity*=.018;}
    if(!o.isMesh||o===key.target)return;
    if(o.name==='Sichtbarer Spotlight-Lichtkegel'){hidden.push([o,o.visible]);o.visible=false;}
    for(let p=o;p;p=p.parent)if(p===group||p===tail.tail||p===localLights)return;
    for(const m of Array.isArray(o.material)?o.material:[o.material])if(m&&!materials.has(m)){
     const color=m.isMeshBasicMaterial&&m.color?m.color.clone():null,emissive=m.emissiveIntensity;
     const exposure=m.userData?.lunarExposure195;if(exposure&&!uniforms.has(exposure)){uniforms.set(exposure,exposure.value);exposure.value*=.035;}
     if(color)m.color.multiplyScalar(.045);if(emissive!==undefined)m.emissiveIntensity*=.018;
     if(color||emissive!==undefined)materials.set(m,{color,emissive});
    }
   });
   scene.environmentIntensity=baseEnv*.025;return render();
  }finally{
   for(const [o,i] of lights)o.intensity=i;for(const [o,v] of hidden)o.visible=v;for(const [u,v] of uniforms)u.value=v;
   for(const [m,s] of materials){if(s.color)m.color.copy(s.color);if(s.emissive!==undefined)m.emissiveIntensity=s.emissive;}
   scene.environmentIntensity=baseEnv;
  }
 }
 return {control:ui.control,toggle,get sun(){return sun;},get ready(){return ready;},get tail(){return tail;},get localLights(){return localLights;},setAvailability(fn){canPresent=fn;},prepareFrame(){if(sun&&!canPresent())setSun(false);},renderWithLighting,
 attach(model){
  if(ready)return;group.updateWorldMatrix(true,true);pivot.updateWorldMatrix(true,true);const inv=pivot.matrixWorld.clone().invert();
  model.traverse(mesh=>{if(mesh.isMesh){const transform=inv.clone().multiply(mesh.matrixWorld),original=mesh.material,m=nucleusMaterial(transform);records.push({mesh,original,mat:m});mesh.material=Array.isArray(original)?original.map(()=>m):m;}});
  const bounds=new THREE.Box3().setFromObject(model);tail=createTail(engine,root,pivot,model,bounds);
  const center=bounds.getCenter(v3()),dir=v3(-(engine.roomHalfX??15)+.76,7.12,14.4-.80).sub(center).normalize();
  // Local sunlight comes from the anti-tail side above the nucleus, angled
  // so that recesses remain readable. The in-room light is not a visible lamp.
  key.position.copy(center).addScaledVector(dir,-1.15).add(v3(0,2.25,0));key.position.x=Math.min((engine.roomHalfX??15)-.2,key.position.x);key.target.position.copy(center);
  fill.position.copy(center).add(v3(-.95,.65,1.20));ready=true;setSun(false);
 },update(dt){tail?.update(dt);},dispose(){setSun(false);tail?.dispose();for(const r of records){r.mesh.material=r.original;r.mat.dispose();}records=[];ui.dispose();localLights.removeFromParent();}};
}
