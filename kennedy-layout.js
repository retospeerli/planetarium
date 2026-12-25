// Apollo-era setting inspired by the real coastal geography at LC-39A.
// This is a spatially compressed reconstruction, not an imported survey.
// All coordinates, heights and road widths are in metres.
export const KSC_PAD={halfX:43,halfZ:46};
export const KSC_ACCESS=[[10,23],[82,188],[126,289],[176,403],[124,640]];
export const KSC_PERIMETER=[[-148,-180],[135,-180],[205,-112],[205,175],[145,228],[-129,228],[-206,150],[-206,-120],[-148,-180]];
export const KSC_ROADS=[
 {points:KSC_ACCESS,width:11,markings:true},
 {points:KSC_PERIMETER,width:6.6,markings:true},
 {points:[[-43,-17],[-93,-17],[-148,-52],[-206,-52]],width:6},
 {points:[[36,-43],[72,-76],[135,-76],[205,-76]],width:6},
 {points:[[-15,-46],[-15,-180]],width:5.5}
];
export const KSC_PONDS=[{x:-105,z:100,rx:67,rz:48,angle:.2},{x:-111,z:-112,rx:52,rz:34,angle:-.21},{x:121,z:-127,rx:39,rz:24,angle:.15},{x:112,z:97,rx:26,rz:47,angle:.2},{x:-320,z:252,rx:115,rz:148,angle:.45}];
export const KSC_WATER_Y=-2.20;
const mix=(a,b,t)=>a+(b-a)*t, clamp=x=>Math.max(0,Math.min(1,x));
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
function hash(x,z){const n=Math.sin(x*127.1+z*311.7+42.37)*43758.5453123;return n-Math.floor(n);}
export function field(x,z){const i=Math.floor(x),j=Math.floor(z),a=smooth(0,1,x-i),b=smooth(0,1,z-j);return mix(mix(hash(i,j),hash(i+1,j),a),mix(hash(i,j+1),hash(i+1,j+1),a),b);}
export function segmentDistance(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz));return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);}
export function padDistance(x,z){return Math.max(Math.abs(x)-KSC_PAD.halfX,Math.abs(z)-KSC_PAD.halfZ);}
export function roadDistance(x,z){let d=1e9;for(const r of KSC_ROADS)for(let i=1;i<r.points.length;i++)d=Math.min(d,segmentDistance(x,z,r.points[i-1],r.points[i])-r.width/2);return d;}
export function coastX(z){return 272+26*Math.sin(z*.0032+1)+12*Math.sin(z*.0091)-.075*z;}
export function pondDistance(x,z){let d=1e9;for(const p of KSC_PONDS){const a=x-p.x,b=z-p.z,c=Math.cos(p.angle),s=Math.sin(p.angle);let r=Math.hypot((a*c+b*s)/p.rx,(-a*s+b*c)/p.rz);r+=(field(x*.09,z*.09)-.5)*.15;d=Math.min(d,r);}return d;}
export function terrainHeight(x,z){
 const coast=coastX(z)-x;
 let h=-1.34+1.8*(field(x*.023,z*.023)-.2)+.9*(field(x*.062,z*.062)-.5)+.20*(field(x*.33,z*.33)-.5);
 // Low, sloping sandy berm around the launch apron, rising from wet lowlands.
 h+=1.0*Math.exp(-Math.pow(Math.max(0,padDistance(x,z))/23,2));
 h=mix(h,-5,smooth(14,-19,coast));
 if(coast>2&&coast<38)h+=(1.6+field(x*.017,z*.017)*1.8)*Math.sin(Math.PI*smooth(2,38,coast));
 h=mix(h,-3.95,1-smooth(.77,1.13,pondDistance(x,z)));
 const paved=Math.min(padDistance(x,z),roadDistance(x,z));
 // Wide interpolation margin keeps triangles below the flat 0-m carriageway.
 return mix(-.085,h,smooth(3,13,paved));
}
export function plantAllowed(x,z,clearance=0){return padDistance(x,z)>5+clearance&&roadDistance(x,z)>2.7+clearance&&coastX(z)-x>14&&terrainHeight(x,z)>KSC_WATER_Y+.28;}
