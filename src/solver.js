import {V,X,Y,Z,D,frame,part,curve,cover,ports,connector,point,trace} from './kit.js'
const right=d=>V(-d.z,0,d.x)
const advance=(p,d,l)=>p.clone().addScaledVector(d,l)
const flat=(p,d,k,c,flip=1)=>part(k,c,p,frame(d,Y),flip)
const floor=D.half
// Each move spans the gap between two magnetic support cells, then traverses the new cell.
const move=(p,d,[span,turn])=>{
 const drop=span==='slope'||span==='steps'
 const start=advance(p,d,.5)
 const end=advance(start,d,span==='short'?1:2)
 if(drop)end.y--
 const center=advance(end,d,.5)
 const next=turn?right(d).multiplyScalar(turn):d.clone()
 return {span,turn,start,end,center,next,d}
}
const starter=[['slope',0],['long',1],['steps',1]]
function assemble(moves,height=3,last='long',variant=0){
 const pieces=[], add=(...a)=>pieces.push(...a)
 const tint=c=>(c+variant)%8
 const base=V(0,height+.5+floor,0)
 const high=advance(base,Y,.5)
 const top=flat(high.clone().sub(V(D.neck,-.5,.5)),X,'funnel',tint(1))
 const down=Y.clone().negate()
 const elbow=part('turn',tint(3),high,frame(down,Z.clone().negate()))
 add(top,connector(high,Y,X,'ring',tint(5)),elbow,cover(elbow))
 // Magnetic shelf below the track. Paired half slides form each hollow support.
 function tower(p,i){
   const cap=advance(p,Y,-.5)
   const c=[6,1,4,2,5,0,3,6][i%8]
   add(part('tile',tint(c),cap))
   let at=V(p.x,floor,p.z)
   add(part('oct',tint([0,6,5,1,2,3,0][i%7]),at))
   while(cap.y-at.y>.9){
     const long=cap.y-at.y>1.9,l=long?2:1
     const hue=tint([1,6,3,2,5,1,6][i%7])
     for(const side of [1,-1])add(part(long?'long':'short',hue,at,frame(Y,X.clone().multiplyScalar(side))))
     at=advance(at,Y,l)
     if(cap.y-at.y>.9)add(part('ring',tint(6),at))
   }
 }
 tower(base,0)
 let p=base,d=X.clone()
 add(connector(advance(p,d,.5),d,Y,'tile',tint(0)))
 for(const [i,m] of moves.entries()){
   const {span,turn,start,end,center,next}=move(p,d,m)
   add(flat(start,d,span,tint([5,2,6,4,0,7][i%6])),connector(end,d,Y,'tile',tint([6,0,5,2,1,5][i%6])))
   add(flat(end,d,turn?'turn':'short',tint([3,4,1,3,6,5][i%6]),turn||1))
   tower(center,i+1)
   p=center; d=next
   add(connector(advance(p,d,.5),d,Y,'tile',tint([1,2,6,5,0,3][i%6])))
 }
 const end=advance(p,d,.5)
 const inlet=advance(end,d,last==='long'?2:1)
 add(flat(end,d,last,tint(3)),connector(inlet,d,Y,'oct',tint(0)))
 const bowl=flat(inlet,d,'funnel',tint(5),-1)
 add(bowl)
 const outlet=ports(bowl)[1].p
 if(outlet.y>.6){
   add(part('ring',tint(4),outlet))
   const foot=V(outlet.x,floor,outlet.z)
   add(part('oct',tint(6),foot))
   for(const side of [-1,1])add(part('short',tint(1),foot,frame(Y,X.clone().multiplyScalar(side))))
 }else add(part('oct',tint(6),outlet))
 const drop=pieces.find(a=>a.k==='slope'||a.k==='steps')
 const balls=[part('ball',5,point(top,V(.36,.008,0))),
   part('ball',0,point(drop,drop.k==='steps'?curve('steps',.27):V(.54,-.213,0))),
   part('ball',6,advance(end,d,.63))]
 add(...balls)
 return pieces
}
export const example=()=>assemble(starter)
export function seeded(seed){
 return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0; return seed/4294967296}
}
function shuffle(items,r){
 for(let i=items.length-1;i>0;i--){let j=Math.floor(r()*(i+1)); [items[i],items[j]]=[items[j],items[i]]}
 return items
}
const sqDist=(p,q)=>(p.x-q.x)**2+(p.z-q.z)**2
// Finite domain search with forward checking. Reserve the entire vertical
// projection of each move so no support can cross an earlier track.
export function solve(seed=Math.floor(Math.random()*4294967296)){
 const r=seeded(seed), count=3+Math.floor(r()*3), dropCount=r()<.6?2:3
 const options=['short','long','steps','slope'].flatMap(k=>[0,-1,1].map(t=>[k,t]))
 const initial=[V(-1.6,0,-.5),V(-.8,0,0),V()]
 const safe=(points,blocked)=>points.every(p=>Math.abs(p.x)<8.5&&Math.abs(p.z)<6.5&&blocked.every(q=>sqDist(p,q)>1.32))
 function search(p,d,blocked,moves,drops,turns){
   const left=count-moves.length
   if(drops>left||turns+left<2)return
   if(!left){
     for(const last of shuffle(['short','long'],r)){
       const len=last==='long'?2:1
       const b=advance(p,d,len+.5+D.neck).addScaledVector(right(d),-.5)
       if(!safe([advance(p,d,1.5),advance(p,d,len+1),b],blocked)||blocked.some(q=>sqDist(q,b)<2.9))continue
       const result=assemble(moves,dropCount+1,last,Math.floor(r()*8))
       const route=trace(result,result.at(-3))
       if(route.used.filter(a=>a.k==='funnel').length===2&&route.path.at(-1).y<.1)return result
     }
     return
   }
   for(const m of shuffle([...options],r)){
     const {center,next,span,turn}=move(p,d,m)
     const cost=+(span==='steps'||span==='slope')
     if(cost>drops||(!moves.length&&turn===-1))continue
     const cells=[advance(p,d,1),center]
     if(span!=='short')cells.push(advance(p,d,2))
     if(!safe(cells,blocked.filter(q=>sqDist(q,p)>.01))) continue
     const result=search(center,next,blocked.concat(cells),moves.concat([m]),drops-cost,turns+Math.abs(turn))
     if(result)return result
   }
 }
 const result=search(V(0,dropCount+1.5+floor,0),X,initial,[],dropCount,0)
 if(!result)throw Error('No supported route')
 return result
}
