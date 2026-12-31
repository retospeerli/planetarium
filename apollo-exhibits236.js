// The actual LROC map shared by the globes in Levels 1, 2 and 3.
// NASA coordinates (Mean Earth/Polar Axis frame, DE421):
// https://nssdc.gsfc.nasa.gov/planetary/lunar/lunar_sites.html
// https://nssdc.gsfc.nasa.gov/planetary/lunar/apolloland.html
// History and spacecraft: https://www.nasa.gov/the-apollo-program/
// Suit pressure: https://www.nasa.gov/history/50-years-ago-certifying-apollo-spacesuits/
// Suit construction: https://www.nasa.gov/humans-in-space/astronauts/spacesuits/
import {THREE} from './engine.js?v=5.25';
export const LROC_MAP='./assets/level1/lroc_color_poles_2k.webp';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const program=[
 '1961 setzte US-Präsident John F. Kennedy im Wettlauf ins All ein ehrgeiziges Ziel: Noch vor Ende des Jahrzehnts sollten Menschen auf dem Mond landen und sicher zur Erde zurückkehren. NASA entwickelte dazu die Saturn V, das Apollo-Raumschiff und die Mondlandefähre.',
 'Am 20. Juli 1969 gelang Apollo 11 die erste bemannte Mondlandung. Neil Armstrong und Buzz Aldrin betraten den Mond, während Michael Collins in der Mondumlaufbahn blieb. Bis Dezember 1972 folgten fünf weitere erfolgreiche Landungen. Insgesamt betraten zwölf Menschen den Mond.',
 'Apollo 13 musste seine geplante Landung nach einem Unfall im Servicemodul abbrechen. Die Besatzung kehrte zur Erde zurück. Deshalb gibt es keinen Landepin für Apollo 13. Die Astronauten der sechs Landemissionen sammelten Gestein, machten Messungen und untersuchten die Mondoberfläche.'
];
const service=[
 'Das Apollo-Raumschiff bestand aus drei Modulen. In der kegelförmigen Kommandokapsel lebten und arbeiteten die drei Astronauten. Das zylindrische Servicemodul enthielt das Haupttriebwerk, Treibstoff, Sauerstoff und Brennstoffzellen für die Stromversorgung. Gemeinsam bildeten sie das Kommando- und Servicemodul (CSM).',
 'In der Mondumlaufbahn stiegen zwei Astronauten in die Mondlandefähre um. Der dritte blieb im CSM. Nach der Landung startete die obere Stufe der Fähre wieder, koppelte an das CSM an und brachte die beiden Astronauten zurück zu ihrem Kollegen.',
 'Das Triebwerk des Servicemoduls half, in die Mondumlaufbahn einzubremsen und die Rückreise zur Erde einzuleiten. Vor dem Eintritt in die Erdatmosphäre wurde das Servicemodul abgetrennt. Nur die Kommandokapsel mit Hitzeschild und Fallschirmen kehrte sicher zur Erde zurück.'
];
const glove=[
 'Ein Raumanzug ist ein kleines, tragbares Raumschiff. Eine gasdichte Schicht hält den nötigen Druck und Sauerstoff im Anzug. Feste Gewebeschichten verhindern, dass sich der Anzug wie ein Ballon aufbläht. Weitere Schichten schützen vor Hitze, Kälte, Mondstaub und kleinen Partikeln. Der Rucksack liefert Sauerstoff, entfernt ausgeatmetes Kohlendioxid und hilft, den Körper zu kühlen.',
 'Auch der Handschuh muss druckdicht sein und gleichzeitig bewegliche Finger ermöglichen. Der Druck im Anzug macht das Beugen der Finger anstrengender. Die Handschuhe schützen die Hände und ermöglichen das Greifen von Werkzeugen.',
 'Auf der Erde beträgt der Luftdruck ungefähr 1 bar. Auf dem Mond herrscht nahezu Vakuum, also fast 0 bar. Der Apollo-Raumanzug enthielt reinen Sauerstoff bei rund 0,25 bar absolutem Druck. Der Druckunterschied zwischen Anzug und Umgebung betrug daher nur etwa 0,25 bar.',
 'Vergleiche einen Velopneu: Eine Pumpe zeigt beispielsweise 3 bar Überdruck an. Im Pneu sind dann etwa 4 bar absolut, draussen 1 bar. Der Druckunterschied beträgt also 3 bar – rund zwölfmal so viel wie beim Apollo-Raumanzug auf dem Mond. Entscheidend ist der Unterschied zwischen innen und aussen, nicht nur der Innendruck.',
 'Warum platzt ein Mensch im Vakuum nicht? Haut, Gewebe und Blutgefässe halten den Körper zusammen; der Körper ist kein luftgefüllter Ballon. Ohne Anzug wäre das Vakuum trotzdem lebensgefährlich: Es fehlt Sauerstoff, Gase dehnen sich aus und der niedrige Druck schädigt den Körper. Der Raumanzug sorgt für eine lebensverträgliche Umgebung.'
];
// Label offsets are deliberately separated from their exact geodetic anchor.
// Each thin line joins its number to the physical pin at the landing site.
export const LANDINGS=Object.freeze([
 {n:11,lat:.67416,lon:23.47314,place:'Mare Tranquillitatis (Meer der Ruhe)',date:'20. Juli 1969',astronauts:'Neil Armstrong und Buzz Aldrin',detail:'Erste bemannte Mondlandung. Michael Collins blieb in der Umlaufbahn.',label:[.035,-.365]},
 {n:12,lat:-3.0128,lon:-23.4219,place:'Oceanus Procellarum (Ozean der Stürme)',date:'19. November 1969',astronauts:'Pete Conrad und Alan Bean',detail:'Die Astronauten landeten gezielt in der Nähe der unbemannten Raumsonde Surveyor 3 und untersuchten sie.',label:[-.035,.363]},
 {n:14,lat:-3.64589,lon:-17.47194,place:'Fra-Mauro-Hochland',date:'5. Februar 1971',astronauts:'Alan Shepard und Edgar Mitchell',detail:'Sie untersuchten die Auswurfablagerungen eines grossen alten Einschlags.',label:[-.18,.22]},
 {n:15,lat:26.13239,lon:3.63330,place:'Hadley-Apennin',date:'30. Juli 1971',astronauts:'David Scott und James Irwin',detail:'Erste Fahrt mit einem Mondauto. David Scott führte den bekannten Fallversuch mit Hammer und Feder durch.',label:[.36,.025]},
 {n:16,lat:-8.9734,lon:15.5011,place:'Descartes-Hochland',date:'21. April 1972',astronauts:'John Young und Charles Duke',detail:'Mit dem Mondauto erforschten sie das helle Mondhochland und sammelten Gestein.',label:[-.24,-.13]},
 {n:17,lat:20.1911,lon:30.7655,place:'Taurus-Littrow-Tal',date:'11. Dezember 1972',astronauts:'Eugene Cernan und Harrison Schmitt',detail:'Letzte Apollo-Mondlandung. Schmitt war ausgebildeter Geologe.',label:[.27,-.34]}
]);
export function openApolloInfo(engine,title,paragraphs,subtitle=''){
 if(engine.dialogOpen||engine.state!=='playing')return;
 engine.dialogOpen=true;engine.releaseMouse();engine.keys?.clear();engine.syncHUD();
 const d=document.createElement('dialog');d.setAttribute('aria-label',title);
 Object.assign(d.style,{boxSizing:'border-box',width:'min(760px,92vw)',maxWidth:'92vw',maxHeight:'86vh',overflow:'auto',borderRadius:'12px',border:'1px solid #809ba8',background:'#f2f4f1',color:'#192b36',padding:'clamp(24px,4vw,42px)',font:'19px/1.55 system-ui',boxShadow:'0 18px 80px #000a'});
 const h=document.createElement('h1');h.textContent=title;h.style.cssText='font-size:clamp(27px,4vw,37px);line-height:1.15;margin:0 0 14px';d.append(h);
 if(subtitle){const p=document.createElement('p');p.textContent=subtitle;p.style.cssText='color:#36617a;font-weight:650;margin:0 0 23px';d.append(p);}
 for(const t of paragraphs){const p=document.createElement('p');p.textContent=t;p.style.margin='0 0 18px';d.append(p);}
 const btn=document.createElement('button');btn.type='button';btn.textContent='Zurück zur Ausstellung';btn.style.cssText='background:#193b50;color:white;border:0;padding:13px 24px;border-radius:6px;font:600 17px system-ui;cursor:pointer';d.append(btn);document.body.append(d);
 function close(resume=true){if(engine.researchClose!==close)return;engine.researchClose=null;d.remove();engine.dialogOpen=false;engine.keys?.clear();engine.syncHUD();if(resume&&engine.state==='playing')engine.captureMouse();}
 engine.researchClose=close;btn.onclick=()=>close();d.addEventListener('cancel',e=>{e.preventDefault();close();});try{d.showModal();btn.focus();}catch{close(false);}
}
export function showApolloExhibit(engine,meta){
 if(meta.name==='Apollo Kommando- und Servicemodul'){openApolloInfo(engine,'Apollo · Kommando- und Servicemodul',service);return true;}
 if(meta.name==='Astronautenhandschuh'){openApolloInfo(engine,'Der Raumanzug und der Luftdruck',glove);return true;}
 if(meta.name==='Saturn V'){openApolloInfo(engine,'Saturn V · das Apollo-Programm',[program[0],'Die Saturn V war die Trägerrakete für die bemannten Apollo-Mondflüge. Ihre drei Stufen brachten das Raumschiff auf den Weg zum Mond.',...program.slice(1)]);return true;}
 if(meta.name==='Apollo 11'){openApolloInfo(engine,'Apollo 11 · erste Mondlandung',program,'20. Juli 1969 · Meer der Ruhe');return true;}
 return false;
}
export function lunarNormal(lat,lon){
 const a=THREE.MathUtils.degToRad(lat),b=THREE.MathUtils.degToRad(lon);
 // SphereGeometry: u = .5 + longitude/360, v = .5 + latitude/180.
 return V(Math.cos(a)*Math.cos(b),Math.sin(a),-Math.cos(a)*Math.sin(b));
}
function rod(from,to,r,material){
 const d=to.clone().sub(from),m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),12),material);
 m.position.copy(from).lerp(to,.5);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m;
}
function numberDisc(n){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const c=canvas.getContext('2d');
 c.fillStyle='#102b40';c.fillRect(0,0,256,256);
 c.beginPath();c.arc(128,128,114,0,Math.PI*2);c.strokeStyle='#ffd181';c.lineWidth=16;c.stroke();
 c.font='bold 124px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff8e9';c.fillText(String(n),128,133);
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
 return new THREE.Mesh(new THREE.CircleGeometry(.062,40),new THREE.MeshBasicMaterial({map:tex,toneMapped:false,side:THREE.DoubleSide}));
}
export function buildApolloGlobe(engine,stand,{x=0,z=0,textureManager}={}){
 const r=.52,group=new THREE.Group();group.name='Apollo · Mondglobus und sechs Landestellen';
 group.position.y=.72+r;group.rotation.y=x>0?Math.PI:0;stand.add(group);
 const t=new THREE.TextureLoader(textureManager).load(LROC_MAP,undefined,undefined,e=>console.error('LROC-Mondkarte fehlt:',LROC_MAP,e));
 t.name='LROC · identisch Level 1–3';t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(16,engine.renderer.capabilities.getMaxAnisotropy());t.wrapS=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;
 const mat=new THREE.MeshStandardMaterial({map:t,roughness:.92,metalness:0,emissive:0x666666,emissiveMap:t,emissiveIntensity:.24});
 const sphere=new THREE.Mesh(new THREE.SphereGeometry(r,128,96),mat);sphere.name='Mond · LROC';sphere.castShadow=true;group.add(sphere);
 engine.register(sphere,{solid:false,interactive:true,hoverHint:'Apollo-Programm · Informationen',onClick:()=>openApolloInfo(engine,'Das Apollo-Programm',program,'Sechs Mondlandungen · 1969–1972')});
 const gold=new THREE.MeshStandardMaterial({color:0xffc76e,metalness:.35,roughness:.38,emissive:0xff921f,emissiveIntensity:.40});
 const pinMat=new THREE.MeshStandardMaterial({color:0xd52c25,roughness:.4,emissive:0xcb2b20,emissiveIntensity:.3});
 const pins=LANDINGS.map(site=>{
  const pin=new THREE.Group();pin.name='Apollo '+site.n+' · '+site.place;group.add(pin);
  const direction=lunarNormal(site.lat,site.lon),anchor=direction.clone().multiplyScalar(r),tip=direction.clone().multiplyScalar(r+.04);
  pin.add(rod(anchor,tip,.006,gold));
  const head=new THREE.Mesh(new THREE.SphereGeometry(.016,16,12),pinMat);head.position.copy(tip);pin.add(head);
  // The badge sits just beyond the front of the globe, so the close-together
  // Apollo 12 / 14 landing positions remain distinguishable and selectable.
  const label=numberDisc(site.n);label.position.set(r+.054,site.label[0],site.label[1]);label.rotation.y=Math.PI/2;pin.add(label);
  // A thin invisible pick volume avoids ray/triangle edge misses precisely
  // at the centre of the circular badge, including through the crosshair.
  const hit=new THREE.Mesh(new THREE.BoxGeometry(.018,.124,.124),new THREE.MeshBasicMaterial({visible:false}));hit.position.copy(label.position);hit.name='Trefffläche Apollo '+site.n;pin.add(hit);
  const toward=label.position.clone().sub(tip),end=label.position.clone().addScaledVector(toward.normalize(),-.052);pin.add(rod(tip,end,.0025,gold));
  const plate=site.place+' · '+site.date;
  engine.register(pin,{solid:false,interactive:true,hoverHint:'Apollo '+site.n+' · '+plate,onClick:()=>openApolloInfo(engine,'Apollo '+site.n,[site.astronauts+' betraten hier die Mondoberfläche. '+site.detail,...program],plate)});
  return {site,pin,anchor,label};
 });
 return {group,sphere,pins};
}
