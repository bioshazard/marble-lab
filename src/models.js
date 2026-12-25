import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries,mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { V,X,Y,Z,D,frame,curve,stair,stairProgress,localPorts,kit,colors,joint } from './kit.js'
const PI=Math.PI, tau=2*PI
// Surface tint is applied after mesh lookup. A single mold per catalog entry
// contains its shell, seams, molded rims, snap tabs and (for squares) magnets.
const molds=new Map(), paints=new Map()
function plastic(c,style,ghost=false){
 const id=[c,style,ghost].join()
 if(paints.has(id))return paints.get(id)
 const color=new T.Color(colors[c]).convertLinearToSRGB()
 const material=new T.ShaderMaterial({
   uniforms:{tint:{value:color},fade:{value:ghost?.42:1}},
   defines:{[style.toUpperCase()]:1},
   vertexShader:`
   varying vec3 vn,vp;
   void main(){
    vn=normalMatrix*normal;
    vp=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
   fragmentShader:`
   uniform vec3 tint;
   uniform float fade;
   varying vec3 vn,vp;
   float strip(float a,float w){return 1.-smoothstep(w*.54,w,abs(a));}
   void main(){
     vec3 n=normalize(vn);
     vec3 v=vec3(0.,0.,1.);
     if(n.z<0.)n=-n;
     vec3 r=reflect(-v,n);
     float rim=pow(1.-abs(n.z),2.);
     float light=dot(n,normalize(vec3(-.46,.78,.58)));
     float band=strip(r.y-.62-.19*r.x,.09)*smoothstep(-.45,.4,r.z);
     float window=strip(r.x+.68,.17)*strip(r.y-.4,.43)*smoothstep(-.2,.45,r.z);
     float spec=pow(max(0.,dot(r,normalize(vec3(-.46,.69,.69)))),48.);
     float edge=strip(r.x-.8,.055)*strip(r.y-.12,.53);
     float gleam=band*.45+window*.55+spec*.92+edge*.48;
     // Broad softbox and narrow strip lights along the molded channel.
     float soft=strip(n.x+.39,.32)*smoothstep(.18,.85,n.z);
     float streak=strip(n.x+.39,.075)*smoothstep(.38,.79,n.z);
     float bounce=strip(n.x-.70,.13)*smoothstep(.12,.59,n.z);
     #ifdef SHELL
     gleam+=(.12*soft+.56*streak+.25*bounce)*smoothstep(.05,.4,fwidth(n.x)*60.);
     #endif
     vec3 col=tint*(.83+.24*light+.07*n.y);
     float alpha=.52+.4*rim;
     col=mix(col,vec3(1.),.05+.13*max(0.,light));
     col*=1.-.43*rim;
     #ifdef TRIM
      col=tint*(.74+.22*light)+vec3(.025);
      alpha=.76+rim*.16;
     #endif
     #ifdef METAL
      col=mix(vec3(.075,.10,.2),tint*.46,.31)+.14*(.5+light);
      alpha=.94;
      gleam*=.44;
     #endif
     #ifdef BALL
      alpha=1.;
      col=tint*clamp(.72+light*.36,.32,1.15);
      col+=vec3(.075,.035,.06)*pow(max(.0,-n.y),3.);
      col=mix(col,vec3(.92,.98,1.),rim*.58);
      gleam=window*.68+spec*1.5+pow(max(0.,dot(r,normalize(vec3(.48,.71,.56)))),110.)+.28*edge+band*.17;
     #endif
     col=mix(col,vec3(1.),min(1.,gleam));
     gl_FragColor=vec4(col,min(1.,alpha+gleam*.55)*fade);
   }`,
   side:T.DoubleSide,transparent:style!=='ball'||ghost,depthWrite:style==='ball'&&!ghost
 })
 material.forceSinglePass=true
 paints.set(id,material)
 return material
}
function meshOf(rows,closed=false){
 const geo=new T.BufferGeometry(), indices=[],verts=[],w=rows[0].length
 rows.forEach((row,j)=>row.forEach((p,i)=>{
   verts.push(...p.toArray())
   if(j&&(i||closed)){
     const b=j*w+i,a=i?b-1:b+w-1
     indices.push(a-w,a,b,b,b-w,a-w)
   }
 }))
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 geo.setIndex(indices)
 geo.computeVertexNormals()
 return geo
}
const range=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i))
const round=(r,h,z)=>new T.CylinderGeometry(r,r,h,12).rotateX(PI/2).translate(0,0,z)
function ring(r,t){return new T.TorusGeometry(r,t,5,44)}
function mold(k){
 if(molds.has(k))return molds.get(k)
 const batches={shell:[],trim:[],metal:[],ball:[]}
 const push=(g,type='shell',p=V(),q=new T.Quaternion())=>{
   g.applyQuaternion(q);g.translate(...p.toArray())
   if(g.index)g=g.toNonIndexed()
   for(const key in g.attributes)if(!['normal','position'].includes(key))g.deleteAttribute(key)
   batches[type].push(g)
 }
 const edge=(path,r=.01)=>push(new T.TubeGeometry(new T.CatmullRomCurve3(path),path.length,r,7,false),'trim')
 const extrude=(s,h,b=.006)=>new T.ExtrudeGeometry(s,{depth:h-2*b,bevelSegments:1,bevelThickness:b,bevelSize:b,curveSegments:14}).translate(0,0,b-h/2)
 function flange({p,n,up},whole=false){
   const side=up.clone().cross(n),q=frame(side,up)
   const center=p.clone().addScaledVector(n,-D.half-.014)
   const s=new T.Shape()
   const a=whole?0:PI
   s.absarc(0,0,D.flange,a,tau,false)
   if(whole){
     const hole=new T.Path();hole.absarc(0,0,D.bore,0,tau,true);s.holes.push(hole)
   }else{
     s.lineTo(D.bore,0);s.absarc(0,0,D.bore,tau,PI,true);s.closePath()
   }
   push(extrude(s,.027,.003),'shell',center,q)
   for(let i=0;i<(whole?4:2);i++){
     const theta=PI*1.25+i*PI/2
     const pivot=p.clone().addScaledVector(up,Math.sin(theta)*D.pegCircle).addScaledVector(side,Math.cos(theta)*D.pegCircle)
     // Split snap pegs end flush with the connector midplane.
     for(const sign of [-1,1]){
       const pin=new T.BoxGeometry(.021,D.peg*1.52,D.half).translate(sign*.014,0,-D.half/2)
       push(pin,'trim',pivot,q)
       push(new T.BoxGeometry(.025,.05,.01).translate(sign*.016,0,-.006),'trim',pivot,q)
     }
   }
 }
 if(joint(k)){
   const s=new T.Shape(),b=D.half,h=2*b
   const orient=frame(X,Z.clone().negate())
   if(k==='tile'){
     const l=.492,r=.036
     s.moveTo(-l+r,-l);s.lineTo(l-r,-l);s.quadraticCurveTo(l,-l,l,-l+r);s.lineTo(l,l-r);s.quadraticCurveTo(l,l,l-r,l);s.lineTo(-l+r,l);s.quadraticCurveTo(-l,l,-l,l-r);s.lineTo(-l,-l+r);s.quadraticCurveTo(-l,-l,-l+r,-l)
     for(let j=0;j<4;j++){
       for(let sign of [-1,1]){
         const x=sign*.226
         push(new RoundedBoxGeometry(.301,.048,.046,2,.008).translate(x,.452,0).rotateZ(j*PI/2),'metal',V(),orient)
         push(new T.BoxGeometry(.348,.072,.066).translate(x,.451,0).rotateZ(j*PI/2),'shell',V(),orient)
       }
       for(const y of [.401,.483])push(new T.BoxGeometry(.86,.012,h+.002).translate(0,y,0).rotateZ(j*PI/2),'trim',V(),orient)
       for(const x of [0,.434])push(round(.021,h+.001,0).translate(x,.434,0).rotateZ(j*PI/2),'trim',V(),orient)
     }
   }else if(k==='oct'){
     for(let i=0;i<8;i++){
       const a=(i+.5)*PI/4
       s[i?'lineTo':'moveTo'](.526*Math.cos(a),.526*Math.sin(a))
     }
     s.closePath()
   }else s.absarc(0,0,D.rim,0,tau,false)
   const hole=new T.Path();hole.absarc(0,0,D.bore,0,tau,true);s.holes.push(hole)
   for(let j=0;j<8;j++){
     const a=j*PI/4,x=D.pegCircle*Math.cos(a),y=D.pegCircle*Math.sin(a)
     const cut=new T.Path()
     for(let i=0;i<=12;i++){
       const t=-i*PI/6
       cut[i?'lineTo':'moveTo'](x+(D.peg+.007)*Math.cos(t),y+(D.peg+.007)*Math.sin(t))
     }
     s.holes.push(cut)
     for(let sign of [-1,1])push(new T.TorusGeometry(.041,.005,4,12).translate(x,y,sign*b),'trim',V(),orient)
   }
   push(extrude(s,h,.004),'shell',V(),orient)
   for(let sign of [-1,1])for(const r of [D.bore+.003,D.rim-.004])push(ring(r,.008).translate(0,0,sign*b),'trim',V(),orient)
 }else if(k==='ball'){
   push(new T.SphereGeometry(D.ball,40,24),'ball')
 }else{
   const ports=localPorts(k)
   const channel=(path,side,up,steps=36)=>{
     const rows=range(steps,(t,i)=>{
       const c=path(t),l=side(t),h=up(t)
       return range(24,(u,j)=>{
         const a=PI*u
         const y=-Math.sin(a)*D.tube
         return c.clone().addScaledVector(l,Math.cos(a)*D.tube).addScaledVector(h,y)
       })
     })
     push(meshOf(rows))
     for(const j of [0,24])edge(rows.map(row=>row[j]),.012)
   }
   const straight=(start,d,len)=>channel(t=>start.clone().addScaledVector(d,len*t),()=>d.clone().cross(Y),()=>Y,8)
   if(k==='cross'){
     for(const {p,n} of ports)straight(p.clone().addScaledVector(n,-D.half),n.clone().negate(),.458-D.tube)
     const w=D.tube
     push(new T.BoxGeometry(w*2,.016,w*2),'shell',V(.5,-w,0))
     for(const x of [-1,1])for(const z of [-1,1]){
       const patch=range(12,t=>range(12,s=>V(.5+x*w*Math.sin(PI*t/2),-w*Math.cos(PI*t/2),z*w*(Math.sin(PI*t/2)+s*(1-Math.sin(PI*t/2))))))
       push(meshOf(patch));push(meshOf(patch.map(row=>row.map(p=>V(.5+x*Math.abs(p.z),p.y,z*Math.abs(p.x-.5))))))
     }
   }else if(k==='funnel'){
     const center=V(D.neck,0,.5),r=D.bowl
     // Cut the chute wall back where it meets the bowl. Each point on
     // the U profile meets a different chord of the funnel.
     const feed=range(18,t=>range(32,u=>{
       const a=PI*u,z=Math.cos(a)*D.tube
       const reach=D.neck-Math.sqrt(Math.max(0,.76**2-(z-.5)**2))+.025
       return V(D.half+t*(reach-D.half),-Math.sin(a)*D.tube-.045*t,z)
     }))
     push(meshOf(feed))
     for(const j of [0,32])edge(feed.map(row=>row[j]),.012)
     // Annular dish with a gap in the lip for the tangential inlet.
     const profile=[[.242,-.458],[.242,-.4],[.25,-.38],[.32,-.36],[.42,-.34],[.53,-.315],[.62,-.28],[.7,-.235],[.756,-.177],[.78,-.136]]
     const arc=(radius,y,a=0,b=tau)=>range(88,t=>V(radius*Math.cos(a+(b-a)*t),y,radius*Math.sin(a+(b-a)*t)).add(center))
     push(meshOf(profile.map(([r,y])=>arc(r,y))))
     const lip=arc(r,.018,-PI*.55,PI*1.10)
     push(meshOf([arc(.78,-.136,-PI*.55,PI*1.10),lip]))
     edge(lip,.012)
     push(ring(.246,.012).rotateX(PI/2),'trim',V(D.neck,-.396,.5))
   }else if(k==='steps'){
     const {first,run,count}=stair,rows=[]
     for(let i=0;i<=count;i++){
       const a=i===0?D.half:first+run*(i-.5)/count
       const b=i===count?2-D.half:first+run*(i+.5)/count
       for(const x of [a,b])rows.push(range(24,t=>V(x,-i/count-D.bore*Math.sin(PI*t),D.bore*Math.cos(PI*t))))
     }
     push(meshOf(rows))
     const rim=[D.half,first,first+run,2-D.half]
     for(const side of [-1,1]){
       const lip=rim.map(x=>V(x,-stairProgress(x)+.025,D.tube*side))
       edge(lip,.011)
       push(meshOf(rim.map((x,i)=>[lip[i],V(x,-stairProgress(x)-.084,D.tube*side)])))
     }
   }else{
     const length={turn:PI/4,u:PI/2,long:2,short:1}[k]||2
     const t2=t=>D.half/length+t*(1-2*D.half/length)
     const tangent=t=>curve(k,t2(t)+.0001).sub(curve(k,t2(t)-.0001)).normalize()
     channel(t=>curve(k,t2(t)),t=>tangent(t).cross(Y).normalize(),t=>tangent(t).cross(Y).normalize().cross(tangent(t)),({long:3,short:3,turn:18,u:32})[k]||28)
   }
   ports.forEach((p,i)=>flange(p,k==='funnel'&&i===1))
 }
 const data=Object.entries(batches).filter(([,g])=>g.length).map(([style,geos])=>[style,mergeVertices(mergeGeometries(geos))])
 molds.set(k,data)
 return data
}
export function model(a,ghost=false){
 const root=new T.Group()
 for(const [style,g] of mold(a.k)){
   const m=new T.Mesh(g,plastic(a.c,style,ghost))
   root.add(m)
 }
 root.position.fromArray(a.p);root.quaternion.fromArray(a.q);root.scale.z=a.flip
 root.userData.part=a
 return root
}
