// Eigene Lehrtexte, schweizerische Schreibweise, für die Primarschule.
// Sachliche Grundlagen: https://science.nasa.gov/solar-system/moons/facts/
// https://science.nasa.gov/mars/moons/ ; https://science.nasa.gov/jupiter/moons/
// https://science.nasa.gov/saturn/moons/ ; https://ssd.jpl.nasa.gov/sats/elem/
import {THREE} from './engine.js?v=5.25';
const info=(planet,diameter,period,description,feature)=>Object.freeze({planet,diameter,period,description,feature});
export const MOON_INFO=Object.freeze({
 Mond:info('Erde','3’475 km','27,3 Tage','Unser Mond ist ein felsiger Körper mit vielen Kratern. Er leuchtet nicht selbst, sondern wir sehen das Sonnenlicht, das er zurückwirft. Je nachdem, wo er auf seiner Umlaufbahn steht, sehen wir unterschiedlich viel von seiner hellen Seite.','Die Schwerkraft des Mondes ist eine wichtige Ursache für Ebbe und Flut auf der Erde.'),
 Phobos:info('Mars','22 km','7 Stunden 39 Minuten','Phobos ist der grössere der beiden Marsmonde. Er sieht nicht aus wie eine Kugel, sondern wie ein unregelmässiger Felsbrocken. Auf seiner Oberfläche gibt es viele Krater. Er fliegt sehr nahe um den Mars.','Phobos umrundet den Mars in weniger als einem Marstag.'),
 Deimos:info('Mars','12 km','30 Stunden','Deimos ist der kleinere und weiter entfernte Marsmond. Er besteht aus Gestein und Staub. Seine Oberfläche ist unregelmässig, wirkt aber weniger zerklüftet als die von Phobos.','Deimos braucht länger für einen Umlauf als Phobos, weil er weiter vom Mars entfernt ist.'),
 Io:info('Jupiter','3’643 km','1,8 Tage','Io ist ein besonders aktiver Mond: Auf seiner Oberfläche gibt es Hunderte Vulkane. Die Anziehungskraft von Jupiter und anderen Monden zieht immer wieder an seinem Inneren. Dabei entsteht Wärme.','Schwefelhaltige Stoffe aus den Vulkanen geben Io seine auffälligen gelben, roten und hellen Farben.'),
 Europa:info('Jupiter','3’122 km','3,6 Tage','Europa ist von einer Kruste aus Wassereis bedeckt. Lange dunkle Linien zeigen, wo das Eis gebrochen ist. Unter dieser Eiskruste befindet sich wahrscheinlich ein grosser Ozean aus flüssigem Salzwasser.','Forschende möchten herausfinden, ob in diesem Ozean Bedingungen für Leben herrschen könnten. Leben wurde dort noch nicht entdeckt.'),
 Ganymed:info('Jupiter','5’268 km','7,2 Tage','Ganymed ist der grösste Mond unseres Sonnensystems, sogar grösser als der Planet Merkur. Er besteht hauptsächlich aus Gestein und Eis. In seinem Inneren gibt es wahrscheinlich flüssiges Wasser.','Ganymed besitzt als einziger bekannter Mond ein eigenes dauerhaftes Magnetfeld.'),
 Kallisto:info('Jupiter','4’821 km','16,7 Tage','Kallisto ist ein grosser, dunkler Eismond. Seine Oberfläche ist sehr alt und überall mit Einschlagkratern bedeckt. Sie zeigt, wie oft Gesteinsbrocken in der Vergangenheit auf den Mond trafen.','Unter der Oberfläche könnte sich ein salzhaltiger Ozean befinden.'),
 Mimas:info('Saturn','396 km','22 Stunden 37 Minuten','Mimas ist ein kleiner Mond, der hauptsächlich aus Wassereis besteht. Ein gewaltiger Einschlag hinterliess den auffälligen Krater Herschel, der etwa 130 Kilometer breit ist.','Vergleiche den grossen Krater mit dem ganzen Mond. Wie viel seiner Oberfläche nimmt er ein?'),
 Enceladus:info('Saturn','504 km','1,4 Tage','Enceladus ist von sehr hellem Eis bedeckt. In der Nähe seines Südpols treten aus langen Rissen Wasserdampf und winzige Eisstückchen aus. Unter der Eiskruste befindet sich ein Ozean.','Ein Teil der ausgestossenen Eisstückchen bildet einen der Ringe um Saturn.'),
 Tethys:info('Saturn','1’062 km','1,9 Tage','Tethys besteht zu einem grossen Teil aus Wassereis. Auf der Oberfläche erkennt man den riesigen Einschlagkrater Odysseus und eine sehr lange Schlucht.','Obwohl Tethys viel kleiner als unser Mond ist, zieht sich eine Schlucht über einen grossen Teil seiner Oberfläche.'),
 Dione:info('Saturn','1’123 km','2,7 Tage','Dione besteht aus Eis und Gestein. Neben vielen Kratern besitzt er helle Streifen. Diese sind keine Wolken: Es sind steile, eisige Wände und Brüche in seiner Oberfläche.','Auf Dione bleibt dieselbe Seite ungefähr immer Saturn zugewandt – wie beim Erdmond.'),
 Rhea:info('Saturn','1’528 km','4,5 Tage','Rhea ist Saturns zweitgrösster Mond. Er besteht hauptsächlich aus Wassereis mit einem Anteil Gestein. Seine Oberfläche ist sehr kalt und voller Krater.','Rhea zeigt, dass auch ein Mond aus Eis eine harte, felsähnliche Oberfläche haben kann.'),
 Titan:info('Saturn','5’150 km','15,9 Tage','Titan ist Saturns grösster Mond. Wie die Erde besitzt er eine dichte Atmosphäre, die hauptsächlich aus Stickstoff besteht. Dort ist es jedoch so kalt, dass es Seen und Flüsse aus flüssigem Methan und Ethan gibt.','Die europäische Sonde Huygens landete 2005 auf Titan und schickte Bilder von seiner Oberfläche zur Erde.'),
 Iapetus:info('Saturn','1’469 km','79 Tage','Iapetus sieht ungewöhnlich aus: Eine Seite ist sehr dunkel, die andere viel heller. Dunkles Material erwärmt sich stärker im Sonnenlicht, und Eis wandert über lange Zeit von warmen zu kalten Gebieten.','Am Äquator gibt es ausserdem einen langen, auffälligen Gebirgszug.'),
 Triton:info('Neptun','2’707 km','5,9 Tage','Triton ist der grösste Mond von Neptun. Seine Oberfläche ist eisig kalt und teilweise mit gefrorenem Stickstoff bedeckt. Die Raumsonde Voyager 2 beobachtete dort Fontänen aus Gas und Staub.','Triton kreist entgegen der Drehrichtung Neptuns um den Planeten. Seine Bahn ist um rund 157° zum Neptunäquator geneigt. Vermutlich wurde er einst von Neptun eingefangen.')

});
function el(tag,text,style){const e=document.createElement(tag);if(text)e.textContent=text;if(style)e.style.cssText=style;return e;}
/**
 * Split-view. The text never overlaps even one pixel of the WebGL viewport.
 * The original, enlarged rotating world model is rendered by an inspection
 * camera; the player camera, position, yaw, roll and jetpack are untouched.
 */
