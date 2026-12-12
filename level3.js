import {THREE,box} from './engine.js?v=5.23';
import {planetHeliocentric,PLANET_INFO} from './astro.js';
import {ephemeris,eclToWorld,advance,MAX_DATE} from './ephemeris.js';
import {V,TAU,texture,mat,room,consoleStand,display,button,solarVisual,litMaterial,orientBody,dateText,dateDialog,changeDate,question,research} from './astro-room.js';
export const INSTRUCTIONS='Erkunde die acht Planeten. Nutze das Kontrollpanel für die Reihung, die Datumspositionen sowie den Vergleich der Grössen und Distanzen. Löse die drei Forschungsstationen; ihre Ziffern öffnen die Tür.';
export const PLACEHOLDER=false;
const DAY=864e5,HALF=15,Y=2.75,KEYS=Object.keys(PLANET_INFO);
// Mean radii (km), semi-major axes (AU); separate size and distance models.
export const RADII={Sun:695700,Mercury:2439.7,Venus:6051.8,Earth:6371.0,Mars:3389.5,Jupiter:69911,Saturn:58232,Uranus:25362,Neptune:24622};
export const AXES={Mercury:.38709927,Venus:.72333566,Earth:1.00000261,Mars:1.52371034,Jupiter:5.202887,Saturn:9.53667594,Uranus:19.18916464,Neptune:30.06992276};
const VIS=[.20,.40,.42,.30,.96,.82,.58,.56],ORBIT=[2.2,3.4,4.7,6,8,10,12,14],LINE=[-8.5,-6.5,-4.6,-2.8,.4,4.2,8.2,12.4];
const baseSunX=-12.2;
function sphere(r,m){return new THREE.Mesh(new THREE.SphereGeometry(r,80,56),m);}
function orbitGeometry(key,date,scale){const points=[];for(let i=0;i<=240;i++){const p=planetHeliocentric(key,date,TAU*i/240);points.push(V(p.x*scale,Y+p.z*scale,-p.y*scale));}return new THREE.BufferGeometry().setFromPoints(points);}
function ringGeometry(inner,outer){const geo=new THREE.RingGeometry(inner,outer,160,8);const pos=geo.attributes.position,uv=geo.attributes.uv;for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),r=Math.hypot(x,y);uv.setXY(i,(r-inner)/(outer-inner),.5);}uv.needsUpdate=true;geo.rotateX(-Math.PI/2);return geo;}
export function buildLevel(engine){
 const {root,restore}=room(engine,HALF,45);engine.interactionReach=1.8;engine.camera.position.set(0,1.7,8);engine.yaw=0;engine.pitch=.12;engine.applyView();
 const state={date:new Date(),mode:'line',running:false,speed:5};const seen={size:false,distance:false,sim:false,venus:false};const sunTex=texture('./assets/level3-sun.jpg');const sun=solarVisual(1.35,sunTex);sun.filter(true);root.add(sun.root);
 const systems=KEYS.map((key,i)=>{const info=PLANET_INFO[key],anchor=new THREE.Group(),body=new THREE.Group(),pole=new THREE.Group();anchor.add(body,pole);root.add(anchor);const day=texture(info.texture),night=key==='Earth'?texture('./assets/earth_night.webp'):null;const material=litMaterial(day,{night}),mesh=sphere(VIS[i],material);body.add(mesh);const textures=[day,...(night?[night]:[])];let atmosphere=null,cloudMat=null,ring=null;
 if(key==='Venus'){const t=texture(info.atmosphere);textures.push(t);const m=litMaterial(t);m.transparent=true;m.depthWrite=false; // fade smoothly by opacity in the shader
 atmosphere=sphere(VIS[i]*1.018,m);atmosphere.renderOrder=2;body.add(atmosphere);}
 if(key==='Earth'){const t=texture(info.clouds,true);textures.push(t);cloudMat=litMaterial(day,{cloud:t,cloudOnly:true});body.add(sphere(VIS[i]*1.012,cloudMat));}
 if(key==='Saturn'){const t=texture(info.ring);textures.push(t);ring=new THREE.Mesh(ringGeometry(VIS[i]*1.24,VIS[i]*2.32),new THREE.MeshBasicMaterial({map:t,transparent:true,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}));body.add(ring);}
 // A thin physical axis is aligned with the planet's actual north pole.
 const axisLine=new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0,-VIS[i]*1.25,0),V(0,VIS[i]*1.25,0)]),new THREE.LineBasicMaterial({color:0x90abc4,transparent:true,opacity:.65}));pole.add(axisLine);
 const namePlate=display(anchor,0,-VIS[i]-.34,1.16,.21,info.name);const metric=display(anchor,0,-VIS[i]-.57,1.24,.19,'');metric.mesh.visible=false;const orbit=new THREE.Line(orbitGeometry(key,state.date,ORBIT[i]/AXES[key]),new THREE.LineBasicMaterial({color:0x637c97,transparent:true,opacity:.43}));orbit.visible=false;root.add(orbit);return {key,i,anchor,body,pole,mesh,material,atmosphere,cloudMat,ring,textures,namePlate,metric,orbit};});
 const control=consoleStand(engine,0,6.0,5.2);const main=display(control,-.95,1.96,2.9,.38,'');const sub=display(control,1.55,1.96,1.7,.38,'');
 const modes=[['line','Reihung'],['orbit','Simulieren'],['size','Grössen'],['distance','Distanzen']];const modeButtons=[];
 function mode(m){state.mode=m;state.running=m==='orbit';apply(true);}
 modes.forEach(([m,label],i)=>modeButtons.push(button(engine,control,-1.88+i*1.25,1.56,label,()=>mode(m),{w:1.14})));
 button(engine,control,-1.88,1.19,'Datum / UTC',()=>dateDialog(engine,state,()=>{state.mode='orbit';apply(true);}),{w:1.14});button(engine,control,-.63,1.19,'−1 Tag',()=>{changeDate(state,-DAY);state.mode='orbit';apply(true);},{w:1.14});button(engine,control,.62,1.19,'+1 Tag',()=>{changeDate(state,DAY);state.mode='orbit';apply(true);},{w:1.14});button(engine,control,1.87,1.19,'Pause',()=>{state.running=false;apply(false);},{w:1.14});
 [1,5,30].forEach((v,i)=>button(engine,control,-1.88+i*1.25,.92,`${v} Tag${v===1?'':'e'}/s`,()=>{state.speed=v;state.mode='orbit';state.running=true;apply(true);},{w:1.14,h:.20}));button(engine,control,1.87,.92,'Heute',()=>{state.date=new Date();state.running=false;state.mode='orbit';apply(true);},{w:1.14,h:.20});
 const sunLabel=display(sun.root,0,-1.7,1.35,.22,'Sonne');const sunMetric=display(sun.root,0,-1.95,1.55,.20,'');sunMetric.mesh.visible=false;
 // Quiz stations: each returns one random digit only once the associated model has been used.
 research(engine,[
 {title:'Grössen',ready:()=>seen.size,description:'Vergleiche die Planetenkörper im Grössenmodus.',items:[question('Welcher Planet hat den grössten Durchmesser?',['Saturn','Jupiter','Neptun'],1),question('Welche beiden Planeten haben ungefähr denselben Durchmesser?',['Erde und Venus','Merkur und Jupiter','Mars und Saturn'],0),question('Welches ist der kleinste der acht Planeten?',['Mars','Merkur','Uranus'],1)]},
 {title:'Distanzen',ready:()=>seen.distance,description:'Untersuche die Reihenfolge und Abstände im Distanzmodus.',items:[{type:'order',prompt:'Ordne die acht Planeten nach ihrem mittleren Sonnenabstand (innen nach aussen).',options:KEYS.map(key=>({id:key,label:PLANET_INFO[key].name})),correct:[...KEYS]},question('Welcher Planet liegt zwischen Erde und Jupiter?',['Mars','Venus','Saturn'],0),question('Welches Paar ist im mittleren Sonnenabstand weiter voneinander entfernt?',['Erde und Mars','Merkur und Venus','Uranus und Neptun'],2),question('Welche Aussage trifft auf die Distanzen zu?',['Die Abstände zwischen benachbarten Planeten sind gleich.','Die Planeten liegen in unterschiedlich grossen Abständen zur Sonne.','Alle Planeten sind gleich weit von der Sonne entfernt.'],1)]},
 {title:'Umlauf & Rotation',ready:()=>seen.sim&&seen.venus,description:'Lass die Umlaufsimulation laufen und nähere dich der Venus, bis du ihre Oberfläche erkennst.',items:[question('Welcher Planet benötigt am wenigsten Zeit für einen Umlauf um die Sonne?',['Merkur','Neptun','Erde'],0),question('Welche Aussage über die Bahnebenen trifft zu?',['Alle Bahnen liegen exakt in einer Ebene.','Die Bahnebenen sind unterschiedlich stark geneigt.','Alle Planeten umlaufen die Sonne senkrecht zueinander.'],1),question('Welcher Planet besitzt eine fast liegende Rotationsachse?',['Jupiter','Uranus','Merkur'],1),question('Was zeigt sich beim Annähern an die Venus im Modell?',['Eine feste Oberfläche unter der Wolkendecke.','Ein Ring aus Eis.','Ein zweiter Planet.'],0)]}
 ],3,HALF);
 const center=V(0,Y,0);let lastOrbitDate=NaN;
 function layout(){const m=state.mode;const sizeScale=.26/RADII.Jupiter; // common size scale for every body, including the Sun
 const distanceScale=25/AXES.Neptune;const sunScale=m==='size'?RADII.Sun*sizeScale/1.35:m==='distance'?.14/1.35:1;
 // Scale only the Sun's sphere/halo, not its labels.
 sun.root.children.slice(0,3).forEach(o=>{if(o.isSprite)o.scale.set(1.35*8*sunScale,1.35*8*sunScale,1);else o.scale.setScalar(sunScale);});sun.root.position.set(m==='orbit'?0:baseSunX,Y,0);sunLabel.mesh.position.y=-(1.35*sunScale+.28);sunMetric.mesh.position.y=-(1.35*sunScale+.53);sunMetric.mesh.visible=m==='size'||m==='distance';sunMetric.refresh(m==='size'?'Ø 1 391 400 km':'0 AE');
 const now=+state.date,redo=Math.abs(now-lastOrbitDate)>DAY*30||!Number.isFinite(lastOrbitDate);for(const p of systems){const {key,i}=p,raw=planetHeliocentric(key,state.date);let x=LINE[i],y=Y,z=0,scale=1;
 if(m==='orbit'){const k=ORBIT[i]/AXES[key];x=raw.x*k;y=Y+raw.z*k;z=-raw.y*k;if(key==='Earth'){const sunVector=ephemeris(state.date).sun.map(v=>-v/149597870.7);x=sunVector[0]*k;y=Y+sunVector[2]*k;z=-sunVector[1]*k;}}
 if(m==='size'){x=-7.6+i*2.6;scale=RADII[key]*sizeScale/VIS[i];}
 if(m==='distance'){x=baseSunX+AXES[key]*distanceScale;scale=.075/VIS[i];}
 p.anchor.position.set(x,y,z);p.body.scale.setScalar(scale);p.pole.scale.setScalar(scale);orientBody(p.body,key,state.date);orientBody(p.pole,key,state.date);
 p.orbit.visible=m==='orbit';if(redo&&m==='orbit'){p.orbit.geometry.dispose();p.orbit.geometry=orbitGeometry(key,state.date,ORBIT[i]/AXES[key]);}
 const dir=sun.root.position.clone().sub(p.anchor.position).normalize();p.material.uniforms.sunDir.value.copy(dir);if(p.atmosphere)p.atmosphere.material.uniforms.sunDir.value.copy(dir);if(p.cloudMat)p.cloudMat.uniforms.sunDir.value.copy(dir);
 // Stagger labels in the inner part of the true-distance row, leaving the body centres exact.
 p.namePlate.mesh.position.y=-VIS[i]*scale-.28-(m==='distance'&&i<4?(i%2)*.53:0);p.metric.mesh.position.y=p.namePlate.mesh.position.y-.23;p.metric.mesh.visible=m==='size'||m==='distance';if(m==='size')p.metric.refresh(`Ø ${Math.round(2*RADII[key]).toLocaleString('de-CH')} km`);if(m==='distance')p.metric.refresh(`${AXES[key].toFixed(3)} AE`);
 if(m==='distance'&&i<4){p.namePlate.mesh.scale.setScalar(.57);p.metric.mesh.scale.setScalar(.57);}else{p.namePlate.mesh.scale.setScalar(1);p.metric.mesh.scale.setScalar(1);}
 }if(redo&&m==='orbit')lastOrbitDate=now;orientBody(sun.surface,'Sun',state.date);}
 function apply(force){layout();const labels={line:'Reihung · vereinfacht',orbit:'Umlauf · Distanzen komprimiert',size:'Einheitlicher Grössenmassstab',distance:'Einheitlicher Distanzmassstab'};main.refresh([dateText(state.date),labels[state.mode]]);sub.refresh([state.running?`${state.speed} Tag/e pro s`:'PAUSE',state.mode==='distance'?'Körper nicht massstäblich':'']);modes.forEach(([m,label],i)=>modeButtons[i].refresh(label,m===state.mode?'#1c493c':'#101e28'));}
 apply(true);let simulatedDays=0,sizeSeconds=0,distanceSeconds=0;engine.setUpdate(dt=>{if(state.mode==='size'){sizeSeconds+=dt;if(sizeSeconds>=2)seen.size=true;}if(state.mode==='distance'){distanceSeconds+=dt;if(distanceSeconds>=2)seen.distance=true;}if(state.running){simulatedDays+=dt*state.speed;if(simulatedDays>=2)seen.sim=true;state.date=advance(state.date,dt,state.speed);if(+state.date>=MAX_DATE)state.running=false;apply(false);}const p=systems[1];const d=engine.camera.position.distanceTo(p.anchor.position);const r=VIS[1]*p.body.scale.x;const surfaceDistance=d-r;const a=THREE.MathUtils.smoothstep(surfaceDistance,1.05,2.45);p.atmosphere.material.uniforms.alpha.value=a;p.atmosphere.visible=a>.01;if(a<.1)seen.venus=true;
 // Labels face the player, but their anchors stay fixed to the non-rotating planet positions.
 for(const s of systems){s.namePlate.mesh.quaternion.copy(engine.camera.quaternion);s.metric.mesh.quaternion.copy(engine.camera.quaternion);}sunLabel.mesh.quaternion.copy(engine.camera.quaternion);sunMetric.mesh.quaternion.copy(engine.camera.quaternion);
 });
 engine.setCleanup(()=>{sunTex.dispose();systems.forEach(p=>p.textures.forEach(t=>t.dispose()));restore();});
}
