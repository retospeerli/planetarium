// Spatial guidance: prefer the closest unfinished available task, not a fixed order.
// Only callers decide dependencies (e.g. safety or the final gate).
export function nearestTask(position,tasks,fallback='Erkunde den Raum.'){
 const candidates=tasks.filter(t=>!t.done?.()&&(t.available?.()??true));
 let best=null,distance=Infinity;
 for(const t of candidates){const d=Math.hypot(position.x-t.x,position.z-t.z);if(d<distance){best=t;distance=d;}}
 return best?(typeof best.text==='function'?best.text():best.text):fallback;
}
export function observationTasks(engine,entries,seconds=1.4){
 const seen=new Set(),times=new Map();let previous=performance.now();
 const tasks=entries.map((t,i)=>({...t,done:()=>seen.has(i)}));
 return {tasks,get complete(){return seen.size===tasks.length;},get count(){return seen.size;},
  visit(i){seen.add(i);},update(){
   const now=performance.now(),dt=Math.min(.25,Math.max(0,(now-previous)/1000));previous=now;
   const p=engine.camera.position;for(let i=0;i<tasks.length;i++){const t=tasks[i];if(t.action||seen.has(i))continue;
    if(Math.hypot(p.x-t.x,p.z-t.z)<(t.radius??2.4)){const n=(times.get(i)??0)+dt;times.set(i,n);if(n>=seconds)seen.add(i);}else times.set(i,0);}
  }};
}
