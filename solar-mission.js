// Level 3-only geometry and learning progress. No browser dependency.
import {PLANETS} from './solar-long-ephemeris.js';
// Mean radii in km (volume-equivalent sphere). The same factor applies to all 8.
export const RADII=Object.freeze({Sun:695700,Mercury:2439.4,Venus:6051.8,Earth:6371.0084,Mars:3389.5,Jupiter:69911,Saturn:58232,Uranus:25362,Neptune:24622});
// Equatorial radii from the same JPL table. Approximate each body by a
// volume-preserving oblate spheroid (rather than stretching a textured sphere).
export const EQUATORIAL=Object.freeze({Mercury:2440.53,Venus:6051.8,Earth:6378.1366,Mars:3396.19,Jupiter:71492,Saturn:60268,Uranus:25559,Neptune:24764});
export function shapeFactors(key){const q=EQUATORIAL[key]/RADII[key];return [q,1/(q*q),q];}
export const AXES=Object.freeze({Mercury:.38709843,Venus:.72332102,Earth:1.00000018,Mars:1.52371243,Jupiter:5.20248019,Saturn:9.54149883,Uranus:19.18797948,Neptune:30.06952752});
export const HALF=20,HALF_DEPTH=20.5,ROW_Z=15.2,ROW_Y=1.7,SIZE_SCALE=2.6/RADII.Jupiter;
// Reserve the maximum equatorial/ring extent plus a small separation.
// Tiny planets have space for their own 1.42 m name plates.
const rowExtent=PLANETS.map(k=>RADII[k]*SIZE_SCALE*shapeFactors(k)[0]*(k==='Saturn'?2.32:k==='Venus'?1.018:k==='Earth'?1.012:1));
const line=[0];for(let i=1;i<PLANETS.length;i++)line.push(line.at(-1)+Math.max(2.10,rowExtent[i-1]+rowExtent[i]+.70));
const center=(line.at(-1)+rowExtent.at(-1)-rowExtent[0])/2;
export const LINE_X=Object.freeze(line.map(x=>x-center));
export const ORBIT_AU_SCALE=16.15/AXES.Neptune;
export const ORBIT_RADII=Object.freeze(PLANETS.map(key=>AXES[key]*ORBIT_AU_SCALE));
export const ORBIT_MODEL_RADII=Object.freeze([.035,.056,.061,.048,.36,.28,.22,.22]);
export const ORBIT_CENTER=Object.freeze([0,1.65,-2.4]);
export const BELT_RADII=Object.freeze([2.1*ORBIT_AU_SCALE,3.3*ORBIT_AU_SCALE]);
export const LABEL_START_Z=ROW_Z-2.9;
export const LABEL_SLOT_Z=ROW_Z-.85;
export function labelOrder(rng=Math.random){const a=[...PLANETS];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}if(a.every((k,i)=>k===PLANETS[i]))[a[0],a[1]]=[a[1],a[0]];return a;}
export function createSolarMission(){
 const slots=Array(8).fill(null),quizzes=Array(9).fill(false);let named=false;
 return {slots,quizzes,get named(){return named;},get ready(){return named&&quizzes.every(Boolean);},
  get placed(){return slots.filter(Boolean).length;},get quizCount(){return quizzes.filter(Boolean).length;},
  remove(key){if(named)return false;const i=slots.indexOf(key);if(i!==-1)slots[i]=null;return true;},
  place(key,i){if(named||!PLANETS.includes(key)||!Number.isInteger(i)||i<0||i>=8||(slots[i]&&slots[i]!==key))return false;
   const old=slots.indexOf(key);if(old!==-1)slots[old]=null;slots[i]=key;
   if(slots.every((k,j)=>k===PLANETS[j]))named=true;return true;},
  quiz(i,answers,questions){if(!Number.isInteger(i)||i<0||i>=9||!Array.isArray(answers)||answers.length!==questions.length||!questions.every((q,j)=>q.correct===answers[j]))return false;
   quizzes[i]=true;return true;}
 };
}
// Three age-appropriate questions per planet. Answers shown only after the quiz.
// NASA Science planet fact pages, see README. All texts authored for this level.
const q=(prompt,options,correct)=>({type:'choice',prompt,options:options.map((label,i)=>({id:String(i),label})),correct:String(correct)});
export const STATION_KEYS=Object.freeze([...PLANETS,'Sun']);
export const REAL_SPEED=1/86400;
export const SPIN_LIMIT=.12; // days per real second; common cap preserves relative spin rates
export const spinSpeed=speed=>Math.min(speed,SPIN_LIMIT);
export const QUIZZES=Object.freeze({
 Sun:{name:'Sonne',fact:'Die Sonne ist ein Stern. Ihr Licht und ihre Wärme versorgen die Erde.',items:[
 q('Was ist die Sonne?',['Ein Stern','Ein Planet','Ein Mond'],0),
 q('Wie gross ist ihr Durchmesser ungefähr?',['1,39 Millionen Kilometer','12 742 Kilometer','3500 Kilometer'],0),
 q('Welcher Wochentag erinnert im Deutschen an die Sonne?',['Sonntag','Mittwoch','Montag'],0)]},
 Mercury:{name:'Merkur',fact:'Merkur trägt den Namen des römischen Götterboten. Er ist der kleinste Planet und braucht nur rund 88 Erdentage für einen Sonnenumlauf.',items:[
 q('Nach wem wurde Merkur benannt?',['Dem römischen Götterboten','Dem griechischen Himmelsgott','Der römischen Liebesgöttin'],0),
 q('Wie lange dauert ein Jahr auf Merkur ungefähr?',['88 Erdentage','365 Erdentage','12 Erdjahre'],0),
 q('Wie sieht Merkurs Oberfläche aus?',['Mit vielen Kratern','Aus dichten Wolken','Mit grossen Ozeanen'],0),
 q('Welcher französische Wochentag geht auf Merkur zurück?',['mercredi','lundi','vendredi'],0)]},
 Venus:{name:'Venus',fact:'Venus heisst nach der römischen Göttin der Liebe und Schönheit. Ihre dichte CO₂-Atmosphäre hält Wärme fest. Sie rotiert entgegengesetzt zu den meisten Planeten.',items:[
 q('Woher kommt der Name Venus?',['Von der römischen Göttin der Liebe und Schönheit','Vom römischen Kriegsgott','Von einem Meer auf der Erde'],0),
 q('Welcher Planet hat die heisseste Oberfläche?',['Merkur','Venus','Mars'],1),
 q('Warum ist Venus so heiss?',['Durch ihre dichte Atmosphäre und den Treibhauseffekt','Weil sie selbst ein Stern ist','Weil sie sich nicht dreht'],0),
 q('Welcher französische Wochentag geht auf Venus zurück?',['vendredi','mardi','jeudi'],0)]},
 Earth:{name:'Erde',fact:'Der Name Erde geht auf alte germanische Wörter für Boden oder Land zurück. Rund 71 % der Oberfläche sind mit Wasser bedeckt; die Erde hat einen natürlichen Mond.',items:[
 q('Woher stammt der Name Erde?',['Von alten Wörtern für Boden oder Land','Vom römischen Meeresgott','Von der Göttin der Liebe'],0),
 q('Wie viel der Erdoberfläche ist ungefähr von Wasser bedeckt?',['Ein Zehntel','Die Hälfte','Sieben Zehntel'],2),
 q('Wie lange dauert ein Umlauf der Erde um die Sonne?',['Etwa 24 Stunden','Etwa 365 Tage','Etwa 28 Tage'],1),
 q('Warum dauert ein Sonnentag etwas länger als eine Eigendrehung?',['Die Erde bewegt sich auch um die Sonne','Der Mond bremst sie jeden Mittag','Die Sonne erlischt kurz'],0)]},
 Mars:{name:'Mars',fact:'Mars ist nach dem römischen Kriegsgott benannt. Eisenoxide im Staub geben ihm seine rötliche Farbe. Seine beiden kleinen Monde heissen Phobos und Deimos.',items:[
 q('Wer gab Mars seinen Namen?',['Der römische Kriegsgott','Der römische Götterbote','Der römische Meeresgott'],0),
 q('Woher kommt die rote Farbe?',['Von Eisenoxiden im Gestein und Staub','Von flüssiger Lava überall','Von rotem Sonnenlicht'],0),
 q('Wie heissen die beiden Marsmonde?',['Phobos und Deimos','Europa und Io','Titan und Triton'],0),
 q('Welcher französische Wochentag geht auf Mars zurück?',['mardi','mercredi','lundi'],0)]},
 Jupiter:{name:'Jupiter',fact:'Jupiter ist nach dem obersten römischen Gott benannt. Er ist der grösste Planet. Sein Grosser Roter Fleck ist ein gewaltiger Sturm.',items:[
 q('Wer war Jupiter in der römischen Mythologie?',['Der oberste Gott','Der Meeresgott','Der Gott des Ackerbaus'],0),
 q('Was ist der Grosse Rote Fleck?',['Ein riesiger Sturm','Ein Berg aus Rost','Ein Einschlagkrater'],0),
 q('Woraus besteht Jupiter hauptsächlich?',['Wasserstoff und Helium','Eisen und Gestein','Flüssiges Wasser'],0),
 q('Welcher französische Wochentag geht auf Jupiter zurück?',['jeudi','vendredi','mardi'],0)]},
 Saturn:{name:'Saturn',fact:'Saturn trägt den Namen des römischen Gottes des Ackerbaus. Seine Ringe bestehen vor allem aus vielen einzelnen Eisstückchen. Ein Saturnjahr dauert ungefähr 29,5 Erdjahre.',items:[
 q('Woher stammt der Name Saturn?',['Vom römischen Gott des Ackerbaus','Vom griechischen Himmelsgott','Vom römischen Kriegsgott'],0),
 q('Woraus bestehen Saturns Ringe hauptsächlich?',['Aus Eisstückchen','Aus einem einzigen festen Felsring','Aus leuchtender Lava'],0),
 q('Wie lange braucht Saturn ungefähr für einen Umlauf?',['29,5 Erdjahre','29,5 Erdentage','88 Erdentage'],0),
 q('Welcher englische Wochentag trägt Saturns Namen?',['Saturday','Monday','Sunday'],0)]},
 Uranus:{name:'Uranus',fact:'Uranus ist nach dem griechischen Himmelsgott benannt. Seine Achse ist fast um 98° geneigt. Methan in seiner Atmosphäre absorbiert rotes Licht.',items:[
 q('Wer gab Uranus seinen Namen?',['Der griechische Himmelsgott','Der römische Kriegsgott','Der römische Götterbote'],0),
 q('Was ist an der Drehachse von Uranus besonders?',['Sie liegt fast in seiner Bahnebene','Sie steht genau senkrecht','Er hat keine Drehachse'],0),
 q('Welches Gas trägt zu seiner blaugrünen Farbe bei?',['Methan','Sauerstoff','Helium allein'],0),
 q('Warum hat Uranus keinen traditionellen Wochentag?',['Er wurde erst später entdeckt','Er dreht sich nicht','Er ist kein Planet'],0)]},
 Neptune:{name:'Neptun',fact:'Neptun ist nach dem römischen Meeresgott benannt. Er ist der äusserste der acht Planeten; ein Sonnenumlauf dauert rund 165 Erdjahre.',items:[
 q('Woher stammt der Name Neptun?',['Vom römischen Meeresgott','Vom römischen Gott des Ackerbaus','Vom griechischen Himmelsgott'],0),
 q('Wie lange dauert ein Neptunjahr ungefähr?',['165 Erdjahre','12 Erdjahre','Ein Erdjahr'],0),
 q('Was gibt es in Neptuns Atmosphäre?',['Sehr schnelle Winde','Eine atembare Luft wie auf der Erde','Keine Bewegung'],0),
 q('Warum hat Neptun keinen traditionellen Wochentag?',['Er wurde erst später entdeckt','Er hat keine Umlaufbahn','Er ist der kleinste Planet'],0)]}
});
export function shuffledOptions(items){return items.map(item=>{const options=[...item.options];for(let i=options.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[options[i],options[j]]=[options[j],options[i]];}return {...item,options};});}
