// 3D tabletop impact scenes. No video or baked explosion: live terrain
// vertices, ballistic fragments and dust update with the simulation clock.
import {THREE,box} from './engine.js?v=5.25';
import {V,mat,panel,button} from './astro-room.js?v=1.68';
import {roundedSlab,tableFrame} from './lab-furniture.js?v=1.27';
import {WORLDS,FIELD_SIZE,IMPACT_R,modelScale,scaledGravity,craterSample,ejectaVelocity,ballistic,IMPACT_END,WEATHER_END,APPROACH_END,shockRadius,random,smooth,clamp} from './impact-physics.js?v=1.88';
import {makeEarthAtmosphere,makeImpactVegetation,createImpactAudio} from './impact-effects.js?v=1.93';
import {makeProceduralPBR,makeMeltCracks} from './procedural-pbr193.js';
import {makeImpactForest,makeShockDome,makeMoonHorizon} from './impact-visual193.js';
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
export function buildImpactWorld(engine,parent,kind,{x,z,onObserved=()=>{},onWeathered=()=>{},reflection=null}){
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
 const terrainMaps=makeProceduralPBR(kind,{size:768,seed:w.seed}),finalMaps=makeProceduralPBR(earth?'earth-final':'moon-final',{size:768,seed:w.seed+971});
 const fine=makeProceduralPBR(kind,{seed:w.seed+29,size:384,repeat:8}),soil=terrainMaps.map,normal=fine.normalMap;
 const segments=earth?144:240;
 const geo=new THREE.PlaneGeometry(FIELD_SIZE,FIELD_SIZE,segments,segments);geo.rotateX(-Math.PI/2);
 const pos=geo.attributes.position,colors=new Float32Array(pos.count*3);
 geo.setAttribute('color',new THREE.BufferAttribute(colors,3).setUsage(THREE.DynamicDrawUsage));pos.setUsage(THREE.DynamicDrawUsage);
 // The terrain always uses the exact same opaque, standard mesh pipeline
 // as the room and rocks. No custom fragment injection or shader cache key:
 // even an incompatible graphics driver cannot lose the entire landscape
 // because an optional crater effect failed to compile.
 const groundMat=new THREE.MeshStandardMaterial({color:0xffffff,map:soil,normalMap:normal,roughnessMap:fine.roughnessMap,normalScale:new THREE.Vector2(.55,.55),vertexColors:true,roughness:.96,metalness:0,envMapIntensity:earth?.10:0,side:THREE.DoubleSide});
 const ground=mesh(field,geo,groundMat);ground.name='Dynamische Oberfläche';ground.castShadow=ground.receiveShadow=true;ground.frustumCulled=false;ground.raycast=()=>{};
 // The basic fallback shares the live vertex buffer. It writes depth just
 // behind the lit surface; it is covered normally, but a failing PBR shader
 // still leaves visible relief, soil, crater and stratified vertex shading.
 const fallbackMat=new THREE.MeshBasicMaterial({map:soil,color:0xc7c7c7,vertexColors:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2,toneMapped:false});
 const fallback=new THREE.Mesh(geo,fallbackMat);fallback.name='Dynamische Oberfläche · robuster Untergrund';fallback.frustumCulled=false;fallback.renderOrder=-1;fallback.raycast=()=>{};field.add(fallback);

 const agedPhoto=finalMaps.map;
 const surfaceU={uAge:{value:0},uMeltHeat:{value:0},uWet:{value:0},uForm:{value:0},uShock:{value:0}};
 let photoLayer=null;
 {
  agedPhoto.wrapS=agedPhoto.wrapT=THREE.ClampToEdgeWrapping;agedPhoto.repeat.set(1,1);
  // A separate stock material lays the real photographed crater over the
  // changing terrain without ever being responsible for its visibility.
  const m=new THREE.MeshStandardMaterial({map:agedPhoto,normalMap:normal,roughnessMap:finalMaps.roughnessMap,normalScale:new THREE.Vector2(.47,.47),vertexColors:earth,roughness:.95,metalness:0,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  photoLayer=new THREE.Mesh(geo,m);photoLayer.name=earth?'Barringer · prozedurale Verwitterung':'Linné · strahlenförmiger Regolith-Auswurf';photoLayer.receiveShadow=true;photoLayer.frustumCulled=false;photoLayer.raycast=()=>{};photoLayer.renderOrder=1;photoLayer.visible=false;field.add(photoLayer);
 }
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
  if(meltLayer){meltLayer.visible=surfaceU.uForm.value>.14&&surfaceU.uAge.value<.995;meltMat.opacity=smooth(.13,.55,surfaceU.uForm.value)*(1-surfaceU.uAge.value)*.94;meltMat.emissiveIntensity=heat*12;meltMat.color.setRGB(.18+.48*heat,.13+.25*heat,.10+.05*heat);meltMat.roughness=.19+.51*surfaceU.uAge.value;}
  if(photoLayer){photoLayer.material.opacity=earth?.82*surfaceU.uAge.value:smooth(.60,1,surfaceU.uForm.value);photoLayer.visible=photoLayer.material.opacity>.003;}
  const wet=clamp(surfaceU.uWet.value);if(earth)groundMat.color.setRGB(1-wet*.21,1-wet*.23,1-wet*.27);else groundMat.color.setRGB(.46,.46,.46);groundMat.roughness=.96-wet*.23;
  if(photoLayer){if(earth)photoLayer.material.color.copy(groundMat.color);else photoLayer.material.color.setRGB(.39,.39,.39);photoLayer.material.roughness=groundMat.roughness;}
 }
 const rockMaterial=new THREE.MeshStandardMaterial({color:0xffffff,map:soil,roughness:.96,roughnessMap:fine.roughnessMap,normalMap:normal,normalScale:new THREE.Vector2(.32,.32),flatShading:true});
 // Existing scattered stones and dust-coated basalt/sandstone fragments.
 const rock=new THREE.InstancedMesh(rockGeo(7),rockMaterial,earth?160:240),original=[];
 const dummy=new THREE.Object3D(),col=new THREE.Color();rock.castShadow=rock.receiveShadow=true;rock.frustumCulled=false;rock.raycast=()=>{};field.add(rock);
 for(let i=0;i<rock.count;i++){
  const px=(rng()-.5)*(FIELD_SIZE-.45),pz=(rng()-.5)*(FIELD_SIZE-.45),r=.0015+.008*rng()**3;
  original.push({x:px,z:pz,r,yaw:rng()*TAU,roll:(rng()-.5)*.5});
  col.set(earth?[0xc1b09a,0xe4c5a3,0x8e7a65,0xb2a08a][Math.floor(rng()*4)]:[0xafafa8,0x797974,0xd2d0c6,0x92918d][Math.floor(rng()*4)]);rock.setColorAt(i,col);
 }
 const fragments=new THREE.InstancedMesh(rockGeo(11),rockMaterial,640);fragments.instanceMatrix.setUsage(THREE.DynamicDrawUsage);fragments.castShadow=fragments.receiveShadow=true;fragments.frustumCulled=false;fragments.raycast=()=>{};fragments.visible=false;field.add(fragments);
 const glowFragments=earth?new THREE.InstancedMesh(fragments.geometry,new THREE.MeshStandardMaterial({color:0x7b3311,emissive:0xff721d,emissiveIntensity:5.5,roughness:.45}),fragments.count):null;
 if(glowFragments){glowFragments.visible=false;glowFragments.frustumCulled=false;glowFragments.raycast=()=>{};glowFragments.instanceMatrix.setUsage(THREE.DynamicDrawUsage);glowFragments.name='Glühende ballistische Ejecta';field.add(glowFragments);}
 const ejecta=[],dustItems=[];
 const dust=makeDust(field,kind,940,engine.renderer);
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
 // Flat tabletop controls, with clear space between the two controls.
 const c=new THREE.Group();c.name=w.crater+' · Bedienpult';c.position.set(x,0,z-H-.73);c.rotation.y=Math.PI;parent.add(c);
 c.add(tableFrame(2.82,1.0,.90,{topColor:0xb7b7b0,frameColor:0x677178}));
 const status=panel(2.65,.31,[w.crater,w.diameter.toLocaleString('de-CH')+' m Durchmesser']);
 status.mesh.rotation.x=-Math.PI/2;status.mesh.position.set(0,.908,-.25);c.add(status.mesh);
 const controls=new THREE.Group();controls.position.set(0,.913,.19);controls.rotation.x=-Math.PI/2;c.add(controls);
 button(engine,controls,-.69,0,'Einschlag starten',()=>start(),{w:1.24,h:.27});
 button(engine,controls,.69,0,'Zeitverlauf',()=>weather(),{w:1.24,h:.27});
 c.updateWorldMatrix(true,true);engine.furniture.push(new THREE.Box3().setFromObject(c));
 const earthFresh=new THREE.Color(1.55,1.45,1.22),earthMelt=new THREE.Color(.73,.65,.51),moonFresh=new THREE.Color(1.42,1.39,1.32),moonMelt=new THREE.Color(.72,.71,.68),stripeColor=new THREE.Color();
 let lastForm=-1,lastAge=-1;
 let phase='ready',t=0,forming=0,age=0,lastGeo=-10,observed=false,aged=false,impactPlayed=false;
 const atmosphere=earth?makeEarthAtmosphere(field,engine.camera,height):null,vegetation=earth?makeImpactVegetation(field,height):null,sound=earth?createImpactAudio(engine):null;
 const shock=earth?makeShockDome(field):null,forest=earth?makeImpactForest(field,height):null;
 const horizon=earth?null:makeMoonHorizon({root},terrainMaps,engine.renderer);
 let wetness=0,dustDensity=0;
 const g=scaledGravity(kind),format=w.air?'Atmosphäre · 9,81 m/s²':'Vakuum · 1,62 m/s²';
 function height(x,z){return craterSample(kind,x,z,forming,age).y;}
 function changeTerrain(force=false){
  if(!force&&((forming===lastForm&&age===lastAge)||Math.abs(t-lastGeo)<.055))return;lastGeo=t;lastForm=forming;lastAge=age;
  for(let i=0;i<pos.count;i++){
   const xx=pos.getX(i),zz=pos.getZ(i),s=craterSample(kind,xx,zz,forming,age);
   pos.setY(i,s.y);
   const shade=.92+.087*Math.sin(xx*1.72+zz*.91)+.060*Math.cos(zz*2.13-xx*.73)+.022*Math.sin(xx*17.3-zz*21.7);
   // Pale ejecta, exposed bedding, darker impact melt and muted older dust.
   if(earth){col.setRGB(shade,shade,shade);const patch=(.5+.5*Math.sin(xx*2.8+Math.sin(zz*3.2))*Math.cos(zz*2.5-xx*.7));col.lerp(stripeColor.setRGB(.71,.83,.50),smooth(.63,.92,patch)*.27*(1-forming*(1-smooth(2.1,3.8,Math.hypot(xx,zz)))));col.lerp(earthFresh,s.fresh*.87+s.ray*.17);if(s.wall>.02){const stripe=.5+.5*Math.sin(s.y*32+xx*.44+zz*.22);col.lerp(stripeColor.setRGB(.89+.18*stripe,.81+.16*stripe,.65+.14*stripe),s.wall*.65);}col.lerp(earthMelt,forming*(1-smooth(.0,.46,s.r))*.37);}
   else{
    col.setRGB(shade*.98,shade*.98,shade);col.lerp(moonFresh,s.fresh*.76+s.ray*.50);
    // Narrow, broken radial streaks on the steep inner walls, as in Linné.
    const a=Math.atan2(zz,xx),strata=.53+.21*Math.sin(a*68+3.8*s.y)+.13*Math.sin(a*117-4.5*s.y)+.13*Math.cos(a*39+8*s.y);
    col.lerp(stripeColor.setRGB(.77+strata*.44,.77+strata*.44,.75+strata*.44),s.wall*.70);
    col.lerp(moonMelt,forming*(1-smooth(.02,.44,s.r))*.22);
   }
   col.toArray(colors,i*3);
  }
  pos.needsUpdate=true;geo.attributes.color.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();geo.computeBoundingBox();
  for(let i=0;i<original.length;i++){const q=original[i],r=Math.hypot(q.x,q.z);
   const sc=q.r*(1-forming*(1-smooth(1.8,2.65,r))*.92);
   dummy.position.set(q.x,height(q.x,q.z)+sc*.21,q.z);dummy.rotation.set(q.roll,q.yaw,0);dummy.scale.set(sc,sc,sc);dummy.updateMatrix();rock.setMatrixAt(i,dummy.matrix);
  }rock.instanceMatrix.needsUpdate=true;
 }
 function initParticles(){
  const r=random(w.seed+113);ejecta.length=dustItems.length=0;
  for(let i=0;i<fragments.count;i++){
   const a=r()*TAU,sector=earth?1:1+.21*Math.cos(9*a+.6),range=(1.1+8.9*r()**.62)*sector,angle=(.25+.82*r()),v=ejectaVelocity(kind,range,angle),sr=.065+.42*r(),s=.002+.013*r()**3;
   ejecta.push({start:{x:sr*Math.cos(a),y:.035,z:sr*Math.sin(a)},vel:{x:Math.cos(a)*Math.cos(angle)*v,y:Math.sin(angle)*v,z:Math.sin(a)*Math.cos(angle)*v},delay:r()*.17,s,yaw:r()*TAU,spin:(r()-.5)*7,rest:null,out:false,hot:r()<.055,cool:.8+2.8*r()});
   col.set(earth?[0xcbb38f,0xd4bd99,0x907a65][Math.floor(r()*3)]:[0xb6b5ab,0x9c9a91,0xdbd9cd][Math.floor(r()*3)]);fragments.setColorAt(i,col);
  }
  for(let i=0;i<dust.count;i++){
   const a=r()*TAU,angle=.32+.94*r(),range=1.3+6.2*r(),v=ejectaVelocity(kind,range,angle),sr=.04+.38*r();
   dustItems.push({a,delay:r()*.70,life:earth?2.6+4*r():2.0+3.1*r(),start:{x:sr*Math.cos(a),y:.045,z:sr*Math.sin(a)},vel:{x:Math.cos(a)*Math.cos(angle)*v,y:Math.sin(angle)*v,z:Math.sin(a)*Math.cos(angle)*v},s:.035+.12*r(),drift:r()*.27});
  }
 }
 function start(){
  if(phase==='approach'||phase==='impact'||phase==='weather')return;
  atmosphere?.hide();sound?.stop();shock?.hide();if(glowFragments)glowFragments.visible=false;hot.visible=false;wetness=dustDensity=0;surfaceU.uAge.value=surfaceU.uWet.value=surfaceU.uMeltHeat.value=surfaceU.uForm.value=0;phase='approach';t=0;forming=age=0;lastGeo=-10;impactPlayed=false;meteor.visible=true;meteor.position.copy(from);trail.position.copy(from);trail.visible=earth;flash.visible=false;dust.hide();fragments.visible=false;impactLight.intensity=0;initParticles();changeTerrain(true);renderSurface();vegetation?.set(-1);forest?.set(-1);
  status.refresh([w.crater,earth?'Eintritt in die Atmosphäre …':'Anflug ohne Atmosphäre …'],'#142f42','#dceefb');
 }
 function weather(){
  if(!observed||phase!=='settled'&&phase!=='aged'){engine.showInteractionNotice('Beobachte zuerst den vollständigen Einschlag.');return;}
  phase='weather';t=0;age=0;if(glowFragments)glowFragments.visible=false;surfaceU.uAge.value=0;surfaceU.uMeltHeat.value=0;formationSet();status.refresh([w.crater,earth?'Wind, Regen und Verwitterung …':'Keine Verwitterung durch Wind und Regen'],'#142f42','#dceefb');
 }
 function formationSet(){forming=1;lastGeo=-10;changeTerrain(true);}
 function updateParticles(s){
  fragments.visible=true;dust.o.visible=!earth;hot.visible=false;if(glowFragments)glowFragments.visible=s<4.7;hotMat.opacity=1-smooth(2.2,4.7,s);
  for(let i=0;i<ejecta.length;i++){
   const q=ejecta[i],time=s-q.delay;let p=q.rest;
   function hide(){dummy.scale.setScalar(0);dummy.updateMatrix();fragments.setMatrixAt(i,dummy.matrix);glowFragments?.setMatrixAt(i,dummy.matrix);hotPos.set([0,-100,0],i*3);}
   if(time<0||q.out){hide();continue;}
   if(!p){
    p=ballistic(kind,time,q.start,q.vel,{airDrag:earth?.13:0});
    if(Math.abs(p.x)>H-.08||Math.abs(p.z)>H-.08){q.out=true;hide();continue;}
    if(time>.10&&p.y<=height(p.x,p.z)+q.s*.22)q.rest=p;
   }
   if(q.rest)p.y=height(p.x,p.z)+q.s*.24;
   const size=q.s*(1-age*(earth?.7:.02)*(q.s<.008?1:.40));
   dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(q.rest?0:time*q.spin,q.yaw+Math.min(time,2)*q.spin,q.rest?.z??time*.8);dummy.scale.setScalar(size);dummy.updateMatrix();fragments.setMatrixAt(i,dummy.matrix);
   if(glowFragments){const heat=q.hot&&time<q.cool?1-smooth(q.cool*.55,q.cool,time):0;dummy.scale.setScalar(heat>0?size*(1.02+.10*heat):0);dummy.updateMatrix();glowFragments.setMatrixAt(i,dummy.matrix);}
   hotPos.set([0,-100,0],i*3);
  }
  fragments.instanceMatrix.needsUpdate=true;if(glowFragments){glowFragments.instanceMatrix.needsUpdate=true;glowFragments.material.emissiveIntensity=2.3+5.6*(1-smooth(.6,3.4,s));}hotGeo.attributes.position.needsUpdate=true;
  if(earth){atmosphere.impact(s);vegetation.set(s,0);forest.set(s,0);shock.update(s,shockRadius(s));dustDensity=smooth(.02,.35,s)*(1-smooth(2.2,8.9,s));return;}
  // On the Moon, no atmospheric front or suspended billowing smoke.
  // Every visible dust grain follows an independent ballistic trajectory.
  for(let i=0;i<dustItems.length;i++){
   const q=dustItems[i],time=s-q.delay;
   if(time<0||time>q.life){dust.set(i,0,0,0,0,0);continue;}
   const p=ballistic(kind,time,q.start,q.vel);
   if(Math.abs(p.x)>H-.10||Math.abs(p.z)>H-.10||(time>.16&&p.y<=height(p.x,p.z))){dust.set(i,0,0,0,0,0);continue;}
   const a=.35*smooth(0,.09,time)*(1-smooth(q.life*.42,q.life,time)),size=q.s*(1+time*.15);
   dust.set(i,p.x,Math.max(p.y,height(p.x,p.z)+.015),p.z,size,a);
  }
  dust.flush();
 }
 function update(dt){
  t+=dt;
  if(phase==='approach'){
   const u=clamp(t/APPROACH_END);meteor.position.copy(from).lerp(to,u);trail.position.copy(meteor.position);trail.scale.setScalar(Math.min(1,.12+u*2.4));
   if(trail.userData.material)trail.userData.material.uniforms.uTime.value=t;
   if(u===1){phase='impact';t=0;lastGeo=-10;meteor.visible=trail.visible=false;flash.visible=true;flash.material.color.set(earth?0xffe3ba:0xffffff);flash.scale.set(.13,.13,1);impactLight.intensity=earth?1800:140;if(earth&&!impactPlayed){sound.blast();impactPlayed=true;}status.refresh([w.crater,'Einschlag · Krater und Auswurf entstehen'],'#432f20','#fff1dc');}
  }else if(phase==='impact'){
   // Rapid compression, excavation and modification. The later dust phase
   // is greatly slowed for observation, not a real-time hydrodynamic solver.
   forming=smooth(.01,.93,t);surfaceU.uForm.value=forming;
   surfaceU.uShock.value=earth?shockRadius(t):0;
   surfaceU.uMeltHeat.value=smooth(.05,.4,t)*(.22+.78*(1-smooth(2.35,IMPACT_END[kind]-.5,t)));
   changeTerrain(t>=.93&&t-dt<.93);
   const flashFade=1-smooth(.025,.31,t);flash.visible=flashFade>.005;flash.material.opacity=flashFade;flash.scale.setScalar(.18+4.3*smooth(0,.18,t));impactLight.intensity=(earth?2400:155)*flashFade+(earth?18*surfaceU.uMeltHeat.value:0);
   updateParticles(t);
   if(t>=IMPACT_END[kind]){
    forming=1;age=0;changeTerrain(true);flash.visible=false;impactLight.intensity=0;hot.visible=false;if(glowFragments)glowFragments.visible=false;dust.hide();atmosphere?.hide();shock?.hide();dustDensity=0;vegetation?.set(20);forest?.set(20);surfaceU.uMeltHeat.value=.22;phase='settled';observed=true;onObserved(kind);
    status.refresh([w.crater,'Einschlag beobachtet · Zeitverlauf starten'],'#1a4738','#d9fff0');
   }
  }else if(phase==='settled'){
   surfaceU.uMeltHeat.value=.22*(1-smooth(IMPACT_END[kind],IMPACT_END[kind]+7,t));
  }else if(phase==='weather'){
   // Multiple wet/dry cycles stand for many millennia of erosion.
   age=smooth(0,WEATHER_END,t);surfaceU.uAge.value=age;if(earth||t>=WEATHER_END)changeTerrain(t>=WEATHER_END);
   if(earth){wetness=atmosphere.weather(t);surfaceU.uWet.value=wetness;sound.weather(wetness);vegetation.set(20,age);forest.set(20,age);dustDensity=wetness*.35;}
   for(let i=0;i<ejecta.length;i++){
    const q=ejecta[i];if(!q.rest||q.out){dummy.scale.setScalar(0);}else{const p=q.rest,s=q.s*(1-age*(earth?.70:.02)*(q.s<.008?1:.40));dummy.position.set(p.x,height(p.x,p.z)+s*.22,p.z);dummy.rotation.set(0,q.yaw,.2);dummy.scale.setScalar(s);}
    dummy.updateMatrix();fragments.setMatrixAt(i,dummy.matrix);
   }fragments.instanceMatrix.needsUpdate=true;
   if(t>=WEATHER_END){age=1;surfaceU.uAge.value=1;surfaceU.uWet.value=0;changeTerrain(true);phase='aged';atmosphere?.hide();sound?.stop();aged=true;dustDensity=0;vegetation?.set(20,1);forest?.set(20,1);onWeathered(kind);status.refresh([w.crater,earth?'Verwitterter Krater nach geologischem Vorbild':'Rand und Auswurf weitgehend erhalten'],'#1a4738','#d9fff0');}
  }
  renderSurface();
 }
 status.refresh([w.crater,`${format} · ca. 1:${Math.round(modelScale(kind))}`]);changeTerrain(true);renderSurface();
 // Sample the actual displaced mesh triangles, not a separate analytic height.
 function surfaceHeight(x,z){
  const u=clamp((x/H+1)*segments/2,0,segments),v=clamp((z/H+1)*segments/2,0,segments);
  const i=Math.min(segments-1,Math.floor(u)),j=Math.min(segments-1,Math.floor(v)),a=u-i,b=v-j;
  const stride=segments+1,idx=j*stride+i,y00=pos.getY(idx),y10=pos.getY(idx+1),y01=pos.getY(idx+stride),y11=pos.getY(idx+stride+1);
  return a+b<=1?y00+(y10-y00)*a+(y01-y00)*b:y11+(y01-y11)*(1-a)+(y10-y11)*(1-b);
 }
 return {root,field,ground,horizon,get dustDensity(){return dustDensity;},fieldSize:FIELD_SIZE,surfaceHeight,c,status,start,weather,update,pauseAudio(paused){if(paused)sound?.weather(0,false);},dispose(){sound?.dispose();atmosphere?.dispose();vegetation?.dispose();terrainMaps.dispose();finalMaps.dispose();fine.dispose();meltMap?.dispose();meltMaps?.dispose();shock?.dispose();forest?.dispose();horizon?.dispose();},get phase(){return phase;},get observed(){return observed;},get aged(){return aged;},get busy(){return ['approach','impact','weather'].includes(phase);}};
}
