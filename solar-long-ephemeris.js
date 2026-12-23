// JPL Solar System Dynamics, Approximate Positions of the Planets, tables 2a/2b.
// https://ssd.jpl.nasa.gov/planets/approx_pos.html
// A single continuous 3000 BCE–3000 CE fit (Earth = Earth/Moon barycentre).
// UTC approximates the dynamical time argument for this educational display.
import {centuriesSinceJ2000,DEG} from './astro.js';
const ELEMENTS={
 Mercury:[[.38709843,.20563661,7.00559432,252.25166724,77.45771895,48.33961819],[0,.00002123,-.00590158,149472.67486623,.15940013,-.12214182]],
 Venus:[[.72332102,.00676399,3.39777545,181.97970850,131.76755713,76.67261496],[-.00000026,-.00005107,.00043494,58517.81560260,.05679648,-.27274174]],
 Earth:[[1.00000018,.01673163,-.00054346,100.46691572,102.93005885,-5.11260389],[-.00000003,-.00003661,-.01337178,35999.37306329,.31795260,-.24123856]],
 Mars:[[1.52371243,.09336511,1.85181869,-4.56813164,-23.91744784,49.71320984],[.00000097,.00009149,-.00724757,19140.29934243,.45223625,-.26852431]],
 Jupiter:[[5.20248019,.04853590,1.29861416,34.33479152,14.27495244,100.29282654],[-.00002864,.00018026,-.00322699,3034.90371757,.18199196,.13024619],[-.00012452,.06064060,-.35635438,38.35125]],
 Saturn:[[9.54149883,.05550825,2.49424102,50.07571329,92.86136063,113.63998702],[-.00003065,-.00032044,.00451969,1222.11494724,.54179478,-.25015002],[.00025899,-.13434469,.87320147,38.35125]],
 Uranus:[[19.18797948,.04685740,.77298127,314.20276625,172.43404441,73.96250215],[-.00020455,-.00001550,-.00180155,428.49512595,.09266985,.05739699],[.00058331,-.97731848,.17689245,7.67025]],
 Neptune:[[30.06952752,.00895439,1.77005520,304.22289287,46.68158724,131.78635853],[.00006447,.00000818,.00022400,218.46515314,.01009938,-.00606302],[-.00041348,.68346318,-.10162547,7.67025]]
};
export const PLANETS=Object.freeze(Object.keys(ELEMENTS));
export const DAY=86400000;
export function historicalDate(year,era,month=1,day=1,hour=0,minute=0){
 if(!['BCE','CE'].includes(era)||![year,month,day,hour,minute].every(Number.isInteger)||year<1||month<1||month>12||day<1||day>31||hour<0||hour>23||minute<0||minute>59)return null;
 // Astronomical year 0 = 1 BCE; there is no year 0 in the historical UI.
 const y=era==='BCE'?1-year:year,d=new Date(0);
 d.setUTCFullYear(y,month-1,day);d.setUTCHours(hour,minute,0,0);
 return d.getUTCFullYear()===y&&d.getUTCMonth()===month-1&&d.getUTCDate()===day?d:null;
}
export const SOLAR_MIN=+historicalDate(100,'BCE'),SOLAR_MAX=+historicalDate(2050,'CE',12,31,23,59)+59999;
export function historicalFields(date){
 const y=date.getUTCFullYear();
 return {year:y<=0?1-y:y,era:y<=0?'BCE':'CE',month:date.getUTCMonth()+1,day:date.getUTCDate(),hour:date.getUTCHours(),minute:date.getUTCMinutes()};
}
export function historicalText(date){
 const d=historicalFields(date),pad=n=>String(n).padStart(2,'0');
 return `${pad(d.day)}.${pad(d.month)}.${d.year}${d.era==='BCE'?' v. Chr.':''} · ${pad(d.hour)}:${pad(d.minute)} UTC`;
}
export function validSolarDate(date){return date instanceof Date&&+date>=SOLAR_MIN&&+date<=SOLAR_MAX;}
export function advanceSolar(date,seconds,daysPerSecond){return new Date(Math.max(SOLAR_MIN,Math.min(SOLAR_MAX,+date+seconds*daysPerSecond*DAY)));}
export function longPlanetPosition(name,date,eccentricAnomaly=null){
 const p=ELEMENTS[name];if(!p||!validSolarDate(date))throw new RangeError('Planet oder Datum ausserhalb des Modells');
 const T=centuriesSinceJ2000(date),[a,e,incl,L,peri,node]=p[0].map((v,i)=>v+p[1][i]*T);
 const [b,c,s,f]=p[2]||[0,0,0,0];
 let M=(L-peri+b*T*T+c*Math.cos(f*T*DEG)+s*Math.sin(f*T*DEG))*DEG;
 M=((M+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
 let E=eccentricAnomaly??M+e*Math.sin(M);
 if(eccentricAnomaly===null)for(let i=0;i<15;i++){const delta=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));E-=delta;if(Math.abs(delta)<1e-12)break;}
 const w=(peri-node)*DEG,O=node*DEG,I=incl*DEG,x=a*(Math.cos(E)-e),y=a*Math.sqrt(1-e*e)*Math.sin(E);
 const cw=Math.cos(w),sw=Math.sin(w),co=Math.cos(O),so=Math.sin(O),ci=Math.cos(I),si=Math.sin(I);
 return {x:(cw*co-sw*so*ci)*x+(-sw*co-cw*so*ci)*y,
 y:(cw*so+sw*co*ci)*x+(-sw*so+cw*co*ci)*y,z:sw*si*x+cw*si*y,a,e,I,E,M};
}
