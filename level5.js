import {APOLLO_EXHIBITS} from './exhibits.js?v=1.09';
import {buildMuseum} from './museum.js?v=1.09';
export const INSTRUCTIONS='Erkunde das Apollo-Museum: Saturn V, Mondlandefähre, Apollo-11-Landegebiet, Mond und Raumfahrtausrüstung. Die Exponate haben unterschiedliche Ausstellungsmassstäbe. Beantworte die einfache Frage am Ausgang.';
export const PLACEHOLDER=false;
export function buildLevel(engine){buildMuseum(engine,{exitTask:{prompt:'Womit landeten Menschen auf dem Mond?',answers:['Mondlandefähre', 'Marsrover'],correct:0},title:'RAUMFAHRTMUSEUM · APOLLO',exhibits:APOLLO_EXHIBITS});}
