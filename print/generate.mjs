import {mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {zipSync} from 'fflate'
import {kit,joint} from '../src/kit.js'
import {fits,solid} from './solids.mjs'
import {triangles,stl} from './mesh.mjs'
import {render,views} from './render.mjs'
const out=new URL('./generated/',import.meta.url)
rmSync(out,{force:true,recursive:true})
mkdirSync(new URL('stl/',out),{recursive:true})
const save=(file,bytes)=>writeFileSync(new URL(file,out),bytes)
const archive={}
const add=(file,data)=>{save(file,data);archive[file]=data}
const colors={angle:'#f67717',cliptest:'#0984ed',flat:'#008cae',corner:'#7f4cff',long:'#2271ff',short:'#03c294',turn:'#ff7326',u:'#8e51ff',slope:'#ff3859',steps:'#03baf1',funnel:'#ffb40c',cross:'#00b290',tile:'#317bfe',oct:'#fc3652',ring:'#9d57ff',ball:'#fa2855',gauge:'#326bfe'}
const items=[]
const extra={flat:'Flat clip',angle:'45° clip',corner:'Corner clip',cliptest:'Clip test',gauge:'Fit test'}
for(const key of [...Object.keys(kit),...Object.keys(extra)]){
 const name=kit[key]?.[0]||extra[key], slug=name.toLowerCase().replace('°','-degree').replaceAll(' ','-')
 const files=[]
 for(const fit of joint(key)?[0,1,2]:[1]){
   const s=solid(key,fit)
   const faces=triangles(s)
   if(s.decompose().length!==(key==='gauge'?4:key==='cliptest'?3:1)||s.volume()<=0)throw Error('Invalid solid '+key)
   const file='stl/'+slug+(joint(key)?'-'+fits[fit]:'')+'.stl'
   const data=stl(name,faces)
   add(file,data)
   files.push(file)
   if(fit!==1)continue
   const {min,max}=s.boundingBox()
   const dimensions=max.map((v,i)=>+(v-min[i]).toFixed(2))
   const preview=slug+'.png'
   save(preview,render(faces,key,colors[key]))
   items.push({key,name,dimensions,files,preview,color:colors[key],view:views[key]})
 }
}
add('print-guide.txt',readFileSync(new URL('./guide.txt',import.meta.url)))
save('parts.json',JSON.stringify(items))
save('marble-lab-stl.zip',zipSync(archive,{level:6,mtime:new Date('2025-01-01T12:00:00Z')}))
console.log('Generated and checked '+(Object.keys(archive).length-1)+' STL files')
