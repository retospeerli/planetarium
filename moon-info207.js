// Eigene Lehrtexte, schweizerische Schreibweise, für die Primarschule.
// Sachliche Grundlagen: https://science.nasa.gov/solar-system/moons/facts/
// https://science.nasa.gov/mars/moons/ ; https://science.nasa.gov/jupiter/moons/
// https://science.nasa.gov/saturn/moons/ ; https://ssd.jpl.nasa.gov/sats/elem/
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
 * Non-modal split view. The original moon stays in the laboratory and is
 * selected with the ordinary engine raycast a second time to close the info.
 * Never change the camera orientation, pointer lock or dialog state.
 */
export function createMoonInfo(engine,{onClose=()=>{}}={}){
 let active=null,closeActive=null;
 function open(item){
  const data=MOON_INFO[item.name];
  if(!data||engine.dialogOpen||engine.state!=='playing')return false;
  if(active===item){closeActive?.();return true;}
  closeActive?.();
  const container=engine.container;
  const keys=['width','height','right','bottom'],saved=Object.fromEntries(keys.map(k=>[k,container.style[k]]));
  const pane=el('aside','', 'position:fixed;z-index:5;right:0;top:0;bottom:0;box-sizing:border-box;background:linear-gradient(155deg,#1c2b35,#111d26);color:#e8f2f4;border-left:1px solid #48616e;overflow:auto;padding:clamp(16px,2.2vw,27px);font:16px/1.58 system-ui,sans-serif;');
  pane.className='moon-info197';pane.setAttribute('role','complementary');pane.setAttribute('aria-label',item.name+' · Mondinformationen');
  const titleBox=el('div');titleBox.append(el('div','Mond von '+data.planet,'color:#8cd6e3;font-size:13px;font-weight:650;letter-spacing:.03em;'),el('h2',item.name,'margin:2px 0 12px;font-size:clamp(23px,3vw,34px);line-height:1.15;'));
  const facts=el('dl','','display:grid;grid-template-columns:1fr;gap:2px;margin:7px 0 18px;padding:12px 14px;border-radius:9px;background:#0c1922;border:1px solid #40535d;');
  facts.append(el('dt','Durchmesser','color:#9bb8c4;font-size:13px;'),el('dd',data.diameter,'margin:0 0 8px;font-weight:700;font-size:18px;'),el('dt','Ein Umlauf um den Planeten','color:#9bb8c4;font-size:13px;'),el('dd',data.period,'margin:0;font-weight:700;font-size:18px;'));
  const description=el('p',data.description,'margin:0 0 16px;line-height:1.58;');
  const highlight=el('div','','border-left:3px solid #6ac0e6;padding:6px 0 6px 13px;margin:0 0 15px;');highlight.append(el('strong','Wusstest du?','color:#addff1;display:block;margin-bottom:5px;'),el('p',data.feature,'margin:0;line-height:1.52;'));
  const hint=el('p','Klicke erneut auf den Mond, um ihn zu verkleinern.','font-size:13px;color:#9bb8c4;line-height:1.45;margin:18px 0 0;');
  pane.append(titleBox,facts,description,highlight,hint);
  // HUD coordinates must follow the actual 3D viewport: the central
  // raycast and crosshair remain perfectly aligned with each other.
  const hudProps={
   crosshair:['left','top'],reachHint:['left','top'],captureHint:['left','bottom','maxWidth'],
   taskBanner:['left','width'],rideBanner:['left','width'],
   reset:['right'],masterReturn:['right'],masterSkip:['right'],rewardHome:['right']
  };
  const hud=Object.entries(hudProps).flatMap(([id,props])=>{
   const node=document.getElementById(id);return node?[{id,node,saved:Object.fromEntries(props.map(k=>[k,node.style[k]]))}]:[];
  });
  function changeHUD(id,values){const h=hud.find(o=>o.id===id);if(h)Object.assign(h.node.style,values);}
  function layout(){
   const w=window.innerWidth,h=window.innerHeight,stacked=w<680;
   const ph=stacked?Math.min(Math.round(h*.47),375):0;
   const pw=stacked?0:Math.min(385,Math.max(288,Math.round(w*.32)));
   if(stacked){Object.assign(pane.style,{top:'auto',width:'100%',height:ph+'px',borderLeft:'0',borderTop:'1px solid #48616e'});}
   else{Object.assign(pane.style,{top:'0',width:pw+'px',height:'auto',borderLeft:'1px solid #48616e',borderTop:'0'});}
   const vw=Math.max(1,w-pw),vh=Math.max(1,h-ph);
   Object.assign(container.style,{width:vw+'px',height:vh+'px',right:pw+'px',bottom:ph+'px'});
   const left=vw/2+'px';
   changeHUD('crosshair',{left,top:vh/2+'px'});changeHUD('reachHint',{left,top:vh/2+23+'px'});
   changeHUD('captureHint',{left,bottom:ph+24+'px',maxWidth:Math.max(1,vw-24)+'px'});
   for(const id of ['taskBanner','rideBanner'])changeHUD(id,{left,width:Math.max(1,Math.min(640,vw-(vw>=680?340:24)))+'px'});
   for(const id of ['reset','masterReturn','masterSkip','rewardHome'])changeHUD(id,{right:pw+16+'px'});
   engine.resize?.();
  }
  function onWheel(event){
   if(!engine.held&&pane.scrollHeight>pane.clientHeight){event.preventDefault();pane.scrollTop+=event.deltaY;}
  }
  function close(){
   if(closeActive!==close)return;closeActive=null;active=null;
   window.removeEventListener('resize',layout);engine.canvas.removeEventListener('wheel',onWheel);pane.remove();
   for(const k of keys)container.style[k]=saved[k];
   for(const h of hud)Object.assign(h.node.style,h.saved);
   engine.resize?.();onClose(item);
  }
  active=item;closeActive=close;
  document.body.append(pane);layout();window.addEventListener('resize',layout);
  engine.canvas.addEventListener('wheel',onWheel,{passive:false});
  return true;
 }
 return {open,close:()=>closeActive?.(),dispose(){closeActive?.();},get active(){return active;}};
}
