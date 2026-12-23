import assert from 'node:assert/strict';
import {createTutorialSequence} from '../puzzle.js';
const seq=createTutorialSequence(7,6);
const blocked={added:false,complete:false};
for(let step=0;step<7;step++){
 assert.equal(seq.step,step);assert.equal(seq.tutorialDone,false);
 for(let i=0;i<6;i++)assert.deepEqual(seq.visit(i),blocked);
 assert.equal(seq.count,0);assert.equal(seq.advance(step+1),false);
 assert.equal(seq.advance(step),true);assert.equal(seq.advance(step),false);
}
assert.equal(seq.tutorialDone,true);assert.equal(seq.advance(7),false);assert.equal(seq.count,0);
for(const i of [2,5,1,3,0]){
 assert.deepEqual(seq.visit(i),{added:true,complete:false});assert.deepEqual(seq.visit(i),blocked);
}
assert.equal(seq.count,5);assert.deepEqual(seq.visit(4),{added:true,complete:true});assert.equal(seq.count,6);
assert.deepEqual(seq.visit(4),blocked);assert.deepEqual(seq.visit(-1),blocked);assert.deepEqual(seq.visit(6),blocked);
const reset=createTutorialSequence(7,6);assert.equal(reset.step,0);assert.equal(reset.count,0);assert.deepEqual(reset.visit(1),blocked);
console.log('PASS V1.07: sieben geordnete Tutorial-Schritte, keine vorzeitigen Tafelbesuche, sechs eindeutige Besuche, einmalige Freigabe, Neustart.');
