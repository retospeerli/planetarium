import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {EARTH_G,LUNAR_G} from '../fall-physics.js';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const engine=read('engine.js'),drop=read('drop-experiment.js'),media=read('wall-video.js');
assert(engine.includes('JUMP_SPEED = 2.15')&&engine.includes('JUMP_SPEED*t-.5*EARTH_G*t*t'));
assert(engine.includes('if(this.surfaceJump)this.surfaceJump();else this.beginJump()')&&!engine.includes("Space:'E'"));
assert(engine.includes('if(!forward&&!strafe){if(this.advanceJump(dt))this.applyView();return;}'));
assert(read('habitat-level.js').includes('gravity:mars?3.72:1.62'));
assert(read('habitat-base.js').includes('if(onGround){velocity=2.15;onGround=false;}'));
const heights=[EARTH_G,3.72,LUNAR_G].map(g=>2.15**2/(2*g));
assert(heights[0]<heights[1]&&heights[1]<heights[2]);
assert(!drop.includes('shelfLabel')&&!drop.includes('FALLVERSUCH · ABLAGE')&&!drop.includes('BEREIT FÜR AUSSENVERSUCH'));
assert(drop.includes("stage==='held'&&insideDone&&!stagedForSuit&&!outsideDone&&!wearingSuit()"));
assert(drop.includes('shelfPulse.visible=needed&&active')&&drop.includes('shelfPulse.visible=false')&&drop.includes('interactive:false,hoverHint:\'\',onClick:stash'));
for(const [level,name] of [[1,'video1.mp4'],[2,'video2.mp4'],[3,'video3a.mp4']]){
 assert(read('level'+level+'.js').includes("'./assets/"+name+"'"));
 const entries=readdirSync(new URL('../assets/',import.meta.url));
 if(entries.includes(name))assert(readFileSync(new URL('../assets/'+name,import.meta.url)).length>0);
 else {assert(!entries.some(e=>e.toLowerCase()===name.toLowerCase()),'Gross-/Kleinschreibung: '+name);console.warn('V1.25 – separat hochladen: assets/'+name);}
}
assert(read('level2.js').includes("videoSrc:'./assets/video3.mp4'")&&read('level2.js').includes('additionalVideos:[{src:MEDIA.videoSrc'));
assert(media.includes('el.src=clips[selected].src')&&media.includes('removePlayer();selected=i')&&media.includes('new THREE.VideoTexture(el)'));
console.log('PASS V1.25: Sprungsteuerung, Erd-/Mond-/Marsgravitation, unbeschriftete bedarfsgesteuerte Schleusenablage, lokale Beamer und Filmauswahl.');
