import * as T from '../vendor/three.module.js';
import {random} from './geo.js';
export function detailTextures(renderer,base=[128,128,128],seed=44){
 const n=1024,r=random(seed),a=new Float32Array(n*n),c=new Uint8Array(n*n*4),normal=new Uint8Array(n*n*4),rough=new Uint8Array(n*n*4);
 for(let i=0;i<a.length;i++)a[i]=r();
 const get=(x,y)=>a[((y+n)%n)*n+((x+n)%n)];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){let i=y*n+x,k=i*4,f=.84+.32*a[i],dx=get(x+1,y)-get(x-1,y),dy=get(x,y+1)-get(x,y-1);for(let j=0;j<3;j++){c[k+j]=base[j]*f;rough[k+j]=220+a[i]*30}c[k+3]=rough[k+3]=normal[k+3]=255;normal[k]=128+dx*25;normal[k+1]=128+dy*25;normal[k+2]=250}
 function make(data,srgb=false){const t=new T.DataTexture(data,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy());if(srgb)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t}
 return {map:make(c,true),normalMap:make(normal),roughnessMap:make(rough)}
}
export function environment(renderer){const s=new T.Scene(),g=new T.SphereGeometry(100,32,16),m=new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p; void main(){vec3 d=normalize(p);float h=max(d.y,0.);vec3 c=mix(vec3(.72,.82,.91),vec3(.22,.48,.78),pow(h,.6));float sun=pow(max(dot(d,normalize(vec3(-.6,.8,.35))),0.),120.);gl_FragColor=vec4(c+sun*3.,1.);}'});
 s.add(new T.Mesh(g,m));const pm=new T.PMREMGenerator(renderer),rt=pm.fromScene(s,.04);pm.dispose();g.dispose();m.dispose();return rt}
