// Shared room architecture. The left-hand station remains the original Earth-day
// experiment; the full listening/quiz row now includes Earth in its true order.
import {MODEL_ORBIT_LENGTH} from './earth-day-physics.js?v=1.44';
import {STATION_KEYS,HALF,HALF_DEPTH} from './solar-mission.js?v=1.82';
export const EARTH_TRACK_X=-HALF+.54,EARTH_TRACK_Y=1.52,EARTH_TRACK_Z=-MODEL_ORBIT_LENGTH/2;
export const EARTH_DESK=Object.freeze({key:"Earth",x:-HALF+1.10,z:EARTH_TRACK_Z-2.0,yaw:Math.PI/2});
export const QUIZ_WALL_X=HALF-1.10,QUIZ_TABLE_Z=Object.freeze([-14.4,-10.8,-7.2,-3.6,0,3.6,7.2,10.8,14.4]);
export const QUIZ_DESKS=Object.freeze(['Sun',...STATION_KEYS.filter(k=>k!=='Sun')].map((key,i)=>({key,x:QUIZ_WALL_X,z:QUIZ_TABLE_Z[i],yaw:-Math.PI/2})));
export const EARTH_MOON_DIAMETER=.30;
export const EARTH_MOON_DISTANCE=EARTH_MOON_DIAMETER*384400/12742;
export const EARTH_MOON_MOON_DIAMETER=EARTH_MOON_DIAMETER*3474.8/12742;
export const VIDEO_SCREEN={x:-4.10,z:-HALF_DEPTH+.19,yaw:0};
export const FALL_STATION={x:12.2,z:-HALF_DEPTH+1.45};
export const JETPACK_DOCK=Object.freeze({x:-HALF+1.50,z:HALF_DEPTH-1.15,yaw:Math.PI});
export const ROW_LOWER_EDGE=2.25,ORBIT_PLANE_Y=1.70;

// Level 3 (1.85): the long Earth-day track turns along the rear wall. Its
// original scale and local +Z direction stay intact. Local +X faces the room.
export const SIDEREAL_DESK=Object.freeze({...JETPACK_DOCK});
export const SIDEREAL_TRACK=Object.freeze({x:-HALF+3.2,y:EARTH_TRACK_Y,z:HALF_DEPTH-.54,yaw:Math.PI/2});
export const REAR_JETPACK_DOCK=Object.freeze({x:HALF-1.50,z:HALF_DEPTH-1.15,yaw:Math.PI});
// Diagonally opposite the sidereal station. The Moon is slightly inward
// from the right-wall listening desks, keeping their access aisle clear.
export const DISTANCE_DESK=Object.freeze({x:HALF-1.45,z:-HALF_DEPTH+1.85,yaw:-Math.PI/2});
export const DISTANCE_BEARING=-.34;
export const DISTANCE_MOON_DESK=Object.freeze({
 x:DISTANCE_DESK.x+Math.sin(DISTANCE_BEARING)*EARTH_MOON_DISTANCE,
 z:DISTANCE_DESK.z+Math.cos(DISTANCE_BEARING)*EARTH_MOON_DISTANCE,
 yaw:DISTANCE_DESK.yaw
});
