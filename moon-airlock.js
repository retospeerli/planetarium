// Lunar life-support interlock (relative pressure: 1 = cabin, 0 = vacuum).
// No automatic opening: a deliberate pump cycle and a separate button press.
export function lunarAirlockState(initialPressure=1){
 const doors=[{open:0,target:0},{open:0,target:0}];
 const EPS=.001,closed=()=>doors.every(d=>d.open<EPS&&d.target===0);
 let pressure=initialPressure,cycle=null,autoClose=[false,false],entrySide=[0,0],crossed=[false,false],previous=null;
 function request(i){
  if(i!==0&&i!==1)return {ok:false,reason:'Ungültige Tür.'};
  const d=doors[i],other=doors[1-i];
  if(d.target===1)return {ok:true}; // bleibt offen bis zum tatsächlichen Durchgang
  if(d.open>EPS)return {ok:false,reason:'Warte, bis die Tür vollständig geschlossen ist.'};
  if(other.open>EPS||other.target!==0)return {ok:false,reason:'Schliesse zuerst die andere Tür.'};
  if(cycle)return {ok:false,reason:'Warte, bis der Druckausgleich beendet ist.'};
  if(i===0&&pressure>EPS)return {ok:false,reason:'Entlüfte die Schleuse mit dem roten Hebel.'};
  if(i===1&&pressure<1-EPS)return {ok:false,reason:'Belüfte die Schleuse mit dem roten Hebel.'};
  autoClose[i]=false;entrySide[i]=0;crossed[i]=false;d.target=1;return {ok:true};
 }
 function togglePressure({inside,worn}){
  if(!inside)return {ok:false,reason:'Der Druckhebel wird nur aus der Schleuse bedient.'};
  if(cycle)return {ok:false,reason:'Der Druckausgleich läuft bereits.'};
  if(!closed())return {ok:false,reason:'Beide Türen müssen vollständig geschlossen sein.'};
  if(!worn)return {ok:false,reason:'Ziehe zuerst den Raumanzug an.'};
  cycle={from:pressure,to:pressure>.5?0:1,elapsed:0};return {ok:true};
 }
 function update(dt,occupied=()=>false,position=null,zs=[16,20]){
  if(position){
   const p={x:position.x,z:position.z};
   for(let i=0;i<2;i++){
    const d=doors[i],z=zs[i],offset=p.z-z;
    if(d.target!==1)continue;
    if(!entrySide[i]&&Math.abs(p.x)<1.16&&Math.abs(offset)>.02&&Math.abs(offset)<3.0)entrySide[i]=Math.sign(offset);
    if(d.open>.92&&entrySide[i]&&previous&&Math.abs(p.x)<1.06&&Math.abs(previous.x)<1.06&&Math.abs(p.z-previous.z)<.70){
     if((previous.z-z)*entrySide[i]>=0&&offset*entrySide[i]<0)crossed[i]=true;
     if(offset*entrySide[i]>0)crossed[i]=false;
    }
    // A full crossing followed by body clearance, never a button timer.
    if(crossed[i]&&offset*entrySide[i]<-.55&&Math.abs(p.x)<1.10){autoClose[i]=true;d.target=0;}

   }
   previous=p;
  }
  if(cycle){cycle.elapsed=Math.min(3.8,cycle.elapsed+dt);const a=cycle.elapsed/3.8,s=a*a*(3-2*a);pressure=cycle.from+(cycle.to-cycle.from)*s;if(a>=1){pressure=cycle.to;cycle=null;}}
  for(let i=0;i<2;i++){const d=doors[i];if(d.target<d.open&&occupied(i))continue;d.open+=Math.sign(d.target-d.open)*Math.min(Math.abs(d.target-d.open),dt*(i===0?.70:.85));if(d.open<EPS&&d.target===0){d.open=0;autoClose[i]=false;}}
 }
 return {doors,request,togglePressure,update,get pressure(){return pressure;},get cycle(){return cycle;},get pending(){return -1;},get safeToRemove(){return !cycle&&pressure>=1-EPS&&doors[0].open<EPS&&doors[0].target===0;},get autoClose(){return autoClose.slice();}};
}
