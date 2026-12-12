// Astronomie-Escape-Room V1.00 – Level 1: Erde, Tag und Nacht und weitere Himmelsobjekte.
// Vorläufiger Platzhalter: Erde, Tag und Nacht; Meteore, Kometen, Sterne und weitere Himmelsobjekte.
// Keine Rätsel oder Modelle vorwegnehmen. Der normale Türübergang bleibt testbar.
export const INSTRUCTIONS = 'Level 1 · Erde, Tag und Nacht und weitere Himmelsobjekte. Dieses Level ist noch in Entwicklung. Für den Test der Grundstruktur öffnet sich die Tür automatisch.';
export const PLACEHOLDER = true;
export function buildLevel(engine) {
  engine.setTask('lab', 'Level 1 – in Entwicklung (Platzhalter).');
  engine.setUpdate(() => {
    if (engine.completeLevel()) engine.setUpdate(null);
  });
}
