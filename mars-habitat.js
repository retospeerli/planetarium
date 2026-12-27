import {CABIN,pressureAt,atmosphereRows} from './mars-atmosphere.js?v=1.46';
import {THREE,EYE} from './engine.js?v=5.25';
import {FLOOR,CEILING,LOCK,SUIT_NICHE,ROOMS,MARS_WORKBENCH,indoors,inLock,inRamp,roomAt,floorAt} from './mars-layout.js?v=1.67';
import {V,PI,ease} from './mars-render.js?v=1.61';
import {lunarAirlockState} from './moon-airlock.js?v=1.48';
import {buildRoundPressureDoor,buildDoorButton,buildPressureLever} from './moon-airlock-hardware.js?v=1.68';
import {buildSuitNiche,createVisor,createPressureSound,createVentSound} from './moon-base.js?v=1.68';
const Y=FLOOR,H=CEILING;
export function buildMarsHabitat(engine,world,k,notice,objects,makeModel){
 const {mat,mesh,b,slab,cyl,ring,rod,tube,group,collider,aabb,bolt,light,screen,table,keyboard,chair}=k;
 const root=group(world.root);root.name='Marsbasis · in Sedimentkliff eingelassen';
 const air=lunarAirlockState(),visor=createVisor(),pressure=createPressureSound(()=>engine.audio.ctx),vent=createVentSound(()=>engine.audio.ctx);
 let worn=false,lockIntent='out',lastZone='inside',oldInner=0;const buttons=[],walls=[],monitors=[],plantSites=[];
 const pos=()=>engine.camera.position, inCabin=()=>indoors(pos().x,pos().z)&&!inLock(pos().x,pos().z);
 const lockNow=()=>inLock(pos().x,pos().z);
 function wall(x,z,w,yaw=0,windowXs=[],outsideSide=0){
  const g=group(root,x,Y,z,yaw),shape=new THREE.Shape();shape.moveTo(-w/2,0);shape.lineTo(w/2,0);shape.lineTo(w/2,H);shape.lineTo(-w/2,H);shape.closePath();
  for(const xx of windowXs){const p=new THREE.Path();p.absarc(xx,1.58,.70,0,2*PI,true);shape.holes.push(p);}
  const geo=new THREE.ExtrudeGeometry(shape,{depth:.30,bevelEnabled:false,curveSegments:48});geo.translate(0,0,-.15);
  if(outsideSide){
   // Preserve the pristine cabin face; only outward-facing caps get worn paint and fog.
   const a=geo.attributes.normal;geo.clearGroups();let start=0,previous=-1;
   for(let i=0;i<a.count;i+=3){const m=a.getZ(i)*outsideSide<-.5?0:1;if(m!==previous){if(previous>=0)geo.addGroup(start,i-start,previous);start=i;previous=m;}}
   geo.addGroup(start,a.count-start,previous);
   mesh(g,geo,[mat.shell,k.exterior.material(mat.shell,'paint')]);
  }else mesh(g,geo,mat.shell);
  // Interior and exterior pressure ribs, seals and fasteners. No vertical bars across glass.
  for(const xx of [-w/2+.08,w/2-.08])b(g,.12,H,.36,mat.edge,xx,H/2,0);
  for(const yy of [.12,H-.10])b(g,w,.11,.36,mat.edge,0,yy,0);
  for(let xx=-w/2+.22;xx<w/2-.16;xx+=.58)for(const yy of [.19,H-.18])bolt(g,xx,yy,.19,'z',.018);
  for(const xx of windowXs){
   for(const side of [-1,1]){ring(g,.75,.070,mat.steel,xx,1.58,side*.18);ring(g,.69,.024,mat.gasket,xx,1.58,side*.225);for(let i=0;i<18;i++){const a=i*2*PI/18;bolt(g,xx+.80*Math.cos(a),1.58+.80*Math.sin(a),side*.205,'z',.020);}}
   // Curved transparent pressure port: central bulge faces OUT towards the field (-z).
   const pp=[],idx=[],segments=64,rings=18;
   for(let j=0;j<=rings;j++){const t=j/rings;for(let i=0;i<=segments;i++){const a=i*PI*2/segments;pp.push(.686*t*Math.cos(a),.686*t*Math.sin(a),-.16-.26*(1-t*t));}}
   for(let j=0;j<rings;j++)for(let i=0;i<segments;i++){const a=j*(segments+1)+i,c=a+segments+1;idx.push(a,c,a+1,a+1,c,c+1);}
   const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));gg.setIndex(idx);gg.computeVertexNormals();mesh(g,gg,mat.glass,xx,1.58,0);
  }
  // Flush panel seams, service rails and ventilation grille below the ports.
  for(let xx=-w/2+1.15;xx<w/2-.6;xx+=1.35){
   if(windowXs.some(q=>Math.abs(xx-q)<.87))continue;
   b(g,.013,H-.44,.014,mat.seam,xx,H/2,.157);
   for(const yy of [.42,H-.42])bolt(g,xx+.045,yy,.17,'z',.016);
  }
  for(const xx of windowXs){b(g,1.12,.17,.038,mat.dark,xx,.48,.172);for(let i=0;i<10;i++)b(g,.069,.10,.014,mat.edge,xx-.48+i*.106,.48,.194);}
  // A pressure window is not a walking aperture: collision is continuous.
  const axis=Math.abs(Math.sin(yaw))>.5;const bb=aabb(x,Y+H/2,z,axis?.35:w,H,axis?w:.35);walls.push(bb);
  if(outsideSide){for(const child of g.children.slice(1)){if(!child.isMesh)continue;const local=child.position.z*outsideSide;if(local>=-.035||child.geometry.type==='TorusGeometry'||child.material===mat.glass)child.material=k.exterior.material(child.material);}}
  return g;
 }
 function wx(z,x0,x1,windows=[],side=0){return wall((x0+x1)/2,z,x1-x0,0,windows.map(x=>x-(x0+x1)/2),side);}
 function wz(x,z0,z1,side=0){return wall(x,(z0+z1)/2,z1-z0,PI/2,[],side);}
 // T-shaped interior, four distinctly furnished zones, not the Moon plan.
 wx(14,-5,-1.31,[-3.15],-1);wx(14,1.31,5,[3.15],-1);
 wz(-5,14,16,-1);wz(5,14,16,1);
 wx(16,-15,-5,[-12.6,-8.1],-1);wx(16,5,15,[8.1,12.6],-1);
 wz(-15,16,25,-1);wz(15,16,25,1);wx(25,-15,-5,[],1);wx(25,5,15,[],1);
 wz(-5,25,27,-1);wz(5,25,27,1);
 wx(27,-6,-5,[],-1);wx(27,5,6,[],-1);wz(-6,27,32,-1);wz(6,27,32,1);wx(32,-6,6,[],1);
 // Side partitions with 2.7 m open archways, not walls across the room.
 for(const x of [-5,5]){wz(x,16,18.15);wz(x,21.0,25);}
 wx(27,-5,-1.50);wx(27,1.50,5);
 // Floor and overhead panels per footprint, seams and recessed ceiling lighting.
 for(const r of ROOMS){
  const w=r.x1-r.x0,d=r.z1-r.z0,x=(r.x0+r.x1)/2,z=(r.z0+r.z1)/2;
  b(root,w,.20,d,mat.floor,x,Y-.10,z);b(root,w,.19,d,['airlock','suit'].includes(r.id)?k.exterior.material(mat.shell,'paint'):mat.shell,x,Y+H+.095,z);
  // Structural foundation extends below the continuous ground plane.
  b(root,w+.24,Y+.36,d+.24,k.exterior.material(mat.edge),x,(Y-.36)/2-.02,z);
  if(r.id!=='airlock'&&r.id!=='suit'){
   for(let zz=r.z0+.6;zz<r.z1-.3;zz+=1.2)b(root,w-.34,.004,.013,mat.seam,x,Y+.003,zz);
   for(let xx=r.x0+.8;xx<r.x1-.2;xx+=1.6)b(root,.013,.004,d-.34,mat.seam,xx,Y+.003,z);
   // Twin cable ducts, capped access raceways and recessed warm perimeter strips.
   for(const side of [-1,1]){
    const xx=x+side*(w/2-.34);b(root,.30,.22,d-.55,mat.dark,xx,Y+H-.13,z);
    b(root,.16,.025,d-.64,mat.warm,xx,Y+H-.252,z);
    tube(root,[V(xx+side*.18,Y+H-.30,r.z0+.28),V(xx+side*.18,Y+H-.30,z),V(xx+side*.18,Y+H-.30,r.z1-.28)],.035,mat.edge);
   }
   for(let zz=r.z0+1.1;zz<r.z1-.5;zz+=3.0){b(root,w-.6,.065,.11,mat.edge,x,Y+H-.045,zz);b(root,Math.min(w-1,4.4),.055,.075,mat.grow,x,Y+H-.095,zz);light(root,x,Y+H-.22,zz,13,0xe4f3ff,7);}
  }
 }
 // Habitat roof is an actual soil-covered escarpment. The rock skin rises
 // over the separate pressure shell and joins the ridge at the rear.
 const cap=world.terrain.material.clone();cap.vertexColors=false;cap.side=THREE.DoubleSide;
 const roofMeshes=[],P=[],U=[],I=[],nx=176,nz=124,roofRooms=ROOMS.filter(r=>r.id!=='airlock'&&r.id!=='suit');
 const smooth=(a,b,x)=>THREE.MathUtils.smoothstep(x,a,b);
 function front(x){return 13.84+2.0*smooth(5.15,5.52,Math.abs(x));}
 function distance(x,z){let d=100;for(const r of roofRooms)d=Math.min(d,Math.hypot(Math.max(r.x0-.16-x,0,x-r.x1-.16),Math.max(r.z0-.16-z,0,z-r.z1-.16)));return d;}
 function top(x,z){const d=distance(x,z),a=1-smooth(.0,5.5,d),f=smooth(front(x),front(x)+4.0,z);
  const ridge=Y+H+.57+f*(1.38+.26*Math.sin(x*.78+z*.2))+.12*Math.sin(x*1.45+z*.9)*f+.09*Math.cos(x*3.3+z*1.2);
  return THREE.MathUtils.lerp(world.height(x,z)-.20,Math.max(Y+H+.27,ridge),a);}
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
  const x=-21.2+42.4*i/nx,z=front(x)+(43.0-front(x))*j/nz;
  P.push(x,top(x,z),z);U.push(x/4.6,z/4.6);
  if(i<nx&&j<nz){const a=j*(nx+1)+i,c=a+nx+1;I.push(a,c,a+1,a+1,c,c+1);}
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));geo.setIndex(I);geo.computeVertexNormals();const roof=mesh(root,geo,cap);roof.name='Regolithdach · verbundenes Kliff';roofMeshes.push(roof);
 // Close the front face against the shell, or against the soil beyond its
 // side walls. No open underside, unsupported wings or floating cliff edge.
 const fp=[],fu=[],fi=[];
 for(let i=0;i<=nx;i++){
  const x=P[i*3],y=P[i*3+1],z=P[i*3+2],outside=smooth(15.12,15.8,Math.abs(x));
  const bottom=THREE.MathUtils.lerp(Y+H-.04,world.height(x,z)-.18,outside);
  fp.push(x,y,z,x,Math.min(y,bottom),z+.12);
  fu.push(x/4.6,y/4.6,x/4.6,bottom/4.6);
  if(i<nx){const a=i*2;fi.push(a,a+1,a+2,a+2,a+1,a+3);}
 }
 const fascia=new THREE.BufferGeometry();fascia.setAttribute('position',new THREE.Float32BufferAttribute(fp,3));fascia.setAttribute('uv',new THREE.Float32BufferAttribute(fu,2));fascia.setIndex(fi);fascia.computeVertexNormals();const fasciaMesh=mesh(root,fascia,cap);fasciaMesh.name='Geschlossene Regolithkante';roofMeshes.push(fasciaMesh);
 aabb(-16.15,1.6,25,1.9,3.2,20);aabb(16.15,1.6,25,1.9,3.2,20);aabb(0,2.1,33.2,12.0,4.2,2.2);
 // Airlock, deliberately narrow and visibly separated from the living area.
 wz(-1.31,10,14,-1);wz(1.31,9.20,10,1);wz(-1.31,14,14.86);wz(1.31,10,10.68,1);wz(1.31,13.32,14,1);wz(SUIT_NICHE.wall,10.68,13.32,1);wx(10.68,1.31,SUIT_NICHE.wall,[],-1);wx(13.32,1.31,SUIT_NICHE.wall,[],1);
 for(let z=10.45;z<14;z+=.55){b(root,.05,.01,.39,mat.orange,-1.18,Y+.008,z);b(root,.05,.01,.39,mat.orange,1.18,Y+.008,z);}
 const ramp=group(root,0,Y/2,(LOCK.outer+LOCK.ramp)/2);const slope=b(ramp,2.62,.12,LOCK.outer-LOCK.ramp,mat.edge);slope.rotation.x=-Math.atan2(Y,LOCK.outer-LOCK.ramp);
 for(let i=0;i<12;i++)b(ramp,2.47,.020,.045,mat.gasket,0,-Y/2+Y*i/11+.065,-(LOCK.outer-LOCK.ramp)/2+i*(LOCK.outer-LOCK.ramp)/11);
 for(const side of [-1,1]){rod(root,V(side*1.36,.88,LOCK.ramp),V(side*1.36,1.12,LOCK.outer),.034,k.exterior.material(mat.steel));for(const zz of [7.2,8.6,10])rod(root,V(side*1.36,world.height(side*1.36,zz),zz),V(side*1.36,.90+(zz-7.2)*.08,zz),.032,k.exterior.material(mat.steel));}
 const outer=group(root,0,Y,LOCK.outer),round=buildRoundPressureDoor(outer,{steel:k.exterior.material(mat.steel),dark:k.exterior.material(mat.gasket),foam:k.exterior.material(mat.shell,'paint')});
 // The round hatch frame is 2.45 m high; seal the entire remaining lintel.
 b(outer,2.62,H-2.45+.03,.34,mat.shell,0,(H+2.45)/2,0);
 b(outer,2.62,.10,.38,mat.edge,0,H-.05,0);k.exterior.group(outer);k.exterior.group(ramp);
 // Round aperture reaches the same floor height; fixed side blocking and sill.
 const inner=group(root,0,Y,LOCK.inner);for(const side of [-1,1])b(inner,.22,H,.31,mat.edge,side*1.20,H/2,0);b(inner,2.62,.52,.34,mat.shell,0,2.76,0);
 const leaves=[-1,1].map(side=>{const g=group(inner,side*.605,0,0);b(g,1.21,2.45,.16,mat.steel,0,1.225,0);for(const s of [-1,1])b(g,1.06,2.18,.035,mat.shell,0,1.225,s*.09);return g;});
 const gateZ=[LOCK.outer,LOCK.inner];
 const lockDisplay=screen(root,.70,.35,-1.12,Y+1.92,11.85,'DRUCKAUSGLEICH',['101.33 kPa']);lockDisplay.root.rotation.y=PI/2;
 function request(i){
  if(air.doors[i].target===0&&i===0&&!worn){notice('Luftschleuse','Ziehe den Raumanzug an.');return;}
  if(air.doors[i].target===0&&i===1&&worn){notice('Luftschleuse','Lege den Raumanzug erst bei Kabinendruck in der Nische ab.');return;}
  const res=air.request(i);if(!res.ok)notice('Luftschleuse',res.reason);
 }
 for(let i=0;i<2;i++)for(const s of [-1,1]){
  // All four controls are screwed to the side wall. The outside return
  // wall is on the RIGHT, clear of the outward-swinging hatch on the left.
  const outside=i===0&&s===-1,x=outside?1.124:-1.124,z=gateZ[i]+s*.58,yaw=outside?-PI/2:PI/2;
  const g=buildDoorButton(engine,root,{x,y:Y+1.39,z,yaw,label:'Drucktür-Taster',door:air.doors[i],allowed:()=>!air.cycle&&(i===0?air.pressure<.001&&worn:air.pressure>.999&&!worn)&&air.doors[1-i].open<.001,action:()=>{engine.audio.play('click');request(i);}});buttons.push(g);engine.objects.get(g.root).allowAfterComplete=true;
 }
 const leverParent=group(root,0,0,12.77-18.83);const lever=buildPressureLever(engine,leverParent,{floor:Y,air,environment:f=>pressureAt(f).toFixed(2)+' kPa',action(){const a=air.togglePressure({inside:lockNow(),worn});if(!a.ok)notice('Druckausgleich',a.reason);}});
 engine.objects.get(lever.root).allowAfterComplete=true;
 const niche=buildSuitNiche(engine,root,Y,SUIT_NICHE);
 const suit=makeModel({name:'Raumanzug',file:'./assets/models/meteorites/astronaut_by_jungle_jim.glb',x:SUIT_NICHE.x,z:SUIT_NICHE.z,lifeSize:true,size:1.85,fit:'height',yaw:niche.yaw},{parent:root,position:niche.position,onClick(){if(lockNow()&&!worn){worn=true;suit.pivot.visible=false;notice('Raumanzug','Angezogen. Druckausgleich mit dem roten Hebel.');}}});
 objects.push(suit);engine.objects.get(suit.pivot).allowAfterComplete=true;
 // The suit niche is inside the lock; the empty niche is the removal control.
 engine.register(niche.root,{interactive:true,solid:false,allowAfterComplete:true,hoverHint:'Raumanzug-Nische',onClick(){if(worn&&lockNow()&&air.safeToRemove){worn=false;suit.pivot.visible=true;notice('Raumanzug','Im sicheren Kabinendruck abgelegt.');}else if(worn)notice('Luftschleuse','Erst beide Türen schliessen und belüften.');else if(suit.loaded&&lockNow()){worn=true;suit.pivot.visible=false;}}});
 for(const y of [Y+2.77]){b(root,2.18,.045,.12,mat.grow,0,y,12);light(root,0,y-.20,12,11,0xe3f5ff,4);}
 // Command centre: recessed workstations, displays, keyboards, chairs, cables.
 function console(x,z,w,title,rows,yaw=0){const g=group(root,x,Y,z,yaw);slab(g,w,.09,.82,mat.white,0,.85,0,.07);for(const sx of [-1,1]){b(g,.17,.77,.66,mat.dark,sx*(w/2-.19),.41,0);b(g,.075,.055,.72,mat.steel,sx*(w/2-.19),.055,0);}collider(g);const s=screen(g,w-.24,.57,0,1.25,-.32,title,rows);s.keyboard=keyboard(g,0,.914,.18);
  for(let i=0;i<4;i++){cyl(g,.025,.035,i===1?mat.orange:mat.teal,-w/2+.15+i*.10,.93,.19);rod(g,V(w/2-.13,.91,.15),V(w/2-.13,1.04,.15),.018);}
  tube(g,[V(-w/2+.15,1.12,-.36),V(-w/2+.13,.64,-.38),V(-w/2+.16,.14,-.31)],.018,mat.gasket);return {g,s};}
 const command=console(-4.1,16.65,2.3,'BASIS · TELEMETRIE',atmosphereRows(CABIN),PI/2);
 const pc=console(4.1,16.65,2.3,'ROVER · MISSION',['FELDDATEN  0 / 6','SOLAR      0 / 3'],-PI/2);
 chair(root,-2.9,Y,16.65,-PI/2);chair(root,2.9,Y,16.65,PI/2);
 const central=table(root,1.05,.85,3.95,Y,18.65);const hologram=group(central,0,.95,0);cyl(hologram,.45,.08,mat.dark);ring(hologram,.39,.019,mat.grow,0,.056,0,'y');
 const globe=mesh(hologram,new THREE.SphereGeometry(.40,48,32),new THREE.MeshStandardMaterial({map:new THREE.TextureLoader().load('./assets/mars.webp'),roughness:.88,fog:false}),0,.52,0);
 monitors.push(command.s,pc.s);
 // Crew living: pressure-safe galley, restrained bunks, storage and fold-out table.
 function cabinet(parent,w,x,z,yaw=0){const g=group(parent,x,Y,z,yaw);slab(g,w,.10,.75,mat.white,0,.92,0,.06);b(g,w-.08,.82,.67,mat.shell,0,.46,0);for(let i=0;i<Math.round(w/.49);i++){const xx=-w/2+.25+i*.49;if(xx>w/2-.15)break;slab(g,.44,.085,.57,mat.edge,xx,.10,0,.025);b(g,.43,.67,.035,mat.white,xx,.48,.35);rod(g,V(xx-.11,.69,.39),V(xx+.11,.69,.39),.019); }collider(g);return g;}
 const galley=cabinet(root,3.8,-9.8,24.4,PI);
 // Food rehydration manifold, closed warming chamber and water pouch dispenser.
 slab(galley,1.05,.05,.57,mat.steel,-1.24,1.00,0,.035);const sink=ring(galley,.22,.024,mat.gasket,-1.24,1.03,0,'y');cyl(galley,.20,.10,mat.steel,-1.24,.98,0);
 tube(galley,[V(-1.45,1.0,-.20),V(-1.45,1.34,-.20),V(-1.28,1.42,-.10),V(-1.24,1.33,.05)],.026,mat.steel);
 const oven=group(galley,.20,1.0,-.05);slab(oven,.75,.54,.54,mat.edge,0,.28,0,.055);b(oven,.55,.34,.025,mat.gasket,-.045,.28,.28);ring(oven,.055,.014,mat.steel,.30,.19,.29);screen(oven,.22,.10,.21,.40,.293,'68°C');
 for(let j=0;j<3;j++){const xx=.84+j*.26;slab(galley,.21,.27,.13,mat.white,xx,1.12,.02,.032);cyl(galley,.035,.06,mat.orange,xx,1.30,.02);}
 // Upper lockers and recessed food/water dispensers, secured for transit.
 const lockers=group(galley,0,1.94,-.21);slab(lockers,3.62,.52,.43,mat.edge,0,.25,0,.05);
 for(let j=0;j<6;j++){const xx=(j-2.5)*.59;slab(lockers,.565,.45,.035,mat.shell,xx,.25,.236,.024);b(lockers,.12,.045,.024,mat.dark,xx,.14,.262);bolt(lockers,xx+.22,.42,.268,'z',.016);}
 b(galley,3.45,.028,.075,mat.warm,0,1.92,.02);
 const food=screen(galley,.52,.25,-.02,1.62,-.27,'GALLEY',['H₂O · 65°C']);monitors.push(food);
 function bunk(x,z){const g=group(root,x,Y,z,PI/2);for(const yy of [.44,1.62]){slab(g,2.15,.11,.94,mat.edge,0,yy-.07,0,.075);slab(g,2.02,.15,.85,mat.fabric,0,yy+.06,0,.12);slab(g,.48,.15,.65,mat.white,-.71,yy+.17,0,.13);slab(g,1.06,.085,.83,mat.teal,.42,yy+.18,0,.09);rod(g,V(-.92,yy+.04,.47),V(.90,yy+.04,.47),.026,mat.steel);
 for(const xx of [-.24,.61]){slab(g,.065,.023,.88,mat.dark,xx,yy+.235,0,.012);b(g,.095,.028,.105,mat.edge,xx,yy+.248,.15);}
 b(g,.32,.045,.045,mat.warm,-.72,yy+.60,-.39);}for(const x of [-1.02,1.02])for(const z of [-.45,.45])rod(g,V(x,.03,z),V(x,2.38,z),.037);for(let j=0;j<6;j++)rod(g,V(.68,.18+j*.34,.54),V(1.0,.18+j*.34,.54),.023);collider(g);}
 bunk(-14.05,18.05);bunk(-14.05,22.6);
 const dining=table(root,1.65,.86,-10.6,Y,20.15);chair(root,-10.6,Y,21.1,PI);chair(root,-10.6,Y,19.2,0);
 for(let i=0;i<2;i++){cyl(dining,.080,.135,mat.steel,-.38+i*.68,1.00,.03);ring(dining,.064,.012,mat.orange,-.38+i*.68,1.072,.03,'y');}
 const storage=cabinet(root,2.5,-7.2,17.1,0);for(let i=0;i<4;i++)b(storage,.10,.035,.028,mat.orange,-.8+i*.54,.80,.39);
 plantSites.push({model:'indoor',position:V(-7.95,Y+.94,24.42),size:.67});
 // Biology lab: optical-quality closed culture vessels, hermetospheres,
 // microscopes, gas manifold, sensors and closed growth chambers.
 const lab=cabinet(root,6.9,10.2,24.35,PI);
 const labFront=table(root,3.3,1.05,10.4,Y,17.1,PI);const bioScreen=console(13.9,20.2,2.35,'BIOLAB',['CO₂ · O₂  SENSOR','WASSER · KREISLAUF'], -PI/2).s;monitors.push(bioScreen);
 function hermeto(parent,x,z,size,plant){
  const g=group(parent,x,1.0,z);const r=size/2;
  cyl(g,r*.83,.07,mat.edge,0,.025,0);cyl(g,r*.77,.13,mat.deepSoil,0,.10,0);cyl(g,r*.76,.025,mat.soil,0,.178,0);
  const sphere=mesh(g,new THREE.SphereGeometry(r,56,32,0,2*PI,0,PI*.83),mat.vessel,0,r*.90,0);
  cyl(g,r*.27,.08,mat.steel,0,1.91*r,0);ring(g,r*.28,.019,mat.gasket,0,1.88*r,0,'y');
  for(const sx of [-1,1]){rod(g,V(sx*r*.54,.11,0),V(sx*r*.54,r*.82,0),.012,mat.steel);mesh(g,new THREE.SphereGeometry(.022,12,8),mat.grow,sx*r*.54,r*.82,0);}
  tube(g,[V(r*.25,1.92*r,0),V(r*.60,1.94*r,0),V(r*.98,r*.70,-.15)],.014,mat.teal);
  g.updateWorldMatrix(true,true);plantSites.push({model:plant,position:g.localToWorld(V(0,.19,0)),size:r*.88});
 }
 hermeto(lab,-2.52,0,.69,'lupine');hermeto(lab,-1.62,0,.63,'rhyzome');hermeto(lab,-.75,0,.60,'lupine');
 function microscope(parent,x,z){const g=group(parent,x,.995,z);slab(g,.37,.075,.42,mat.dark,0,.04,0,.045);rod(g,V(0,.08,-.13),V(0,.52,-.13),.045);slab(g,.28,.034,.23,mat.steel,0,.22,.035,.02);b(g,.13,.012,.09,mat.glass,0,.245,.045);
  rod(g,V(0,.51,-.13),V(0,.53,.06),.052);cyl(g,.06,.11,mat.dark,0,.43,.06);for(let i=0;i<3;i++)cyl(g,.024,.10,mat.steel,.055*Math.cos(i*2*PI/3),.355,.06+.055*Math.sin(i*2*PI/3));const eye=cyl(g,.046,.16,mat.gasket,0,.60,.03);eye.rotation.x=.39;
  cyl(g,.05,.045,mat.gasket,.09,.29,-.13,'x');cyl(g,.031,.05,mat.steel,-.08,.29,-.13,'x');
 }
 microscope(lab,.26,0);microscope(lab,1.03,0);
 // Mounted instrumentation rack with individual sensor leads and gas manifold.
 const instruments=group(root,10.2,Y,24.77,PI);
 for(let j=0;j<4;j++){
  const xx=(j-1.5)*1.47;
  slab(instruments,1.35,.49,.19,mat.dark,xx,2.21,.13,.045);
  const labels=[['ATMOSPHÄRE','CO₂  720 ppm','O₂   20.8 %'],['NÄHRLÖSUNG','pH   6.1','EC   1.6'],['KULTUR','TEMP  21 °C','RH   61 %'],['SPEKTRUM','405–700 nm','OPTIK BEREIT']][j];
  const sc=screen(instruments,1.02,.29,xx-.09,2.24,.248,labels[0],labels.slice(1));monitors.push(sc);
  for(let a=0;a<3;a++)cyl(instruments,.023,.025,a===0?mat.teal:mat.edge,xx+.53,2.06+a*.12,.254,'z');
  tube(instruments,[V(xx+.40,1.96,.23),V(xx+.42,1.72,.29),V(xx+.50,1.44,.31),V(xx+.48,1.10,.52)],.017,mat.dark);
 }
 rod(instruments,V(-2.95,2.62,.19),V(2.95,2.62,.19),.040,mat.steel);
 for(let j=0;j<4;j++)tube(instruments,[V((j-1.5)*1.47,2.62,.19),V((j-1.5)*1.47,2.49,.24),V((j-1.5)*1.47,2.46,.24)],.02,mat.teal);
 for(let i=0;i<5;i++){const x=1.64+i*.25;cyl(lab,.086,.32,mat.vessel,x,1.10,.02);cyl(lab,.087,.035,mat.teal,x,1.275,.02);cyl(lab,.073,.085,mat.deepSoil,x,1.00,.02);}
 // Sealed growth chamber: clear glass, light rails, humidity lines and trays.
 const grow=group(labFront,-.48,.93,0);slab(grow,1.42,.055,.74,mat.edge,0,.025,0,.05);for(const x of [-.69,.69])for(const z of [-.34,.34])rod(grow,V(x,0,z),V(x,.80,z),.024,mat.steel);
 for(const x of [-.695,.695])mesh(grow,new THREE.BoxGeometry(.026,.75,.66),mat.glass,x,.40,0);
 mesh(grow,new THREE.BoxGeometry(1.35,.75,.020),mat.glass,0,.40,.34);mesh(grow,new THREE.BoxGeometry(1.35,.75,.020),mat.glass,0,.40,-.34);
 slab(grow,1.42,.052,.74,mat.edge,0,.81,0,.05);for(const z of [-.20,0,.20])b(grow,1.28,.025,.045,z===0?mat.plantBlue:mat.plantPink,0,.753,z);
 slab(grow,1.20,.09,.57,mat.edge,0,.095,0,.03);light(grow,0,.69,0,8,0xff63cb,2.0);light(grow,0,.65,-.18,2.3,0xb291ff,1.8);
 grow.updateWorldMatrix(true,true);
 plantSites.push({model:'potted',position:grow.localToWorld(V(-.35,.15,0)),size:.43,fit:'height'});
 plantSites.push({model:'potato',position:grow.localToWorld(V(.31,.15,0)),size:.39,fit:'height'});
 // Separate two-tier controlled-environment plant rack along the bio-lab
 // sidewall. Pink/red and blue LED rails illuminate the REAL plant meshes.
 // Cultures remain in their own pots; no pink overlay on the camera.
 const rack=group(root,14.12,Y,22.72,-PI/2);
 slab(rack,2.34,.10,.79,mat.dark,0,.12,0,.05);
 for(const sx of [-1.12,1.12])for(const zz of [-.34,.34])rod(rack,V(sx,.14,zz),V(sx,2.57,zz),.035,mat.steel);
 for(const yy of [.83,1.73]){
  slab(rack,2.30,.065,.77,mat.edge,0,yy,0,.04);
  slab(rack,2.12,.045,.64,mat.dark,0,yy+.045,0,.028);
  slab(rack,2.30,.065,.77,mat.edge,0,yy+.77,0,.04);
  for(const zz of [-.22,0,.22]){b(rack,2.10,.034,.064,mat.dark,0,yy+.722,zz);
   for(let j=0;j<12;j++)b(rack,.153,.012,.035,(j+Math.round(zz*5))%3===0?mat.plantBlue:mat.plantPink,-.97+.176*j,yy+.700,zz);}
  for(const xx of [-.64,.64])light(rack,xx,yy+.64,0,8.5,0xff54bf,2.4);
  light(rack,0,yy+.62,0,3,0xa588ff,1.9);
  rack.updateWorldMatrix(true,true);
  for(let j=0;j<3;j++)plantSites.push({model:'pottedset',position:rack.localToWorld(V((j-1)*.70,yy+.07,0)),size:.43+(j%2)*.08,fit:'height',yaw:j*.42+PI/2});
 }
 // Two real wavelengths are visually mixed; the simulation is not a
 // quantitative measurement of photosynthetic efficiency.
 b(rack,2.32,.060,.75,mat.shell,0,2.55,0);b(rack,2.16,1.7,.046,mat.dark,0,1.70,-.39);
 tube(rack,[V(-1.07,2.49,-.29),V(-1.15,2.30,-.32),V(-1.15,.20,-.32)],.025,mat.gasket);
 aabb(14.12,Y+1.35,22.72,.86,2.67,2.40);
 // Pink strip just above the hermetic culture vessels, independently lit.
 const lamps=group(lab,-1.75,1.87,0);
 slab(lamps,2.45,.085,.38,mat.dark,0,0,0,.035);
 for(const zz of [-.11,.11])b(lamps,2.30,.018,.055,zz<0?mat.plantBlue:mat.plantPink,0,-.050,zz);
 light(lamps,-.65,-.12,0,5,0xff61c8,2.0);light(lamps,.65,-.12,0,5,0xff61c8,2.0);

 const assay=screen(labFront,.66,.37,1.00,1.21,-.24,'KULTUR',['TEMP  21°C','RH    61 %']);monitors.push(assay);
 const sampleTray=group(labFront,.91,.94,.19);slab(sampleTray,1.02,.07,.49,mat.edge,0,.035,0,.04);slab(sampleTray,.93,.025,.40,mat.dark,0,.083,0,.018);
 // Closed clear cover, with a distinct rim and gas-tight seals.
 mesh(sampleTray,new THREE.BoxGeometry(.97,.34,.024),mat.glass,0,.245,.22);mesh(sampleTray,new THREE.BoxGeometry(.97,.34,.024),mat.glass,0,.245,-.22);for(const x of [-.48,.48])mesh(sampleTray,new THREE.BoxGeometry(.024,.34,.44),mat.glass,x,.245,0);
 mesh(sampleTray,new THREE.BoxGeometry(.97,.024,.44),mat.glass,0,.426,0);
 // Workshop: original ray-rendered tool texture mounted on the rear wall.
 const toolMap=new THREE.TextureLoader().load('./assets/surface/mars-workshop-tools.webp');toolMap.colorSpace=THREE.SRGBColorSpace;toolMap.anisotropy=Math.min(8,engine.renderer.capabilities.getMaxAnisotropy());
 const toolboard=group(root,MARS_WORKBENCH.x,Y+1.65,MARS_WORKBENCH.boardZ,PI);
 slab(toolboard,3.15,1.75,.08,mat.edge,0,0,0,.025);
 mesh(toolboard,new THREE.PlaneGeometry(3.05,1.69),new THREE.MeshStandardMaterial({map:toolMap,roughness:.65,metalness:.08,fog:false}),0,0,.052);
 for(const x of [-1.46,1.46])for(const y of [-.78,.78])bolt(toolboard,x,y,.061,'z',.025);
 const spareRack=group(root,2.95,Y,31.55,PI);const rw=3.75,rd=.65;
 for(const x of [-rw/2,rw/2])for(const z of [-rd/2,rd/2])b(spareRack,.07,2.50,.07,mat.steel,x,1.25,z);
 for(const y of [.25,.82,1.39,1.96]){
  slab(spareRack,rw,.065,rd,mat.edge,0,y,0,.018);
  for(let i=0;i<4;i++){const x=-1.35+i*.88;
   if(y===.25){cyl(spareRack,.24,.26,mat.gasket,x,y+.28,0,'z');cyl(spareRack,.14,.29,mat.steel,x,y+.28,0,'z');for(let j=0;j<8;j++){const a=j*PI/4;bolt(spareRack,x+Math.cos(a)*.10,y+.28+Math.sin(a)*.10,.16,'z',.017);}}
   else if(y===.82){slab(spareRack,.65,.35,.47,mat.dark,x,y+.22,0,.045);b(spareRack,.52,.06,.04,mat.orange,x,y+.21,.26);}
   else if(y===1.39){slab(spareRack,.57,.27,.41,mat.steel,x,y+.17,0,.035);for(const dx of [-.14,.14])cyl(spareRack,.045,.075,mat.teal,x+dx,y+.335,.09);}
   else {slab(spareRack,.68,.21,.45,mat.shell,x,y+.14,0,.045);b(spareRack,.18,.055,.025,mat.gasket,x,y+.17,.24);}
  }
 }
 collider(spareRack);
 const workLight=light(root,MARS_WORKBENCH.x,Y+2.55,30.9,22,0xe4f4ff,5);b(root,2.4,.08,.12,mat.grow,MARS_WORKBENCH.x,Y+2.57,31.58);
 // Gas supply and filters on the back wall of the equipment bay.
 const services=group(root,-5.58,Y,28.5,PI/2);
 for(let i=0;i<3;i++){const xx=(i-1)*.48;cyl(services,.19,1.48,mat.steel,xx,.79,.17);mesh(services,new THREE.SphereGeometry(.19,24,12),mat.steel,xx,1.53,.17).scale.y=.46;cyl(services,.072,.15,mat.edge,xx,1.69,.17);ring(services,.19,.028,mat.dark,xx,.32,.17,'y');ring(services,.19,.028,mat.dark,xx,1.31,.17,'y');tube(services,[V(xx,1.77,.17),V(xx,1.96,.17),V(xx,2.00,.03)],.027,mat.teal);}
 rod(services,V(-.72,2.00,.03),V(.72,2.00,.03),.037,mat.steel);aabb(-5.4,Y+.90,28.5,.60,1.8,1.35);
 const storage2=cabinet(root,1.8,5.5,28.6,-PI/2);chair(root,3.8,Y,29.55,PI);
 function task(){
  if(!lockNow())return '';
  if(air.cycle)return 'Warte auf den Druckausgleich.';
  if(lockIntent==='in'){
   if(air.pressure<.999)return 'Schliesse die Aussentür und belüfte die Schleuse mit dem roten Hebel.';
   if(worn)return 'Klicke die leere Raumanzug-Nische an, um den Anzug abzulegen.';
   return 'Öffne das Innentor mit dem Taster.';
  }
  if(!worn)return 'Klicke auf den Raumanzug in der Schleuse.';
  return air.pressure>.01?'Schliesse beide Türen und betätige den roten Druckhebel.':'Öffne die runde Aussentür mit dem Taster.';
 }
 function update(dt){
  const p=pos(),zone=inLock(p.x,p.z)?'lock':indoors(p.x,p.z)?'inside':'outside';if(zone==='lock'&&lastZone!=='lock')lockIntent=lastZone==='outside'?'in':'out';lastZone=zone;
  air.update(dt,i=>Math.abs(p.x)<1.37&&Math.abs(p.z-gateZ[i])<.53,p,gateZ);
  round.update(air.doors[0].open);for(let i=0;i<2;i++)leaves[i].position.x=(i===0?-1:1)*(.605+1.18*air.doors[1].open);
  buttons.forEach(o=>o.update(dt));lever.update(dt);lockDisplay.set('DRUCKAUSGLEICH',[pressureAt(air.pressure).toFixed(2)+' kPa',air.cycle?'AUSGLEICH LÄUFT':air.pressure<.001?'MARSDRUCK':'KABINENDRUCK']);
  const active=engine.state==='playing'||engine.state==='escaping';
  pressure.update(active&&(lockNow()||inCabin())?air.doors[1].open-oldInner:0);oldInner=air.doors[1].open;
  vent.update(active&&lockNow()&&!!air.cycle,air.pressure,air.cycle?.to===0);visor.show(worn&&active);globe.rotation.y+=dt*.10;
 }
 return {root,roofMeshes,air,pc:pc.s,command:command.s,plantSites,sampleTray,task,update,get worn(){return worn;},inCabin,lockNow,
  floorAt:(x,z)=>floorAt(world.height,x,z),ceilingAt:(x,z)=>indoors(x,z)?Y+H-.06:Infinity,
  blocked(x,z,feet){if(Math.abs(x)<1.45){for(let i=0;i<2;i++){if(Math.abs(z-gateZ[i])<.34&&(air.doors[i].open<.92||(i===0&&!worn)||(i===1&&worn)||i===0&&Math.abs(x)>.73))return true;}}return false;},
  dispose(){visor.dispose();pressure.dispose();vent.dispose();}
 };
}
