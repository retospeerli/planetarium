// Single, uninterrupted Earth pressure front. Radius in laboratory metres,
// time is the existing impact simulation clock, not an actual blast solver.
export const frontRadius=t=>t<=0?0:9.2*t+2.4*(-Math.expm1(-t/.11));
export function frontArrival(r){
 if(r<=0)return 0;
 let lo=0,hi=r/9.2;
 for(let i=0;i<22;i++){const m=(lo+hi)*.5;if(frontRadius(m)<r)lo=m;else hi=m;}
 return (lo+hi)*.5;
}
export const waveExtent=b=>Math.hypot(Math.max(Math.abs(b.minX),Math.abs(b.maxX)),Math.max(Math.abs(b.minZ),Math.abs(b.maxZ)));
export const withinRoom=(x,z,b,pad=0)=>x>=b.minX-pad&&x<=b.maxX+pad&&z>=b.minZ-pad&&z<=b.maxZ+pad;
