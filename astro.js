export const DEG=Math.PI/180;
export const AU_KM=149597870.7;
export const J2000=2451545.0;

export function julianDay(date){
  const y=date.getUTCFullYear();
  const m=date.getUTCMonth()+1;
  const D=date.getUTCDate()+((date.getUTCHours()+((date.getUTCMinutes()+((date.getUTCSeconds()+date.getUTCMilliseconds()/1000)/60))/60))/24);
  let Y=y,M=m;
  if(M<=2){Y-=1;M+=12;}
  const A=Math.floor(Y/100),B=2-A+Math.floor(A/4);
  return Math.floor(365.25*(Y+4716))+Math.floor(30.6001*(M+1))+D+B-1524.5;
}
export function centuriesSinceJ2000(date){return (julianDay(date)-J2000)/36525;}
export function daysSinceJ2000(date){return julianDay(date)-J2000;}
export function normalizeAngle(a){a%=Math.PI*2; return a<0?a+Math.PI*2:a;}
export function clampDate(date,minYear=1900,maxDate=new Date()){
  const min=Date.UTC(minYear,0,1,0,0,0,0), max=maxDate.getTime();
  return new Date(Math.max(min,Math.min(max,date.getTime())));
}
export function addUTC(date,{years=0,months=0,days=0,hours=0}={}){
  const d=new Date(date.getTime());
  if(years)d.setUTCFullYear(d.getUTCFullYear()+years);
  if(months)d.setUTCMonth(d.getUTCMonth()+months);
  if(days)d.setUTCDate(d.getUTCDate()+days);
  if(hours)d.setUTCHours(d.getUTCHours()+hours);
  return d;
}

const ELEMENTS={
  Mercury:{a:[0.38709927,0.00000037],e:[0.20563593,0.00001906],I:[7.00497902,-0.00594749],L:[252.25032350,149472.67411175],wbar:[77.45779628,0.16047689],Omega:[48.33076593,-0.12534081],b:0,c:0,s:0,f:0,tilt:0.034,rotationHours:1407.6,retrograde:false,color:0xb7b1ab},
  Venus:{a:[0.72333566,0.00000390],e:[0.00677672,-0.00004107],I:[3.39467605,-0.00078890],L:[181.97909950,58517.81538729],wbar:[131.60246718,0.00268329],Omega:[76.67984255,-0.27769418],b:0,c:0,s:0,f:0,tilt:177.36,rotationHours:5832.5,retrograde:true,color:0xe3d4a8},
  Earth:{a:[1.00000261,0.00000562],e:[0.01671123,-0.00004392],I:[-0.00001531,-0.01294668],L:[100.46457166,35999.37244981],wbar:[102.93768193,0.32327364],Omega:[0,0],b:0,c:0,s:0,f:0,tilt:23.439,rotationHours:23.9344696,retrograde:false,color:0x5f89d8},
  Mars:{a:[1.52371034,0.00001847],e:[0.09339410,0.00007882],I:[1.84969142,-0.00813131],L:[-4.55343205,19140.30268499],wbar:[-23.94362959,0.44441088],Omega:[49.55953891,-0.29257343],b:0,c:0,s:0,f:0,tilt:25.19,rotationHours:24.6229,retrograde:false,color:0xcb6844},
  Jupiter:{a:[5.20288700,-0.00011607],e:[0.04838624,-0.00013253],I:[1.30439695,-0.00183714],L:[34.39644051,3034.74612775],wbar:[14.72847983,0.21252668],Omega:[100.47390909,0.20469106],b:-0.00012452,c:0.06064060,s:-0.35635438,f:38.35125,tilt:3.13,rotationHours:9.925,retrograde:false,color:0xcbb899},
  Saturn:{a:[9.53667594,-0.00125060],e:[0.05386179,-0.00050991],I:[2.48599187,0.00193609],L:[49.95424423,1222.49362201],wbar:[92.59887831,-0.41897216],Omega:[113.66242448,-0.28867794],b:0.00025899,c:-0.13434469,s:0.87320147,f:38.35125,tilt:26.73,rotationHours:10.656,retrograde:false,color:0xd9ca9b},
  Uranus:{a:[19.18916464,-0.00196176],e:[0.04725744,-0.00004397],I:[0.77263783,-0.00242939],L:[313.23810451,428.48202785],wbar:[170.95427630,0.40805281],Omega:[74.01692503,0.04240589],b:0.00058331,c:-0.97731848,s:0.17689245,f:7.67025,tilt:97.77,rotationHours:17.24,retrograde:true,color:0xb5eef2},
  Neptune:{a:[30.06992276,0.00026291],e:[0.00859048,0.00005105],I:[1.77004347,0.00035372],L:[-55.12002969,218.45945325],wbar:[44.96476227,-0.32241464],Omega:[131.78422574,-0.00508664],b:-0.00041348,c:0.68346318,s:-0.10162547,f:7.67025,tilt:28.32,rotationHours:16.11,retrograde:false,color:0x6588d8}
};

