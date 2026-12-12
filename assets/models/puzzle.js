// Pure research progress; no scene or UI dependency. The PIN cannot unlock early.
export function createResearchProgress(stations, digits=stations.map(()=>String(Math.floor(Math.random()*10)))){
 if(digits.length!==stations.length||digits.some(d=>!/^\d$/.test(d)))throw new Error('Ungültiger Stationscode');
 const done=stations.map(()=>false);
 function submit(i,answers){const st=stations[i];if(!st)return {ok:false,message:'Unbekannte Station.'};
  if(done[i])return {ok:true,station:i+1,digit:digits[i],message:'Station bereits gelöst.'};
  if(st.ready&&!st.ready())return {ok:false,message:st.description||'Führe zuerst die Beobachtung durch.'};
  const ok=Array.isArray(answers)&&answers.length===st.items.length&&st.items.every((q,j)=>q.type==='order'?Array.isArray(answers[j])&&q.correct.length===answers[j].length&&q.correct.every((id,k)=>id===answers[j][k]):q.correct===answers[j]);
  if(!ok)return {ok:false,message:'Überprüfe deine Beobachtungen und Antworten.'};
  done[i]=true;return {ok:true,station:i+1,digit:digits[i],message:'Station gelöst.'};
 }
 return {done,completed:i=>done[i]?{ok:true,station:i+1,digit:digits[i],message:'Station bereits gelöst.'}:null,submit,verify:value=>typeof value==='string'&&done.every(Boolean)&&value===digits.join('')};
}

// Ein Besuch zählt genau einmal. Die Freigabe erfolgt nur beim letzten neuen Besuch.
export function createVisitProgress(count){
 const seen=new Set();
 return {get count(){return seen.size;},visit(i){if(!Number.isInteger(i)||i<0||i>=count||seen.has(i))return {added:false,complete:false};seen.add(i);return {added:true,complete:seen.size===count};}};
}

// Level 0: erst alle praktischen Schritte, danach sechs eindeutige Tafelbesuche.
export function createTutorialSequence(steps,boards){
 const visits=createVisitProgress(boards);let step=0;
 return {get step(){return step;},get tutorialDone(){return step===steps;},get count(){return visits.count;},
  advance(expected){if(expected!==step||step>=steps)return false;step++;return true;},
  visit(i){return step===steps?visits.visit(i):{added:false,complete:false};}};
}
