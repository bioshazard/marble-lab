import {Vector3} from 'three'

export function triangles(solid){
 const {triVerts,vertProperties}=solid.getMesh()
 const vertices=Array.from({length:vertProperties.length/3},(_,i)=>new Vector3().fromArray(vertProperties,3*i))
 return Array.from({length:triVerts.length/3},(_,i)=>{
   const [a,b,c]=[0,1,2].map(j=>vertices[triVerts[3*i+j]])
   const normal=b.clone().sub(a).cross(c.clone().sub(a)).normalize()
   return {a,b,c,normal}
 })
}

// Validate exactly the 32-bit vertex coordinates that will go into the STL.
// Every directed edge must have a single partner with opposite winding.
export function stl(name,faces){
 const buffer=Buffer.alloc(84+50*faces.length)
 buffer.write('Marble Lab | '+name+' | mm')
 buffer.writeUInt32LE(faces.length,80)
 const ids=new Map(),edges=new Set()
 function id(v){
   const key=v.toArray().join(',')
   if(!ids.has(key))ids.set(key,ids.size)
   return ids.get(key)
 }
 let off=84
 for(const {a,b,c,normal} of faces){
   if(normal.lengthSq()<.99)throw Error(name+' degenerate face')
   const [i,j,k]=[id(a),id(b),id(c)]
   for(const [p,q] of [[i,j],[j,k],[k,i]]){
     const key=p+':'+q
     if(edges.has(key))throw Error(name+' repeated edge '+key)
     edges.add(key)
   }
   for(const v of [normal,a,b,c])for(const x of v.toArray())off=buffer.writeFloatLE(x,off)
   off+=2
 }
 for(const edge of edges)if(!edges.has(edge.split(':').reverse().join(':')))throw Error(name+' open edge')
 return buffer
}