function solveKepler(M,e){
  let E=M + e*Math.sin(M)*(1+e*Math.cos(M));
  for(let i=0;i<12;i++){
    const d=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));
    E-=d; if(Math.abs(d)<1e-9)break;
  }
  return E;
}

export function planetHeliocentric(name,date,anomaly=null){
  const p=ELEMENTS[name]; if(!p)throw new Error(`Unknown planet ${name}`);
  const T=centuriesSinceJ2000(date);
  const a=p.a[0]+p.a[1]*T;
  const e=p.e[0]+p.e[1]*T;
  const I=(p.I[0]+p.I[1]*T)*DEG;
  const L=(p.L[0]+p.L[1]*T)*DEG;
  const wbar=(p.wbar[0]+p.wbar[1]*T)*DEG;
  const Omega=(p.Omega[0]+p.Omega[1]*T)*DEG;
  const omega=wbar-Omega;
  let M=L-wbar; // JPL Tabelle 1: keine Zusatzterme der Tabelle 2b.
  M=((M+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;
  const E=anomaly===null?solveKepler(M,e):anomaly;
  const x=a*(Math.cos(E)-e);
  const y=a*Math.sqrt(1-e*e)*Math.sin(E);
  const cosw=Math.cos(omega),sinw=Math.sin(omega),cosO=Math.cos(Omega),sinO=Math.sin(Omega),cosI=Math.cos(I),sinI=Math.sin(I);
  const xecl=(cosw*cosO-sinw*sinO*cosI)*x + (-sinw*cosO-cosw*sinO*cosI)*y;
  const yecl=(cosw*sinO+sinw*cosO*cosI)*x + (-sinw*sinO+cosw*cosO*cosI)*y;
  const zecl=(sinw*sinI)*x + (cosw*sinI)*y;
  return {x:xecl,y:yecl,z:zecl,a,e,I,Omega,omega,tilt:p.tilt,rotationHours:p.rotationHours,retrograde:p.retrograde,color:p.color};
}

export function phaseFromDate(date){
  const synodic=29.530588853;
  const epoch=Date.UTC(2000,0,6,18,14,0,0); // bekannter Neumond
  const age=((date.getTime()-epoch)/86400000)%synodic;
  return (age+synodic)%synodic;
}

export function moonOrbitFromDate(date){
  // Vereinfachte mittlere Mondbahn: siderische Umlaufzeit und feste Inklination.
  const days=daysSinceJ2000(date);
  const sidereal=27.321661;
  const angle=normalizeAngle(days/sidereal*Math.PI*2 + 125.08*DEG);
  return {angle,inclination:5.145*DEG};
}

export const PLANET_INFO=Object.freeze({
  Mercury:{name:'Merkur',radius:0.055,orbitRadius:1.15,lineRadius:1.20,texture:'./assets/mercury.webp'},
  Venus:{name:'Venus',radius:0.095,orbitRadius:1.60,lineRadius:1.75,texture:'./assets/venus_surface.webp',atmosphere:'./assets/venus_atmosphere.webp'},
  Earth:{name:'Erde',radius:0.100,orbitRadius:2.10,lineRadius:2.35,texture:'./assets/earth/world.200401.3x5400x2700.webp',night:'./assets/earth_night.webp',clouds:'./assets/level3-clouds.png'},
  Mars:{name:'Mars',radius:0.070,orbitRadius:2.70,lineRadius:3.00,texture:'./assets/mars.webp'},
  Jupiter:{name:'Jupiter',radius:0.225,orbitRadius:3.75,lineRadius:4.15,texture:'./assets/jupiter.webp'},
  Saturn:{name:'Saturn',radius:0.185,orbitRadius:4.70,lineRadius:5.35,texture:'./assets/saturn.webp',ring:'./assets/saturn_ring.webp'},
  Uranus:{name:'Uranus',radius:0.135,orbitRadius:5.85,lineRadius:6.55,texture:'./assets/uranus.webp'},
  Neptune:{name:'Neptun',radius:0.130,orbitRadius:6.95,lineRadius:7.55,texture:'./assets/neptune.webp'}
});
