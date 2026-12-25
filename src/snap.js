import {X,Y,Z,D,frame,pos,rot,ports,part,dir,same,joint,openPorts,STEP,axis,connect,connector,trackPoints} from './kit.js'

const sides=[X,Z,X.clone().negate(),Z.clone().negate()]
export function targets(parts,k){
 if(k==='ball')return parts.filter(a=>!joint(a.k)&&a.k!=='ball').flatMap(a=>{
   const path=trackPoints(a)
   if(a.k==='cross')path.push(...trackPoints(a,2))
   return path.map(p=>({p,a,ball:true}))
 })
 const out=openPorts(parts).filter(t=>!joint(k)||!joint(t.a.k))
 if(k==='tile')for(const a of parts.filter(a=>a.k==='tile')){
   for(const v of sides){
     const outward=dir(a,v)
     const p=pos(a).addScaledVector(outward,.5)
     out.push({edge:true,a,p,n:outward,up:dir(a,Y)})
   }
 }
 return out
}
export function snapped(draft,t){
 const {a,steps,port}=draft,k=a.k,c=a.c
 if(t.ball)return [part(k,c,t.p)]
 if(t.edge){
   const along=t.n.clone().cross(t.up)
   const q=axis(along,STEP*steps).multiply(frame(t.n,t.up))
   return [part(k,c,t.p.clone().addScaledVector(X.clone().applyQuaternion(q),.5),q)]
 }
 const obj=connect(k,c,port,t,steps,a.flip)
 if(joint(k)||joint(t.a.k))return [obj]
 return [obj,connector(t.p,t.n,t.up)]
}
export function freeAt(a,position){
 return {...a,p:position.toArray()}
}
export function turnAt(a,n,anchor){
 const q=axis(n,STEP)
 const p=pos(a).sub(anchor).applyQuaternion(q).add(anchor)
 return {...a,p:p.toArray(),q:q.multiply(rot(a)).normalize().toArray()}
}
export function collides(candidate,parts){
 const cp=ports(candidate)
 for(const b of parts){
   if((b.k==='ball')!==(candidate.k==='ball'))continue
   if(candidate.k==='ball'){if(pos(candidate).distanceTo(pos(b))<D.ball*1.9)return true;continue}
   if(joint(candidate.k)&&joint(b.k)&&same(pos(candidate),pos(b)))return true
   if(joint(candidate.k)||joint(b.k))continue
   // Opposite halves may share the same two end points and make a tube.
   for(const p of ports(b))for(const q of cp)if(same(p.p,q.p)&&p.n.dot(q.n)>.9999&&p.up.dot(q.up)>-.9999)return true
 }
 return false
}
