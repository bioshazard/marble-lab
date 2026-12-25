import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {model} from './models.js'
import {part,kit,ports,pos,point,curve,V,X,Y,Z,joint} from './kit.js'
const initial=V(-.46,.665,1)
const makeCam=()=>new T.OrthographicCamera(-1,1,1,-1,.01,300)
const projected=(group,camera)=>{
 const box=new T.Box3()
 group.updateMatrixWorld(true);camera.updateMatrixWorld(true)
 group.traverse(o=>{
   if(!o.isMesh)return
   let m=new T.Matrix4().multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld)
   const attr=o.geometry.attributes.position, p=V()
   for(let i=0;i<attr.count;i++)box.expandByPoint(p.fromBufferAttribute(attr,i).applyMatrix4(m))
 })
 return box
}
function thumbnails(renderer){
 const cam=makeCam(),s=new T.Scene()
 renderer.setSize(260,164,false)
 for(const k in kit){
   const root=model(part(k));s.add(root)
   const v={long:[-.8,.65,1],short:[-.86,.75,1],u:[-1,1.12,.5],steps:[.65,.68,1],slope:[.65,.55,1],funnel:[-.46,1,1],tile:[.48,1,.65],ring:[.3,.79,1],oct:[.3,.9,1],cross:[.57,1,1],turn:[-1,.96,.46]}[k]||[.4,.7,1]
   cam.position.set(...v).multiplyScalar(5)
   cam.lookAt(0,0,0);cam.zoom=1
   const box=projected(s,cam),size=box.getSize(V()),center=box.getCenter(V())
   let h=Math.max(size.y,size.x*164/260)*.56,w=h*260/164
   cam.left=center.x-w;cam.right=center.x+w;cam.top=center.y+h;cam.bottom=center.y-h;cam.updateProjectionMatrix()
   renderer.render(s,cam)
   document.querySelector('#img-'+k).src=renderer.domElement.toDataURL()
   s.remove(root)
 }
}
function floorMesh(){
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,
 vertexShader:`varying vec3 xyz;void main(){
   xyz=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
 fragmentShader:`varying vec3 xyz;void main(){
   vec2 p=xyz.xz;
   vec2 width=fwidth(p);
   vec2 aa=abs(fract(p-.5)-.5)/width;
   float line=1.-min(1.,min(aa.x,aa.y));
   float fade=1.-smoothstep(2.,14.,length(p-vec2(2.,1.)));
   gl_FragColor=vec4(.34,.53,.77,line*fade*.19);
 }`})
 const m=new T.Mesh(new T.PlaneGeometry(250,250).rotateX(-Math.PI/2),mat)
 m.renderOrder=-5
 return m
}
function shadows(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=1024
 const ctx=canvas.getContext('2d')
 const texture=new T.CanvasTexture(canvas)
 const shadow=new T.Mesh(new T.PlaneGeometry(32,32).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:texture,color:0x34649c,transparent:true,opacity:.53,depthWrite:false}))
 shadow.renderOrder=-4
 shadow.refresh=parts=>{
   ctx.clearRect(0,0,1024,1024)
   ctx.lineCap='round';ctx.lineJoin='round'
   for(const a of parts){
     const p=pos(a)
     if(a.k==='ball') continue
     const sample=joint(a.k)?[p,p.clone().addScaledVector(X,.001)]:Array.from({length:19},(_,i)=>point(a,curve(a.k,i/18)))
     const height=Math.max(0,Math.min(...sample.map(v=>v.y)))
     const width=joint(a.k)?.94:.52
     const paint=(blur,alpha,cast)=>{
       ctx.filter='blur('+blur+'px)'
       ctx.strokeStyle='rgba(0,0,0,'+alpha+')'
       ctx.lineWidth=width*32
       ctx.beginPath()
       sample.forEach(v=>ctx.lineTo(512+32*(v.x+cast*v.y*.36),512+32*(v.z+cast*v.y*.14)))
       ctx.stroke()
     }
     if(height<.22)paint(3,.24,0)
     paint(5+height*3,.145/(1+height*.4),1)
     if(a.k==='funnel'){
       ctx.beginPath();ctx.arc(512+32*sample.at(-1).x,512+32*sample.at(-1).z,24,0,2*Math.PI)
       ctx.fillStyle='#0002';ctx.fill()
     }
   }
   texture.needsUpdate=true
 }
 return shadow
}
export function makeView(el){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:false})
 const canvas=renderer.domElement
 thumbnails(renderer)
 el.prepend(canvas)
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2))
 const scene=new T.Scene(),cam=makeCam(),objects=new T.Group(),ground=floorMesh(),shadow=shadows()
 scene.add(ground,shadow,objects)
 const controls=new OrbitControls(cam,canvas)
 controls.enableDamping=false;controls.minZoom=13;controls.maxZoom=1250
 controls.maxPolarAngle=Math.PI*.504
 controls.zoomToCursor=true
 let dirty=true,ghost=null,selection=null
 const invalidate=()=>dirty=true
 controls.addEventListener('change',invalidate)
 const wh=()=>[el.clientWidth,el.clientHeight]
 function resize(){
   const [w,h]=wh()
   renderer.setSize(w,h,false);cam.left=-w/2;cam.right=w/2;cam.top=h/2;cam.bottom=-h/2
   cam.updateProjectionMatrix();invalidate()
 }
 function fit(reset=false,view){
   const [w,h]=wh()
   const small=w<=740
   const left=small?20:document.querySelector('#library').getBoundingClientRect().right+30
   const right=small?48:88,top=small?58:65,bottom=small?(document.querySelector('#library').classList.contains('collapsed')?68:204):112
   const distance=62
   const vector=view||(reset?initial:cam.position.clone().sub(controls.target))
   cam.position.copy(vector).normalize().multiplyScalar(distance)
   controls.target.set(0,0,0);cam.lookAt(controls.target)
   const box=projected(objects,cam),size=box.getSize(V()),center=box.getCenter(V())
   const zoom=Math.max(13,Math.min((w-left-right)/Math.max(3.6,size.x),(h-top-bottom)/Math.max(3.6,size.y)))
   cam.zoom=zoom
   const target=center.applyMatrix4(cam.matrixWorld)
   cam.position.add(target)
   controls.target.copy(target)
   cam.setViewOffset(w,h,(right-left)*.5,(bottom-top)*.5,w,h)
   cam.updateProjectionMatrix();controls.update()
   invalidate()
 }
 const ray=new T.Raycaster()
 function fromScreen(x,y){
   const rect=canvas.getBoundingClientRect()
   cam.updateMatrixWorld()
   ray.setFromCamera(new T.Vector2((x-rect.left)/rect.width*2-1,1-(y-rect.top)/rect.height*2),cam)
   return ray
 }
 function toScreen(p){
   const r=canvas.getBoundingClientRect(),v=p.clone().project(cam)
   return {x:(v.x+1)*r.width/2+r.left,y:(1-v.y)*r.height/2+r.top}
 }
 function pick(x,y){
   const hit=fromScreen(x,y).intersectObjects(objects.children,true).find(h=>h.object.parent.visible)
   if(hit)return hit.object.parent.userData.part
 }
 function project(x,y,h=0){
   return fromScreen(x,y).ray.intersectPlane(new T.Plane(Y,-h),V())
 }
 function update(parts){
   objects.clear()
   for(const a of parts)objects.add(model(a))
   shadow.refresh(parts)
   invalidate()
 }
 function preview(parts=[]){
   if(ghost)scene.remove(ghost)
   ghost=new T.Group()
   for(const a of parts)ghost.add(model(a,true))
   scene.add(ghost);invalidate()
 }
 function highlight(a){
   if(selection){scene.remove(selection);selection.geometry.dispose();selection.material.dispose();selection=null}
   const obj=objects.children.find(o=>o.userData.part===a)
   if(obj){
      const box=new T.Box3().setFromObject(obj,true).expandByScalar(.04)
      selection=new T.Box3Helper(box,0x2162ff)
      selection.material.depthTest=false;selection.material.transparent=true;selection.renderOrder=9
      scene.add(selection)
   }
   invalidate()
 }
 function render(){
   if(!dirty)return
   dirty=false
   renderer.render(scene,cam)
 }
 function grid(){ground.visible=!ground.visible;invalidate();return ground.visible}
 function zoom(f){cam.zoom=T.MathUtils.clamp(cam.zoom*f,13,1250);cam.updateProjectionMatrix();invalidate()}
 resize()
 return {canvas,controls,objects,cam,invalidate,render,fit,resize,update,pick,toScreen,project,highlight,preview,grid,zoom}
}
