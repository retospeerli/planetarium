import {createEarthTextures,EARTH_TEXTURES,EARTH_CLOUDS} from './earth-textures-v168.js';
import {nearestTask,observationTasks} from './task-guidance.js?v=1.29';
import {tableFrame,roundedSlab} from './lab-furniture.js?v=1.27';
import {installWallVideo} from './wall-video.js?v=1.25';
import {THREE,box} from './engine.js?v=5.25';
import {ephemeris,EARTH_KM,MOON_KM,eclToWorld,advance,moonFraction,MAX_DATE} from './ephemeris.js';
import {V,TAU,texture,mat,room,panel,display,button,solarVisual,litMaterial,orientBody,changeDate} from './astro-room.js?v=1.68';
import {EARTH_RADIUS,EARTH_CENTER_Y,SUN_DISPLAY,NIGHT_IMAGE,preloadNightImage,nightTexture,softenTerminator,swissParts,installSwissClocks,buildObservationWalls,buildObservationPlatform,buildBernPin,buildMoonExhibit,buildTimeConsole} from './level1-exhibit169.js';
export const INSTRUCTIONS='Erkunde die fünf Beobachtungsstationen. Betritt den Halbkreis-Tritt, um die Erde zu betrachten. Die vier Uhren zeigen die simulierte Schweizer Ortszeit. Die Sonne ist zur Veranschaulichung verkleinert. Danach öffnest du die Tür mit dem Schalter.';
export const PLACEHOLDER=false;
const R=EARTH_RADIUS,KM=R/EARTH_KM;
export const preloadLevel=preloadNightImage;
function meshSphere(r,m){return new THREE.Mesh(new THREE.SphereGeometry(r,128,96),m);}
// Ausschliesslich die vorgeschriebenen Texturen; keine Ersatzkarten.
export const LEVEL1_ASSETS=Object.freeze({
 day:EARTH_TEXTURES.winter,clouds:EARTH_CLOUDS,night:NIGHT_IMAGE,
 moon:'./assets/level3-moon.jpg',sun:'./assets/level3-sun.jpg',
 bennu:'./assets/models/Asteroid 101955 Bennu.stl',comet:'./assets/kometen.jpg',meteor:'./assets/meteor.jpg'
});
// Feste, montierte 3D-Schilder; keine HUD-Texte oder schwebenden Quiztafeln.
function plaque(parent,x,y,z,w,h,lines,{stand=false,base=.80}={}){
 const g=new THREE.Group();g.position.set(x,y,z);g.name=lines[0];
 const backing=box(w+.045,h+.045,.055,mat(0x34444c,{metalness:.30}));g.add(backing);
 const p=panel(w,h,lines);p.mesh.position.z=.031;g.add(p.mesh);parent.add(g);
 if(stand){const height=Math.max(.04,y-h/2-base);for(const dx of [-w*.34,w*.34])parent.add(box(.045,height,.065,mat(0x586773),x+dx,base+height/2,z-.02));}
 return p;
}
function exhibitTable(engine){
 const g=new THREE.Group();g.name='Ausstellungstisch · Asteroid, Komet, Meteor';g.position.set(-7.68,0,4.05);g.rotation.y=Math.PI/2;
 const base=tableFrame(5.05,1.05,.80,{topColor:0x9baab2});
 g.add(base);g.updateWorldMatrix(true,true);engine.addFurniture(g,new THREE.Box3().setFromObject(base));return g;
}
// Bilder werden lokal geladen, Seitenverhältnis bleibt erhalten. Bei fehlender
// Datei nur ein lesbarer Dateihinweis, niemals ein erfundenes Ersatzbild.
function pictureFrame(parent,x,file,alive){
 const g=new THREE.Group();g.position.set(x,1.16,-.03);parent.add(g);
 const w=1.24,h=.65;g.add(box(w+.07,h+.07,.06,mat(0x48545b),0,0,-.025));
 const status=panel(w,h,['Bild wird geladen …']);status.mesh.position.z=.009;g.add(status.mesh);
 parent.add(box(.33,.04,.46,mat(0x48545b),x,.82,-.04));
 new THREE.TextureLoader().load(new URL(file,document.baseURI).href,t=>{
  if(!alive()){t.dispose();return;}t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
  const aspect=t.image.width/t.image.height,iw=Math.min(w,h*aspect),ih=iw/aspect;
  const image=new THREE.Mesh(new THREE.PlaneGeometry(iw,ih),new THREE.MeshBasicMaterial({map:t,toneMapped:false}));image.position.z=.021;g.add(image);status.mesh.visible=false;
 },undefined,error=>{if(alive()){status.refresh(['Bild fehlt',file.replace('./','')],'#482b25','#ffe3d6');console.error('Level 1: Bild fehlt oder kann nicht geladen werden:',file,error);}});
}
async function addBennu(table,alive,signal,status){
 let geo=null;
 try{
  const {STLLoader}=await import('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/STLLoader.js');
  if(!alive())return;
  const url=new URL(LEVEL1_ASSETS.bennu,document.baseURI),res=await fetch(url,{signal});
  if(!res.ok)throw new Error(`HTTP ${res.status} ${res.statusText}`);
  const data=await res.arrayBuffer();if(!alive())return;
  geo=new STLLoader().parse(data);geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0x888888,roughness:.93,metalness:0}));mesh.name='Asteroid Bennu';
  mesh.rotation.x=-Math.PI/2;mesh.updateMatrixWorld(true);
  let b=new THREE.Box3().setFromObject(mesh),size=b.getSize(V()),max=Math.max(size.x,size.y,size.z);
  if(!(max>0&&Number.isFinite(max)))throw new Error('Ungültige Modellabmessungen');
  mesh.scale.setScalar(.45/max);mesh.updateMatrixWorld(true);b=new THREE.Box3().setFromObject(mesh);const c=b.getCenter(V());
  mesh.position.set(-1.67-c.x,.80-b.min.y,-.05-c.z);mesh.castShadow=mesh.receiveShadow=true;table.add(mesh);
  status.refresh(['Asteroid Bennu','Ein kleiner Himmelskörper aus Gestein.']);
 }catch(e){geo?.dispose();if(alive()){status.refresh(['Bennu: Modell fehlt / Ladefehler',String(e.message||e)],'#482b25','#ffe3d6');console.error('Level 1: STLLoader',LEVEL1_ASSETS.bennu,e);}}
}
// Alle Möbel liegen ausschliesslich im äusseren Randstreifen. Der Collider wird erst nach der Drehung berechnet.
function edgeConsole(engine,x,z,width,yaw){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=yaw;g.add(tableFrame(width,.60,.80,{topColor:0x647b85}),roundedSlab(width,.055,1.35,mat(0x263842)));const back=g.children.at(-1);back.rotation.x=Math.PI/2;back.position.set(0,1.52,-.08);g.updateWorldMatrix(true,true);engine.addFurniture(g,new THREE.Box3().setFromObject(g));return g;}
export function buildLevel(engine){
 const {root,restore}=room(engine,8.5,310);engine.interactionReach=1.8;engine.camera.position.set(0,1.7,6.8);engine.yaw=0;engine.pitch=.035;engine.applyView();
 buildObservationWalls(root);const clocks=installSwissClocks(root);buildObservationPlatform(root,engine);
 const earthCenter=V(0,EARTH_CENTER_Y,0);const state={date:new Date(),running:true,live:true,speed:1/86400,filter:false};
 let alive=true;const abort=new AbortController();
 const earthTextures=createEarthTextures({renderer:engine.renderer,initialDate:state.date,preload:true});
 const earthDay=earthTextures.get(state.date),cloudMap=earthTextures.clouds(),moonTex=texture(LEVEL1_ASSETS.moon),sunTex=texture(LEVEL1_ASSETS.sun),night=nightTexture();
 for(const t of [earthDay,cloudMap,moonTex,sunTex,night]){t.anisotropy=Math.min(16,engine.renderer.capabilities.getMaxAnisotropy());t.wrapS=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;}
 const earth=new THREE.Group();earth.name='Erde';earth.position.copy(earthCenter);root.add(earth);
 const earthMat=softenTerminator(litMaterial(earthDay,{earth:true,night}));
 const cloudMat=softenTerminator(litMaterial(earthDay,{cloud:cloudMap,cloudOnly:true}));
 cloudMat.uniforms.alpha.value=.85;
 const globe=meshSphere(R,earthMat),clouds=meshSphere(R*1.007,cloudMat);clouds.renderOrder=1;globe.castShadow=true;earth.add(globe,clouds);const bern=buildBernPin(earth);
 const moonMat=litMaterial(moonTex),moon=meshSphere(MOON_KM*KM,moonMat);root.add(moon);moon.name='Mond · astronomische Fernrohrposition';moon.layers.set(1);
 const moonExhibitMat=litMaterial(moonTex),moonExhibit=meshSphere(MOON_KM*KM,moonExhibitMat);moonExhibit.name='Mondglobus · gleicher Durchmessermassstab';buildMoonExhibit(root,moonExhibit,2*MOON_KM*KM);moonExhibitMat.uniforms.earthshine.value=.085;
 // Illustrative Sun in the room, equal visible diameter to Earth. The
 // ephemeris and the distant telescope Moon are independent of its position.
 const solar=solarVisual(1,sunTex),lowGeo=solar.surface.geometry,hiGeo=new THREE.SphereGeometry(1,96,64);
 solar.root.children.filter(o=>o.isMesh).forEach(o=>o.geometry=hiGeo);lowGeo.dispose();
 const white=solar.root.children[0],glow=solar.root.children.find(o=>o.isSprite);white.visible=false;solar.surface.visible=true;
 glow.scale.set(3.65,3.65,1);glow.material.color.setHex(0xffd18c);glow.material.opacity=.65;
 solar.surface.material.dispose();solar.surface.material=new THREE.ShaderMaterial({toneMapped:false,uniforms:{photo:{value:sunTex},filterOn:{value:0}},vertexShader:`varying vec2 vUv;varying vec3 nView,pView;void main(){vUv=uv;nView=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);pView=p.xyz;gl_Position=projectionMatrix*p;}`,fragmentShader:`uniform sampler2D photo;uniform float filterOn;varying vec2 vUv;varying vec3 nView,pView;void main(){float mu=max(0.,dot(normalize(nView),normalize(-pView)));vec3 raw=texture2D(photo,vUv).rgb;vec3 filtered=raw*(.50+.50*mu);vec3 bright=mix(raw,vec3(1.,.65,.22),.20)*(.65+.72*mu)+vec3(.24,.11,.022);gl_FragColor=vec4(mix(bright,filtered,filterOn),1.);
 #include <colorspace_fragment>
 }`});
 solar.root.name='Sonne · illustrative Lichtquelle';solar.root.scale.setScalar(SUN_DISPLAY.radius);root.add(solar.root);
 const light=new THREE.DirectionalLight(0xffe7bf,1.45);root.add(light,light.target);light.target.position.copy(earthCenter);
 // Physical controls remain on a laboratory console, not an overlaid HUD.
 const observations=observationTasks(engine,[{x:7.85,z:-1.25,action:true,text:"Verändere an der Zeitkonsole die Zeit und beobachte die Erdrotation."},{x:7.85,z:4.45,action:true,text:"Klicke die Sonnenbrille an und betrachte die Sonne."},{x:-7.85,z:-1.25,text:"Betrachte den Mond im Fernrohr."},{x:-7.68,z:4.05,text:"Betrachte Asteroid, Komet und Meteor am Ausstellungstisch."},{x:-4.5,z:-7.85,text:"Betrachte die Erde und ihre Tag- und Nachtseite."}]);
 const refresh=()=>{observations.visit(0);apply();};
 const control=buildTimeConsole(engine,state,refresh,ms=>{state.live=false;changeDate(state,ms);});
 // Telescope screen shows the Moon from the Earth's centre without changing the model scale.
 const scope=edgeConsole(engine,-7.85,-1.25,2.7,Math.PI/2);const rt=new THREE.WebGLRenderTarget(512,512);rt.texture.colorSpace=THREE.SRGBColorSpace;const scopeCam=new THREE.PerspectiveCamera(1.15,1,.1,260);scopeCam.layers.set(1);const scopeScreen=new THREE.Mesh(new THREE.PlaneGeometry(1.02,1.02),new THREE.MeshBasicMaterial({map:rt.texture,toneMapped:false}));scopeScreen.position.set(-.58,1.51,.018);scope.add(scopeScreen);plaque(scope,0,2.29,.06,2.45,.23,['Fernrohr']);plaque(scope,.64,1.95,.06,.99,.25,['Mond','Globus im selben Grössenmassstab']);const scopeInfo=display(scope,.64,1.55,1.08,.30,'');
 // Physical solar-viewing glasses: toggle only the rendered photosphere/glare.
 const stand=edgeConsole(engine,7.85,4.45,1.9,-Math.PI/2);const glasses=new THREE.Group();glasses.position.set(0,1.7,.19);glasses.name='Sonnenbeobachtungsbrille';const frame=mat(0x161b22,{metalness:.1}),lens=mat(0x191e2b,{roughness:.22});for(const x of [-.15,.15]){const f=box(.28,.16,.045,frame,x,0,0);glasses.add(f,box(.225,.115,.047,lens,x,0,.014));}glasses.add(box(.08,.035,.04,frame));stand.add(glasses);engine.register(glasses,{interactive:true,solid:false,hoverHint:'Sonnenbeobachtungsbrille auf-/absetzen',onClick(){state.filter=!state.filter;observations.visit(1);apply();}});plaque(stand,0,2.29,.06,1.80,.25,['Sonne · Unser Stern','Nicht massstäblich']);plaque(stand,0,1.99,.06,1.70,.23,['Sonnenbeobachtungsbrille']);const filterInfo=display(stand,0,1.34,1.67,.26,'Sonnenfilter AUS');
 // Festes Beobachtungsschild am Nordrand; Mitte und Türdurchgang bleiben frei.
 const earthSign=edgeConsole(engine,-4.5,-7.85,2.65,0);
 plaque(earthSign,0,1.90,.06,2.42,.38,['Erde · Unser Heimatplanet','Bern · Schweizer Ortszeit']);
 // Nur diese drei Kleinkörper-Exponate, zusammen auf einem Randtisch.
 const table=exhibitTable(engine);
 const bennuStatus=plaque(table,-1.67,1.70,-.11,1.50,.31,['Asteroid Bennu','Modell wird geladen …'],{stand:true});
 void addBennu(table,()=>alive,abort.signal,bennuStatus);
 plaque(table,0,1.70,-.11,1.50,.31,['Komet','Eis und Staub bilden einen Schweif.'],{stand:true});
 pictureFrame(table,0,LEVEL1_ASSETS.comet,()=>alive);
 plaque(table,1.67,1.70,-.11,1.50,.31,['Meteor · Sternschnuppe','Eine Lichtspur in unserer Atmosphäre.'],{stand:true});
 pictureFrame(table,1.67,LEVEL1_ASSETS.meteor,()=>alive);
 // Einfacher physischer Ausgangsschalter neben der Tür, ohne Aufgaben-/PIN-Sperre.
 const exit=edgeConsole(engine,3.05,-7.85,1.50,0);
 plaque(exit,0,1.93,.06,1.35,.24,['Ausgang · Level 2']);
 button(engine,exit,0,1.48,'Tür öffnen',()=>{if(observations.complete)engine.completeLevel();else engine.showInteractionNotice('Erkunde zuerst die fünf Beobachtungsstationen.');},{w:1.18,h:.32});
 const media=installWallVideo(engine,{videoSrc:'./assets/video1.mp4',videoTitle:'VIDEO 1',wallZ:8.30,mountOnRail:false});
 let elapsed=0,dirtyScope=true,pinTime=0;
 function apply(){
  earthMat.uniforms.day.value=earthTextures.get(state.date);
  const eph=ephemeris(state.date),sunVec=V(...eclToWorld(eph.sun)),moonVec=V(...eclToWorld(eph.moon)),dir=sunVec.clone().normalize();
  orientBody(earth,'Earth',state.date);
  moon.position.copy(earthCenter).addScaledVector(moonVec,KM);orientBody(moon,'Moon',state.date);orientBody(moonExhibit,'Moon',state.date);
  earthMat.uniforms.sunDir.value.copy(dir);cloudMat.uniforms.sunDir.value.copy(dir);
  moonMat.uniforms.sunDir.value.copy(sunVec.clone().sub(moonVec).normalize());moonMat.uniforms.earthshine.value=.026*(1-moonFraction(state.date));
  moonExhibitMat.uniforms.sunDir.value.copy(moonMat.uniforms.sunDir.value);
  const actualSun=earthCenter.clone().addScaledVector(sunVec,KM);
  for(const material of [earthMat,cloudMat,moonMat]){
   material.uniforms.sunCenter.value.copy(actualSun);material.uniforms.sunRadius.value=695700*KM;
   material.uniforms.occCenter.value.copy(material===moonMat?earthCenter:moon.position);material.uniforms.occRadius.value=material===moonMat?R:MOON_KM*KM;
  }
  const horizontal=V(dir.x,0,dir.z).normalize();solar.root.position.set(horizontal.x*SUN_DISPLAY.orbit,SUN_DISPLAY.y,horizontal.z*SUN_DISPLAY.orbit);
  orientBody(solar.surface,'Sun',state.date);solar.surface.material.uniforms.filterOn.value=state.filter?1:0;glow.visible=!state.filter;
  light.position.copy(earthCenter).addScaledVector(dir,10);
  const swiss=swissParts(state.date);clocks.update(swiss);control.refresh(swiss);
  filterInfo.refresh(state.filter?'Sonnenfilter AN':'Sonnenfilter AUS');
  scopeInfo.refresh([`${Math.round(moonVec.length()).toLocaleString('de-CH')} km`,'Erde – Mond']);
  scopeCam.position.copy(earthCenter);scopeCam.up.set(0,1,0);scopeCam.lookAt(moon.position);dirtyScope=true;
 }
 function renderScope(){const old=engine.renderer.getRenderTarget(),visible=scopeScreen.visible,filter=solar.root.visible;scopeScreen.visible=false;solar.root.visible=false;try{engine.renderer.setRenderTarget(rt);engine.renderer.render(engine.scene,scopeCam);}finally{engine.renderer.setRenderTarget(old);scopeScreen.visible=visible;solar.root.visible=filter;}}
 engine.setTaskProvider(p=>{observations.update();return nearestTask(p,observations.tasks,"Zum Ausgang gehen und die Tür öffnen.");});
 apply();engine.setUpdate(dt=>{pinTime+=dt;bern.update(pinTime);if(state.running){state.date=state.live?new Date():advance(state.date,dt,state.speed);if(+state.date>=MAX_DATE)state.running=false;apply();}elapsed+=dt;if(dirtyScope&&elapsed>.10){elapsed=0;dirtyScope=false;renderScope();}});
 engine.setCleanup(()=>{media.dispose();alive=false;abort.abort();rt.dispose();earthTextures.dispose();[moonTex,sunTex,night].forEach(t=>t.dispose());restore();});
}
