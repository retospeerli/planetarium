// Domain-specific programming puzzle. Every command is a free movable block.
// A program is valid only as one connected stack with explicit branching.
export const COMMANDS={
 init:{label:'Roboter initialisieren',kind:'control'},
 turn:{label:'90° nach links drehen',kind:'motion'},
 lower:{label:'Sensorkopf senken bis Rover erkannt',kind:'sensor'},
 scan:{label:'Analyse starten',kind:'sensor'},
 condition:{label:'Wenn Schaden erkannt',kind:'control'},
 panel:{label:'Solarpanel ersetzen',kind:'motion'},
 motor:{label:'Motor reparieren',kind:'motion'},
 otherwise:{label:'Sonst',kind:'control'},
 confirm:{label:'Einsatzbereitschaft bestätigen',kind:'sensor'},
 end:{label:'Programm beenden',kind:'control'}
};
export const ORDER=['init','turn','lower','scan','condition','panel','motor','otherwise','confirm','end'];
export const SOLUTION={stacks:[{x:35,y:35,ids:ORDER}]};
export function validateProgram(program){const s=program?.stacks;return Array.isArray(s)&&s.length===1&&Array.isArray(s[0].ids)&&s[0].ids.length===ORDER.length&&ORDER.every((v,i)=>s[0].ids[i]===v);}
export function executionSteps(program,damaged){if(!validateProgram(program))return null;return [...ORDER.slice(0,4),...(damaged?['panel','motor']:['confirm'])];}
// Distances measured in CSS pixels, in scrolling workspace coordinates.
export function snapCandidate(stacks,drag,threshold=28){
 let best=null;
 for(const s of stacks){if(s===drag)continue;
  const above=Math.hypot(drag.x-s.x,drag.y+drag.ids.length*42-s.y);if(above<=threshold&&(!best||above<best.distance))best={s,i:0,distance:above,above:true};
  for(let i=0;i<=s.ids.length;i++){const distance=Math.hypot(drag.x-s.x,drag.y-(s.y+i*42));if(distance<=threshold&&(!best||distance<best.distance))best={s,i,distance};}
 }
 return best;
}
