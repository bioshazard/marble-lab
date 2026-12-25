import assert from 'node:assert/strict'
import {solid,fits,clip as fastener} from './solids.mjs'
const plate=solid('tile').translate([0,0,-3.15])
const a=plate.rotate([-90,0,0]).translate([-37.5,0,0])
const b=plate.rotate([-90,0,0]).translate([37.5,0,0])
for(const angle of [0,45,90]){
 const second=b.rotate([0,0,-angle])
 const fixture=fastener(angle).translate([0,0,-3.5])
 const both=a.add(second)
 assert(a.intersect(second).volume()<.00001)
 for(const z of [-15,15]){
   const clip=fixture.translate([0,0,z])
   const overlap=clip.intersect(both).volume()
   console.log(angle,'seated overlap mm³',overlap,'gap mm',clip.minGap(both,1))
   assert(overlap<.00001)
 }
}
const half=solid('short').translate([37.5,0,-28.2])
const other=half.mirror([1,0,0])
assert(Math.abs(half.minGap(other,1)-.3)<.0001)
for(const [i,name] of fits.entries()){
 const joint=solid('ring',i).translate([0,0,-3.15]).rotate([0,90,0])
 for(let index=0;index<8;index++){
   const pins=half.rotate([index*45,0,0]).add(other)
   const volume=Math.abs(pins.intersect(joint).volume())
   if(!index)console.log(name,'overlap mm³',volume)
   assert(i===0?volume>0&&volume<.3:volume<.00001)
 }
}
// Bring a square connector up to both ends of each solid before centering for export.
// The CAD axes are forward, across, up. The game uses forward, up, across.
import {D,localPorts} from '../src/kit.js'
for(const key of ['long','short','turn','u','slope','steps','cross','funnel']){
 const s=solid(key,1,false)
 for(const {p,n} of localPorts(key)){
   const offset=key==='cross'?D.edgeMM/2:0
   const orientation=n.x?[0,90,0]:n.z?[90,0,0]:[0,0,0]
   const matingPlate=plate.rotate(orientation).translate([p.x*D.edgeMM-offset,p.z*D.edgeMM,p.y*D.edgeMM])
   const interference=Math.abs(matingPlate.intersect(s).volume())
   assert(interference<.001,key+' overlaps a plate by '+interference+' mm³')
 }
}
console.log('Checked every track port against a standard tile')