export function createMoonInfo(engine,{onClose=()=>{}}={}){
 let active=null,closeActive=null;
 function open(item){
  const data=MOON_INFO[item.name];
  if(!data||engine.dialogOpen||engine.state!=='playing')return false;
  const container=engine.container,renderer=engine.renderer,oldRender=renderer.render;
  const keys=['width','height','right','bottom'],saved=Object.fromEntries(keys.map(k=>[k,container.style[k]]));
  const pane=el('aside','', 'position:fixed;z-index:25;right:0;top:0;bottom:0;box-sizing:border-box;background:linear-gradient(155deg,#1c2b35,#111d26);color:#e8f2f4;border-left:1px solid #48616e;overflow:auto;padding:clamp(16px,2.2vw,27px);font:16px/1.58 system-ui,sans-serif;');
  pane.className='moon-info197';pane.setAttribute('role','dialog');pane.setAttribute('aria-label',item.name+' · Mondinformationen');pane.setAttribute('aria-modal','true');
  const heading=el('div','','display:flex;align-items:flex-start;gap:14px;justify-content:space-between;');
  const titleBox=el('div');titleBox.append(el('div','Mond von '+data.planet,'color:#8cd6e3;font-size:13px;font-weight:650;letter-spacing:.03em;'),el('h2',item.name,'margin:2px 0 12px;font-size:clamp(23px,3vw,34px);line-height:1.15;'));
  const closeButton=el('button','×','cursor:pointer;font-size:28px;font-weight:500;line-height:1;width:40px;height:40px;flex:none;padding:0;border:1px solid #5a7380;border-radius:8px;background:#253945;color:#edf7fc;');closeButton.type='button';closeButton.title='Schliessen (Esc)';closeButton.setAttribute('aria-label','Schliessen');heading.append(titleBox,closeButton);
  const facts=el('dl','','display:grid;grid-template-columns:1fr;gap:2px;margin:7px 0 18px;padding:12px 14px;border-radius:9px;background:#0c1922;border:1px solid #40535d;');
  facts.append(el('dt','Durchmesser','color:#9bb8c4;font-size:13px;'),el('dd',data.diameter,'margin:0 0 8px;font-weight:700;font-size:18px;'),el('dt','Ein Umlauf um den Planeten','color:#9bb8c4;font-size:13px;'),el('dd',data.period,'margin:0;font-weight:700;font-size:18px;'));
  const description=el('p',data.description,'margin:0 0 16px;line-height:1.58;');
  const highlight=el('div','','border-left:3px solid #6ac0e6;padding:6px 0 6px 13px;margin:0 0 15px;');highlight.append(el('strong','Wusstest du?','color:#addff1;display:block;margin-bottom:5px;'),el('p',data.feature,'margin:0;line-height:1.52;'));
  pane.append(heading,facts,description,highlight);
  const preview=new THREE.PerspectiveCamera(48,1,.035,engine.camera.far);
  const center=new THREE.Vector3(),direction=new THREE.Vector3(),quat=new THREE.Quaternion();
  function layout(){
   const w=window.innerWidth,h=window.innerHeight,stacked=w<680;
   if(stacked){const ph=Math.min(Math.round(h*.47),375);Object.assign(pane.style,{top:'auto',width:'100%',height:ph+'px',borderLeft:'0',borderTop:'1px solid #48616e'});Object.assign(container.style,{width:w+'px',height:Math.max(1,h-ph)+'px',right:'0',bottom:ph+'px'});}
   else{const pw=Math.min(385,Math.max(288,Math.round(w*.32)));Object.assign(pane.style,{top:'0',width:pw+'px',height:'auto',borderLeft:'1px solid #48616e',borderTop:'0'});Object.assign(container.style,{width:Math.max(1,w-pw)+'px',height:h+'px',right:pw+'px',bottom:'0'});}
   engine.resize?.();
  }
  function frameCamera(){
   item.pivot.getWorldPosition(center);item.stand.getWorldQuaternion(quat);
   // Look along the table's front normal, slightly from above; no player teleport.
   direction.set(0,.23,1).applyQuaternion(quat).normalize();
   preview.aspect=Math.max(.1,container.clientWidth/Math.max(1,container.clientHeight));
   const vertical=THREE.MathUtils.degToRad(preview.fov)*.5,horizontal=Math.atan(Math.tan(vertical)*preview.aspect),half=Math.min(vertical,horizontal);
   const radius=Math.max(.37,item.r*item.target*1.16);
   const distance=radius/Math.sin(half*.76)+.08;
   preview.position.copy(center).addScaledVector(direction,distance);
   preview.lookAt(center);preview.updateProjectionMatrix();preview.updateMatrixWorld(true);
  }
  const wrapped=function(scene,camera,...args){
   if(active===item&&scene===engine.scene&&camera===engine.camera){frameCamera();return oldRender.call(this,scene,preview,...args);}
   return oldRender.call(this,scene,camera,...args);
  };
  function onKey(event){if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();close();}else if(event.key==='Tab'){event.preventDefault();closeButton.focus();}}
  function close(resume=true){
   if(closeActive!==close)return;closeActive=null;active=null;
   if(engine.researchClose===close)engine.researchClose=null;
   if(renderer.render===wrapped)renderer.render=oldRender;
   window.removeEventListener('resize',layout);document.removeEventListener('keydown',onKey,true);pane.remove();
   for(const k of keys)container.style[k]=saved[k];engine.resize?.();onClose(item);
   engine.dialogOpen=false;engine.syncHUD();if(resume&&engine.canMove)engine.captureMouse();
  }
  active=item;closeActive=close;engine.researchClose=close;engine.dialogOpen=true;engine.releaseMouse();engine.syncHUD();
  document.body.append(pane);renderer.render=wrapped;layout();window.addEventListener('resize',layout);document.addEventListener('keydown',onKey,true);closeButton.onclick=()=>close();closeButton.focus({preventScroll:true});return true;
 }
 return {open,close:(resume=true)=>closeActive?.(resume),dispose(){closeActive?.(false);},get active(){return active;}};
}
