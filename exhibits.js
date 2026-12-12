// Einzige verbindliche Modellliste für Ausstellung und Museen. Dateinamen exakt wie im Repository.
const side=(i)=>({x:i<7?-10.5:10.5,z:-10.5+(i%7)*3.5,yaw:i<7?Math.PI/2:-Math.PI/2});
const rows=[
 ['Sarja (Zarya)','Fracht- und Funktionsmodul','zarya'],['Quest','Luftschleuse','quest'],['Columbus','Europäisches Forschungslabor','columbus'],['Cupola','Beobachtungsmodul','cupola'],['AMS-02','Teilchendetektor','ams'],['ELC-1','Nutzlastplattform','elc'],['ATV','Historischer Versorgungsfrachter','atv'],['HTV','Historischer Versorgungsfrachter','htv'],
 ['Hubble','Weltraumteleskop · nicht Teil der ISS','hubble'],['CALIPSO','Erdbeobachtungssatellit','calipso'],['Cassini-Huygens','Saturnmission','cassini'],['Jupiter-C','Historische Trägerrakete','explorer'],['ACES','Raumanzug der Space-Shuttle-Ära','crew-suit']];
const paths=[
 './assets/iss/zarya.glb',
 './assets/iss/quest.glb',
 './assets/iss/columbus.glb',
 './assets/iss/cupola.glb',
 './assets/iss/ams.glb',
 './assets/iss/elc.glb',
 './assets/iss/atv.glb',
 './assets/iss/htv.glb',
 './assets/models/Hubble Space Telescope (B).glb',
 './assets/models/Cloud-Aerosol Lidar and Infrared Pathfinder Satellite (CALIPSO).glb',
 './assets/iss/cassini-huygens-a.glb',
 './assets/models/iss/explorer.glb',
 './assets/models/Advanced Crew Escape Suit.glb'
];
export const ISS_EXHIBITS=rows.map(([name,kind,id],i)=>({name,kind,...side(i),file:paths[i],credit:id==='cassini'?'NASA / Brian E. Kumanchik · AiZity':'Courtesy: NASA',size:2.2}));
 ISS_EXHIBITS.push({name:'Internationale Raumstation ISS',kind:'Gesamtmodell · verkleinert',file:'./assets/iss/International Space Station (ISS) (B).glb',x:0,z:-5.1,width:7.5,depth:5.8,height:.65,size:6.5,credit:'Courtesy: NASA'},
 {name:'Space Launch System',kind:'Block 1 · Artemis, nicht Apollo',file:'./assets/models/iss/sls.glb',x:0,z:8,width:2.5,depth:2.5,height:.35,size:5.5,fit:'height',rotateX:-Math.PI/2,credit:'STL-Modell · hochgeladen'});

export const APOLLO_EXHIBITS=[
 {name:'Saturn V',kind:'Texturiertes Gesamtmodell · verkleinert',file:'./assets/models/apollo/saturn_v_-_nasa.glb',x:-5.45,z:-5.2,yaw:Math.PI/2,height:.35,width:2.7,depth:2.7,size:5.5,fit:'height',credit:'Stanley Creative · CC BY-ND 4.0'},
 {name:'Apollo-Mondlandefähre',kind:'Lunar Module',file:'./assets/models/apollo/Apollo Lunar Module.glb',x:5.45,z:-4.8,yaw:-Math.PI/2,width:3.2,depth:3.0,size:2.8,credit:'Courtesy: NASA'},
 {name:'Apollo 11',kind:'Landegebiet · Geländerelief',file:'./assets/models/apollo/landing-site.glb',x:-5.45,z:-.9,yaw:Math.PI/2,width:3.1,depth:3.1,size:2.7,fit:'horizontal',rotateX:-Math.PI/2,credit:'STL · ohne Originaltextur'},
 {name:'Mond',kind:'3D-Reliefglobus · verkleinert',file:'./assets/models/apollo/moon.glb',x:0,z:-3.0,width:3.3,depth:3.3,height:.55,size:2.9,credit:'GLB · hochgeladen'},
 {name:'Astronaut',kind:'Raumanzug · nicht als Apollo-Original identifiziert',file:'./assets/models/apollo/astronaut.glb',x:5.45,z:-.6,yaw:-Math.PI/2,size:1.85,fit:'height',credit:'Courtesy: NASA'},
 {name:'A7-L Apollo 11',kind:'Externer 3D-Viewer · Rekonstruktion',embed:'https://sketchfab.com/models/355750b2ce914f08bd4f751f55ad0cfb/embed',external:'https://sketchfab.com/3d-models/spacesuit-a7-l-apollo-11-355750b2ce914f08bd4f751f55ad0cfb',credit:'Andriano Milanovic · Sketchfab',x:-5.45,z:3.4,yaw:Math.PI/2},
 {name:'Apollo Kommando- und Servicemodul',kind:'Detailansicht aus dem Saturn-V-Modell',file:'./assets/models/apollo/saturn_v_-_nasa.glb',detailNode:4,x:0,z:5.8,width:2.6,depth:2.6,size:2.0,credit:'Stanley Creative · CC BY-ND 4.0 · Detailansicht'},
 {name:'Astronautenhandschuh',kind:'Raumfahrtausrüstung',file:'./assets/models/apollo/glove.glb',x:5.45,z:3.4,yaw:-Math.PI/2,size:.65,credit:'Courtesy: NASA'}];
