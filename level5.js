import {buildMuseum} from './museum.js?v=1.06';
export const INSTRUCTIONS='Erkunde das Apollo-Museum: Saturn V, Mondlandefähre, Apollo-11-Landegebiet, Mond und Raumfahrtausrüstung. Die Exponate haben unterschiedliche Ausstellungsmassstäbe. Beantworte die einfache Frage am Ausgang.';
export const PLACEHOLDER=false;
export function buildLevel(engine){buildMuseum(engine,{exitTask:{prompt:'Womit landeten Menschen auf dem Mond?',answers:['Mondlandefähre', 'Marsrover'],correct:0},title:'RAUMFAHRTMUSEUM · APOLLO',exhibits:[
 {name:'Saturn V',kind:'Texturiertes Gesamtmodell · verkleinert',file:'./assets/models/apollo/saturn-v.glb',x:-5.45,z:-5.2,yaw:Math.PI/2,height:.35,width:2.7,depth:2.7,size:5.5,fit:'height',credit:'Stanley Creative · CC BY-ND 4.0'},
 {name:'Apollo-Mondlandefähre',kind:'Lunar Module',file:'./assets/models/apollo/lunar-module.glb',x:5.45,z:-4.8,yaw:-Math.PI/2,width:3.2,depth:3.0,size:2.8,credit:'Courtesy: NASA'},
 {name:'Apollo 11',kind:'Landegebiet · Geländerelief',file:'./assets/models/apollo/landing-site.glb',x:-5.45,z:-.9,yaw:Math.PI/2,width:3.1,depth:3.1,size:2.7,fit:'horizontal',rotateX:-Math.PI/2,credit:'STL · ohne Originaltextur'},
 {name:'Mond',kind:'3D-Reliefglobus · verkleinert',file:'./assets/models/apollo/moon.glb',x:0,z:-3.0,width:3.3,depth:3.3,height:.55,size:2.9,credit:'GLB · hochgeladen'},
 {name:'Astronaut',kind:'Raumanzug · nicht als Apollo-Original identifiziert',file:'./assets/models/apollo/astronaut.glb',x:5.45,z:-.6,yaw:-Math.PI/2,size:1.85,fit:'height',credit:'Courtesy: NASA'},
 {name:'A7-L Apollo 11',kind:'Externer 3D-Viewer · Rekonstruktion',embed:'https://sketchfab.com/models/355750b2ce914f08bd4f751f55ad0cfb/embed',external:'https://sketchfab.com/3d-models/spacesuit-a7-l-apollo-11-355750b2ce914f08bd4f751f55ad0cfb',credit:'Andriano Milanovic · Sketchfab',x:-5.45,z:3.4,yaw:Math.PI/2},
 {name:'Astronautenhandschuh',kind:'Raumfahrtausrüstung',file:'./assets/models/apollo/glove.glb',x:5.45,z:3.4,yaw:-Math.PI/2,size:.65,credit:'Courtesy: NASA'}]});}
