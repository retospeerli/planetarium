import * as THREE from 'three';
// Fixed light count: no shader recompiles when the player crosses rooms.
// Most point lights have 2–7 m influence, but Three evaluates every visible
// light for every pixel, even for fragments outside its radius.
export function createMarsLightBudget(root,camera,{limit=9}={}){
 const sources=[];
 root.updateMatrixWorld(true);
 root.traverse(o=>{if(o.isPointLight&&o.visible&&!o.castShadow){sources.push({light:o,visible:o.visible,p:o.getWorldPosition(new THREE.Vector3()),score:0});o.visible=false;}});
 const pool=new THREE.Group();pool.name='Mars · lokale Lichtquellen';
 for(let i=0;i<Math.min(limit,sources.length);i++){const l=new THREE.PointLight(0xffffff,0,1,2);pool.add(l);}
 root.add(pool);
 let last=new THREE.Vector3(Infinity,Infinity,Infinity),elapsed=1,selected=[];
 function update(dt,force=false){
  elapsed+=dt;const p=camera.position;if(!force&&elapsed<.12&&last.distanceToSquared(p)<.16)return;
  elapsed=0;last.copy(p);
  for(const s of sources){
   const d=Math.max(.75,p.distanceTo(s.p)),range=s.light.distance||16;
   // Keep adjacent rooms and illuminated windows as well as the current room.
   s.score=s.light.intensity/(1+d*d)*THREE.MathUtils.clamp((range+7-d)/7,0,1);
  }
  const next=sources.slice().sort((a,b)=>b.score-a.score).filter(s=>s.score>0).slice(0,pool.children.length);
  // Keep slot assignments stable to avoid brief flicker at equal scores.
  const still=selected.filter(s=>next.includes(s));selected=[...still,...next.filter(s=>!still.includes(s))];
  pool.children.forEach((l,i)=>{const s=selected[i];if(!s){l.intensity=0;return;}l.position.copy(s.p);l.color.copy(s.light.color);l.intensity=s.light.intensity;l.distance=s.light.distance;l.decay=s.light.decay;});
 }
 update(0,true);
 return {update,get originalCount(){return sources.length},get activeCount(){return pool.children.length},dispose(){pool.removeFromParent();for(const s of sources)s.light.visible=s.visible;}};
}
// Conservative broad-phase for collision candidates; existing precise box
// tests are unchanged. Rebuild only after additions/removals, or movement.
export function createMarsColliderIndex(list,cell=5){
 let serial=-1,grid=new Map();
 function refresh(){if(serial===list.length)return;serial=list.length;grid=new Map();
  for(const b of list)for(let i=Math.floor(b.min.x/cell);i<=Math.floor(b.max.x/cell);i++)for(let j=Math.floor(b.min.z/cell);j<=Math.floor(b.max.z/cell);j++){const k=i+','+j;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(b);}
 }
 return {query(x,z,r=.5){refresh();const result=new Set();for(let i=Math.floor((x-r)/cell);i<=Math.floor((x+r)/cell);i++)for(let j=Math.floor((z-r)/cell);j<=Math.floor((z+r)/cell);j++)for(const b of grid.get(i+','+j)??[])result.add(b);return [...result];},invalidate(){serial=-1;}};
}

// Dust grains need visual surface contact but not exact collision precision.
export function createMarsHeightCache(height,step=2){const m=new Map();function at(i,j){const k=i*10000+j;if(!m.has(k))m.set(k,height(i*step,j*step));return m.get(k);}return (x,z)=>{const a=x/step,b=z/step,i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j;return (at(i,j)*(1-u)+at(i+1,j)*u)*(1-v)+(at(i,j+1)*(1-u)+at(i+1,j+1)*u)*v;};}

// Hover is a visual hint only. Clicks and pickup still raycast at the exact
// current camera pose; avoid duplicate whole-scene raycasts at render rate.
export function createMarsHoverBudget(engine,interval=80){
 const original=engine.updateCrosshair;let last=-Infinity,oldHeld,oldLocked;
 engine.updateCrosshair=function(...args){const t=performance.now();if(t-last<interval&&oldHeld===this.held&&oldLocked===this.locked)return;
  last=t;oldHeld=this.held;oldLocked=this.locked;return original.apply(this,args);};
 return ()=>{engine.updateCrosshair=original;};
}
