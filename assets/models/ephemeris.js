import {DATA,START_JD,STEP,COUNT} from './ephemeris-data.js';
import {julianDay,DEG,daysSinceJ2000} from './astro.js';
const raw=atob(DATA),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
const view=new DataView(bytes.buffer);
export const EARTH_KM=6371.0084,MOON_KM=1737.4,AU_KM=149597870.7;
export const MIN_DATE=Date.UTC(1900,0,1),MAX_DATE=Date.UTC(2050,0,1);
export function ephemeris(date){
 const f=(julianDay(date)-START_JD)/STEP,k=Math.floor(f),t=f-k;
 if(k<1||k+2>=COUNT)throw new RangeError('Datum ausserhalb Ephemeridenbereich');
 const v=Array.from({length:6},(_,j)=>{const get=i=>view.getInt32((i*6+j)*4,true);const a=get(k-1),b=get(k),c=get(k+1),d=get(k+2);return .5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);});
 return {moon:v.slice(0,3).map(x=>x/10),sun:v.slice(3).map(x=>x*AU_KM/1e8)};
}
// IAU/NAIF pck00011: mean pole and prime meridian; lunar periodic terms included.
const POLES={Sun:[286.13,0,63.87,0,84.176,14.1844],Mercury:[281.0103,-.0328,61.4155,-.0049,329.5988,6.1385108],Venus:[272.76,0,67.16,0,160.20,-1.4813688],Earth:[0,-.641,90,-.557,190.147,360.9856235],Mars:[317.68143,-.1061,52.88650,-.0609,176.630,350.89198226],Jupiter:[268.056595,-.006499,64.495303,.002413,284.95,870.536],Saturn:[40.589,-.036,83.537,-.004,38.90,810.7939024],Uranus:[257.311,0,-15.175,0,203.81,-501.1600928],Neptune:[299.36,0,43.46,0,249.978,541.1397757],Moon:[269.9949,.0031,66.5392,.013,38.3213,13.17635815]};
const E=[[125.045,-.0529921],[250.089,-.1059842],[260.008,13.0120009],[176.625,13.3407154],[357.529,.9856003],[311.589,26.4057084],[134.963,13.064993],[276.617,.3287146],[34.226,1.7484877],[15.134,-.1589763],[119.743,.0036096],[239.961,.1643573],[25.053,12.9590088]];
const RA=[-3.8787,-.1204,.070,-.0172,0,.0072,0,0,0,-.0052,0,0,.0043],DEC=[1.5419,.0239,-.0278,.0068,0,-.0029,.0009,0,0,.0008,0,0,-.0009],W=[3.561,.1208,-.0642,.0158,.0252,-.0066,-.0047,-.0046,.0028,.0052,.004,.0019,-.0044];
export function orientation(name,date){
 const d=daysSinceJ2000(date),T=d/36525,p=POLES[name];let ra=p[0]+p[1]*T,dec=p[2]+p[3]*T,w=p[4]+p[5]*d;
 if(name==='Moon'){w-=1.4e-12*d*d;E.forEach(([a,b],i)=>{const e=(a+b*d)*DEG;ra+=RA[i]*Math.sin(e);dec+=DEC[i]*Math.cos(e);w+=W[i]*Math.sin(e);});}
 if(name==='Neptune'){const n=(357.85+52.316*T)*DEG;ra+=.7*Math.sin(n);dec-=.51*Math.cos(n);w-=.48*Math.sin(n);}
 return {ra:ra*DEG,dec:dec*DEG,w:w*DEG};
}
const ob=23.439291111*DEG;
// Right-handed world: X=ecliptic X, Y=ecliptic north, Z=-ecliptic Y.
export function eqToWorld([x,y,z]){return [x,z*Math.cos(ob)-y*Math.sin(ob),-y*Math.cos(ob)-z*Math.sin(ob)];}
export function eclToWorld([x,y,z]){return [x,z,-y];}
export function bodyBasis(name,date){
 const {ra,dec,w}=orientation(name,date),n=[Math.cos(dec)*Math.cos(ra),Math.cos(dec)*Math.sin(ra),Math.sin(dec)],q=[-Math.sin(ra),Math.cos(ra),0],r=[-Math.sin(dec)*Math.cos(ra),-Math.sin(dec)*Math.sin(ra),Math.cos(dec)];
 const x=q.map((v,i)=>v*Math.cos(w)+r[i]*Math.sin(w)),east=q.map((v,i)=>-v*Math.sin(w)+r[i]*Math.cos(w));
 return [eqToWorld(x),eqToWorld(n),eqToWorld(east.map(v=>-v))];
}
export function moonFraction(date){const {moon,sun}=ephemeris(date),s=sun.map((x,i)=>x-moon[i]);const dot=moon.reduce((a,v,i)=>a-v*s[i],0)/(Math.hypot(...moon)*Math.hypot(...s));return (1+Math.max(-1,Math.min(1,dot)))/2;}
export function advance(date,dt,daysPerSecond){return new Date(Math.min(MAX_DATE,Math.max(MIN_DATE,date.getTime()+dt*daysPerSecond*864e5)));}
