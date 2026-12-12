# Astronomie-Escape-Room V1.00

Eigenständiges GitHub-Pages-Projekt auf Basis von Optik-Labor V5.25. Das ursprüngliche Projekt wird nicht verändert.

## Level
- `level0.js`: ursprüngliches Tutorial; nur Projektbezeichnung angepasst.
- `level1.js`: Platzhalter für Erde, Tag/Nacht, weitere Himmelsobjekte (Meteore, Kometen, Sterne usw.). Bilder oder 3D-Objekte; Kometen als 3D-Modell nur mit räumlichem, semitransparentem Schweif.
- `level2.js`: byteidentische Kopie von `level3.js` der V5.25 (Planetarium, inklusive Mitfahrmodus). Die ursprünglichen Asset-Pfade und das bisherige Recherche-Wiki bleiben erhalten.
- `level3.js`: Platzhalter für Planeten: Grössenverhältnisse und separate Darstellung von Reihenfolge und relativen Distanzen mit verkleinerten, nicht distanzmassstäblichen Planetenkörpern.

Level 1 und 3 öffnen zu Testzwecken automatisch die Tür. Keine fertigen Forschungsaufträge. Das normale Durchschreiten der Tür und das Zugangssystem bleiben aktiv. Neue astronomische Zugangswörter; die Vigenère-Mechanik ist unverändert. `engine.js` ist bis auf Projektbeschriftung und Levelanzahl unverändert.

## GitHub Pages
ZIP entpacken, alle Dateien und Ordner in das Hauptverzeichnis eines eigenen Repositorys kopieren, GitHub Pages für den Branch `main`, Ordner `/ (root)` aktivieren. Three.js wird wie im Original über das CDN geladen.

## Vorhandene Medien
Sämtliche Assets des gelieferten ZIP sind enthalten. `assets/video3.mp4`, `assets/mondphasen.jpg` und optionale Originaltexturen im Ordner `textures/` lagen im Ausgangsarchiv nicht vor; die ursprünglichen Pfade und vorhandenen Fallbacks wurden belassen. Siehe `textures/README.txt`. Bei vorhandenem Originalvideo und Sternkarten diese unter den bisherigen Dateinamen ergänzen. Das Planetarium wurde nicht astronomisch neu kalibriert; die bisherigen didaktischen Modellvereinfachungen bleiben bestehen.

## Prüfungen
JS-Syntax sämtlicher Module und des HTML-Modulskripts, Modulpfade, Zugangscode-Rundlauf für alle drei Levels und Platzhalter-Ablauf mit Test-Engine erfolgreich geprüft. Planetarium und Originalmedien per Bytevergleich geprüft. Kein vollständiger WebGL-Browsertest: CDN in der Testumgebung nicht erreichbar.
