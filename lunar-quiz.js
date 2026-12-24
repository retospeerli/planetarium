// Three independent learning checks in the pressurised departure corridor.
// Completion is monotonic, but existing pressure-door switches stay separate.
const q=(prompt,correct,...wrong)=>({prompt,correct:'a',options:[{id:'a',label:correct},...wrong.map((label,i)=>({id:String.fromCharCode(98+i),label}))]});
export const LUNAR_QUIZZES=[
 {title:'Mondgestein und Energie',items:[
  q('Wie entstand der Mond nach der heute führenden Erklärung?','Theia stiess mit der jungen Erde zusammen. Aus Trümmern entstand der Mond.','Die schnell rotierende junge Erde schleuderte Material ab. Daraus bildete sich der Mond.','Der Mond entstand unabhängig von der Erde und wurde später von ihr eingefangen.'),
  q('Was verraten die Mondgesteine über seine Geschichte?','Viele Bestandteile ähneln denen der Erde; erstarrtes Gestein und Einschläge erzählen seine Geschichte.','Ihre Zusammensetzung zeigt, dass der Mond aus ganz anderem Ausgangsmaterial als die Erde entstand.','Die Mondgesteine entstanden alle zur gleichen Zeit und blieben seitdem weitgehend unverändert.'),
  q('Wozu dienen die Solarpanele der Mondbasis?','Sie wandeln Sonnenlicht in elektrische Energie um.','Sie wandeln die Wärme der Sonne in elektrische Energie um.','Sie speichern Sonnenlicht als chemische Energie für die Mondnacht.'),
  q('Weshalb werden die Solarpanele zur Sonne ausgerichtet?','So können sie möglichst viel Sonnenlicht aufnehmen.','So können sie sich gleichmässig erwärmen und dadurch mehr Strom liefern.','So bleiben sie bei Sonnenschein kühler und arbeiten effizienter.')
 ]},
 {title:'Gravitation und Luftwiderstand',items:[
  q('Was bewirkt die Gravitation?','Massen ziehen sich gegenseitig an.','Massen werden nur von grösseren Körpern angezogen.','Nur unterschiedlich schwere Körper ziehen sich an.'),
  q('Wie stark ist die Schwerkraft an der Mondoberfläche im Vergleich zur Erde?','Etwa ein Sechstel.','Etwa ein Drittel.','Etwa die Hälfte.'),
  q('Warum schwebt die Feder im Labor länger als der Hammer?','Die Luft bremst die Feder im Verhältnis zu ihrer Masse stärker.','Die kleinere Masse der Feder führt zu einer geringeren Fallbeschleunigung.','Die grössere Oberfläche der Feder verringert die Gravitationskraft auf sie.'),
  q('Was geschieht, wenn Hammer und Feder draussen gleichzeitig aus gleicher Höhe losgelassen werden?','Beide erreichen gleichzeitig den Boden.','Der Hammer erreicht den Boden zuerst.','Die Feder erreicht den Boden zuerst.'),
  q('Warum kannst du auf dem Mond bei gleicher Absprunggeschwindigkeit höher springen?','Die geringere Gravitation bremst dich beim Aufsteigen weniger stark.','Die geringere Gewichtskraft bewirkt, dass dein Körper weniger Masse hat.','Die Absprungkraft wirkt während des gesamten Flugs auf dem Mond weiter.')
 ]},
 {title:'Apollo und der Weg zum Mond',items:[
  q('Welcher US-Präsident machte die bemannte Mondlandung zum grossen nationalen Ziel?','John F. Kennedy','Lyndon B. Johnson','Richard Nixon'),
  q('Welche Mission brachte 1969 erstmals Menschen auf die Mondoberfläche?','Apollo 11','Apollo 10','Apollo 12'),
  q('Welche Astronauten betraten dabei den Mond?','Neil Armstrong und Buzz Aldrin','Neil Armstrong und Michael Collins','Buzz Aldrin und Michael Collins'),
  q('Welche Trägerrakete startete Apollo 11 von der Erde?','Saturn V','Saturn IB','Titan III'),
  q('Wie viele erfolgreiche bemannte Mondlandungen gab es im Apollo-Programm?','Sechs','Fünf','Sieben')
 ]}
];
export function createDepartureQuiz(){
 const solved=[false,false,false];
 return {solved,available(i,ready,passed){return ready&&i>=0&&i<3&&(i===0||passed[i-1]&&solved[i-1]);},
  submit(i,answers,ready,passed){if(!this.available(i,ready,passed)||!LUNAR_QUIZZES[i].items.every((item,j)=>answers[j]===item.correct))return false;solved[i]=true;return true;},
  get complete(){return solved.every(Boolean);}
 };
}
