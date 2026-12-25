import {Vector3, Quaternion, Matrix4} from 'three'
export const V=(...a)=>new Vector3(...a), Q=(...a)=>new Quaternion(...a)
export const X=V(1,0,0), Y=V(0,1,0), Z=V(0,0,1), STEP=Math.PI/4
// All coordinates in square edge units. Paths include the half-depth of each joint.
export const D={edgeMM:75, half:.042, bore:.247, tube:.255, flange:.368, pegCircle:.33, rim:.387, peg:.031, ball:.206, bowl:.8, neck:1.62}
export const colors=['#0877fa','#00b9ea','#00be89','#ffb20b','#ff6826','#ff284b','#9250ff','#fa409f']
export const kit={
 long:['Long slide',0],short:['Short slide',2],turn:['Quarter turn',4],u:['U-turn',6],
 slope:['Slope',5],steps:['Stair slide',1],funnel:['Funnel',3],cross:['Crossway',2],
 tile:['Square tile',0],oct:['Octagon',5],ring:['Ring',6],ball:['Marble',5]
}
export const joints=['tile','oct','ring']
export const joint=k=>joints.includes(k)
export const part=(k,c=kit[k][1],p=V(),q=Q(),flip=1)=>({k,c,p:p.toArray(),q:q.toArray(),flip})
export const pos=a=>V(...a.p), rot=a=>Q(...a.q)
export const axis=(n,ang)=>Q().setFromAxisAngle(n,ang)
export function frame(x,y){
 const z=x.clone().cross(y).normalize()
 return Q().setFromRotationMatrix(new Matrix4().makeBasis(x,z.clone().cross(x),z))
}
export function dir(a,v){return v.clone().multiply(V(1,1,a.flip)).applyQuaternion(rot(a))}
export function point(a,v){return dir(a,v).add(pos(a))}
// A flat runout lets the marble settle before the closed outlet ring.
export const stair={first:6.55/D.edgeMM,run:(2*D.edgeMM-2*6.55-34)/D.edgeMM,count:8}
export const stairProgress=x=>Math.min(1,Math.max(0,(x-stair.first)/stair.run))
export const curve=(k,t)=>{
 if(k==='turn'||k==='u'){
   const r=t*Math.PI*(k==='u'?1:.5)
   return V(.5*Math.sin(r),0,.5*(1-Math.cos(r)))
 }
 if(k==='steps')return V(t*2,-stairProgress(t*2),0)
 if(k==='slope') return V(t*2,-t*t*(3-2*t),0)
 if(k==='funnel')return V(D.neck*t,-.5*t,.5*t)
 return V(t*(k==='long'?2:1),0,0)
}
const socket=(p,n,up=Y)=>({p,n,up})
export function localPorts(k){
 if(k==='ball')return []
 if(joint(k))return [socket(V(),Y,X),socket(V(),Y.clone().negate(),X)]
 const end=curve(k,1),out={u:X.clone().negate(),turn:Z,funnel:Y.clone().negate()}[k]||X
 const ports=[socket(V(),X.clone().negate()),socket(end,out,k==='funnel'?X:Y)]
 if(k==='cross')ports.push(socket(V(.5,0,-.5),Z.clone().negate()),socket(V(.5,0,.5),Z))
 return ports
}
export function ports(a){
 return localPorts(a.k).map(({p,n,up},i)=>({p:point(a,p),n:dir(a,n),up:dir(a,up),a,i}))
}
export const same=(a,b)=>a.distanceToSquared(b)<.0001
export const mates=(a,b)=>same(a.p,b.p)&&a.n.dot(b.n)<-.9999
export function connect(k,c,index,target,steps=0,flip=1){
 const a=part(k,c,V(),Q(),flip),from=ports(a)[index]
 const n=target.n.clone().negate(),q=axis(n,STEP*steps).multiply(frame(n,target.up)).multiply(frame(from.n,from.up).invert())
 a.q=q.toArray()
 a.p=target.p.clone().sub(from.p.applyQuaternion(q)).toArray()
 return a
}
export function connector(p,n,up,k='ring',c=kit[k][1]){
 return part(k,c,p,frame(up,n))
}
export function openPorts(parts){
 const all=parts.flatMap(ports)
 return all.filter(a=>!all.some(b=>a.a!==b.a && mates(a,b)))
}
// Build a directed marble path through mating end faces, including reverse traversal.
export function trackPoints(a,entry=0){
 const k=a.k, pts=[]
 if(k==='funnel'){
   const lead=D.neck-.35
   for(let i=0;i<16;i++)pts.push(V(lead*i/16,-.04*i/16,0))
   for(let i=0;i<=160;i++){
     const t=i/160,r=.61*(1-t*t),angle=-Math.PI/2-.61+Math.PI*4.6*t
     pts.push(V(D.neck+Math.cos(angle)*r,-.04-.145*t-.315*t**12,.5+Math.sin(angle)*r))
   }
 }else if(k==='cross'){
   const from=localPorts(k)[entry].p,to=localPorts(k)[entry^1].p; for(let i=0;i<=24;i++)pts.push(from.clone().lerp(to,i/24))
 }else{
   for(let i=0;i<=48;i++) {
     let t=i/48,p=curve(k,t)
     if(k==='steps')p.y+=Math.sin(Math.PI*stair.count*stairProgress(p.x)*2)*.012
     pts.push(p)
   }
   if(entry===1)pts.reverse()
 }
 return pts.map(p=>point(a,p))
}
export function trace(parts,ball){
 const all=parts.filter(a=>!joint(a.k)&&a.k!=='ball').flatMap(ports)
 const couplers=parts.filter(a=>joint(a.k)).flatMap(ports)
 const start=pos(ball)
 let best=Infinity,head,index=0
 for(const port of all){
   if(port.a.k==='funnel'&&port.i===1) continue
   const samples=trackPoints(port.a,port.i)
   const isStart=!all.some(b=>mates(port,b))
   for(let i=0;i<samples.length;i++){
     const d=start.distanceTo(samples[i])+(isStart?0:.018)+(port.i===0?0:.005)+((samples.at(-1).y-port.p.y)>.2?.1:0)
     if(d<best){best=d;head=port;index=i}
   }
 }
 if(!head||best>.73)return {path:[start],used:[]}
 let path=[start],used=[]
 while(head&&!used.includes(head.a)){
   const {a,i}=head
   used.push(a)
   const seq=trackPoints(a,i).slice(index)
   path.push(...seq)
   index=0
   const exit=ports(a)[i^1]
   head=couplers.some(s=>mates(exit,s))&&all.find(b=>b.a!==a&&mates(exit,b)&&!(b.a.k==='funnel'&&b.i===1))
 }
 return {path:path.filter((v,i)=>i===0||!same(v,path[i-1])),used}
}

// Rotate the same molded half across its path to close an open channel.
// For circular turns, reverse the order of the ports before rotating.
export function cover(a){
 if(a.k==='long'||a.k==='short'||a.k==='cross'){
   return {...a,q:rot(a).multiply(axis(X,Math.PI)).toArray()}
 }
 if(a.k==='turn'||a.k==='u'){
   const end=ports(a)[1]
   return {...a,p:end.p.toArray(),q:frame(end.n.clone().negate(),end.up.clone().negate()).toArray()}
 }
}
