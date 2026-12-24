// Mars training expedition. A simulated short storm is not a literal
// meteorological timescale. Outside tasks become available only after shelter.
import {createMarsMission,SOJOURNER_RETURN} from './mars-layout.js?v=1.46';
export const WARNING_SECONDS=11, STORM_SECONDS=26, CLEAR_SECONDS=5;
export const STAGE={OUTBOUND:'greenhouses',WARNING:'warning',STORM:'storm',CLEAR:'clearing',RETURN:'return',FIELD:'field'};
export function createMarsExpedition(){
 const data=createMarsMission();let phase=STAGE.OUTBOUND,time=0,sheltered=false,mast=false,sojourner='ground',repaired=false,radio=false;const irrigation=[false,false];
 const transition=next=>{phase=next;time=0;};
 return {
  seen:data.seen,solar:data.solar,irrigation,
  checkIrrigation(i){if(this.field&&i>=0&&i<irrigation.length)irrigation[i]=true;},
  get phase(){return phase;},get time(){return time;},get sheltered(){return sheltered;},
  get stormStrength(){return phase===STAGE.WARNING?.18*Math.min(1,time/WARNING_SECONDS):phase===STAGE.STORM?Math.min(1,.18+time/4):phase===STAGE.CLEAR?1-Math.min(1,time/CLEAR_SECONDS):0;},
  get field(){return phase===STAGE.FIELD;},get mastRaised(){return mast;},get sojourner(){return sojourner;},get radioReady(){return radio;},get repaired(){return repaired;},
  update(dt,{outside=false,worn=false,greenhouse=false,safe=false}={}){
   if(!Number.isFinite(dt)||dt<=0)return;time+=dt;
   if(phase===STAGE.OUTBOUND&&outside&&worn&&greenhouse)transition(STAGE.WARNING);
   if(phase===STAGE.WARNING||phase===STAGE.STORM){if(safe)sheltered=true;}
   if(phase===STAGE.WARNING&&time>=WARNING_SECONDS)transition(STAGE.STORM);
   if(phase===STAGE.STORM&&time>=STORM_SECONDS&&sheltered&&safe)transition(STAGE.CLEAR);
   if(phase===STAGE.CLEAR&&time>=CLEAR_SECONDS)transition(STAGE.RETURN);
   if(phase===STAGE.RETURN&&outside&&worn)transition(STAGE.FIELD);
  },
  visit(name){if(this.field)data.visit(name);},
  repair(i){if(this.field)data.repair(i);},
  setMast(deployed){if(this.field&&deployed)mast=true;},
  recover(){if(!this.field||!['ground','repaired'].includes(sojourner))return false;sojourner='carried';data.visit('Sojourner');return true;},
  release(target=null){if(sojourner!=='carried')return false;sojourner=repaired&&target&&Math.hypot(target.x-SOJOURNER_RETURN.x,target.z-SOJOURNER_RETURN.z)<=SOJOURNER_RETURN.r?'returned':'ground';return true;},
  deposit(safe){if(!safe||sojourner!=='carried')return false;sojourner=repaired?'repaired':'bench';return true;},
  startRepair(){if(sojourner!=='bench')return false;sojourner='repairing';return true;},
  finishRepair(){if(sojourner!=='repairing')return false;sojourner='repaired';repaired=true;return true;},
  enableRadio(){if(!this.field)return false;radio=true;return true;},
  get fieldReady(){return this.field&&data.fieldReady&&mast&&sojourner==='returned'&&radio&&irrigation.every(Boolean);},
  get complete(){return this.fieldReady&&data.complete;},
  review(answers){return this.fieldReady&&data.review(answers);}
 };
}
