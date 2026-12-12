import {THREE} from './engine.js?v=5.23';
import {panel,button} from './astro-room.js';
export const PLACEHOLDER=true;
export const INSTRUCTIONS='Apollo – Mondlandungen. Dieser Museumsraum ist für die spätere Entwicklung reserviert.';
export function buildLevel(engine){engine.setMainTableVisible(false);engine.setTask(null,'');const g=new THREE.Group();g.position.set(0,1.6,-1.8);engine.add(g,{solid:false});const p=panel(3.2,.55,['APOLLO','In Entwicklung']);p.mesh.position.y=.4;g.add(p.mesh);button(engine,g,0,-.15,'Vorläufig weiter',()=>engine.completeLevel(),{w:1.5,h:.3});}
