// Build-time CAD. All dimensions are in mm, Z up. The play meshes have open
// surfaces, so only port positions and datums are shared with the renderer.
import init from 'manifold-3d'
import { D, stair } from '../src/kit.js'
const wasm=await init()
wasm.setup()
const {Manifold:M,CrossSection:C}=wasm
const {sin,cos,PI}=Math
const mm=D.edgeMM, half=D.half*mm, R=mm/2, bore=D.bore*mm, shell=bore+2.4
const pitch=D.pegCircle*mm, pinOffset=pitch/Math.SQRT2, flangeRadius=28.2
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const cylinder=(radius,length,n=96)=>M.cylinder(length,radius,radius,n)
const box=(x,y,z)=>M.cube([x,y,z])
const roundRect=(w,h,r)=>C.square([w-2*r,h-2*r],true).offset(r,'Round',2,40)
const union=(...args)=>M.union(args)
const lo=(s,axis,d)=>s.trimByPlane(axis,d)
const below=s=>lo(s,[0,0,-1],0)
const xTube=(r,x,len)=>cylinder(r,len).rotate([0,90,0]).translate([x,0,0])
const centered=(s,x=0,y=0)=>{
 const {min,max}=s.boundingBox()
 return s.translate([x-(max[0]+min[0])/2,y-(max[1]+min[1])/2,-min[2]])
}
export const fits=['snug','standard','easy']
export const effective=[5.50,5.70,5.90]
// The three contact lands are sacrificial. Both ends of the bore get a
// lead-in so the plates work either way up, even with first-layer swelling.
function socket(fit){
 const r=effective[fit]/2
 const hole=C.circle(3.18,64).subtract(C.union(seq(3,i=>
   C.circle(.62,32).translate([r+.62,0]).rotate(i*120))))
 const mouth=M.cylinder(.68,3.52,2.84,64)
 return union(hole.extrude(2*half+.6).translate([0,0,-.3]),mouth,
   mouth.mirror([0,0,1]).translate([0,0,2*half]))
}
function plate(k,fit){
 let outer=C.circle(30,128)
 if(k==='oct')outer=C.circle(R/Math.cos(PI/8),8).rotate(22.5)
 if(k==='tile'){
   outer=roundRect(mm,mm,3.5)
   // Two tie passes per edge for nonmagnetic shelf and tower connections.
   const cuts=[]
   for(let i=0;i<4;i++)for(const y of [-15,15])
     cuts.push(roundRect(3.5,11,1.5).translate([31,y]).rotate(i*90))
   outer=outer.subtract(C.union(cuts))
 }
 const cut=socket(fit)
 const holes=seq(8,i=>cut.translate([pitch*cos(i*PI/4),pitch*sin(i*PI/4),0]))
 let solid=outer.subtract(C.circle(bore,96)).extrude(2*half).subtract(M.union(holes))
 if(k==='tile'){
   // Miter both sides of each edge so two square center planes can meet at 90°.
   for(const [x,y] of [[1,0],[-1,0],[0,-1],[0,1]]){
     solid=lo(solid,[x,y,1],(half-R)/Math.SQRT2)
     solid=lo(solid,[x,y,-1],(-R-half)/Math.SQRT2)
   }
 }
 return solid
}
// Face at +half. The pegs enter 3 mm and leave 0.30 mm between opposed tips.
function peg(){
 return cylinder(2.8,2.62,48).translate([0,0,-.22])
   .add(M.cylinder(.6,2.8,2.2,48).translate([0,0,2.4]))
}
function flange(full=false){
 let face=cylinder(flangeRadius,3.4).subtract(cylinder(bore,5).translate([0,0,-.5]))
 if(!full)face=lo(face,[1,0,0],0)
 const pin=peg().rotate([180,0,0])
 for(const x of full?[-1,1]:[1])for(const y of [-1,1])
   face=face.add(pin.translate([x*pinOffset,y*pinOffset,0]))
 return face.translate([0,0,half])
}
const start=flange().rotate([0,90,0])
const end=length=>start.rotate([0,0,180]).translate([length,0,0])
function straight(length){
 return union(below(xTube(shell,half,length-2*half).subtract(xTube(bore,0,length))),start,end(length))
}
function elbow(u){
 // Cut the circular sweep at the mating planes, then overlap the
 // flange slightly to connect the circular sweep to the flat end.
 const section=C.circle(shell,96).subtract(C.circle(bore,96)).translate([R,0])
 let wall=below(section.revolve(240).translate([0,R,0]))
 wall=lo(wall,[1,0,0],half+1.6)
 if(!u)wall=lo(wall,[0,-1,0],half+1.6-R)
 const second=u?start.translate([0,mm,0]):end(R).rotate([0,0,90]).translate([R,0,0])
 return union(wall,start,second)
}
function slope(){
 const run=2*mm-2*(half+2)
 const profile=C.circle(shell,96).subtract(C.circle(bore,96)).intersect(C.square([30,60]).translate([0,-30]))
 const ramp=profile.extrude(run,95).rotate([0,90,0])
   .warp(v=>{const t=v[0]/run;v[2]-=mm*t*t*(3-2*t)}).translate([half+2,0,0])
 return union(ramp,start,end(2*mm).translate([0,0,-mm]))
}
function stairs(){
 // Smooth, straight upper rails. Nine concave treads, with a longer exit
 // landing to keep the ball clear of the upper lip of the exit ring.
 const first=stair.first*mm,L=2*(mm-first),step=mm/stair.count,run=stair.run*mm
 const bottom=C.circle(shell,96).translate([6,0]).add(C.square([6,2*shell]).translate([0,-shell]))
   .intersect(C.square([36,60]).translate([0,-30]))
 const incline=bottom.extrude(run).rotate([0,90,0]).warp(v=>{v[2]-=mm*v[0]/run})
 const landing=bottom.extrude(L-run).rotate([0,90,0]).translate([run,0,-mm])
 const outer=incline.add(landing).translate([first,0,0])
 const cuts=seq(9,i=>{
   const a=first+run*Math.max(0,(i-.5)/8),b=first+(i===8?L:run*(i+.5)/8)
   return xTube(bore,a,b-a).add(box(b-a,2*bore,22).translate([a,-bore,0])).translate([0,0,-step*i])
 })
 return union(outer.subtract(M.union(cuts)),start,end(2*mm).translate([0,0,-mm]))
}
// Section of a two-leg spring clip. Print on its side, flexing within XY
// layers. Rounded slot ends leave 7.5 mm of straight wall for the 7 mm clip.
export function clip(angle){
 const side=new C([[[.48,-3.7],[1.48,-3.7],[1.48,3.23],[1.99,3.58],[1.99,3.84],[1.28,4.86],[.48,4.86]]])
 const leg=side.add(side.mirror([1,0])).translate([-6.5,0])
 const base=C.square([5.9,2.4]).translate([-9.2,-5.65])
 const mate=s=>s.mirror([1,0]).rotate(-angle)
 const frame=angle===90?base.add(mate(base)):base.add(mate(base)).hull()
 return frame.add(leg).add(mate(leg)).extrude(7)
}
function clipTest(){
 const coupon=centered(plate('tile',1).intersect(box(13,20,8).translate([24.5,5,-.5])))
 return union(coupon.translate([-9,0,0]),coupon.mirror([1,0,0]).translate([9,0,0]),
   centered(clip(90),0,-20))
}
function cross(){
 const pair=s=>s.add(s.rotate([0,0,90]))
 const skin=below(pair(xTube(shell,half-R,mm-2*half)).subtract(pair(xTube(bore,-R,mm))))
 return skin.add(pair(start.translate([-R,0,0]).add(end(mm).translate([-R,0,0]))))
}
function funnel(){
 const x=mm*D.neck,y=R
 const bowl=path=>new C([path]).revolve(192).translate([x,y,0])
 const outside=bowl([[0,-R+half+2],[21.5,-R+half+2],[21.5,-31.8],[33,-28.6],[43,-25.5],[50,-22],[56,-17],[59,-11],[60,-5],[60,2],[0,2]])
 const inside=bowl([[0,-45],[bore,-45],[bore,-30.3],[20,-29.4],[32,-26.3],[42,-23.2],[49,-19.6],[54,-15],[56.6,-10],[57.6,-4.8],[57.6,4],[0,4]])
 const feed=below(xTube(shell,half+1.8,x-half-1.8))
 const voidFeed=xTube(bore,0,x+1).add(box(x+1,2*bore,6).translate([0,-bore,0]))
 const spout=flange(true).translate([x,y,-R])
 return union(outside,feed,spout,start).subtract(inside).subtract(voidFeed)
}
function gauge(){
 const strip=roundRect(48,12,2).extrude(2*half)
 const coupons=fits.map((_,i)=>{
   const hole=socket(i)
   const marks=seq(i+1,j=>cylinder(1,1.3,24).translate([(j-i/2)*3.6,0,2*half-.8]))
   return strip.subtract(M.union([...marks,hole.translate([pinOffset,0,0]),hole.translate([-pinOffset,0,0])]))
     .translate([0,17*i,0])
 })
 const sample=start.add(below(xTube(shell,half+1,11).subtract(xTube(bore,0,20))))
 return M.union([...coupons,centered(sample.rotate([180,0,90]),0,-19)])
}
export function solid(k,fit=1,center=true){
 const maker={tile:()=>plate(k,fit),oct:()=>plate(k,fit),ring:()=>plate(k,fit),
   short:()=>straight(mm),long:()=>straight(2*mm),turn:()=>elbow(false),u:()=>elbow(true),
   slope,steps:stairs,flat:()=>clip(0),corner:()=>clip(90),angle:()=>clip(45),cliptest:clipTest,cross,funnel,ball:()=>M.sphere(D.ball*mm,144),gauge}
 const shape=maker[k]().simplify(.003)
 if(shape.status()!=='NoError'||shape.isEmpty())throw Error('Invalid geometry '+k)
 return center?centered(shape):shape
}
