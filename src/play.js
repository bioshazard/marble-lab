import {V,trace,part,ports,joint,D} from './kit.js'
// Integrate rolling speed by arc length. One unit is 75 mm. Use scaled time
// for legibility, with the 5/7 rolling factor for a solid sphere.
const g=9.81/(D.edgeMM*.001)*5/7
export function launch(parts,ball){
 const {path,used}=trace(parts,ball)
 let distance=0
 const distances=path.map((p,i)=>i?distance+=p.distanceTo(path[i-1]):0)
 const position=path[0].clone()
 let speed=5.8,index=1,s=0,done=false,flying=false
 const velocity=V()
 function step(dt){
   if(flying){
     position.addScaledVector(velocity,dt)
     velocity.y-=g*dt
     if(position.y<D.ball){position.y=D.ball;done=true}
     return
   }
   if(index>=path.length){flying=true;return}
   const delta=path[index].clone().sub(path[index-1]).normalize()
   const acc=-g*delta.y-.32-.155*speed*speed
   speed=Math.max(0,speed+acc*dt)
   if(speed<.001){done=true;return}
   s+=speed*dt
   while(index<path.length&&s>=distances[index])index++
   if(index===path.length){
     position.copy(path.at(-1))
     if(position.y<D.ball){position.y=D.ball;done=true}
     else{flying=true;velocity.copy(delta).multiplyScalar(speed*.5)}
     return
   }
   position.lerpVectors(path[index-1],path[index],(s-distances[index-1])/(distances[index]-distances[index-1]))
   if(position.y<D.ball){position.y=D.ball;done=true}
 }
 return {position,used,get done(){return done},advance(dt){while(dt>1e-8&&!done){const sub=Math.min(dt,1/240);step(sub);dt-=sub}}}
}
export function autoBall(parts){
 const tracks=parts.filter(a=>a.k!=='ball'&&!joint(a.k))
 const candidates=tracks.flatMap(a=>a.k==='funnel'?[ports(a)[0]]:ports(a))
 candidates.sort((a,b)=>b.p.y-a.p.y||a.i-b.i)
 if(!candidates.length)return
 const p=candidates.find(a=>!candidates.some(b=>b.a!==a.a&&a.p.distanceTo(b.p)<.01&&a.n.dot(b.n)<-.999))||candidates[0]
 return part('ball',5,p.p)
}
