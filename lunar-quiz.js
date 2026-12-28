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
 {title:'Apollo, Raumanzug und der Weg zum Mond',items:[
  q('Welcher US-Präsident machte die bemannte Mondlandung zum grossen nationalen Ziel?','John F. Kennedy','Lyndon B. Johnson','Richard Nixon'),
  q('Welche Mission brachte 1969 erstmals Menschen auf die Mondoberfläche?','Apollo 11','Apollo 10','Apollo 12'),
  q('Welche Astronauten betraten dabei den Mond?','Neil Armstrong und Buzz Aldrin','Neil Armstrong und Michael Collins','Buzz Aldrin und Michael Collins'),
  q('Welche Trägerrakete startete Apollo 11 von der Erde?','Saturn V','Saturn IB','Titan III'),
  q('Wie viele erfolgreiche bemannte Mondlandungen gab es im Apollo-Programm?','Sechs','Fünf','Sieben'),
  q('Weshalb gibt es auf dem Mondglobus keinen Landepin für Apollo 13?','Die Landung wurde nach einem Unfall abgebrochen.','Apollo 13 war eine erfolgreiche Landemission auf der Mondrückseite.','Apollo 13 war nur für einen Test in der Erdumlaufbahn vorgesehen.'),
  q('Welche Aufgabe erfüllte das Apollo-Servicemodul?','Es lieferte unter anderem Antrieb, Sauerstoff und elektrische Energie.','Es war der Wohnraum der drei Astronauten und landete mit Fallschirmen.','Es landete auf dem Mond und brachte zwei Astronauten zurück zur Umlaufbahn.'),
  q('Welcher Teil des Apollo-Raumschiffs kehrte mit den drei Astronauten zur Erde zurück?','Die Kommandokapsel mit Hitzeschild.','Das ganze Kommando- und Servicemodul.','Die obere Stufe der Mondlandefähre.'),
  q('Warum braucht ein Astronaut auf dem Mond einen druckdichten Raumanzug?','Er hält den nötigen Druck und Sauerstoff um den Körper und schützt vor der Umgebung.','Er erhöht den Luftdruck auf dem Mond in der direkten Umgebung des Astronauten.','Er hält den Sauerstoff in den Lungen, lässt aber das Vakuum an den übrigen Körper.'),
  q('Ein Velopneu hat 3 bar Überdruck. Der Apollo-Raumanzug hatte auf dem Mond rund 0,25 bar Innendruck. Welcher Druckunterschied ist grösser?','Der Velopneu: 3 bar gegenüber etwa 0,25 bar beim Raumanzug.','Der Raumanzug: Auf dem Mond fehlt der Aussendruck vollständig.','Beide haben gleich viel Druckunterschied, weil beide gasdicht sind.'),
  q('Warum platzt ein Mensch nicht wie ein Ballon, wenn der Aussendruck fehlt?','Haut, Gewebe und Blutgefässe halten ihn zusammen; das Vakuum ist dennoch lebensgefährlich.','Der Körper ist innen vollständig mit Luft gefüllt, die entweichen kann.','Die geringe Schwerkraft im Vakuum gleicht den Druckunterschied aus.')
 ]}
];
export function createDepartureQuiz(){
 const solved=[false,false,false];
 return {solved,available(i,ready,passed){return ready&&i>=0&&i<3&&(i===0||passed[i-1]&&solved[i-1]);},
  submit(i,answers,ready,passed){if(!this.available(i,ready,passed)||!LUNAR_QUIZZES[i].items.every((item,j)=>answers[j]===item.correct))return false;solved[i]=true;return true;},
  get complete(){return solved.every(Boolean);}
 };
}
