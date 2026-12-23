// Room architecture and access corridors shared by the level and its tests.
import {MODEL_ORBIT_LENGTH} from './earth-day-physics.js?v=1.34';
import {STATION_KEYS,HALF,HALF_DEPTH} from './solar-mission.js?v=1.32';
export const EARTH_TRACK_X=-HALF+.54,EARTH_TRACK_Y=1.52,EARTH_TRACK_Z=-MODEL_ORBIT_LENGTH/2;
export const EARTH_DESK=Object.freeze({key:"Earth",x:-HALF+1.10,z:EARTH_TRACK_Z-2.0,yaw:Math.PI/2});
export const QUIZ_WALL_X=HALF-1.10,QUIZ_TABLE_Z=Object.freeze([-12.6,-9,-5.4,-1.8,1.8,5.4,9,12.6]);
export const QUIZ_DESKS=Object.freeze(['Sun',...STATION_KEYS.filter(k=>k!=='Earth'&&k!=='Sun')].map((key,i)=>({key,x:QUIZ_WALL_X,z:QUIZ_TABLE_Z[i],yaw:-Math.PI/2})));
export const VIDEO_SCREEN={x:-4.10,z:-HALF_DEPTH+.19,yaw:0};
export const FALL_STATION={x:12.2,z:-HALF_DEPTH+1.45};
