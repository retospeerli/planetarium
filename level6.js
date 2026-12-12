import {MARS_EXHIBITS} from './exhibits.js?v=1.09';
import {buildMuseum} from './museum.js?v=1.09';
export const INSTRUCTIONS='Erkunde Mars, seine Monde und die Marsrover. Die Fahrzeugmodelle sind ungefähr nach ihrer tatsächlichen Grösse ausgestellt. In einem separaten Bereich findest du drei Asteroiden, die keine Marsmonde sind. Beantworte die einfache Frage am Ausgang.';
export const PLACEHOLDER=false;
export function buildLevel(engine){buildMuseum(engine,{exitTask:{prompt:'Welches Fahrzeug erforscht den Mars?',answers:['Saturn V', 'Perseverance'],correct:1},title:'RAUMFAHRTMUSEUM · MARS',half:12,exhibits:MARS_EXHIBITS});}
