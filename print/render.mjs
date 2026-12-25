// Orthographic thumbnails from STL triangles, generated without a GPU.
import { Vector3 } from 'three'
import { PNG } from 'pngjs'

export const views={
 long:[-.67,-1,.78],short:[-.85,-1,.92],turn:[-1,1.1,1.55],u:[-1.45,-.8,1.85],
 funnel:[-.74,-1,1.03],cross:[.52,-1,1.05],tile:[.54,-1,1.27],ring:[.45,-1,1.05],
 gauge:[.5,-1,1.4],steps:[.62,-1,.62],slope:[.72,-1,.56]
}
export function render(faces,key,color){
 const w=960,h=600,depth=new Float32Array(w*h).fill(-2000),lit=new Float32Array(w*h)
 const eye=new Vector3(...(views[key]||[.5,-1,1.15])).normalize()
 const right=new Vector3(0,0,1).cross(eye).normalize(),up=eye.clone().cross(right)
 const project=v=>[v.dot(right),-v.dot(up),v.dot(eye)]
 let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity
 const projected=new Map()
 for(const {a,b,c} of faces)for(const v of [a,b,c])if(!projected.has(v)){
   const p=project(v)
   projected.set(v,p)
   x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])
 }
 const scale=Math.min(w/(x1-x0),h/(y1-y0))*.93
 for(const p of projected.values()){
   p[0]=(p[0]-(x0+x1)/2)*scale+w/2
   p[1]=(p[1]-(y0+y1)/2)*scale+h/2
   p[2]*=scale
 }
 for(const {a,b,c,normal} of faces){
   const [nx,ny,nz]=project(normal)
   if(nz<=0)continue
   const light=.53+.38*(-.48*nx-.77*ny+.42*nz)+.18*normal.z+.17*(1-nz)**3
   const [[ax,ay,az],[bx,by,bz],[cx,cy,cz]]=[a,b,c].map(p=>projected.get(p))
   const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
   const l=Math.ceil(Math.min(ax,bx,cx)),r=Math.floor(Math.max(ax,bx,cx))
   for(let y=Math.ceil(Math.min(ay,by,cy));y<=Math.max(ay,by,cy);y++)for(let x=l;x<=r;x++){
     const s=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/det,t=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/det
     if(s<0||t<0||s+t>1)continue
     const i=y*w+x,z=az*s+bz*t+cz*(1-s-t)
     if(z>=depth[i]){depth[i]=z;lit[i]=light}
   }
 }
 const rgb=color.match(/\w\w/g).map(c=>parseInt(c,16))
 const out=new PNG({width:w/2,height:h/2})
 for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){
   let n=0,v=0
   for(const i of [y*w+x,y*w+x+1,y*w+x+w,y*w+x+w+1]){
     if(depth[i]<-1000)continue
     let occlusion=0
     for(const j of [2,8,20,43])for(const off of [j,j*w,j*w+j,j*w-j]){
       const dz=Math.min(depth[i+off]-depth[i],depth[i-off]-depth[i])
       if(dz>1)occlusion+=Math.min(1,dz/j)
     }
     v+=lit[i]-.035*occlusion;n++
   }
   if(!n)continue
   const o=(y*w/4+x/2)*4
   v=Math.max(.12,v/n)
   for(let k=0;k<3;k++){
     let channel=rgb[k]*(.48+.63*v)+[4,8,26][k]*(1-v)
     channel+=(255-channel)*Math.max(0,v-.64)*.76
     out.data[o+k]=Math.min(255,Math.max(0,Math.round(channel)))
   }
   out.data[o+3]=Math.round(n*255/4)
 }
 return PNG.sync.write(out)
}
