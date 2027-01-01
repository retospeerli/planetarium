import {createTransport} from './transport.js';
export const BBOX=[8.53123788,47.11480316,8.75617274,47.31676710];
export function wgsToLV(lon,lat){const a=(lat*3600-169028.66)/10000,b=(lon*3600-26782.5)/10000;return [2600072.37+211455.93*b-10938.51*b*a-.36*b*a*a-44.54*b*b*b,1200147.07+308807.95*a+3745.25*b*b+76.63*a*a-194.56*b*b*a+119.79*a*a*a]}
export function tileCenter(id,origin){const [x,y]=id.split('-').map(Number),n=16384,lon=(x+.5)/n*360-180,lat=Math.atan(Math.sinh(Math.PI*(1-2*(y+.5)/n)))*180/Math.PI;const [e,no]=wgsToLV(lon,lat);return [e-origin[0],origin[1]-no]}
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function random(seed){let s=seed|0;return ()=>{s=(Math.imul(1664525,s)+1013904223)|0;return (s>>>0)/4294967296}}
async function fetchOK(url){const r=await fetch(url);if(!r.ok)throw Error(url+' HTTP '+r.status);return r}
export async function loadData(progress){
 const manifest=await (await fetchOK('data/manifest.json')).json();
 const heights=new Float32Array(await (await fetchOK('data/height.f32')).arrayBuffer());if(heights.length!==manifest.n**2)throw Error('Ungültiges Höhenraster');
 progress('Höhenmodell geladen',25);
 const fine=await Promise.all(manifest.fine.map(async t=>({...t,a:new Float32Array(await (await fetchOK('data/'+t.name)).arrayBuffer())})));
 const [x0,z0,x1,z1]=manifest.bounds,n=manifest.n;const mask=new Uint8Array(await (await fetchOK('data/mask.u8')).arrayBuffer());
 function biome(x,z){let i=clamp(Math.floor((x-x0)/(x1-x0)*1024),0,1023),j=clamp(Math.floor((z-z0)/(z1-z0)*1024),0,1023);return mask[j*1024+i]}
 function bilinear(a,n,u,v){u=clamp(u,0,n-1.00001);v=clamp(v,0,n-1.00001);const i=Math.floor(u),j=Math.floor(v),p=u-i,q=v-j,k=j*n+i;return (a[k]*(1-p)+a[k+1]*p)*(1-q)+(a[k+n]*(1-p)+a[k+n+1]*p)*q}
 function base(x,z){return bilinear(heights,n,(x-x0)/(x1-x0)*(n-1),(z-z0)/(z1-z0)*(n-1))}
 function height(x,z){let h=base(x,z);for(const t of fine){let a=x-t.x,b=z-t.z;if(a>=0&&b>=0&&a<=t.size&&b<=t.size){let mix=clamp(Math.min(a,b,t.size-a,t.size-b)/40,0,1);h+=(bilinear(t.a,t.n,a/t.size*(t.n-1),b/t.size*(t.n-1))-h)*mix;break}}return h}
 const structures=await (await fetchOK('data/structures.json')).json();const transport=createTransport({height},structures);
 return {manifest,base,height,biome,transport,tiles:manifest.tiles.map(id=>({id,center:tileCenter(id,manifest.origin)})),async tile(id){const d=await (await fetchOK('data/tiles/'+id+'.json')).json();if(manifest.cityTiles?.includes(id)){const [raw,bounds]=await Promise.all([(await fetchOK('data/tiles/'+id+'.city.f32')).arrayBuffer(),(await fetchOK('data/tiles/'+id+'.city.json')).json()]);d.city=new Float32Array(raw);d.cityBounds=bounds}if(manifest.transportTiles?.includes(id)){d.transport=await (await fetchOK('data/tiles/'+id+'.transport.json')).json()}return d}}
}
