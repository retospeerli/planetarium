import {buildMuseum} from './museum.js?v=1.06';
export const INSTRUCTIONS='Erkunde Mars, seine Monde und die Marsrover. Die Fahrzeugmodelle sind ungefähr nach ihrer tatsächlichen Grösse ausgestellt. In einem separaten Bereich findest du drei Asteroiden, die keine Marsmonde sind. Beantworte die einfache Frage am Ausgang.';
export const PLACEHOLDER=false;
export function buildLevel(engine){buildMuseum(engine,{exitTask:{prompt:'Welches Fahrzeug erforscht den Mars?',answers:['Saturn V', 'Perseverance'],correct:1},title:'RAUMFAHRTMUSEUM · MARS',half:12,exhibits:[
 {name:'Sojourner',kind:'1997 · Mars Pathfinder',file:'./assets/models/mars/sojourner.glb',x:-8.5,z:-7.6,yaw:Math.PI/2,size:.65,fit:'horizontal',credit:'Dan · CC BY 4.0 · AiZity'},
 {name:'Mars Exploration Rover',kind:'2004 · Bauform Spirit / Opportunity',file:'./assets/models/mars/mer.glb',x:-8.5,z:-3.8,yaw:Math.PI/2,size:2.3,width:3.2,depth:3.2,fit:'horizontal',credit:'NASA · AiZity'},
 {name:'Opportunity (MER-B)',kind:'2004 · Mars Exploration Rover',file:'./assets/models/mars/opportunity.glb',x:-8.5,z:0,yaw:Math.PI/2,size:1.6,fit:'horizontal',credit:'clgreene86 · CC BY 4.0 · AiZity'},
 {name:'Ingenuity',kind:'2021 · Marshelikopter',file:'./assets/models/mars/ingenuity.glb',x:-8.5,z:3.8,yaw:Math.PI/2,size:1.2,fit:'horizontal',credit:'Courtesy: NASA'},
 {name:'Perseverance',kind:'2021 · Mars 2020',file:'./assets/models/mars/perseverance.glb',x:-8.5,z:8.4,yaw:Math.PI/2,width:4.35,depth:4.35,size:3.1,fit:'horizontal',credit:'NASA / JPL · AiZity'},
 {name:'Mars',kind:'Globus · verkleinert',file:'./assets/models/mars/mars.glb',x:0,z:-4.0,width:4.6,depth:4.6,height:.45,size:4.0,credit:'Hochgeladenes Marsmodell'},
 {name:'Phobos',kind:'Marsmond · stark vergrössert',file:'./assets/models/mars/phobos.glb',x:8.5,z:-7.6,yaw:-Math.PI/2,size:1.7},
 {name:'Deimos',kind:'Marsmond · stark vergrössert',file:'./assets/models/mars/deimos.glb',x:8.5,z:-3.8,yaw:-Math.PI/2,size:1.0},
 {name:'Bennu (101955)',kind:'Asteroiden-Ausstellung · kein Marsmond',file:'./assets/models/mars/bennu.glb',x:8.5,z:1.5,yaw:-Math.PI/2,size:1.35},
 {name:'Kleopatra (216)',kind:'Asteroiden-Ausstellung · kein Marsmond',file:'./assets/models/mars/kleopatra.glb',x:8.5,z:5.1,yaw:-Math.PI/2,size:1.8},
 {name:'Geographos (1620)',kind:'Asteroiden-Ausstellung · kein Marsmond',file:'./assets/models/mars/geographos.glb',x:8.5,z:8.7,yaw:-Math.PI/2,size:1.8}
 ]});}
