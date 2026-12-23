// The source of time is the MP3 playback position, not wall time or frame dt.
// Cues are absolute timestamps from the beginning of the recording.
export const EARTH_DAY_AUDIO='wahretageslaenge';
export const ROTATION_START=28;
export const SIDEREAL_STOP=107;
export const SOLAR_RESUME=123;
export const SOLAR_END=130;
export function narratedEarthTime(audioSeconds){
 if(!Number.isFinite(audioSeconds)||audioSeconds<ROTATION_START)return {phase:'waiting',elapsed:0,record:false};
 if(audioSeconds>=SOLAR_END)return {phase:'solar',elapsed:48,record:true};
 if(audioSeconds>=SOLAR_RESUME)return {phase:'rest',elapsed:41+7*(audioSeconds-SOLAR_RESUME)/(SOLAR_END-SOLAR_RESUME),record:true};
 if(audioSeconds>=SIDEREAL_STOP)return {phase:'sidereal',elapsed:36,record:true};
 return {phase:'rotating',elapsed:36*(audioSeconds-ROTATION_START)/(SIDEREAL_STOP-ROTATION_START),record:true};
}
