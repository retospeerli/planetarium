// A small domain-specific block puzzle. No executable user JavaScript.
// Independent commands and two nested branch slots can be rearranged.
export const COMMANDS={
 init:{label:'Roboter initialisieren',kind:'control'},
 turn:{label:'90° nach links drehen',kind:'motion'},
 lower:{label:'Sensorkopf senken bis Rover erkannt',kind:'sensor'},
 scan:{label:'Analyse starten',kind:'sensor'},
 condition:{label:'Wenn Schaden erkannt',kind:'control'},
 panel:{label:'Solarpanel ersetzen',kind:'motion'},
 motor:{label:'Motor reparieren',kind:'motion'},
 confirm:{label:'Einsatzbereitschaft bestätigen',kind:'sensor'}
};
export const SOLUTION={main:['init','turn','lower','scan','condition'],yes:['panel','motor'],no:['confirm']};
export function validateProgram(program){
 return Object.keys(SOLUTION).every(k=>Array.isArray(program[k])&&program[k].length===SOLUTION[k].length&&SOLUTION[k].every((v,i)=>program[k][i]===v));
}
export function executionSteps(program,damaged){if(!validateProgram(program))return null;return [...program.main.slice(0,-1),...program[damaged?'yes':'no']];}
