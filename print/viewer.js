import * as T from 'three'
import {STLLoader} from 'three/addons/loaders/STLLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
export function show(area,bytes,part){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.5,1600)
 const geometry=new STLLoader().parse(bytes).center()
 geometry.computeBoundingSphere()
 const r=geometry.boundingSphere.radius
 const material=new T.MeshStandardMaterial({color:part.color,roughness:.55})
 scene.add(new T.Mesh(geometry,material),new T.HemisphereLight(0xffffff,0xd6e0ff,1.7))
 const sun=new T.DirectionalLight(0xffffff,2.2)
 sun.position.set(-.5,-.8,1.6);scene.add(sun)
 camera.up.set(0,0,1)
 camera.position.set(...(part.view||[.5,-1,1])).setLength(r*4)
 const controls=new OrbitControls(camera,renderer.domElement)
 controls.minDistance=1.3*r;controls.maxDistance=8*r;controls.enablePan=false
 const render=()=>renderer.render(scene,camera)
 controls.addEventListener('change',render)
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 const resize=()=>{
   camera.aspect=area.clientWidth/area.clientHeight
   camera.updateProjectionMatrix()
   renderer.setSize(area.clientWidth,area.clientHeight)
   render()
 }
 const hint=document.createElement('span');hint.textContent='Drag to rotate · Scroll or pinch to zoom'
 area.replaceChildren(renderer.domElement,hint)
 const obs=new ResizeObserver(resize)
 obs.observe(area);resize()
 return ()=>{obs.disconnect();controls.dispose();geometry.dispose();material.dispose();renderer.dispose();renderer.forceContextLoss()}
}
