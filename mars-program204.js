// Mars Cobot: executable, nested block puzzle. No dependency or build step.
export const COLOURS=Object.freeze({
 events:['#FFBF00','#E6AC00','#CC9900'],
 motion:['#4C97FF','#4280D7','#3373CC'],
 sensing:['#5CB1D6','#47A8D1','#2E8EB8'],
 control:['#FFAB19','#EC9C13','#CF8B17'],
 looks:['#9966FF','#855CD6','#774DCB'],
 custom:['#FF6680','#FF4D6A','#FF3355']
});
export const COMMANDS=Object.freeze({
 flag:{label:'Wenn grüne Flagge angeklickt',kind:'events',shape:'hat'},
 init:{label:'Starte den Roboter',kind:'motion'},
 turn:{label:'Drehe zum Rover',kind:'motion'},
 lower:{label:'Senke den Scanner',kind:'motion'},
 scan:{label:'Scanne nächste Roverseite',kind:'sensing'},
 panel:{label:'Montiere nächste Solarzelle',kind:'custom'},
 motor:{label:'Repariere Motoranschluss',kind:'custom'},
 ok:{label:'Melde: Motor in Ordnung',kind:'looks'},
 finalscan:{label:'Prüfe den reparierten Rover',kind:'sensing'},
 confirm:{label:'Fahre in Parkposition',kind:'motion'},
 repeat:{label:'wiederhole',kind:'control',shape:'repeat'},
 ifelse:{label:'falls',kind:'control',shape:'if'},
 damaged:{label:'Motoranschluss defekt?',kind:'sensing',shape:'reporter'}
});
export const ARM_COMMANDS={...COMMANDS,scan:{...COMMANDS.scan,label:'Scanne Rover'}};
export const PALETTE=['flag','init','turn','lower','confirm','scan','finalscan','damaged','repeat','ifelse','panel','motor','ok'];
export function block(id){
 if(id==='repeat')return {id,times:2,body:[]};
 if(id==='ifelse')return {id,condition:null,body:[],elseBody:[]};
 return {id};
}
const expected=broken=>['init','turn','lower','scan','scan','scan','scan','panel','panel',broken?'motor':'ok','finalscan','confirm'];
function error(message){return {ok:false,message};}
export function evaluate(program,broken){
 const stacks=program?.stacks;
 if(!Array.isArray(stacks)||stacks.length!==1||program.reporters?.length)return error('Verbinde alle Blöcke mit der grünen Flagge. Lose Blöcke kannst du in die Befehlsliste zurückziehen.');
 const root=stacks[0].nodes;
 if(!Array.isArray(root)||root[0]?.id!=='flag')return error('Dein Programm braucht oben den Block mit der grünen Flagge.');
 const trace=[];let budget=250,loops=0,branches=0;
 function run(nodes,depth=0){
  if(!Array.isArray(nodes)||depth>12)return 'Die Verschachtelung ist zu tief.';
  for(const n of nodes){
   if(--budget<0)return 'Das Programm wiederholt zu viele Befehle.';
   if(n?.id==='repeat'){
    if(!Number.isInteger(n.times)||n.times<1||n.times>10)return 'Wähle eine ganze Wiederholungszahl zwischen 1 und 10.';
    if(!n.body?.length)return 'In der Schleife fehlt ein Befehl.';
    loops++;
    for(let i=0;i<n.times;i++){const problem=run(n.body,depth+1);if(problem)return problem;}
   }else if(n?.id==='ifelse'){
    if(n.condition?.id!=='damaged')return 'Ziehe die Frage „Motoranschluss defekt?“ in das sechseckige Feld.';
    if(!n.body?.length||!n.elseBody?.length)return 'Fülle beide Zweige der Falls–Sonst-Verzweigung mit einem passenden Befehl.';
    branches++;const problem=run(broken?n.body:n.elseBody,depth+1);if(problem)return problem;
   }else if(n?.id&&COMMANDS[n.id]&&!COMMANDS[n.id].shape)trace.push(n.id);
   else return 'Eine Flagge oder eine Frage steht an einer falschen Stelle.';
  }
  return null;
 }
 const problem=run(root.slice(1));if(problem)return error(problem);
 const goal=expected(broken);
 if(trace.length!==goal.length||trace.some((id,i)=>id!==goal[i])){
  const count=id=>trace.filter(x=>x===id).length;
  if(trace.slice(0,3).join()!==goal.slice(0,3).join())return error('Der Roboter muss erst starten, sich zum Rover drehen und den Scanner senken.');
  if(count('scan')!==4)return error('Scanne alle vier Seiten des Rovers. Prüfe die Wiederholungszahl.');
  if(count('panel')!==2)return error('Sojourner braucht genau zwei neue Solarzellen. Prüfe die Wiederholungszahl.');
  if(broken?(count('motor')!==1||count('ok')!==0):(count('motor')!==0||count('ok')!==1))return error(broken?'Test mit defektem Motor: Der Anschluss muss genau einmal repariert werden.':'Test mit gesundem Motor: Melde „Motor in Ordnung“, ohne ihn zu reparieren.');
  return error('Prüfe die Reihenfolge: untersuchen, versorgen, Motor prüfen, Abschlusskontrolle, Parkposition.');
 }
 if(loops<2||branches!==1)return error('Verwende zwei Wiederholungen und eine Falls–Sonst-Entscheidung.');
 return {ok:true,trace};
}
export function validateProgram(program){
 const broken=evaluate(program,true);if(!broken.ok)return broken;
 const good=evaluate(program,false);if(!good.ok)return good;
 return {ok:true};
}
// The certified six-axis path consumes a validated mission plan. Both
// possible sensor states are simulated before the existing arm is activated.
export function executionSteps(program,broken){const r=evaluate(program,broken);return r.ok?r.trace:null;}
