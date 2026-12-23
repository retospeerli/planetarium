// Same local acceleration in both trials; Earth or Moon as configured. Quadratic aerodynamic drag is an
// illustrative effective coefficient (not a measurement of a particular feather).
export const LUNAR_G=1.62;
export const EARTH_G=9.81;
export const FALL_HEIGHT=1.35;
export const DRAG=Object.freeze({hammer:.012,feather:8.0});
export function fallTime(height,drag=0,g=LUNAR_G){
 if(height<=0)return 0;
 return drag<=0?Math.sqrt(2*height/g):Math.acosh(Math.exp(drag*height))/Math.sqrt(g*drag);
}
export function fallDistance(t,drag=0,g=LUNAR_G){
 return drag<=0?.5*g*t*t:Math.log(Math.cosh(Math.sqrt(g*drag)*t))/drag;
}
export function pairTrial({air,height=FALL_HEIGHT,g=LUNAR_G}){
 const k=air?DRAG:{hammer:0,feather:0};
 const times={hammer:fallTime(height,k.hammer,g),feather:fallTime(height,k.feather,g)};
 return {height,times,at(t,key){return Math.max(0,height-fallDistance(Math.min(t,times[key]),k[key],g));},complete(t){return t>=Math.max(times.hammer,times.feather);}};
}
