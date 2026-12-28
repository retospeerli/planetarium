import {COMMANDS,COLOURS,PALETTE,block,validateProgram} from './mars-program204.js';
const CSS=`
.mc204{position:fixed;inset:0;z-index:9999;background:#101d26e8;display:grid;place-items:center;font:15px system-ui,sans-serif;color:#172b36}
.mc204 *{box-sizing:border-box}
.mc204 .shell{width:min(1240px,97vw);height:min(900px,95vh);display:flex;flex-direction:column;background:#f1f5f7;border-radius:12px;overflow:hidden;box-shadow:0 20px 85px #0009}
.mc204 header,.mc204 footer{display:flex;align-items:center;gap:12px;padding:12px 18px;background:#213e4b;color:#e8f4f7}
.mc204 h2{font-size:21px;margin:0;flex:1}.mc204 header small{color:#c6dce4}
.mc204 header button,.mc204 footer button{border:0;background:#3b6576;color:white;padding:10px 15px;border-radius:6px;font:600 14px system-ui;cursor:pointer;white-space:nowrap}
.mc204 .layout{display:grid;grid-template-columns:300px 1fr;flex:1;min-height:0}
.mc204 .palette{padding:12px 14px;overflow:auto;background:#e5ecef;border-right:1px solid #b9cad0;touch-action:pan-y}
.mc204 .palette h3{margin:9px 0 8px;font-size:12px;color:#314d5b;display:flex;align-items:center;gap:7px}.mc204 .swatch{width:12px;height:12px;border-radius:50%}
.mc204 .palette [data-palette] > .node{margin:0 0 7px;max-width:100%}
.mc204 .right{display:flex;flex-direction:column;min-width:0;min-height:0;background:white}
.mc204 .mission{background:#f7fafb;border-bottom:1px solid #d1dde2;padding:11px 16px;font-size:13px;line-height:1.45;color:#354954}
.mc204 .mission strong{display:block;font-size:14px;color:#163847;margin-bottom:3px}
.mc204 .work{position:relative;overflow:auto;flex:1;min-height:0;touch-action:none}
.mc204 .grid{position:relative;min-width:870px;min-height:100%;height:970px;background:radial-gradient(#bbcbd34f 1px,transparent 1px) 0 0/20px 20px}
.mc204 .stack{position:absolute;width:max-content;min-width:120px;user-select:none;touch-action:none}
.mc204 .node{position:relative;width:max-content;min-width:130px;max-width:none;--c:#4C97FF;--s:#4280D7;--e:#3373CC;user-select:none;touch-action:none}
.mc204 .piece,.mc204 .c-tail,.mc204 .c-mid{position:relative;min-height:35px;padding:7px 10px 7px 12px;display:flex;align-items:center;gap:6px;width:max-content;min-width:130px;white-space:nowrap;background:var(--c);color:#fff;text-shadow:0 1px 1px #0002;border:1px solid var(--e);border-radius:5px;font:600 13px/1.25 system-ui;cursor:grab;touch-action:none}
.mc204 .piece::after,.mc204 .c-tail::after,.mc204 .c-mid::after{content:'';position:absolute;left:15px;bottom:-5px;width:28px;height:6px;background:var(--c);border:1px solid var(--e);border-top:0;border-radius:0 0 4px 4px;z-index:3;pointer-events:none}
.mc204 .piece:not(.hat):not(.reporter)::before{content:'';position:absolute;top:-1px;left:15px;width:28px;height:5px;border-radius:0 0 4px 4px;box-shadow:inset 0 -1px 0 var(--e);background:var(--s);pointer-events:none}
.mc204 .hat{border-radius:21px 9px 5px 5px;min-height:42px;padding-top:11px}
.mc204 .flag{font-size:19px;color:#278a36;text-shadow:0 1px #fff7}
.mc204 .c-node{width:max-content;min-width:165px}
.mc204 .c-node>.piece,.mc204 .c-mid,.mc204 .c-tail{min-width:100%;border-radius:5px 5px 4px 0}
.mc204 .c-mouth{margin-left:0;border-left:20px solid var(--c);box-shadow:inset 1px 0 var(--e);min-height:36px;padding-left:1px;display:flow-root;position:relative}
.mc204 .c-mouth .list{min-width:155px;min-height:36px}
.mc204 .c-tail{min-height:26px;padding:2px 11px;justify-content:flex-end;font-size:18px}
.mc204 .c-mid{min-height:27px;padding:4px 10px}
.mc204 .reporter,.mc204 .socket{border-radius:0;clip-path:polygon(12px 0,calc(100% - 12px) 0,100% 50%,calc(100% - 12px) 100%,12px 100%,0 50%);min-height:28px;padding:6px 15px;white-space:nowrap}
.mc204 .reporter{background:#5CB1D6;border:0;min-width:unset;font-size:12px}
.mc204 .reporter::after{display:none}
.mc204 .socket{display:flex;align-items:center;justify-content:center;min-width:142px;background:#CF8B17;color:#fff7;font-size:11px;cursor:default;text-shadow:none}
.mc204 .socket.filled{padding:0;min-height:28px;min-width:unset;clip-path:none;background:transparent}
.mc204 select{color:#263f4a;background:white;border-radius:12px;border:1px solid #CF8B17;font:600 13px system-ui;padding:1px 5px;cursor:pointer}
.mc204 .gap{height:0;position:relative;pointer-events:none;min-width:130px}
.mc204 .list.empty>.gap{height:36px;min-width:155px}
.mc204 .list.empty>.gap::after{content:'Befehl hier einrasten';position:absolute;left:7px;top:10px;font-size:10px;color:#a67217;white-space:nowrap}
.mc204 .marker{height:6px;position:absolute;width:150px;left:0;top:-3px;z-index:10;border-radius:5px;background:#fff;box-shadow:0 0 0 2px #416f87,0 1px 8px #234c7f;pointer-events:none}
.mc204 .list.empty>.gap .marker{top:3px}
.mc204 .socket.target{outline:3px solid #fff;filter:drop-shadow(0 0 4px #215b86);background:#795c1e}
.mc204 .floating{position:fixed;z-index:10010;pointer-events:none;opacity:.92;filter:drop-shadow(0 5px 5px #0004)}
.mc204 footer{background:#dce9ed;color:#213e4b;min-height:66px}.mc204 footer p{flex:1;margin:0;font-size:13px;line-height:1.35}.mc204 footer button.run{background:#23814e}.mc204 .bad{color:#922d20;font-weight:600}
.mc204 .palette.trash{background:#f7e0dc}.mc204 .guide{color:#64818f;font-size:12px;position:absolute;top:16px;left:20px;pointer-events:none}
@media(max-width:750px){.mc204 .layout{grid-template-columns:230px 1fr}.mc204 header small{display:none}.mc204 .palette{padding:8px}.mc204 footer{gap:6px;padding:8px}.mc204 footer button{padding:8px;font-size:12px}.mc204 .mission{font-size:12px}}
`;
const categoryName={events:'Ereignisse',motion:'Bewegung',sensing:'Fühlen',control:'Steuerung',custom:'Meine Blöcke',looks:'Aussehen'};
export function openProgram(engine,initial,onRun,onSave=()=>{}){
 const program={stacks:[],reporters:[]};
 if(initial?.schema===204){try{program.stacks=structuredClone(initial.stacks??[]);program.reporters=structuredClone(initial.reporters??[]);}catch{}}
 program.schema=204;
 engine.dialogOpen=true;engine.releaseMouse();engine.syncHUD();
 const overlay=document.createElement('div');overlay.className='mc204';overlay.innerHTML='<style></style><section class="shell" role="dialog" aria-label="Sojourner programmieren"><header><h2>Sojourner · Reparaturprogramm</h2><small>Marsbasis · Robotik</small><button type="button" data-close>Schliessen</button></header><div class="layout"><aside class="palette" aria-label="Befehle"><div data-palette></div></aside><section class="right"><div class="mission"><strong>Dein Auftrag: Mach Sojourner wieder fit!</strong>Untersuche seine vier Seiten, montiere zwei Solarzellen und repariere den Motoranschluss nur, wenn er kaputt ist. Prüfe den Rover am Schluss und parke den Roboter. Verwende Schleifen. Ziehe die Blöcke zusammen; die Frage gehört in das sechseckige Feld.</div><div class="work"><div class="grid" aria-label="Programmierfläche"></div></div></section></div><footer><p role="status">Ziehe Befehle aus der Liste. Ziehe Blöcke zurück in die Liste, um sie zu löschen.</p><button data-reset>Leeren</button><button class="run" data-run>⚑ Testen &amp; starten</button></footer></section>';
 overlay.querySelector('style').textContent=CSS;document.body.append(overlay);
 const grid=overlay.querySelector('.grid'),work=overlay.querySelector('.work'),palette=overlay.querySelector('[data-palette]'),paletteWrap=overlay.querySelector('.palette'),status=overlay.querySelector('[role=status]');
 let closed=false,drag=null,gaps=[],sockets=[],marker=null;
 const clearStatus=()=>{status.classList.remove('bad');status.textContent='Verbinde die Blöcke. Prüfe beide möglichen Motorzustände.';};
 function element(tag,cls,txt){const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el;}
 function tint(el,n){(COLOURS[COMMANDS[n.id]?.kind]??COLOURS.motion).forEach((c,i)=>el.style.setProperty(['--c','--s','--e'][i],c));}
 function reporter(n,origin){const el=element('div','piece reporter',COMMANDS[n.id].label);tint(el,n);el.dataset.block=n.id;if(origin)el.onpointerdown=e=>begin(e,origin);return el;}
 function node(n,origin,register=false){
  const meta=COMMANDS[n.id],el=element('div','node');if(!meta)return el;
  tint(el,n);el.dataset.block=n.id;
  const head=element('div','piece'+(meta.shape==='hat'?' hat':''));head.dataset.head=n.id;
  if(meta.shape==='hat'){head.append(element('span','flag','⚑'),element('span','',meta.label));}
  else if(n.id==='repeat'){
   el.classList.add('c-node');head.append(element('span','','wiederhole'));
   const select=element('select');select.setAttribute('aria-label','Wiederholungen');
   for(let i=1;i<=10;i++){const op=element('option','',String(i));op.value=i;select.append(op);}
   select.value=n.times;select.onpointerdown=e=>e.stopPropagation();select.onchange=()=>{n.times=Number(select.value);clearStatus();};
   if(!register)select.disabled=true;head.append(select,element('span','','mal'));
  }else if(n.id==='ifelse'){
   el.classList.add('c-node');head.append(element('span','','falls'));
   const socket=element('div','socket'+(n.condition?' filled':''));
   if(n.condition)socket.append(reporter(n.condition,register?{type:'condition',owner:n}:null));else socket.textContent='Frage einsetzen';
   if(register&&!n.condition)sockets.push({el:socket,owner:n});
   head.append(socket,element('span','','dann'));
  }else head.textContent=meta.label;
  if(origin)head.onpointerdown=e=>begin(e,origin);
  el.append(head);
  if(n.id==='repeat'||n.id==='ifelse'){
   const mouth=element('div','c-mouth');mouth.append(listNode(n.body,register,{nested:true}));el.append(mouth);
   if(n.id==='ifelse'){const mid=element('div','c-mid','sonst');if(origin)mid.onpointerdown=e=>begin(e,origin);el.append(mid);
    const second=element('div','c-mouth');second.append(listNode(n.elseBody,register,{nested:true}));el.append(second);}
   const tail=element('div','c-tail',n.id==='repeat'?'↶':'');if(origin)tail.onpointerdown=e=>begin(e,origin);el.append(tail);
  }
  return el;
 }
 function listNode(nodes,register,ctx={}){
  const list=element('div','list'+(!nodes.length?' empty':''));
  for(let i=0;i<=nodes.length;i++){
   const gap=element('div','gap');gap.dataset.index=i;
   if(register)gaps.push({el:gap,nodes,i,...ctx});list.append(gap);
   if(i<nodes.length)list.append(node(nodes[i],register?{type:'stack',nodes,index:i,stack:ctx.stack}:null,register));
  }return list;
 }
 function render(){
  gaps=[];sockets=[];grid.replaceChildren();
  if(!program.stacks.length&&!program.reporters.length&&!drag)grid.append(element('span','guide','Ziehe die grüne Flagge hierher und baue dein Programm.'));
  for(const s of program.stacks){
   const el=element('div','stack');el.style.left=s.x+'px';el.style.top=s.y+'px';el.append(listNode(s.nodes,true,{stack:s,nested:false}));grid.append(el);
  }
  for(const r of program.reporters){
   const el=element('div','stack');el.style.left=r.x+'px';el.style.top=r.y+'px';el.append(reporter(r.node,{type:'reporter',item:r}));grid.append(el);
  }
  let width=870,height=970;for(const el of grid.querySelectorAll(':scope > .stack')){width=Math.max(width,el.offsetLeft+el.offsetWidth+100);height=Math.max(height,el.offsetTop+el.offsetHeight+100);}
  grid.style.width=width+'px';grid.style.height=height+'px';
 }
 let lastCat=null;
 for(const id of PALETTE){
  const c=COMMANDS[id].kind;
  if(c!==lastCat){const title=element('h3');const dot=element('span','swatch');dot.style.background=COLOURS[c][0];title.append(dot,document.createTextNode(categoryName[c]));palette.append(title);lastCat=c;}
  const n=block(id),o={type:'palette',id};palette.append(id==='damaged'?reporter(n,o):node(n,o,false));
 }
 function clearMarker(){marker?.remove?.();marker=null;for(const s of sockets)s.el.classList.remove('target');}
 function begin(e,origin){
  if(e.button!==0||drag||closed)return;
  e.stopPropagation();e.preventDefault();
  const r=e.currentTarget.getBoundingClientRect();
  let moving,reporterBlock=false;const before=structuredClone(program);
  if(origin.type==='palette'){moving=[block(origin.id)];reporterBlock=origin.id==='damaged';}
  else if(origin.type==='stack'){moving=origin.nodes.splice(origin.index);if(origin.stack&&!origin.nodes.length)program.stacks.splice(program.stacks.indexOf(origin.stack),1);}
  else if(origin.type==='condition'){moving=[origin.owner.condition];origin.owner.condition=null;reporterBlock=true;}
  else if(origin.type==='reporter'){moving=[origin.item.node];program.reporters.splice(program.reporters.indexOf(origin.item),1);reporterBlock=true;}
  if(!moving?.length)return;
  const ghost=element('div','floating');ghost.append(reporterBlock?reporter(moving[0],null):listNode(moving,false));overlay.append(ghost);
  drag={nodes:moving,reporter:reporterBlock,ghost,ox:Math.min(e.clientX-r.left,80),oy:Math.min(e.clientY-r.top,22),pid:e.pointerId,before,target:null};
  overlay.setPointerCapture(e.pointerId);engine.audio?.play('key');render();move(e);
 }
 function inRect(e,r){return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;}
 function findTarget(e){
  if(!inRect(e,work.getBoundingClientRect()))return null;
  if(drag.reporter){
   let best=null,d=Infinity;
   for(const s of sockets){const r=s.el.getBoundingClientRect(),dist=Math.hypot(e.clientX-(r.left+r.width/2),e.clientY-(r.top+r.height/2));if((inRect(e,r)||dist<44)&&dist<d){d=dist;best={socket:s};}}
   return best;
  }
  let best=null,d=Infinity;const hat=drag.nodes[0].id==='flag',x=e.clientX-drag.ox,y=e.clientY-drag.oy;
  for(const g of gaps){
   if(hat&&(g.nested||g.i!==0||g.nodes[0]?.id==='flag'))continue;
   if(!hat&&g.i===0&&g.nodes[0]?.id==='flag')continue;
   const r=g.el.getBoundingClientRect(),tx=r.left,ty=r.top;
   const dx=Math.abs(x-tx),dy=Math.abs(y-ty);
   const inside=g.nodes.length===0&&e.clientX>=r.left-12&&e.clientX<=r.right+12&&e.clientY>=r.top-12&&e.clientY<=r.bottom+12;
   if(!inside&&(dx>78||dy>23))continue;
   const score=inside?Math.abs(x-tx)*.15+Math.abs(e.clientY-(r.top+r.height/2))*.20:Math.hypot(dx*.72,dy*1.6);
   if(score<d){d=score;best={gap:g};}
  }
  return best;
 }
 function move(e){
  if(!drag||e.pointerId!==drag.pid)return;const r=work.getBoundingClientRect();
  if(inRect(e,r)){
   if(e.clientY>r.bottom-28)work.scrollTop+=12;else if(e.clientY<r.top+28)work.scrollTop-=12;
   if(e.clientX>r.right-28)work.scrollLeft+=12;else if(e.clientX<r.left+28)work.scrollLeft-=12;
  }
  drag.ghost.style.left=e.clientX-drag.ox+'px';drag.ghost.style.top=e.clientY-drag.oy+'px';
  paletteWrap.classList.toggle('trash',inRect(e,paletteWrap.getBoundingClientRect()));
  clearMarker();drag.target=findTarget(e);
  if(drag.target?.gap){marker=element('span','marker');drag.target.gap.el.append(marker);}
  else if(drag.target?.socket)drag.target.socket.el.classList.add('target');
 }
 function finish(e,cancel=false){
  if(!drag||e.pointerId!==drag.pid)return;
  const d=drag,inside=inRect(e,work.getBoundingClientRect()),trash=inRect(e,paletteWrap.getBoundingClientRect());
  const t=inside?findTarget(e):null;
  if(cancel||(!inside&&!trash)){program.stacks=d.before.stacks;program.reporters=d.before.reporters;}
  else if(t?.socket){t.socket.owner.condition=d.nodes[0];engine.audio?.play('key');}
  else if(t?.gap){t.gap.nodes.splice(t.gap.i,0,...d.nodes);engine.audio?.play('key');}
  else if(inside){
   const r=grid.getBoundingClientRect(),x=Math.max(0,e.clientX-d.ox-r.left),y=Math.max(0,e.clientY-d.oy-r.top);
   if(d.reporter)program.reporters.push({x,y,node:d.nodes[0]});else program.stacks.push({x,y,nodes:d.nodes});
  }
  d.ghost.remove();clearMarker();drag=null;paletteWrap.classList.remove('trash');if(overlay.hasPointerCapture(d.pid))overlay.releasePointerCapture(d.pid);render();clearStatus();
 }
 overlay.onpointermove=move;overlay.onpointerup=e=>finish(e);overlay.onpointercancel=e=>finish(e,true);
 function close(resume=true){if(closed)return;closed=true;if(drag){program.stacks=drag.before.stacks;program.reporters=drag.before.reporters;}onSave(program);overlay.remove();window.removeEventListener('keydown',key,true);engine.dialogOpen=false;engine.syncHUD();if(resume)engine.captureMouse();}
 function key(e){if(e.key==='Escape'){e.stopImmediatePropagation();close();}}
 window.addEventListener('keydown',key,true);
 overlay.querySelector('[data-close]').onclick=()=>close();
 overlay.querySelector('[data-reset]').onclick=()=>{if(drag)return;program.stacks=[];program.reporters=[];render();clearStatus();};
 overlay.querySelector('[data-run]').onclick=()=>{if(drag)return;const result=validateProgram(program);if(!result.ok){status.textContent=result.message;status.classList.add('bad');return;}onRun(program);close();};
 render();return ()=>close(false);
}
