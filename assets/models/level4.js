import {ISS_EXHIBITS} from './exhibits.js?v=1.09';
import {buildMuseum,wallPhoto} from './museum.js?v=1.09';
export const INSTRUCTIONS='Besuche das ISS-Museum und die Ausstellung zur Raumfahrt. Mit den Drehknöpfen kannst du die Originalmodelle von allen Seiten betrachten. Beantworte die einfache Frage am Ausgang.';
export const PLACEHOLDER=false;
export function buildLevel(engine){
 buildMuseum(engine,{exitTask:{prompt:'Wozu dient die Cupola?',answers:['Beobachtung', 'Antrieb'],correct:0},title:'RAUMFAHRTMUSEUM · ISS & RAUMFAHRT',half:14,exhibits:ISS_EXHIBITS,decorate(root,h){wallPhoto(root,-5.7,-h+.16,'./assets/iss/iss-2011-1.jpg','ISS · geplante Konfiguration 2011 · Courtesy: NASA');wallPhoto(root,5.7,-h+.16,'./assets/iss/iss-2011-2.jpg','ISS · geplante Konfiguration 2011 · Courtesy: NASA');}});}
