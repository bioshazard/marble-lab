// A free rolling ball on the exported STL, separate from the game's path-following animation.
import RAPIER from '@dimforge/rapier3d-compat'
import {readFileSync,writeFileSync} from 'node:fs'
import {D} from '../src/kit.js'
await RAPIER.init()
const out=new URL('./generated/',import.meta.url)
const files={}
function mesh(name){
 if(files[name])return files[name]
 const b=readFileSync(new URL('stl/'+name+'.stl',out)),vertices=[],triangles=[],ids=new Map()
 for(let t=0;t<b.readUInt32LE(80);t++)for(let i=0;i<3;i++){
   const p=[0,1,2].map(k=>b.readFloatLE(96+t*50+i*12+k*4)*.001)
   const key=p.join()
   if(!ids.has(key)){ids.set(key,vertices.length/3);vertices.push(...p)}
   triangles.push(ids.get(key))
 }
 return files[name]=[new Float32Array(vertices),new Uint32Array(triangles)]
}
const gravity=9.81
const roll=(speed,offset,diameter,friction,bounce,name)=>{
 const world=new RAPIER.World({x:0,y:0,z:-gravity})
 world.timestep=1/1200
 world.lengthUnit=.03
 const surface=(file,x,rotate=false)=>{
   const desc=RAPIER.ColliderDesc.trimesh(...mesh(file),RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES)
     .setFriction(friction).setRestitution(bounce).setTranslation(x,0,0)
   if(rotate)desc.setRotation({x:0,y:Math.SQRT1_2,z:0,w:Math.SQRT1_2}).setTranslation(x-.00315,0,.0282)
   world.createCollider(desc)
 }
 surface(name,0)
 surface('ring-standard',.075,true)
 surface('short-slide',.1125)
 const radius=diameter*.0005
 const ball=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setCcdEnabled(true)
   .setTranslation(-.068,offset*.001,.1032-D.bore*.075+radius+.0005)
   .setLinvel(speed,0,0).setAngvel({x:0,y:speed/radius,z:0}))
 world.createCollider(RAPIER.ColliderDesc.ball(radius).setFriction(friction).setRestitution(bounce),ball)
 let maxSpeed=0,last,ok=false
 for(let step=0;step<1800;step++){
   world.step()
   const {x,y,z}=ball.translation(),v=ball.linvel()
   maxSpeed=Math.max(maxSpeed,Math.hypot(v.x,v.y,v.z))
   last=[x,y,z].map(n=>+(n*1000).toFixed(2))
   if(x>.13||z<0||Math.abs(y)>.022){
     ok=x>.13&&Math.abs(y)<.01&&z>.021&&z<.04
     break
   }
 }
 world.free()
 return {ok,last,maxSpeed}
}
const results={}
for(const k of ['stair-slide','slope']){
 const trials=[]
 for(const speed of [.15,.35,.6])for(const offset of [0,2])for(const diameter of [30,30.9,31])for(const [friction,bounce] of [[.25,.1],[.45,.3]]){
   const result=roll(speed,offset,diameter,friction,bounce,k)
   trials.push({speed,offset,diameter,friction,bounce,...result})
 }
 console.log(k,trials.filter(t=>t.ok).length,'/',trials.length, trials.filter(t=>!t.ok).slice(0,2))
 if(trials.some(t=>!t.ok))throw Error(k+' failed a roll trial')
 results[k]=trials
}
writeFileSync(new URL('roll-tests.json',out),JSON.stringify(results,null,2))
