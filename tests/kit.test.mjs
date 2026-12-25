import test from 'node:test'
import assert from 'node:assert/strict'
import {part,V,X,Y,D,ports,kit,connect,cover,mates,trace,joint,localPorts,STEP,openPorts} from '../src/kit.js'
import {model} from '../src/models.js'
import {collides,snapped,targets} from '../src/snap.js'
import {solve,example} from '../src/solver.js'
import {launch} from '../src/play.js'

test('Every color reuses the same geometry for each part',()=>{
 for(const k of Object.keys(kit)){
   const [a,b]=[model(part(k,0)),model(part(k,1))]
   a.children.forEach((mesh,i)=>assert.equal(mesh.geometry,b.children[i].geometry))
 }
})
test('All ports mate in eight rotations, including mirrored pieces',()=>{
 const face=ports(part('tile'))[0]
 for(const k of Object.keys(kit))for(const i of localPorts(k).keys()){
   for(const flip of [-1,1])for(let step=0;step<8;step++){
     const p=ports(connect(k,0,i,face,step,flip))[i]
     assert(mates(face,p))
     assert(Math.abs(p.up.dot(face.up)-Math.cos(step*STEP))<1e-8)
   }
 }
})
test('Snap tabs reach the midplane from both faces',()=>{
 const tile=part('tile')
 const pieces=ports(tile).map(p=>connect('short',2,0,p))
 for(const a of pieces){
   const obj=model(a)
   const geo=obj.children.find(m=>m.material.defines.TRIM).geometry
   const vertices=geo.attributes.position
   let min=1,max=0
   for(let j=0;j<vertices.count;j++){
     const p=obj.localToWorld(V().fromBufferAttribute(vertices,j))
     const d=p.dot(ports(a)[0].n)
     min=Math.min(min,-d);max=Math.max(max,d)
   }
   assert(Math.abs(min)<1e-6&&max<1e-6)
 }
 assert.equal(openPorts([tile,...pieces]).length,2)
})
test('A matching channel half closes a tube without occupying the same half',()=>{
 for(const k of ['turn','long','u','short','cross']){
   const a=part(k),b=cover(a)
   assert(!collides(b,[a]))
   assert(collides(a,[a]))
   for(const p of ports(a))assert(ports(b).some(q=>q.p.distanceTo(p.p)<1e-6&&q.up.dot(p.up)<-.999))
 }
})
test('Tile hinges keep the edge in place and a missing connector interrupts a run',()=>{
 const tile=part('tile'),edge=targets([tile],'tile').find(t=>t.edge)
 const [hinged]=snapped({a:tile,steps:2},edge)
 assert(Math.abs(ports(hinged)[0].n.dot(Y))<1e-6)
 const a=part('short'),ball=part('ball',0,V(.1,0,0))
 const [b,ring]=snapped({a,steps:0,port:0},ports(a)[1])
 assert.equal(trace([a,b,ring],ball).used.length,2)
 assert.equal(trace([a,b],ball).used.length,1)
})
test('Starter and 300 seeded runs reach the last outlet with every marble',()=>{
 assert.deepEqual(solve(617),solve(617))
 for(let i=0;i<=300;i++){
   const parts=i?solve(i*326589):example()
   const balls=parts.filter(a=>a.k==='ball')
   const outlet=ports(parts.filter(a=>a.k==='funnel').at(-1))[1].p
   for(const ball of balls){
     const sim=launch(parts,ball)
     sim.advance(30)
     assert(sim.done)
     assert(sim.position.distanceTo(outlet.clone().setY(D.ball))<.0001,'layout '+i)
   }
 }
})
