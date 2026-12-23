// Three independently sealed workplaces, one sample per hatch, four possible samples.
export const LUNAR_HATCH_CAPACITIES=Object.freeze([1,1,1]);
export function createLunarMission(sampleCount=4,capacities=LUNAR_HATCH_CAPACITIES){
 const assigned=new Map(),received=new Set(),analyzed=new Set();
 const required=capacities.reduce((sum,n)=>sum+n,0);
 if(required>sampleCount||capacities.some(n=>n!==1))throw new Error('Unpassende Probenluken-Kapazität');
 const valid=id=>Number.isInteger(id)&&id>=0&&id<sampleCount;
 const count=hatch=>[...assigned.values()].filter(h=>h===hatch).length;
 return {
  required,capacity:hatch=>capacities[hatch]??0,count,
  sampleAt(hatch){for(const [id,h] of assigned)if(h===hatch&&received.has(id))return id;return null;},
  reserve(hatch,id){
   if(!valid(id)||assigned.has(id)||count(hatch)>=(capacities[hatch]??0))return false;
   assigned.set(id,hatch);return true;
  },
  receive(id){if(!assigned.has(id)||received.has(id))return false;received.add(id);return true;},
  analyze(hatch){if(received.size!==required||analyzed.has(hatch)||this.sampleAt(hatch)===null)return false;analyzed.add(hatch);return true;},
  isAnalyzed:hatch=>analyzed.has(hatch),
  get reserved(){return assigned.size;},
  get delivered(){return received.size;},
  get usedHatches(){return new Set([...received].map(id=>assigned.get(id))).size;},
  get analyses(){return analyzed.size;},
  get complete(){return received.size===required&&analyzed.size===capacities.length;}
 };
}
