// Level 4: replace only the optical halo in the existing sky. No light,
// terrain, reflection or camera settings are changed.
import * as THREE from 'three';
export function installSharpMoonSun(world,camera){
 const sky=world.root.getObjectByName('Planetarischer Himmel');
 const previous=sky?.material;
 let skyMaterial=null;
 if(previous?.uniforms?.uMoon?.value===1){
  const fragment=previous.fragmentShader
   .replace(/c=vec3\(star\*\.72\)\+vec3\(1\.,\.98,\.92\)\*\(2\.8\*exp\(-a\*a\/\.00020\)\+\.22\*exp\(-a\*a\/\.003\)\);/,'c=vec3(star*.72);')
   .replace(/c\+=vec3\(16\.\)\*\(1\.-smoothstep\(\.0043,\.0054,a\)\);/,'');
  if(fragment!==previous.fragmentShader&&!fragment.includes('2.8*exp(-a*a/.00020)')){
   skyMaterial=previous.clone();skyMaterial.uniforms.uSun.value=previous.uniforms.uSun.value;skyMaterial.fragmentShader=fragment;sky.material=skyMaterial;
  }else{
   console.warn('Mondsonne: unbekannter Himmelshader; vorhandene Sonnendarstellung bleibt erhalten.');
   return {update(){},dispose(){}};
  }
 }else return {update(){},dispose(){}};
 // True angular diameter approx. 0.53 degrees. The photosphere is white,
 // untonemapped and non-blooming (no scattering halo in a vacuum).
 const distance=Math.min(180,camera.far*.75),radius=distance*Math.tan(0.2665*Math.PI/180);
 const disk=new THREE.Mesh(new THREE.SphereGeometry(radius,48,32),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false,fog:false}));
 disk.name='Mond · scharfe Sonnenscheibe';disk.raycast=()=>{};disk.castShadow=false;disk.receiveShadow=false;
 world.root.add(disk);
 const pos=new THREE.Vector3();
 function update(){camera.getWorldPosition(pos);pos.addScaledVector(world.sunDirection,distance);world.root.worldToLocal(pos);disk.position.copy(pos);}
 update();
 return {update,dispose(){disk.removeFromParent();disk.geometry.dispose();disk.material.dispose();if(sky.material===skyMaterial)sky.material=previous;skyMaterial.dispose();}};
}
