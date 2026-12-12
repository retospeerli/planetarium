import {buildMuseum,wallPhoto} from './museum.js?v=1.06';
export const INSTRUCTIONS='Besuche das ISS-Museum und die Ausstellung zur Raumfahrt. Mit den Drehknöpfen kannst du die Originalmodelle von allen Seiten betrachten. Beantworte die einfache Frage am Ausgang.';
export const PLACEHOLDER=false;
const side=(i)=>({x:i<7?-10.5:10.5,z:-10.5+(i%7)*3.5,yaw:i<7?Math.PI/2:-Math.PI/2});
const rows=[
 ['Sarja (Zarya)','Fracht- und Funktionsmodul','zarya'],['Quest','Luftschleuse','quest'],['Columbus','Europäisches Forschungslabor','columbus'],['Cupola','Beobachtungsmodul','cupola'],['AMS-02','Teilchendetektor','ams'],['ELC-1','Nutzlastplattform','elc'],['ATV','Historischer Versorgungsfrachter','atv'],['HTV','Historischer Versorgungsfrachter','htv'],
 ['Hubble','Weltraumteleskop · nicht Teil der ISS','hubble'],['CALIPSO','Erdbeobachtungssatellit','calipso'],['Cassini-Huygens','Saturnmission','cassini'],['Jupiter-C','Historische Trägerrakete','explorer'],['ACES','Raumanzug der Space-Shuttle-Ära','crew-suit']];
export function buildLevel(engine){const exhibits=rows.map(([name,kind,id],i)=>({name,kind,...side(i),file:`./assets/${i<8?'iss':'models/iss'}/${id}.glb`,credit:id==='cassini'?'NASA / Brian E. Kumanchik · AiZity':'Courtesy: NASA',size:2.2}));
 exhibits.push({name:'Internationale Raumstation ISS',kind:'Gesamtmodell · verkleinert',file:'./assets/models/iss/iss.glb',x:0,z:-5.1,width:7.5,depth:5.8,height:.65,size:6.5,credit:'Courtesy: NASA'},
 {name:'Space Launch System',kind:'Block 1 · Artemis, nicht Apollo',file:'./assets/models/iss/sls.glb',x:0,z:8,width:2.5,depth:2.5,height:.35,size:5.5,fit:'height',rotateX:-Math.PI/2,credit:'STL-Modell · hochgeladen'});
 buildMuseum(engine,{exitTask:{prompt:'Wozu dient die Cupola?',answers:['Beobachtung', 'Antrieb'],correct:0},title:'RAUMFAHRTMUSEUM · ISS & RAUMFAHRT',half:14,exhibits,decorate(root,h){wallPhoto(root,-5.7,-h+.16,'./assets/iss/iss-2011-1.jpg','ISS · geplante Konfiguration 2011 · Courtesy: NASA');wallPhoto(root,5.7,-h+.16,'./assets/iss/iss-2011-2.jpg','ISS · geplante Konfiguration 2011 · Courtesy: NASA');}});}
