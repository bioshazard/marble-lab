// Pixel landmarks on the 1896×2000 blue square close-up. Fit a planar homography
// to five socket centers, four welds and two outside corners. Search radii in edge units.
const pegs=[[419,439],[429,686],[719,854],[1139,823],[1341,606]]
let best=Infinity
for(let n=270;n<=340;n++)for(let m=425;m<=465;m++){
 const r=n/1000, w=m/1000
 const points=[
  [557,1276,-w,-w],[1204,966,0,-w],[1768,703,w,-w],[257,725,-w,0],
  [511,1367,-.49,-.49],[1870,719,.49,-.49],
  ...pegs.map(([x,y],i)=>[x,y,r*Math.cos((3+i)*Math.PI/4),r*Math.sin((3+i)*Math.PI/4)])]
 const rows=points.flatMap(([x,y,u,v])=>[[x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v]])
 const mat=Array.from({length:8},(_,i)=>rows[0].map((_,j)=>rows.reduce((sum,row)=>sum+row[i]*row[j],0)))
 for(let i=0;i<8;i++){
   const row=mat[i].map(a=>a/mat[i][i])
   mat.forEach((q,j)=>mat[j]=i===j?row:q.map((v,k)=>v-row[k]*q[i]))
 }
 const [a,b,c,d,e,f,g,h]=mat.map(row=>row[8])
 const fn=(x,y)=>[(a*x+b*y+c)/(g*x+h*y+1),(d*x+e*y+f)/(g*x+h*y+1)]
 const error=points.reduce((sum,[x,y,u,v])=>{const [j,k]=fn(x,y);return sum+(u-j)**2+(v-k)**2},0)
 if(error<best){best=error;globalThis.fit={fn,w,r,error}}
}
const {fn,w,r,error}=globalThis.fit
console.log('socket pitch radius',r,'weld offset',w,'RMS',Math.sqrt(error/11))
for(const p of [...pegs,[305,505],[877,932],[1420,595],[869,797],[480,640],[1260,562],[661,851],[778,851]])console.log(p,Math.hypot(...fn(...p)).toFixed(3),fn(...p).map(n=>n.toFixed(3)))
