// Three independent learning checks in the pressurised departure corridor.
// Completion is monotonic, but existing pressure-door switches stay separate.
const q=(prompt,correct,...wrong)=>({prompt,correct:'a',options:[{id:'a',label:correct},...wrong.map((label,i)=>({id:String.fromCharCode(98+i),label}))]});
export const LUNAR_QUIZZES=[
 {title:'Mondgestein und Energie',items:[
  q('Wie entstand der Mond nach der heute führenden Erklärung?','Theia stiess mit der jungen Erde zusammen. Aus Trümmern entstand der Mond.','Die Sonne stiess einen fertigen Mond aus.','Der Mond entstand aus gefrorener Luft.'),
  q('Was verraten die Mondgesteine über seine Geschichte?','Viele Bestandteile ähneln denen der Erde; erstarrtes Gestein und Einschläge erzählen seine Geschichte.','Der Mond besteht hauptsächlich aus Eis.','Alle Mondgesteine sind gleich alt und gleich aufgebaut.'),
  q('Wozu dienen die Solarpanele der Mondbasis?','Sie wandeln Sonnenlicht in elektrische Energie um.','Sie erzeugen Sauerstoff aus Mondstaub.','Sie sammeln die Wärme der Mondnacht.'),
  q('Weshalb werden die Solarpanele zur Sonne ausgerichtet?','So können sie möglichst viel Sonnenlicht aufnehmen.','Damit ihr Schatten möglichst lang wird.','Damit sie die Mondgravitation verringern.')
 ]},
 {title:'Gravitation und Luftwiderstand',items:[
  q('Was bewirkt die Gravitation?','Massen ziehen sich gegenseitig an.','Luft drückt Gegenstände immer nach unten.','Nur die Sonne besitzt Gravitation.'),
  q('Wie stark ist die Schwerkraft an der Mondoberfläche im Vergleich zur Erde?','Etwa ein Sechstel.','Etwa doppelt so stark.','Genau gleich stark.'),
  q('Warum schwebt die Feder im Labor länger als der Hammer?','Die Luft bremst die Feder im Verhältnis zu ihrer Masse stärker.','Die Feder wird von keiner Gravitation angezogen.','Im Labor ist die Gravitation für Federn schwächer.'),
  q('Was geschieht, wenn Hammer und Feder draussen gleichzeitig aus gleicher Höhe losgelassen werden?','Beide erreichen gleichzeitig den Boden.','Der Hammer erreicht den Boden zuerst.','Die Feder bleibt in der Luft stehen.'),
  q('Warum kannst du auf dem Mond bei gleicher Absprunggeschwindigkeit höher springen?','Die geringere Gravitation bremst dich beim Aufsteigen weniger stark.','Die Luft auf dem Mond hebt dich an.','Deine Masse verschwindet im Raumanzug.')
 ]},
 {title:'Apollo und der Weg zum Mond',items:[
  q('Welcher US-Präsident machte die bemannte Mondlandung zum grossen nationalen Ziel?','John F. Kennedy','Abraham Lincoln','Dwight D. Eisenhower'),
  q('Welche Mission brachte 1969 erstmals Menschen auf die Mondoberfläche?','Apollo 11','Apollo 8','Apollo 13'),
  q('Welche Astronauten betraten dabei den Mond?','Neil Armstrong und Buzz Aldrin','Michael Collins und Yuri Gagarin','John Glenn und Jim Lovell'),
  q('Welche Trägerrakete startete Apollo 11 von der Erde?','Saturn V','Langer Marsch 5','Space Shuttle'),
  q('Wie viele erfolgreiche bemannte Mondlandungen gab es im Apollo-Programm?','Sechs','Drei','Sieben')
 ]}
];
export function createDepartureQuiz(){
 const solved=[false,false,false];
 return {solved,available(i,ready,passed){return ready&&i>=0&&i<3&&(i===0||passed[i-1]&&solved[i-1]);},
  submit(i,answers,ready,passed){if(!this.available(i,ready,passed)||!LUNAR_QUIZZES[i].items.every((item,j)=>answers[j]===item.correct))return false;solved[i]=true;return true;},
  get complete(){return solved.every(Boolean);}
 };
}