export const MARS_EXHIBITS=[
 {name:'Sojourner',kind:'1997 · Mars Pathfinder',file:'./assets/mars/mars-sojourner-rover-model.glb',x:-8.5,z:-7.6,yaw:Math.PI/2,size:.65,fit:'horizontal',credit:'Dan · CC BY 4.0 · AiZity'},
 {name:'Mars Exploration Rover',kind:'2004 · Bauform Spirit / Opportunity',file:'./assets/mars/mars-exploration-rover-spirit-and-opportunity.glb',x:-8.5,z:-3.8,yaw:Math.PI/2,size:2.3,width:3.2,depth:3.2,fit:'horizontal',credit:'NASA · AiZity'},
 {name:'Opportunity (MER-B)',kind:'2004 · Mars Exploration Rover',file:'./assets/mars/nasa-opportunity-rover.glb',x:-8.5,z:0,yaw:Math.PI/2,size:1.6,fit:'horizontal',credit:'clgreene86 · CC BY 4.0 · AiZity'},
 {name:'Ingenuity',kind:'2021 · Marshelikopter',file:'./assets/mars/Ingenuity Mars Helicopter.glb',x:-8.5,z:3.8,yaw:Math.PI/2,size:1.2,fit:'horizontal',credit:'Courtesy: NASA'},
 {name:'Perseverance',kind:'2021 · Mars 2020',file:'./assets/mars/mars-2020-perseverance-rover.glb',x:-8.5,z:8.4,yaw:Math.PI/2,width:4.35,depth:4.35,size:3.1,fit:'horizontal',credit:'NASA / JPL · AiZity'},
 {name:'Mars',kind:'Globus · verkleinert',file:'./assets/mars/24881_Mars_1_6792.glb',x:0,z:-4.0,width:4.6,depth:4.6,height:.45,size:4.0,credit:'Hochgeladenes Marsmodell'},
 {name:'Phobos',kind:'Marsmond · stark vergrössert',file:'./assets/mars/24878_Phobos_1_1000.glb',x:8.5,z:-7.6,yaw:-Math.PI/2,size:1.7},
 {name:'Deimos',kind:'Marsmond · stark vergrössert',file:'./assets/mars/24879_Deimos_1_1000.glb',x:8.5,z:-3.8,yaw:-Math.PI/2,size:1.0},
 {name:'Bennu (101955)',kind:'Asteroiden-Ausstellung · kein Marsmond',file:'./assets/models/mars/bennu.glb',x:8.5,z:1.5,yaw:-Math.PI/2,size:1.35},
 {name:'Kleopatra (216)',kind:'Asteroiden-Ausstellung · kein Marsmond',file:'./assets/models/mars/kleopatra.glb',x:8.5,z:5.1,yaw:-Math.PI/2,size:1.8},
 {name:'Geographos (1620)',kind:'Asteroiden-Ausstellung · kein Marsmond',file:'./assets/models/mars/geographos.glb',x:8.5,z:8.7,yaw:-Math.PI/2,size:1.8}
 ];
export const ALL_EXHIBITS=[...ISS_EXHIBITS,...APOLLO_EXHIBITS,...MARS_EXHIBITS];
