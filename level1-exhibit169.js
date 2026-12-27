// Level 1 exhibition geometry and Swiss civil time. No other room is modified.
import {THREE,box,EYE} from './engine.js?v=5.25';
import {V,mat} from './astro-room.js?v=1.68';
import {tableFrame,roundedSlab} from './lab-furniture.js?v=1.27';
import {MIN_DATE,MAX_DATE} from './ephemeris.js';
export const EARTH_RADIUS=1.45,EARTH_CENTER_Y=1.80;
export const MOON_DISPLAY=Object.freeze({x:-7.55,y:1.30,z:-7.76});
export const SUN_DISPLAY=Object.freeze({radius:EARTH_RADIUS,x:6.25,y:EARTH_CENTER_Y,z:-6.25});
export const STEP=Object.freeze({inner:1.76,outer:3.12,height:.30});
export const BERN=Object.freeze({latitude:46.9480,longitude:7.4474});
export const NIGHT_IMAGE='./assets/level1/BlackMarble_2016_01deg.webp';
let nightImage=null,nightLoading=null;
export function preloadNightImage(){
 if(nightImage)return Promise.resolve(nightImage);
 if(nightLoading)return nightLoading;
 nightLoading=new Promise((resolve,reject)=>new THREE.ImageLoader().load(NIGHT_IMAGE,image=>{
  if(!image?.width||!image?.height){reject(new Error('Nachtbild der Erde ist ungültig.'));return;}
  nightImage=image;resolve(image);
 },undefined,()=>reject(new Error('Nachtbild der Erde fehlt: '+NIGHT_IMAGE))));
 nightLoading=nightLoading.finally(()=>{nightLoading=null;});return nightLoading;
}
export function nightTexture(){
 if(!nightImage)throw new Error('Das Nachtbild muss vor Level 1 geladen werden.');
 const t=new THREE.Texture(nightImage);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.needsUpdate=true;return t;
}
// Solar altitude in degrees, not an arbitrary blur in screen pixels.
// Day/night transition over visible atmospheric twilight around the horizon.
export const TERMINATOR_LOW=-Math.sin(6*Math.PI/180),TERMINATOR_HIGH=Math.sin(3*Math.PI/180);
export function softenTerminator(m){
 m.fragmentShader=m.fragmentShader.replace('float l=smoothstep(-.004,.008,d);',`float l=smoothstep(${TERMINATOR_LOW},${TERMINATOR_HIGH},d);`)
  .replace('(.32+.68*sqrt(max(d,0.)))','(.14+.86*sqrt(max(d,0.)))');
 return m;
}
export const CLOCK_CITIES=Object.freeze([
 {name:'Bern',latitude:46.948,longitude:7.4474,zone:'Europe/Zurich',color:0xd62232},
 {name:'Sydney',latitude:-33.8688,longitude:151.2093,zone:'Australia/Sydney',color:0x20a34b},
 {name:'Rio de Janeiro',latitude:-22.9068,longitude:-43.1729,zone:'America/Sao_Paulo',color:0x2364d9},
 {name:'San Francisco',latitude:37.7749,longitude:-122.4194,zone:'America/Los_Angeles',color:0xf3c42b}
]);
const formatters=new Map();
export function cityParts(date,zone='Europe/Zurich'){
 if(!formatters.has(zone))formatters.set(zone,new Intl.DateTimeFormat('de-CH',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23',timeZoneName:'short'}));
 const p={};for(const a of formatters.get(zone).formatToParts(date)){if(a.type!=='literal')p[a.type]=a.value;}
 return {year:+p.year,month:+p.month,day:+p.day,hour:+p.hour,minute:+p.minute,second:+p.second+date.getUTCMilliseconds()/1000,zone:p.timeZoneName};
}
export const MONTHS=Object.freeze(['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember']);
export function swissParts(date){return cityParts(date);}
export function swissDateText(p){return `${p.day}. ${MONTHS[p.month-1]} ${p.year}`;}
const two=n=>String(n).padStart(2,'0');
export function swissTimeText(p){return `${two(p.hour)}:${two(p.minute)}`;}
export function swissZone(p){return p.zone==='MESZ'||p.zone==='CEST'||p.zone==='GMT+2'?'MESZ':p.zone==='MEZ'||p.zone==='CET'||p.zone==='GMT+1'?'MEZ':p.zone;}
export function daysInMonth(y,m){return new Date(Date.UTC(y,m,0)).getUTCDate();}
// Convert civil time to an instant via actual IANA offsets, including DST.
// At autumn repetition prefer previous offset, otherwise the earlier instant.
export function swissInstant(p,preferred=null){
 if(!Number.isInteger(p.year)||!Number.isInteger(p.month)||p.month<1||p.month>12||p.day<1||p.day>daysInMonth(p.year,p.month)||p.hour<0||p.hour>23||p.minute<0||p.minute>59)return null;
 const wall=Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute),offsets=new Set();
 const offsetAt=t=>{const d=new Date(t),q=swissParts(d);return Date.UTC(q.year,q.month-1,q.day,q.hour,q.minute,Math.floor(q.second))-Math.floor(t/1000)*1000;};
 for(const delta of [-36,-12,0,12,36])offsets.add(offsetAt(wall+delta*3600000));
 const hits=[...offsets].map(o=>({o,d:new Date(wall-o)})).filter(({d})=>{const q=swissParts(d);return ['year','month','day','hour','minute'].every(k=>q[k]===p[k]);}).sort((a,b)=>+a.d-+b.d);
 const hit=preferred?hits.find(h=>h.o===offsetAt(+preferred))||hits[0]:hits[0];
 return hit&&+hit.d>=MIN_DATE&&+hit.d<MAX_DATE?hit.d:null;
}
export function clockAngles(p){
 const s=p.second,m=p.minute+s/60,h=p.hour%12+m/60;
 return [-h*Math.PI/6,-m*Math.PI/30,-s*Math.PI/30];
}
export function citySurfaceNormal(city){const lat=city.latitude*Math.PI/180,lon=city.longitude*Math.PI/180;return V(Math.cos(lat)*Math.cos(lon),Math.sin(lat),-Math.cos(lat)*Math.sin(lon));}
export function bernSurfaceNormal(){return citySurfaceNormal(BERN);}
function canvasTexture(w,h,paint){const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
function disk(radius,depth,material,z=0){const m=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,depth,96),material);m.rotation.x=Math.PI/2;m.position.z=z;return m;}
function torus(r,thickness,material,z=0){const m=new THREE.Mesh(new THREE.TorusGeometry(r,thickness,12,96),material);m.position.z=z;return m;}
function handGeometry(length,width,tail,tip){const s=new THREE.Shape();s.moveTo(-width*.52,-tail);s.lineTo(width*.52,-tail);s.lineTo(width*.50,length*.78);s.lineTo(tip*.5,length);s.lineTo(-tip*.5,length);s.lineTo(-width*.50,length*.78);s.closePath();return new THREE.ExtrudeGeometry(s,{depth:.016,bevelEnabled:true,bevelThickness:.004,bevelSize:.004,bevelSegments:1,steps:1,curveSegments:1});}
// Four real wall clocks. The printed circular dial is shared; each hand is
// a separate 3D mesh with a smooth rotation synchronized to the simulation.
export function installSwissClocks(root){
 const R=.86;
 const tex=canvasTexture(1024,1024,(c,w,h)=>{
  const bg=c.createRadialGradient(445,380,25,512,512,535);bg.addColorStop(0,'#fffefa');bg.addColorStop(.83,'#f6f6f3');bg.addColorStop(1,'#d9dde0');c.fillStyle=bg;c.fillRect(0,0,w,h);
  c.save();c.translate(512,512);for(let i=0;i<60;i++){const a=i*Math.PI/30,major=i%5===0,outer=472,inner=major?428:451;c.strokeStyle='#171c22';c.lineWidth=major?9.5:4.5;c.beginPath();c.moveTo(Math.sin(a)*inner,-Math.cos(a)*inner);c.lineTo(Math.sin(a)*outer,-Math.cos(a)*outer);c.stroke();}
  c.fillStyle='#171a21';c.font='600 116px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';
  for(let n=1;n<=12;n++){const a=n*Math.PI/6;c.fillText(String(n),Math.sin(a)*351,-Math.cos(a)*351+7);}
  c.restore();
 });
 const dial=new THREE.MeshBasicMaterial({map:tex,toneMapped:false}),bezel=mat(0x141a20,{metalness:.72,roughness:.24}),caseM=mat(0x272e34,{metalness:.32,roughness:.44}),silver=mat(0x69747a,{metalness:.8,roughness:.26}),black=new THREE.MeshBasicMaterial({color:0x111319,toneMapped:false}),red=new THREE.MeshBasicMaterial({color:0xba1825,toneMapped:false}),brass=mat(0xbd9a52,{metalness:.8,roughness:.22});
 const hourG=handGeometry(.43,.077,.09,.034),minG=handGeometry(.65,.047,.12,.021),secG=handGeometry(.72,.014,.17,.009);
 const clocks=[];
 // +Z is the wall clock's front. Keep north clock clear of the door/status
 // board and south clock well above the existing projector and screen.
 const poses=[[0,4.88,8.32,Math.PI],[4.40,4.88,-8.32,0],[8.32,4.88,.65,-Math.PI/2],[-8.32,4.88,.65,Math.PI/2]];
 for(let i=0;i<poses.length;i++){
  const [x,y,z,yaw]=poses[i],g=new THREE.Group();const city=CLOCK_CITIES[i];g.name='Analoguhr · '+city.name;g.position.set(x,y,z);g.rotation.y=yaw;
  g.add(disk(R,.115,caseM,.025),torus(R-.029,.032,bezel,.089),torus(R-.063,.011,silver,.086));
  const face=new THREE.Mesh(new THREE.CircleGeometry(R-.058,96),dial);face.position.z=.083;g.add(face);
  const hands=[new THREE.Mesh(hourG,black),new THREE.Mesh(minG,black),new THREE.Mesh(secG,red)];hands.forEach((o,j)=>{o.position.z=.105+j*.023;g.add(o);});
  const counter=box(.035,.12,.014,red,0,-.115,.015);hands[2].add(counter);
  g.add(disk(.035,.026,brass,.181));
  const label=canvasTexture(900,180,(c,w,h)=>{c.fillStyle='#ffffff';c.fillRect(0,0,w,h);c.strokeStyle='#'+city.color.toString(16).padStart(6,'0');c.lineWidth=24;c.strokeRect(12,12,w-24,h-24);c.fillStyle='#19232c';c.font='600 87px Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(city.name,w/2,h/2,w-60);});
  const tag=new THREE.Mesh(new THREE.PlaneGeometry(1.7,.34),new THREE.MeshBasicMaterial({map:label,toneMapped:false}));tag.name='Uhrentafel · '+city.name;tag.position.set(0,-1.08,.04);g.add(tag);root.add(g);clocks.push({root:g,hands,city});
 }
 return {clocks,update(date){for(const {hands,city} of clocks){const a=clockAngles(cityParts(date,city.zone));hands.forEach((o,i)=>o.rotation.z=a[i]);}}};
}
export function buildObservationWalls(root){
 const height=6.18,wall=mat(0x505e68,{roughness:.91,emissive:0x28333c,emissiveIntensity:.32}),trim=mat(0x242d34,{metalness:.34,roughness:.54}),edge=mat(0x667983,{metalness:.35,roughness:.6}),light=mat(0xc4d5dc,{emissive:0xb9d5e0,emissiveIntensity:.35,roughness:.65});
 const g=new THREE.Group();g.name='Planetarium · vier Wandflächen';root.add(g);
 const pairs=[{x:0,z:8.5,yaw:Math.PI},{x:0,z:-8.5,yaw:0},{x:8.5,z:0,yaw:-Math.PI/2},{x:-8.5,z:0,yaw:Math.PI/2}];
 pairs.forEach(({x,z,yaw},i)=>{
  const p=new THREE.Group();p.position.set(x,0,z);p.rotation.y=yaw;g.add(p);
  if(i===1){const opening=2.95,wing=(17-opening)/2;for(const side of [-1,1])p.add(box(wing,height,.16,wall,side*(opening/2+wing/2),height/2,0));p.add(box(opening,height-3.91,.16,wall,0,(3.91+height)/2,0));}
  else p.add(box(17,height,.16,wall,0,height/2,0));
  p.add(box(17,.16,.13,trim,0,height-.08,.10),box(17,.045,.10,edge,0,height-.27,.13));
  // Small architectural seam lines are aligned with the large panel modules.
  for(let a=-6.4;a<=6.4;a+=3.2){if(i===1&&Math.abs(a)<1.5)continue;p.add(box(.025,height-.55,.023,trim,a,(height-.55)/2,.09));}
  for(const a of [-5.7,5.7])p.add(box(2.0,.065,.085,light,a,5.80,.15));
 });
 return g;
}
export function platformHeight(x,z){const r=Math.hypot(x,z);return z>=0&&r>=STEP.inner&&r<=STEP.outer?STEP.height:0;}
export function platformBlocked(x,z){return Math.hypot(x,z)<EARTH_RADIUS+.225;}
export function buildObservationPlatform(root,engine){
 const g=new THREE.Group();g.name='Halbrunder Beobachtungstritt';root.add(g);
 const s=new THREE.Shape();s.moveTo(STEP.outer,0);const N=120;
 for(let i=1;i<=N;i++){let a=Math.PI*i/N;s.lineTo(Math.cos(a)*STEP.outer,-Math.sin(a)*STEP.outer);}
 for(let i=N;i>=0;i--){let a=Math.PI*i/N;s.lineTo(Math.cos(a)*STEP.inner,-Math.sin(a)*STEP.inner);}s.closePath();
 const tex=canvasTexture(256,256,(c,w,h)=>{c.fillStyle='#58636a';c.fillRect(0,0,w,h);let n=169;for(let i=0;i<12500;i++){n=(Math.imul(n,1664525)+1013904223)>>>0;const x=n%w;n=(Math.imul(n,1664525)+1013904223)>>>0;const y=n%h;c.fillStyle=i%4===0?'rgba(210,220,224,.17)':'rgba(15,23,31,.17)';c.fillRect(x,y,1+(i%2),1);}});tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(2,2);
 const top=mat(0xffffff,{map:tex,roughness:.89,metalness:.06}),side=mat(0x46535c,{metalness:.55,roughness:.55}),steel=mat(0x89999f,{metalness:.68,roughness:.38});
 const geo=new THREE.ExtrudeGeometry(s,{depth:STEP.height,bevelEnabled:false,steps:1,curveSegments:1});geo.rotateX(-Math.PI/2);
 const mesh=new THREE.Mesh(geo,[top,side]);mesh.castShadow=mesh.receiveShadow=true;g.add(mesh);
 for(const r of [STEP.outer-.025,STEP.inner+.025]){const rail=new THREE.Mesh(new THREE.TorusGeometry(r,.020,8,120,Math.PI),steel);rail.rotation.x=Math.PI/2;rail.position.y=STEP.height-.007;g.add(rail);}
 for(const sign of [-1,1])g.add(box(STEP.outer-STEP.inner,.026,.047,steel,sign*(STEP.outer+STEP.inner)/2,STEP.height-.006,.02));
 // No furniture bounding box: the precise half-ring is walkable; the open
 // northern half stays on the original floor. Engine already handles ground
 // height and jump landing using this level-local callback.
 engine.groundHeight=platformHeight;engine.walkBlocker=platformBlocked;
 return g;
}
export function buildCityPin(earth,city){
 const normal=citySurfaceNormal(city),pin=new THREE.Group();pin.name='Stecknadel · '+city.name;pin.position.copy(normal).multiplyScalar(EARTH_RADIUS*1.009);pin.quaternion.setFromUnitVectors(V(0,1,0),normal);earth.add(pin);
 const steel=mat(0xc2cbd0,{metalness:.75,roughness:.25}),color=mat(city.color,{metalness:.15,roughness:.25,emissive:city.color,emissiveIntensity:.12});
 const foot=new THREE.Mesh(new THREE.ConeGeometry(.011,.065,20),steel);foot.rotation.z=Math.PI;foot.position.y=.0325;
 const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.009,.011,.15,20),steel);shaft.position.y=.14;
 const ball=new THREE.Mesh(new THREE.SphereGeometry(.039,28,20),color);ball.position.y=.23;
 pin.add(foot,shaft,ball);return {pin,ball,update(t){ball.scale.setScalar(1+.025*Math.sin(t*2.6));}};
}
export function buildBernPin(earth){return buildCityPin(earth,CLOCK_CITIES[0]);}
export function buildCityPins(earth){return CLOCK_CITIES.map(city=>buildCityPin(earth,city));}
export function buildMoonExhibit(root,moon,diameter){
 const g=new THREE.Group();g.name='Mond · massstäblicher Globus';root.add(g);
 const floor=mat(0x2e3b45,{metalness:.50,roughness:.52}),steel=mat(0x84949b,{metalness:.62,roughness:.32});
 const radius=diameter/2;
 const base=new THREE.Mesh(new THREE.CylinderGeometry(.24,.29,.045,64),floor);base.position.y=.8225;
 const stem=new THREE.Mesh(new THREE.CylinderGeometry(.036,.05,.085,40),steel);stem.position.y=.8875;
 g.add(base,stem);moon.position.set(0,.93+radius,0);g.add(moon);return g;
}
function dateMenu(engine,state,refresh){
 if(engine.dialogOpen||engine.state!=='playing')return;engine.dialogOpen=true;engine.releaseMouse();engine.syncHUD();
 const d=document.createElement('dialog');d.style.cssText='width:min(560px,92vw);box-sizing:border-box;padding:26px;background:#14222c;color:#f2f7f9;border:1px solid #607681;border-radius:14px;box-shadow:0 24px 70px #0009;font:15px system-ui;color-scheme:dark';
 const form=document.createElement('form'),heading=document.createElement('h2');heading.textContent='Datum und Uhrzeit';heading.style.cssText='margin:0 0 6px;font-size:23px';const subtitle=document.createElement('p');subtitle.textContent='Schweizer Ortszeit (MEZ / MESZ)';subtitle.style.cssText='color:#b5c4cf;margin:0 0 22px';
 const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:1fr 1.75fr 1.15fr;gap:13px';
 const p=swissParts(state.date),fields={};
 const add=(key,title,values,v)=>{const label=document.createElement('label');label.style.cssText='display:grid;gap:6px;color:#ccdae2;font-weight:600;min-width:0';label.textContent=title;const select=document.createElement('select');select.name=key;select.style.cssText='width:100%;min-height:44px;box-sizing:border-box;border:1px solid #647b89;background:#243945;color:#f5f8fa;border-radius:7px;padding:7px 9px;font:16px system-ui';for(const [value,text] of values){const o=document.createElement('option');o.value=value;o.textContent=text;select.append(o);}select.value=String(v);label.append(select);grid.append(label);fields[key]=select;return select;};
 const range=(min,max,fmt=n=>String(n))=>Array.from({length:max-min+1},(_,i)=>[min+i,fmt(min+i)]);
 add('day','Tag',range(1,daysInMonth(p.year,p.month)),p.day);
 add('month','Monat',MONTHS.map((n,i)=>[i+1,n]),p.month);add('year','Jahr',range(1900,2049),Math.min(2049,p.year));
 add('hour','Stunde',range(0,23,two),p.hour);add('minute','Minute',range(0,59,two),p.minute);
 function updateDays(){const old=+fields.day.value,max=daysInMonth(+fields.year.value,+fields.month.value);fields.day.replaceChildren();for(const [v,t] of range(1,max)){const o=document.createElement('option');o.value=v;o.textContent=t;fields.day.append(o);}fields.day.value=String(Math.min(old,max));}
 fields.month.onchange=fields.year.onchange=updateDays;
 const error=document.createElement('p');error.setAttribute('role','alert');error.style.cssText='color:#ffc2b7;min-height:20px;margin:14px 0 0';
 const row=document.createElement('div');row.style.cssText='display:flex;gap:10px;justify-content:flex-end;margin-top:10px;flex-wrap:wrap';
 const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Abbrechen';cancel.style.cssText='background:transparent;border:1px solid #6b8291;color:#e2edf3;border-radius:7px;padding:10px 14px;font:600 15px system-ui';
 const ok=document.createElement('button');ok.textContent='Übernehmen';ok.style.cssText='background:#9ed5e3;border:0;border-radius:7px;color:#12242c;padding:10px 16px;font:700 15px system-ui';row.append(cancel,ok);form.append(heading,subtitle,grid,error,row);d.append(form);document.body.append(d);
 const close=(resume=true)=>{if(engine.researchClose!==close)return;engine.researchClose=null;d.remove();engine.dialogOpen=false;engine.syncHUD();if(resume&&engine.state==='playing')engine.captureMouse();};engine.researchClose=close;
 form.onsubmit=e=>{e.preventDefault();const choice=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,+v.value])),instant=swissInstant(choice,state.date);if(!instant){error.textContent='Diese Uhrzeit liegt ausserhalb des Bereichs oder fällt in die Sommerzeit-Umstellung. Bitte wähle eine andere Uhrzeit.';return;}state.date=instant;state.live=false;state.running=false;refresh();close();};
 cancel.onclick=()=>close();d.addEventListener('cancel',e=>{e.preventDefault();close();});d.showModal();fields.day.focus();
}
export const TIME_FACTORS=Object.freeze([1,2,4,10,60,3600]);
export function buildTimeConsole(engine,state,refresh,changeDate){
 const width=3.55,g=new THREE.Group();g.name='Zeitkonsole · Schweizer Ortszeit';g.position.set(7.85,0,-1.25);g.rotation.y=-Math.PI/2;engine.add(g,{solid:false});
 const casing=mat(0x394951,{metalness:.43,roughness:.42}),trim=mat(0xa7b8bf,{metalness:.54,roughness:.36});
 g.add(tableFrame(width,.62,.80,{topColor:0x647b85}));const back=roundedSlab(width,.08,1.48,casing,.066);back.rotation.x=Math.PI/2;back.position.set(0,1.56,-.055);g.add(back);
 const slab=(w,h,x,y,m,z=.012)=>{const o=roundedSlab(w,.045,h,m,.032);o.rotation.x=Math.PI/2;o.position.set(x,y,z);g.add(o);return o;};
 slab(3.34,.79,0,1.86,trim,.003);slab(3.28,.735,0,1.86,mat(0x12242d,{metalness:.22,roughness:.35}),.027);
 const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=350;const c=canvas.getContext('2d'),tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
 const screen=new THREE.Mesh(new THREE.PlaneGeometry(3.17,.665),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));screen.name='Datum und Uhrzeit einstellen';screen.position.set(0,1.86,.058);g.add(screen);engine.register(screen,{solid:false,interactive:true,hoverHint:'Datum und Uhrzeit einstellen',onClick:()=>dateMenu(engine,state,refresh)});
 const keys=[];
 function key(x,y,w,text,fn,selected=()=>false,subtitle=''){
  const b=new THREE.Group();b.position.set(x,y,.061);b.name=text;const rim=roundedSlab(w,.041,.248,trim,.033);rim.rotation.x=Math.PI/2;b.add(rim);
  const body=roundedSlab(w-.034,.044,.213,mat(0x244653,{metalness:.19,roughness:.35}),.025);body.rotation.x=Math.PI/2;body.position.z=.022;b.add(body);
  const texture=canvasTexture(384,144,(q,W,H)=>{q.clearRect(0,0,W,H);q.fillStyle='#f5fcff';q.font='650 '+(subtitle?58:65)+'px system-ui';q.textAlign='center';q.textBaseline='middle';q.fillText(text,W/2,H*(subtitle?.35:.50),W*.93);if(subtitle){q.font='500 30px system-ui';q.fillStyle='#d0e8ed';q.fillText(subtitle,W/2,H*.77);}});
  const face=new THREE.Mesh(new THREE.PlaneGeometry(w-.055,.188),new THREE.MeshBasicMaterial({map:texture,transparent:true,toneMapped:false}));face.position.z=.051;b.add(face);g.add(b);engine.register(b,{solid:false,interactive:true,hoverHint:subtitle?text+' · '+subtitle:text,onClick:()=>{fn();refresh();}});keys.push({body,selected});
 }
 const speed=n=>()=>{state.live=false;state.speed=n/86400;state.running=true;};
 TIME_FACTORS.forEach((n,i)=>key((i-2.5)*.535,1.28,.505,n+'×',speed(n),()=>state.running&&(state.live?n===1:state.speed===n/86400),n===3600?'1 h/s':''));
 const hour=36e5;
 [['−1 h',()=>changeDate(-hour)],['+1 h',()=>changeDate(hour)],['Jetzt',()=>{state.date=new Date();state.live=true;state.running=true;state.speed=1/86400;}],['Pause',()=>{state.live=false;state.running=false;},()=>!state.running]].forEach(([s,fn,on],i)=>key((i-1.5)*.81,.965,.76,s,fn,on));
 g.updateWorldMatrix(true,true);engine.addFurniture(g,new THREE.Box3().setFromObject(g));let last='';
 return {root:g,refresh(p){const str=swissDateText(p),time=swissTimeText(p),zone=swissZone(p),factor=Math.round(state.speed*86400),status=state.running?(factor===1?'1× · Echtzeit':factor===3600?'3600× · 1 h/s':factor+'× · Zeitraffer'):'Pause';const k=[str,time,zone,status].join('|');if(k!==last){last=k;const W=canvas.width,H=canvas.height;const bg=c.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#122b35');bg.addColorStop(1,'#09202a');c.fillStyle=bg;c.fillRect(0,0,W,H);c.fillStyle='#8fc3cf';c.font='600 31px system-ui';c.textBaseline='middle';c.textAlign='left';c.fillText('SCHWEIZER ORTSZEIT',47,40);c.fillStyle='#f2f8fa';c.font='600 83px system-ui';c.fillText(str,47,123,1390);c.fillText(time,47,227,950);c.fillStyle='#b4d5df';c.font='500 44px system-ui';c.fillText(zone,405,227);c.textAlign='right';c.font='600 37px system-ui';c.fillStyle='#7edeca';c.fillText(status,W-47,310);c.textAlign='left';c.font='500 32px system-ui';c.fillStyle='#a0bec9';c.fillText('Datum / Uhrzeit ändern',47,310);c.strokeStyle='#6cafbd';c.lineWidth=5;c.beginPath();c.moveTo(W-130,124);c.lineTo(W-103,151);c.lineTo(W-76,124);c.stroke();tex.needsUpdate=true;}for(const {body,selected} of keys){body.material.color.setHex(selected()?0x258a78:0x244653);}}};
}
