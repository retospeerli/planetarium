// Astronomie-Escape-Room V1.00 – Level 3: Planeten des Sonnensystems.
// Vorläufiger Platzhalter: Grössenverhältnisse sowie Reihenfolge und Distanzverhältnisse der Planeten.
// Keine Rätsel oder Modelle vorwegnehmen. Der normale Türübergang bleibt testbar.
export const INSTRUCTIONS = 'Level 3 · Planeten des Sonnensystems. Dieses Level ist noch in Entwicklung. Für den Test der Grundstruktur öffnet sich die Tür automatisch.';
export const PLACEHOLDER = true;
export function buildLevel(engine) {
  engine.setTask('lab', 'Level 3 – in Entwicklung (Platzhalter).');
  engine.setUpdate(() => {
    if (engine.completeLevel()) engine.setUpdate(null);
  });
}
