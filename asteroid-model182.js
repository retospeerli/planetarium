// The two levels refer to exactly the same original asteroid file.
import {THREE} from './engine.js?v=5.25';
export const BENNU_FILE='./assets/models/Asteroid 101955 Bennu.stl';
export const HRASCHINA_FILE='./assets/models/meteorites/hraschina_meteorite_nhmw-min-a2.glb';
export async function loadBennu(pivot,{size=.56,maxDiameter=size,maxHeight=size,signal,alive=()=>true,loader,fetchFile=fetch}={}){
 const STLLoader=loader??(await import('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/STLLoader.js')).STLLoader;
 if(!alive())return null;
 const res=await fetchFile(new URL(BENNU_FILE,document.baseURI),{signal});
 if(!res.ok)throw new Error('Bennu: HTTP '+res.status+' · '+BENNU_FILE);
 const data=await res.arrayBuffer();if(!alive())return null;
 const geo=new STLLoader().parse(data);geo.computeVertexNormals();
 const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0x888888,roughness:.93,metalness:0}));
 mesh.name='Asteroid Bennu · Original-STL';mesh.rotation.x=-Math.PI/2;mesh.updateMatrixWorld(true);
 let b=new THREE.Box3().setFromObject(mesh),d=b.getSize(new THREE.Vector3()),m=Math.max(d.x,d.y,d.z);
 if(!(m>0&&Number.isFinite(m))){geo.dispose();mesh.material.dispose();throw new Error('Ungültige Bennu-Modellabmessungen');}
 const scale=Math.min(size/m,maxDiameter/Math.max(.0001,Math.hypot(d.x,d.z)),maxHeight/Math.max(.0001,d.y));
 mesh.scale.setScalar(scale);mesh.updateMatrixWorld(true);b=new THREE.Box3().setFromObject(mesh);const c=b.getCenter(new THREE.Vector3());
 mesh.position.set(-c.x,-b.min.y,-c.z);mesh.castShadow=mesh.receiveShadow=true;pivot.add(mesh);return mesh;
}
