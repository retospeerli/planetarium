// 3D tabletop impact scenes. No video or baked explosion: live terrain
// vertices, ballistic fragments and dust update with the simulation clock.
import {THREE,box} from './engine.js?v=5.25';
import {V,mat,panel,button} from './astro-room.js?v=1.68';
import {LINNE_EXTENT} from './linne-height188.js';
import {createImpactConsole} from './impact-console198.js?v=2.05';
import {makeDensePlume} from './impact-plume198.js';
import {makeImpactThermal,MELT_BURST} from './impact-thermal202.js?v=2.09';
import {onMoonField,lunarRange,lunarLaunch,lunarGround,offFieldLife,createSecondaries} from './lunar-ejecta208.js?v=2.09';
import {WORLDS,FIELD_SIZE,IMPACT_R,modelScale,scaledGravity,craterSample,ejectaVelocity,ballistic,IMPACT_END,WEATHER_END,APPROACH_END,shockRadius,random,smooth,clamp,groundNoise} from './impact-physics.js?v=1.88';
import {makeEarthAtmosphere,createImpactAudio} from './impact-effects.js?v=2.03';
import {makeProceduralPBR,makeMeltCracks} from './procedural-pbr193.js';
import {makeImpactForest,makeShockDome,makeMoonHorizon} from './impact-visual198.js?v=2.05';
import {surfaceMaps,burnMaterial,lunarSurfaceMaterial,frontRadius,regolithRay,noise,fbm} from './impact-material198.js?v=2.03';
import {impactRate,ejectaAngle,launchVelocity,descendingContact} from './impact-motion205.js';
import {makeBarringerScan} from './barringer-scan195.js?v=2.09';
const TAU=2*Math.PI,H=FIELD_SIZE/2,DECK=.006;
function mesh(root,geometry,material,x=0,y=0,z=0){const o=new THREE.Mesh(geometry,material);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;root.add(o);return o;}
function rockGeo(seed=2){
 const g=new THREE.IcosahedronGeometry(1,1),p=g.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=1+.21*Math.sin(x*9+y*7+z*10+seed)+.08*Math.cos(x*17-z*13+seed);p.setXYZ(i,x*r,y*r*.65,z*r);}
 g.computeVertexNormals();return g;
}
function glowTexture(){
 const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);
 g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.14,'rgba(255,246,220,.84)');g.addColorStop(.39,'rgba(255,180,80,.35)');g.addColorStop(1,'rgba(255,128,20,0)');
 x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);
}
// A natural, broken dust cloud rather than an opaque sphere: perspective-
// sized particles with irregular soft lobes, independent opacity and colour.
function makeDust(root,kind,count,renderer){
 const p=new Float32Array(count*3),size=new Float32Array(count),alpha=new Float32Array(count),seeds=new Float32Array(count);
 const g=new THREE.BufferGeometry(),attr=(id,a,n)=>g.setAttribute(id,new THREE.BufferAttribute(a,n).setUsage(THREE.DynamicDrawUsage));
 attr('position',p,3);attr('aSize',size,1);attr('aAlpha',alpha,1);attr('aSeed',seeds,1);
 const randomSeed=random(WORLDS[kind].seed+36);for(let i=0;i<count;i++)seeds[i]=randomSeed()*1000;
 const pixels=renderer.getDrawingBufferSize(new THREE.Vector2()).y;
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,blending:THREE.NormalBlending,uniforms:{pixels:{value:pixels},dustColor:{value:new THREE.Color(kind==='earth'?0xbba083:0xb6b4ac)}},
  vertexShader:`attribute float aSize,aAlpha,aSeed;uniform float pixels;varying float opacity,vSeed;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);opacity=aAlpha;vSeed=aSeed;gl_Position=projectionMatrix*mv;gl_PointSize=clamp(aSize*pixels/max(0.5,-mv.z),1.,150.);}`,
  fragmentShader:`uniform vec3 dustColor;varying float opacity,vSeed;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7))+vSeed)*43758.5453);}float n(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}void main(){vec2 p=gl_PointCoord*2.-1.;float d=length(p);float shape=1.-smoothstep(.13,1.,d+(.5-n(p*4.))*0.31);float a=shape*shape*opacity*(.48+.52*n(p*6.));if(a<.005)discard;gl_FragColor=vec4(dustColor*(.79+.33*n(p*3.)),a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`});
 const o=new THREE.Points(g,m);o.frustumCulled=false;o.renderOrder=2;o.visible=false;root.add(o);
 return {o,count,set(i,x,y,z,s,a){p[3*i]=x;p[3*i+1]=y;p[3*i+2]=z;size[i]=s;alpha[i]=a;},flush(){for(const id of ['position','aSize','aAlpha'])g.attributes[id].needsUpdate=true;},hide(){o.visible=false;}};
}
export function buildImpactWorld(engine,parent,kind,{x,z,onObserved=()=>{},onWeathered=()=>{},onReset=()=>{},reflection=null,roomBounds={minX:-15,maxX:15,minZ:-16.8,maxZ:14.4}}){
 const w=WORLDS[kind],earth=w.air,rng=random(w.seed),root=new THREE.Group();root.name=w.crater+' · Einschlagmodell';root.position.set(x,0,z);parent.add(root);
 const steel=mat(0x53616b,{metalness:.66,roughness:.43}),dark=mat(0x202a31,{metalness:.35,roughness:.67}),edge=mat(0x727e83,{metalness:.61,roughness:.4});
 // Flush, recessed geological fields. The room floor has matching openings.
 // Narrow retaining walls extend down, never upwards into the view.
 for(const sign of [-1,1]){
  root.add(box(.045,1.4,FIELD_SIZE+.09,steel,sign*(H+.0225),-.70,0));
  root.add(box(FIELD_SIZE+.09,1.4,.045,steel,0,-.70,sign*(H+.0225)));
  root.add(box(.042,.008,FIELD_SIZE+.09,edge,sign*(H+.0225),-.004,0));
  root.add(box(FIELD_SIZE+.09,.008,.042,edge,0,-.004,sign*(H+.0225)));
 }
 root.updateWorldMatrix(true,true);
 const field=new THREE.Group();field.position.y=DECK;root.add(field);
 const terrainMaps=surfaceMaps(earth?'earth':'moon',earth?768:1536,w.seed),fine=terrainMaps,soil=terrainMaps.map,normal=terrainMaps.normalMap;
 const scorchMaps=earth?surfaceMaps('char',512,w.seed+11):null,desertMaps=earth?surfaceMaps('desert',768,w.seed+42):null;
 const segments=earth?144:256;
 const geo=new THREE.PlaneGeometry(FIELD_SIZE,FIELD_SIZE,segments,segments);geo.rotateX(-Math.PI/2);
 const lunarHeights=earth?null:new THREE.DataTexture(new Float32Array((segments+1)**2),segments+1,segments+1,THREE.RedFormat,THREE.FloatType);
 if(lunarHeights){lunarHeights.minFilter=lunarHeights.magFilter=THREE.NearestFilter;lunarHeights.needsUpdate=true;}
 const lunarUniforms=earth?null:{lunarHeights:{value:lunarHeights},lunarOrigin:{value:new THREE.Vector3(x,DECK,z)}};
 const pos=geo.attributes.position,colors=new Float32Array(pos.count*3),burnMask=new Float32Array(pos.count);
 geo.setAttribute('color',new THREE.BufferAttribute(colors,3).setUsage(THREE.DynamicDrawUsage));geo.setAttribute('impactBurn',new THREE.BufferAttribute(burnMask,1).setUsage(THREE.DynamicDrawUsage));pos.setUsage(THREE.DynamicDrawUsage);
 const secondaries=earth?null:createSecondaries(geo,lunarHeights,segments);
 const staticData=new Float32Array(pos.count*4);for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);staticData[i*4]=fbm(x*.72,z*.72,w.seed);staticData[i*4+1]=noise(x*23,z*23,w.seed+29);staticData[i*4+2]=noise(x*5.1,z*5.1,w.seed+5);staticData[i*4+3]=earth?0:regolithRay(x,z);}
 const surfaceU={uAge:{value:0},uMeltHeat:{value:0},uWet:{value:0},uForm:{value:0},uShock:{value:0}};
 const groundMat=new THREE.MeshStandardMaterial({color:0xffffff,map:soil,normalMap:normal,roughnessMap:fine.roughnessMap,normalScale:new THREE.Vector2(earth?.67:.40,earth?.67:.40),vertexColors:true,roughness:.96,metalness:0,envMapIntensity:earth?.12:0,side:THREE.DoubleSide});
 // The micro-bump detail is included in the multi-octave tangent-space normal.
 // Keep the independent height map as well (Three prioritises tangent normals).
 if(!earth){groundMat.bumpMap=terrainMaps.bumpMap;groundMat.bumpScale=.009;}
 if(earth)burnMaterial(groundMat,scorchMaps,desertMaps,surfaceU);else lunarSurfaceMaterial(groundMat,lunarUniforms);
 const ground=mesh(field,geo,groundMat);ground.name='Dynamische Oberfläche';ground.castShadow=ground.receiveShadow=true;ground.frustumCulled=false;ground.raycast=()=>{};
 const fallbackMat=new THREE.MeshBasicMaterial({map:soil,color:0x949494,vertexColors:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2});
 const fallback=new THREE.Mesh(geo,fallbackMat);fallback.name='Dynamische Oberfläche · robuster Untergrund';fallback.frustumCulled=false;fallback.renderOrder=-1;fallback.raycast=()=>{};field.add(fallback);
 let scan=null;
 // Emissive melt is independent of the base material. A fixed, irregular
 // RGBA mask makes hot fissures and isolated pools in the excavated floor;
 // it follows every vertex deformation, never becoming a floating plane.
 const meltMaps=earth?makeProceduralPBR('glass',{seed:w.seed+711,size:384,repeat:5}):null;
 const meltMap=earth?makeMeltCracks(w.seed):null;
 const meltMat=earth?new THREE.MeshStandardMaterial({map:meltMap,emissiveMap:meltMap,emissive:new THREE.Color(1,.55,.15),emissiveIntensity:0,normalMap:meltMaps.normalMap,roughnessMap:meltMaps.roughnessMap,envMap:reflection,envMapIntensity:.9,metalness:.38,roughness:.38,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}):null;
 const meltLayer=earth?new THREE.Mesh(geo,meltMat):null;
 if(meltLayer){meltLayer.name='Aufgeschmolzener Impaktit · PBR-Glas und Lavaglut';meltLayer.frustumCulled=false;meltLayer.raycast=()=>{};meltLayer.renderOrder=2;meltLayer.visible=false;field.add(meltLayer);}
 function renderSurface(){
  const heat=clamp(surfaceU.uMeltHeat.value)*smooth(.08,.9,surfaceU.uForm.value)*(1-surfaceU.uAge.value);
  if(meltLayer){meltLayer.visible=(phase==='weather'||phase==='aged')&&surfaceU.uForm.value>.14&&surfaceU.uAge.value<.995;meltMat.opacity=smooth(.13,.55,surfaceU.uForm.value)*(1-surfaceU.uAge.value)*.94;meltMat.emissiveIntensity=heat*12;meltMat.color.setRGB(.18+.48*heat,.13+.25*heat,.10+.05*heat);meltMat.roughness=.19+.51*surfaceU.uAge.value;}

  const wet=clamp(surfaceU.uWet.value);if(earth)groundMat.color.setRGB(1-wet*.21,1-wet*.23,1-wet*.27);else groundMat.color.setRGB(.90,.90,.90);groundMat.roughness=.96-wet*.23;
  scan?.update(surfaceU.uAge.value);
 }
 const rockMaterial=new THREE.MeshStandardMaterial({color:0xffffff,map:soil,roughness:.96,roughnessMap:fine.roughnessMap,normalMap:normal,normalScale:new THREE.Vector2(.32,.32),flatShading:true});if(!earth)lunarSurfaceMaterial(rockMaterial,lunarUniforms);
 // Existing scattered stones and dust-coated basalt/sandstone fragments.
 const rock=new THREE.InstancedMesh(rockGeo(7),rockMaterial,earth?420:1100),original=[];
 const dummy=new THREE.Object3D(),col=new THREE.Color();rock.castShadow=rock.receiveShadow=true;rock.frustumCulled=false;rock.raycast=()=>{};field.add(rock);
 for(let i=0;i<rock.count;i++){
  const px=(rng()-.5)*(FIELD_SIZE-.45),pz=(rng()-.5)*(FIELD_SIZE-.45),r=earth?.002+.024*rng()**3:.003+.026*rng()**3;
  original.push({x:px,z:pz,r,yaw:rng()*TAU,roll:(rng()-.5)*.5});
  col.set(earth?[0xc1b09a,0xe4c5a3,0x8e7a65,0xb2a08a][Math.floor(rng()*4)]:[0xafafa8,0x797974,0xd2d0c6,0x92918d][Math.floor(rng()*4)]);rock.setColorAt(i,col);
 }
 const fragments=new THREE.InstancedMesh(earth?rockGeo(9):new THREE.IcosahedronGeometry(1,0),rockMaterial,earth?1100:3000);fragments.instanceMatrix.setUsage(THREE.DynamicDrawUsage);fragments.castShadow=earth;fragments.receiveShadow=true;fragments.frustumCulled=false;fragments.raycast=()=>{};fragments.visible=false;field.add(fragments);
 const glowFragments=earth?new THREE.InstancedMesh(fragments.geometry,new THREE.MeshStandardMaterial({color:0x7b3311,emissive:0xff721d,emissiveIntensity:5.5,roughness:.45}),fragments.count):null;
 if(glowFragments){glowFragments.visible=false;glowFragments.frustumCulled=false;glowFragments.raycast=()=>{};glowFragments.instanceMatrix.setUsage(THREE.DynamicDrawUsage);glowFragments.name='Glühende ballistische Ejecta';field.add(glowFragments);}
 const ejecta=[],dustItems=[];
 const dust=makeDust(field,kind,940,engine.renderer);
 const craterDust=earth?null:makeDust(field,kind,128*32,engine.renderer),secondaryPuffs=[];
 if(craterDust)craterDust.o.name='209 · Ballistischer Regolithstaub der Sekundärkrater';
 let secondaryConsumed=0;
 function secondaryLanding(p,size,seed){
  if(!secondaries?.add(p.x,p.z,size,seed))return false;
  secondaryConsumed++;const mark=secondaries.marks.at(-1),r=random(Math.floor(seed*1e7)+secondaryConsumed*8191);
  const grains=Array.from({length:32},()=>{const a=r()*TAU,v=.20+.80*r(),e=.40+.65*r();return {vx:Math.cos(a)*v*Math.cos(e),vz:Math.sin(a)*v*Math.cos(e),vy:v*Math.sin(e),s:.013+.039*r(),life:.45+.75*r()};});
  secondaryPuffs.push({x:p.x,z:p.z,y:Math.max(p.y,surfaceHeight(p.x,p.z))+.01,at:impactElapsed,grains,scale:mark.radius/.12});
  return true;
 }
 function updateSecondaryDust(s){
  if(!craterDust)return;let i=0;const g=scaledGravity('moon');
  for(let j=secondaryPuffs.length-1;j>=0;j--)if(s-secondaryPuffs[j].at>1.3)secondaryPuffs.splice(j,1);
  for(const puff of secondaryPuffs){const t=s-puff.at;for(const q of puff.grains){
   if(i>=craterDust.count)break;const x=puff.x+q.vx*t*puff.scale,z=puff.z+q.vz*t*puff.scale,y=puff.y+q.vy*t*puff.scale-.5*g*t*t;
   const alive=t>=0&&t<q.life&&(t<.13||y>lunarGround(x,z,0,surfaceHeight,-DECK));
   craterDust.set(i++,x,y,z,alive?q.s*(1+t*.7):0,alive?.74*(1-smooth(q.life*.25,q.life,t)):0);
  }}
  craterDust.o.geometry.setDrawRange(0,i);craterDust.o.visible=i>0;craterDust.flush();
 }
 const glowMap=glowTexture(),meteor=new THREE.Group();field.add(meteor);meteor.visible=false;
 // The body itself is deliberately not rendered as a rock: only a tiny
 // light point indicates the far-too-small fast incoming object.
 const orb=new THREE.Sprite(new THREE.SpriteMaterial({map:glowMap,color:earth?0xffdfb0:0xffffff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
 orb.scale.set(earth?.16:.065,earth?.16:.065,1);meteor.add(orb);
 const core=new THREE.Sprite(new THREE.SpriteMaterial({map:glowMap,color:0xffffff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
 core.scale.set(.045,.045,1);meteor.add(core);
 const from=V(-4.0,5.15,-3.9),to=V(0,.028,0),approach=from.clone().sub(to).normalize(),trail=new THREE.Group();field.add(trail);trail.visible=false;
 if(earth){
  // Long narrow white-hot plasma trail with irregular, diluting edges.
  const m=new THREE.ShaderMaterial({uniforms:{uTime:{value:0}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false,
   vertexShader:`varying vec2 vUV;void main(){vUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 vUV;uniform float uTime;
    void main(){float y=vUV.y,x=abs(vUV.x-.5)*2.;float width=.17+.46*y;
     float turbulence=.88+.12*sin(y*180.+uTime*48.+sin(y*80.));
     float alpha=exp(-pow(x/(width+.01),2.)*6.)*(1.-smoothstep(.3,1.,y))*turbulence;
     vec3 col=mix(vec3(1.,.21,.035),vec3(1.,.94,.72),exp(-x*x*80.)*(1.-y));
     gl_FragColor=vec4(col,alpha);
     #include <colorspace_fragment>
    }`});
  for(let i=0;i<3;i++){const plane=mesh(trail,new THREE.PlaneGeometry(.21,3.35),m);plane.position.y=1.675;plane.rotation.y=i*Math.PI/3;plane.castShadow=false;plane.raycast=()=>{};}
  trail.userData.material=m;trail.quaternion.setFromUnitVectors(V(0,1,0),approach);
 }
 const hotPos=new Float32Array(fragments.count*3),hotGeo=new THREE.BufferGeometry();
 hotGeo.setAttribute('position',new THREE.BufferAttribute(hotPos,3).setUsage(THREE.DynamicDrawUsage));
 const hotMat=new THREE.PointsMaterial({map:glowMap,color:0xff8a33,size:.048,sizeAttenuation:true,transparent:true,opacity:1,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false});
 const hot=new THREE.Points(hotGeo,hotMat);hot.frustumCulled=false;hot.visible=false;hot.renderOrder=7;hot.name='Vereinzelte glühende Auswurfpartikel';field.add(hot);
 const flash=new THREE.Sprite(new THREE.SpriteMaterial({map:glowMap,color:0xffe4b5,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));flash.position.set(0,.25,0);flash.visible=false;field.add(flash);
 const impactLight=new THREE.PointLight(earth?0xffcb91:0xffffff,0,12,2);impactLight.position.set(0,.45,0);field.add(impactLight);
 const controlsState={delay:10,slow:false,roomDark:false};let lastCount=-1,remaining=0,roomLightAction=null;
 const terminal=createImpactConsole(engine,parent,{x,z:z-H-.80,title:w.crater,kind,actions:{
  delay(n){if(phase!=='countdown')controlsState.delay=n;syncConsole();},
  slow(){controlsState.slow=!controlsState.slow;syncConsole();},
  start:()=>start(),weather:()=>weather(),reset:()=>reset(),light:()=>roomLightAction?.()
 }});
 const {c,status}=terminal;
 const tint=new THREE.Color(),ash=new THREE.Color(),before=new THREE.Color(),desert=new THREE.Color();
 let lastForm=-1,lastAge=-1,lastShock=-1;
 let impactElapsed=0;
 let phase='ready',t=0,forming=0,age=0,lastGeo=-10,observed=false,aged=false,impactPlayed=false;
 const bounds={minX:roomBounds.minX-x,maxX:roomBounds.maxX-x,minZ:roomBounds.minZ-z,maxZ:roomBounds.maxZ-z};
 let shockHit=false,shakePending=false,shakeAt=-Infinity;
 const atmosphere=earth?makeEarthAtmosphere(field,engine.camera,height,bounds):null,sound=earth?createImpactAudio(engine):null;
 const shock=earth?makeShockDome(field,engine,bounds):null,forest=earth?makeImpactForest(field,height,engine.camera,bounds):null;
 const plume=earth?makeDensePlume(field,engine.camera):null,thermal=makeImpactThermal(field,kind,geo,surfaceHeight,{bounds,floorY:-DECK,rimRadius:()=>earth?earthMetrics().freshRadius:IMPACT_R,onLunarLanding:secondaryLanding});
 const horizon=earth?null:makeMoonHorizon({root},terrainMaps,engine.renderer);
 let wetness=0,dustDensity=0;
 const g=scaledGravity(kind),format=w.air?'Atmosphäre · 9,81 m/s²':'Vakuum · 1,62 m/s²';
 function earthMetrics(){return scan?.metrics||{centerX:0,centerZ:0,rimRadius:2.22,crest:.10,bottom:-.40,depth:.50,freshRadius:2.22*.825,freshDepth:.65};}
 function height(x,z,base=craterSample(kind,x,z,forming,age).y){
  if(earth){
   const m=earthMetrics(),rr=Math.hypot(x-m.centerX,z-m.centerZ),rad=m.freshRadius*(.13+.87*smooth(0,1,forming)),d=rr/rad;
   const progress=smooth(0,.86,forming),rim=Math.max(.17,m.crest*1.60);
   const floor=rim-m.freshDepth;
   const bowl=rim+(floor-rim)*Math.pow(Math.max(0,1-d*d),.79);
   // Continuous circular wall meets crest at r=1. The outer ejecta
   // falls steeply into an undisturbed, softly blended surrounding field.
   const outer=rim*Math.exp(-Math.pow(Math.max(0,d-1)/.13,1.52))+.035*smooth(1,1.12,d)*(1-smooth(1.28,2.1,d));
   const geo=d<=1?bowl:outer;
   const noise=groundNoise(x,z,kind)*(1-progress*(1-smooth(1.04,1.7,d)));
   const fresh=noise+progress*geo;
   if(age<=0)return fresh;
   const finalBase=craterSample(kind,x,z,1,1).y;
   const weight=scan?scan.weight(x,z):0,final=scan?finalBase*(1-weight)+scan.sampled(x,z)*weight:finalBase;
   return fresh+(final-fresh)*clamp(age);
  }
  // Surveyed Linné remains the contour; nonperiodic millimetre-scale relief.
  const scaledRadius=.13+.87*smooth(0,1,forming),coverage=1-smooth(LINNE_EXTENT*.83,LINNE_EXTENT,Math.max(Math.abs(x),Math.abs(z))/scaledRadius);
  const artificialBaseWeight=1-smooth(0,.86,forming)*coverage;
  return base-groundNoise(x,z,kind)*.96*artificialBaseWeight+(fbm(x*21,z*21,w.seed+90)-.48)*.005*(1-smooth(4.55,4.8,Math.max(Math.abs(x),Math.abs(z))));
 }
 function changeTerrain(force=false){
  const radius=surfaceU.uShock.value;
  if(!force&&((forming===lastForm&&age===lastAge&&radius===lastShock)||Math.abs(t-lastGeo)<(phase==='impact'&&t<.45?.025:.085)))return;
  lastGeo=t;lastForm=forming;lastAge=age;lastShock=radius;
  for(let i=0;i<pos.count;i++){
   const xx=pos.getX(i),zz=pos.getZ(i),s=craterSample(kind,xx,zz,forming,age),dist=Math.hypot(xx,zz);
   const h=height(xx,zz,s.y)+(secondaries?.offset[i]||0);pos.setY(i,h);if(lunarHeights)lunarHeights.image.data[i]=h;
   const coarse=staticData[i*4],grain=staticData[i*4+1],detail=staticData[i*4+2];
   const variegation=.73+.35*coarse+.17*grain;
   if(earth){
    // The whole terrain loses vegetation as the same slow pressure front
    // reaches it. Age never restores green, even during the final fade.
    const reached=smooth(0,.23,radius-dist+.13),destroyed=Math.max(reached,forming*(1-smooth(1.95,2.28,dist)),age);
    burnMask[i]=destroyed;
    const growth=smooth(.30,.65,coarse);
    before.setRGB(.30,.225,.12).lerp(tint.setRGB(.10,.20,.052),growth*.88);
    ash.setRGB(.013,.011,.009).lerp(tint.setRGB(.17,.136,.10),smooth(.38,.78,detail)*.7);
    const ejecta=Math.max(s.fresh*.85,s.wall*.78)*(1-age);
    ash.lerp(tint.setRGB(.32,.115,.042),ejecta*(.55+.45*grain));
    ash.lerp(tint.setRGB(.070,.039,.023),forming*(1-smooth(.06,.62,s.r))*.80);
    desert.setRGB(.34,.225,.125).lerp(tint.setRGB(.48,.34,.21),smooth(.3,.68,coarse)*.8);
    desert.lerp(tint.setRGB(.30,.22,.14),s.wall*.36);
    col.copy(before).lerp(ash,destroyed).lerp(desert,age).multiplyScalar(variegation);
   }else{
    const ray=staticData[i*4+3]*forming,blocks=smooth(.58,.90,grain);
    col.setRGB(.32,.31,.29).multiplyScalar(variegation);
    col.lerp(tint.setRGB(.51,.50,.47),s.fresh*.76+ray*.63);
    col.lerp(tint.setRGB(.45,.44,.42),s.wall*(.22+.37*detail));
    col.lerp(tint.setRGB(.60,.58,.55),blocks*ray*.55);
    col.lerp(tint.setRGB(.24,.23,.22),forming*(1-smooth(.03,.46,s.r))*.35);
   }
   if(secondaries&&secondaries.rim[i]>0)col.lerp(tint.setRGB(.58,.565,.54),secondaries.rim[i]);
   col.toArray(colors,i*3);
  }
  if(lunarHeights)lunarHeights.needsUpdate=true;
  pos.needsUpdate=true;geo.attributes.color.needsUpdate=true;geo.attributes.impactBurn.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();geo.computeBoundingBox();
  for(let i=0;i<original.length;i++){const q=original[i],r=Math.hypot(q.x,q.z);
   const sc=q.r*(1-forming*(1-smooth(1.8,2.65,r))*.92);
   dummy.position.set(q.x,height(q.x,q.z)+sc*.21,q.z);dummy.rotation.set(q.roll,q.yaw,0);dummy.scale.set(sc,sc,sc);dummy.updateMatrix();rock.setMatrixAt(i,dummy.matrix);
  }rock.instanceMatrix.needsUpdate=true;
 }
 function initParticles(){
  const r=random(w.seed+113);ejecta.length=dustItems.length=0;
  for(let i=0;i<fragments.count;i++){
   const a=r()*TAU,sector=earth?1:.78+.45*noise(Math.cos(a)*5,Math.sin(a)*5,w.seed+71),spread=(1.1+8.9*r()**.62)*sector,angle=ejectaAngle(r()),sr=.065+.42*r(),s=earth?.004+.025*r()**2:.003+.027*r()**2;
   const dx=Math.cos(a),dz=Math.sin(a),start={x:sr*dx,y:.035,z:sr*dz};
   const range=lunarRange(start,dx,dz,bounds,angle,Math.min(.99,spread/12),1.05),tx=start.x+dx*range,tz=start.z+dz*range;
   const ty=lunarGround(tx,tz,s*.22,(x,z)=>height(x,z),-DECK);
   const flight=Math.sqrt(2*Math.max(.04,range*Math.tan(angle)-(ty-start.y))/g);
   const vel=earth?launchVelocity(kind,start,{x:tx,y:ty,z:tz},flight,.13):lunarLaunch(start,dx,dz,range,angle,ty);
   ejecta.push({start,vel,delay:.025+r()*.16,s,yaw:r()*TAU,spin:(r()-.5)*7,rest:null,out:false,lastTime:0,hot:r()<.055,cool:.8+2.8*r()});
   col.set(earth?[0xcbb38f,0xd4bd99,0x907a65][Math.floor(r()*3)]:[0xb6b5ab,0x9c9a91,0xdbd9cd][Math.floor(r()*3)]);fragments.setColorAt(i,col);
  }
  for(let i=0;i<dust.count;i++){
   const a=r()*TAU,angle=.32+.94*r(),range=1.3+6.2*r(),v=ejectaVelocity(kind,range,angle),sr=.04+.38*r();
   dustItems.push({a,delay:r()*.70,life:earth?2.6+4*r():2.0+3.1*r(),start:{x:sr*Math.cos(a),y:.045,z:sr*Math.sin(a)},vel:{x:Math.cos(a)*Math.cos(angle)*v,y:Math.sin(angle)*v,z:Math.sin(a)*Math.cos(angle)*v},s:.035+.12*r(),drift:r()*.27});
  }
 }
 function syncConsole(){terminal.update({phase,seconds:controlsState.delay,count:Math.max(0,Math.ceil(remaining-1e-7)),slow:controlsState.slow,roomDark:controlsState.roomDark});}
 function reset(notify=true){
  atmosphere?.hide();sound?.dispose();shock?.hide();plume?.hide();thermal.reset();secondaries?.reset();impactElapsed=0;secondaryPuffs.length=0;secondaryConsumed=0;craterDust?.hide();if(glowFragments)glowFragments.visible=false;hot.visible=false;
  shockHit=false;shakePending=false;shakeAt=-Infinity;wetness=dustDensity=0;surfaceU.uAge.value=surfaceU.uWet.value=surfaceU.uMeltHeat.value=surfaceU.uForm.value=surfaceU.uShock.value=0;
  phase='ready';t=0;forming=age=0;lastGeo=-10;impactPlayed=false;observed=aged=false;meteor.visible=trail.visible=flash.visible=false;dust.hide();fragments.visible=false;impactLight.intensity=0;remaining=0;
  initParticles();changeTerrain(true);renderSurface();forest?.set(-1);if(notify)onReset(kind);
  status.refresh([w.crater,`Versuch bereit · ${format}`]);syncConsole();
 }
 function start(){
  if(['countdown','approach','impact','weather'].includes(phase))return;
  reset();engine.audio?.unlock?.();phase='countdown';remaining=controlsState.delay;lastCount=Math.ceil(remaining-1e-7);terminal.beep();
  status.refresh([w.crater,'Position wählen · Countdown läuft']);syncConsole();
 }
 function beginApproach(){
  phase='approach';t=0;meteor.visible=true;meteor.position.copy(from);trail.position.copy(from);trail.visible=earth;terminal.beep(true);
  status.refresh([w.crater,earth?'Eintritt in die Atmosphäre …':'Anflug ohne Atmosphäre …']);syncConsole();
 }
 function weather(){
  if(!observed||phase!=='settled'&&phase!=='aged'){engine.showInteractionNotice('Beobachte zuerst den vollständigen Einschlag.');return;}
  phase='weather';plume?.hide();thermal.hide();t=0;age=0;surfaceU.uShock.value=6.9;if(glowFragments)glowFragments.visible=false;surfaceU.uAge.value=0;formationSet();status.refresh([w.crater,earth?'Wind, Regen und Verwitterung …':'Keine Verwitterung durch Wind und Regen'],'#142f42','#dceefb');
 }
 function formationSet(){forming=1;lastGeo=-10;changeTerrain(true);}
 function updateParticles(s){
  let flying=0;
  fragments.visible=true;dust.o.visible=!earth;hot.visible=false;if(glowFragments)glowFragments.visible=s<4.7;hotMat.opacity=1-smooth(2.2,4.7,s);
  for(let i=0;i<ejecta.length;i++){
   const q=ejecta[i],time=s-q.delay;let p=q.rest;
   function hide(){dummy.scale.setScalar(0);dummy.updateMatrix();fragments.setMatrixAt(i,dummy.matrix);glowFragments?.setMatrixAt(i,dummy.matrix);hotPos.set([0,-100,0],i*3);}
   if(time<0||q.out){if(time<0)flying++;hide();continue;}
   if(!p){
    const drag=earth?.13:0;
    const landed=descendingContact(kind,q.start,q.vel,drag,q.lastTime,time,(x,z)=>lunarGround(x,z,q.s*.22,surfaceHeight,-DECK));
    p=landed?landed.point:ballistic(kind,time,q.start,q.vel,{airDrag:drag});
    if(landed){q.rest=p;q.restAt=s;if(!earth&&onMoonField(p.x,p.z)&&q.s>=.014&&i%4===0&&secondaryLanding(p,q.s,q.yaw)){q.out=true;q.consumed=true;hide();continue;}}
    else flying++;
    q.lastTime=time;
   }
   if(q.rest)p.y=lunarGround(p.x,p.z,q.s*.24,surfaceHeight,-DECK);
   const outside=q.rest&&!onMoonField(p.x,p.z);
   const life=outside?offFieldLife(s-q.restAt):1;
   if(life<=0){q.out=true;hide();continue;}
   const size=life*q.s*(1-age*(earth?.7:.02)*(q.s<.008?1:.40));
   dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(q.rest?0:time*q.spin,q.yaw+Math.min(time,2)*q.spin,q.rest?.z??time*.8);dummy.scale.setScalar(size);dummy.updateMatrix();fragments.setMatrixAt(i,dummy.matrix);
   if(glowFragments){const heat=q.hot&&time<q.cool?1-smooth(q.cool*.55,q.cool,time):0;dummy.scale.setScalar(heat>0?size*(1.02+.10*heat):0);dummy.updateMatrix();glowFragments.setMatrixAt(i,dummy.matrix);}
   hotPos.set([0,-100,0],i*3);
  }
  fragments.instanceMatrix.needsUpdate=true;if(glowFragments){glowFragments.instanceMatrix.needsUpdate=true;glowFragments.material.emissiveIntensity=2.3+5.6*(1-smooth(.6,3.4,s));}hotGeo.attributes.position.needsUpdate=true;
  plume?.update(s-MELT_BURST);
  if(earth){atmosphere.impact(s);forest.set(s,0);const radius=frontRadius(s);shock.update(s,radius);
   const eye=engine.camera.position,dx=eye.x-x,dz=eye.z-z,dy=(eye.y-DECK)/.52;
   if(!shockHit&&radius>=Math.hypot(dx,dz,dy)){shockHit=true;shakePending=true;}
   dustDensity=smooth(.02,.35,s)*(1-smooth(4,18,s));return flying;}
  // On the Moon, no atmospheric front or suspended billowing smoke.
  // Every visible dust grain follows an independent ballistic trajectory.
  for(let i=0;i<dustItems.length;i++){
   const q=dustItems[i],time=s-q.delay;
   if(time<0||time>q.life){dust.set(i,0,0,0,0,0);continue;}
   const p=ballistic(kind,time,q.start,q.vel);
   if(time>.16&&p.y<=lunarGround(p.x,p.z,0,surfaceHeight,-DECK)){dust.set(i,0,0,0,0,0);continue;}
   const a=.35*smooth(0,.09,time)*(1-smooth(q.life*.42,q.life,time)),size=q.s*(1+time*.15);
   dust.set(i,p.x,p.y,p.z,size,a);
  }
  dust.flush();secondaries?.flush();return flying;
 }
 function cleanupOffFieldFragments(s){
  let changed=false;
  for(let i=0;i<ejecta.length;i++){
   const q=ejecta[i];if(!q.rest||q.out||onMoonField(q.rest.x,q.rest.z))continue;
   const life=offFieldLife(s-q.restAt),p=q.rest;
   dummy.position.set(p.x,-DECK+q.s*.24,p.z);dummy.rotation.set(0,q.yaw,.2);dummy.scale.setScalar(q.s*life);dummy.updateMatrix();fragments.setMatrixAt(i,dummy.matrix);changed=true;
   if(life<=0)q.out=true;
  }
  if(changed)fragments.instanceMatrix.needsUpdate=true;
 }
 function update(dt,realDt=dt){
  if(phase==='countdown'){
   remaining=Math.max(0,remaining-realDt);const n=Math.ceil(remaining-1e-7);
   if(n!==lastCount&&n>0){lastCount=n;terminal.beep();}
   if(remaining<=0)beginApproach();syncConsole();return;
  }
  // A single clock drives EVERY impact element; weathering retains its
  // original speed so the approved end result and rain cycles stay intact.
  if(['approach','impact','settled'].includes(phase))dt*=impactRate(controlsState.slow);
  t+=dt;if(['impact','settled','weather','aged'].includes(phase))impactElapsed+=dt;
  if(phase==='approach'){
   const u=clamp(t/APPROACH_END);meteor.position.copy(from).lerp(to,u);trail.position.copy(meteor.position);trail.scale.setScalar(Math.min(1,.12+u*2.4));
   if(trail.userData.material)trail.userData.material.uniforms.uTime.value=t;
   if(u===1){phase='impact';t=0;lastGeo=-10;meteor.visible=true;trail.visible=false;flash.visible=true;flash.material.color.set(earth?0xffe3ba:0xffffff);flash.scale.set(.13,.13,1);impactLight.intensity=earth?3200:1500;if(earth&&!impactPlayed){forest.set(0,0);sound.blast();impactPlayed=true;}status.refresh([w.crater,'Einschlag · Krater und Auswurf entstehen'],'#432f20','#fff1dc');}
  }else if(phase==='impact'){
   // Rapid compression, excavation and modification. The later dust phase
   // is greatly slowed for observation, not a real-time hydrodynamic solver.
   // Contact/compression precedes excavation. During excavation, the cavity
   // and radial 45-degree curtain progress on exactly the same time axis.
   meteor.visible=t<.045;meteor.position.set(0,.028-t*2.7,0);
   forming=t<.025?0:Math.pow(smooth(.025,.39,t),.62);surfaceU.uForm.value=forming;
   surfaceU.uShock.value=earth?Math.min(6.9,frontRadius(t)):0;
   surfaceU.uMeltHeat.value=smooth(.05,.4,t)*(.22+.78*(1-smooth(2.35,IMPACT_END[kind]-.5,t)));
   changeTerrain(t>=.39&&t-dt<.39);
   const flashFade=1-smooth(.025,.43,t);flash.visible=flashFade>.005;flash.material.opacity=flashFade;flash.scale.setScalar(.14+2.8*smooth(0,.18,t));impactLight.intensity=(earth?3700:1800)*flashFade*(.82+.18*Math.sin(t*137)*Math.sin(t*81))+(earth?46*surfaceU.uMeltHeat.value:0);
   thermal.update(t,forming);const airborne=updateParticles(t);
   if(t>=IMPACT_END[kind]&&airborne===0&&(thermal.stats.airborne??0)===0){
    plume?.hide();meteor.visible=false;
    forming=1;age=0;changeTerrain(true);flash.visible=false;impactLight.intensity=0;hot.visible=false;if(glowFragments)glowFragments.visible=false;dust.hide();shock?.hide();surfaceU.uMeltHeat.value=.22;phase='settled';observed=true;onObserved(kind);
    status.refresh([w.crater,'Einschlag beobachtet · Zeitverlauf starten'],'#1a4738','#d9fff0');
   }
  }else if(phase==='settled'){
   thermal.update(t,1);cleanupOffFieldFragments(impactElapsed);secondaries?.flush();
   surfaceU.uMeltHeat.value=.22*(1-smooth(IMPACT_END[kind],IMPACT_END[kind]+12,t));if(earth){if(t<33+dt)forest.set(t);if(t<21+dt)atmosphere.impact(t);dustDensity=1-smooth(8,19,t);impactLight.intensity=22*surfaceU.uMeltHeat.value;}
  }else if(phase==='weather'){
   // Multiple wet/dry cycles stand for many millennia of erosion.
   age=smooth(0,WEATHER_END,t);surfaceU.uAge.value=age;surfaceU.uMeltHeat.value=.22*(1-age);if(earth||t>=WEATHER_END)changeTerrain(t>=WEATHER_END);
   if(earth){wetness=atmosphere.weather(t);surfaceU.uWet.value=wetness;sound.weather(wetness);forest.set(14+t,age);dustDensity=wetness*.35;}
   for(let i=0;i<ejecta.length;i++){
    const q=ejecta[i];if(!q.rest||q.out){dummy.scale.setScalar(0);}else if(!onMoonField(q.rest.x,q.rest.z)){const l=offFieldLife(impactElapsed-q.restAt);dummy.position.set(q.rest.x,-DECK+q.s*.24,q.rest.z);dummy.rotation.set(0,q.yaw,.2);dummy.scale.setScalar(q.s*l);if(l<=0)q.out=true;}else{const p=q.rest,s=q.s*(1-age*(earth?.70:.02)*(q.s<.008?1:.40));dummy.position.set(p.x,earth?height(p.x,p.z)+s*.22:surfaceHeight(p.x,p.z)+s*.22,p.z);dummy.rotation.set(0,q.yaw,.2);dummy.scale.setScalar(s);}
    dummy.updateMatrix();fragments.setMatrixAt(i,dummy.matrix);
   }fragments.instanceMatrix.needsUpdate=true;
   if(t>=WEATHER_END){age=1;surfaceU.uAge.value=1;surfaceU.uWet.value=0;changeTerrain(true);phase='aged';atmosphere?.hide();sound?.stop();aged=true;dustDensity=0;forest?.set(34,1);impactLight.intensity=0;onWeathered(kind);status.refresh([w.crater,earth?'Verwitterter Krater nach geologischem Vorbild':'Rand und Auswurf weitgehend erhalten'],'#1a4738','#d9fff0');}
  }
  if(['weather','aged'].includes(phase)){cleanupOffFieldFragments(impactElapsed);thermal.updateOutside(impactElapsed);}
  if(!earth&&['impact','settled','weather','aged'].includes(phase))updateSecondaryDust(impactElapsed);
  renderSurface();syncConsole();
 }
 status.refresh([w.crater,`${format} · ca. 1:${Math.round(modelScale(kind))}`]);changeTerrain(true);renderSurface();
 // Sample the actual displaced mesh triangles, not a separate analytic height.
 function surfaceHeight(x,z){
  const u=clamp((x/H+1)*segments/2,0,segments),v=clamp((z/H+1)*segments/2,0,segments);
  const i=Math.min(segments-1,Math.floor(u)),j=Math.min(segments-1,Math.floor(v)),a=u-i,b=v-j;
  const stride=segments+1,idx=j*stride+i,y00=pos.getY(idx),y10=pos.getY(idx+1),y01=pos.getY(idx+stride),y11=pos.getY(idx+stride+1);
  return a+b<=1?y00+(y10-y00)*a+(y01-y00)*b:y11+(y01-y11)*(1-a)+(y10-y11)*(1-b);
 }
 return {root,field,ground,horizon,captureRefraction(){shock?.capture();},attachBarringer(gltf){if(!earth||scan)return;scan=makeBarringerScan(field,gltf,height);if(scan){changeTerrain(true);renderSurface();}},get scan(){return scan;},get dustDensity(){return dustDensity;},get thermalStats(){return thermal.stats;},get earthCraterMetrics(){return earth?earthMetrics():null;},get ejectaStats(){return {secondaryConsumed,secondaryDust:secondaryPuffs.length,offField:ejecta.filter(q=>q.rest&&!onMoonField(q.rest.x,q.rest.z)).length,offFieldVisible:ejecta.filter(q=>q.rest&&!q.out&&!onMoonField(q.rest.x,q.rest.z)).length,floorError:Math.max(0,...ejecta.filter(q=>q.rest&&!onMoonField(q.rest.x,q.rest.z)).map(q=>Math.abs(q.rest.y+DECK-q.s*.24)))};},get lunarEjectaStats(){return earth?null:{secondaryConsumed,secondaryDust:secondaryPuffs.length,secondaryCount:secondaries.marks.length,spots:secondaries.marks.map(m=>({...m})),offField:ejecta.filter(q=>q.rest&&!onMoonField(q.rest.x,q.rest.z)).length,offFieldVisible:ejecta.filter(q=>q.rest&&!q.out&&!onMoonField(q.rest.x,q.rest.z)).length,floorError:Math.max(0,...ejecta.filter(q=>q.rest&&!onMoonField(q.rest.x,q.rest.z)).map(q=>Math.abs(q.rest.y+DECK-q.s*.24)))};},get waveRadius(){return earth&&phase==='impact'?frontRadius(t):0;},cameraShake(now=performance.now()){if(shakePending){shakePending=false;shakeAt=now-13;}const s=(now-shakeAt)/1000;return s>=0&&s<.23?{pitch:.0045*Math.sin(s*137)*(1-s/.23)**2,roll:.0025*Math.sin(s*181)*(1-s/.23)**2}:null;},fieldSize:FIELD_SIZE,surfaceHeight,c,status,start,weather,reset,update,setCountdown(n){if([5,10,15].includes(n)&&phase!=='countdown'){controlsState.delay=n;syncConsole();}},setSlow(v){controlsState.slow=!!v;syncConsole();},get timeScale(){return impactRate(controlsState.slow);},get countdown(){return remaining;},setRoomLightAction(fn){roomLightAction=fn;},setRoomDark(v){controlsState.roomDark=v;syncConsole();},pauseAudio(paused){if(paused)sound?.weather(0,false);},dispose(){terminal.dispose();plume?.dispose();thermal.dispose();lunarHeights?.dispose();sound?.dispose();atmosphere?.dispose();scan?.dispose();terrainMaps.dispose();scorchMaps?.dispose();desertMaps?.dispose();meltMap?.dispose();meltMaps?.dispose();shock?.dispose();forest?.dispose();horizon?.dispose();},get phase(){return phase;},get observed(){return observed;},get aged(){return aged;},get busy(){return ['countdown','approach','impact','weather'].includes(phase);}};
}
