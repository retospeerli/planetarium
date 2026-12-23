// Four samples, three independent exterior vacuum-transfer hatches.
// The fixed capacities ensure there is no way to exhaust all four samples
// without using all three hatches. IDs are indices (A-D), not model filenames.
export const LUNAR_HATCH_CAPACITIES=Object.freeze([2,1,1]);
export function createLunarMission(sampleCount=4,capacities=LUNAR_HATCH_CAPACITIES){
 const assigned=new Map(),received=new Set(),analyzed=new Set();
 if(capacities.reduce((sum,n)=>sum+n,0)!==sampleCount)throw new Error('Unpassende Probenluken-Kapazität');
 const valid=id=>Number.isInteger(id)&&id>=0&&id<sampleCount;
 const count=hatch=>[...assigned.values()].filter(h=>h===hatch).length;
 return {
  capacity:hatch=>capacities[hatch]??0,count,
  reserve(hatch,id){
   if(!valid(id)||assigned.has(id)||count(hatch)>=(capacities[hatch]??0))return false;
   assigned.set(id,hatch);return true;
  },
  receive(id){if(!assigned.has(id)||received.has(id))return false;received.add(id);return true;},
  analyze(id){
   // The field mission finishes first; only then is the interior lab task
   // activated. Click each separate analysis field exactly once.
   if(received.size!==sampleCount||!received.has(id)||analyzed.has(id))return false;
   analyzed.add(id);return true;
  },
  isAnalyzed:id=>analyzed.has(id),
  get delivered(){return received.size;},
  get usedHatches(){return new Set([...received].map(id=>assigned.get(id))).size;},
  get analyses(){return analyzed.size;},
  get complete(){return received.size===sampleCount&&analyzed.size===sampleCount&&new Set(assigned.values()).size===capacities.length;}
 };
}
