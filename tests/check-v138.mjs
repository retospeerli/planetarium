import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {earthPose,EARTH_AXIS_AZIMUTH,EARTH_OBLIQUITY,SIDEREAL_SECONDS,SOLAR_SECONDS} from '../earth-day-physics.js';
const ry=([x,y,z],a)=>[x*Math.cos(a)+z*Math.sin(a),y,-x*Math.sin(a)+z*Math.cos(a)];
const rx=([x,y,z],a)=>[x,y*Math.cos(a)-z*Math.sin(a),y*Math.sin(a)+z*Math.cos(a)];
const spin0=earthPose(0).spinAngle;
// The reference starts parallel to the incoming light in the opposite direction.
// In the Earth-fixed frame it is constant (including the axial tilt).
const fixed=ry(rx(ry([1,0,0],-EARTH_AXIS_AZIMUTH),-EARTH_OBLIQUITY),-spin0);
const world=t=>ry(rx(ry(fixed,earthPose(t).spinAngle),EARTH_OBLIQUITY),EARTH_AXIS_AZIMUTH);
const angle=(a,b)=>Math.acos(Math.max(-1,Math.min(1,a.reduce((n,v,i)=>n+v*b[i],0))))*180/Math.PI;
assert(Math.hypot(...world(0).map((v,i)=>v-[1,0,0][i]))<1e-12);
assert(Math.hypot(...world(SIDEREAL_SECONDS).map((v,i)=>v-[1,0,0][i]))<1e-12);
const theta=earthPose(SIDEREAL_SECONDS).orbit;
assert(Math.abs(angle(world(SIDEREAL_SECONDS),[Math.cos(theta),0,-Math.sin(theta)])-theta*180/Math.PI)<1e-9);
assert(angle(world(SIDEREAL_SECONDS/2),[1,0,0])>130);
const thetaEnd=earthPose(SOLAR_SECONDS).orbit;
assert(angle(world(SOLAR_SECONDS),[Math.cos(thetaEnd),0,-Math.sin(thetaEnd)])<.5);
const model=readFileSync(new URL('../earth-day-model.js',import.meta.url),'utf8');
assert(model.includes('referenceRay.position.copy(tip.position)'));
assert(model.includes('pin.add(referenceRay)'));
assert(model.includes('ghost.getObjectByName(referenceRay.name)?.removeFromParent()'));
assert(model.includes('earthPose(0).spinAngle'));
console.log('PASS V1.38: roter Strahl am Schweizer Pin; Start parallel, 11:56 knapp 0,98° Abweichung, keine Strahlenfächer bei Stundenklonen.');
