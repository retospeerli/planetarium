export const LAUNCH_QUIZ=[
 ['Was zeigt der Mars-Aussendruck von rund 0,64 kPa?',['Die Atmosphäre ist sehr dünn, aber vorhanden.','Die Atmosphäre hat fast den gleichen Druck wie die Erde.','Der Aussendruck ist im Sonnenschein etwa gleich wie im Habitat.']],
 ['Weshalb muss man bei einem Staubsturm die Solarzellen prüfen?',['Der Staub kann die Lichtzufuhr zu Solarzellen vermindern.','Die dünne Luft erhöht die Spannung der Solarzellen.','Die Solarzellen verlieren bei Wind ihre elektrische Ladung.']],
 ['Warum stehen die Pflanzen in einem druckdichten Gewächshaus?',['Damit Luftdruck, Temperatur und Wasser kontrolliert bleiben.','Damit Marsluft ohne Druckregelung direkt zu den Wurzeln gelangt.','Damit nur das Sonnenlicht, nicht aber die Wärme eindringt.']],
 ['Welcher Schritt folgt im Cobot-Programm, nachdem der Sensor den Rover erkannt hat?',['Die Analyse starten und abhängig vom Befund handeln.','Die Reparatur beginnen und erst danach den Schaden untersuchen.','Den Motor einschalten und danach den Sensor initialisieren.']]
].map(([prompt,options])=>({type:'choice',prompt,options:options.map((label,i)=>({id:String(i),label})),correct:'0'}));
