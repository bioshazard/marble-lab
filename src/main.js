import './style.css'
import {MOUSE} from 'three'
import {createElement,Shapes,Undo2,Redo2,Pencil,Shuffle,Play,Ellipsis,FilePlus2,Blocks,Download,FolderOpen,CircleHelp,ChevronLeft,Box,Plus,Minus,Scan,Grid3x3,MousePointer2,Hand,RotateCw,Eraser,Pause,RotateCcw,Square,Move,Trash2,Copy,X as Close,ArrowUp,ArrowDown,FlipHorizontal,Magnet,ArrowLeftRight,Check,Layers} from 'lucide'
import {V,X,Y,Z,D,part,kit,colors,ports,localPorts,pos,rot,joint,cover} from './kit.js'
import {example,solve} from './solver.js'
import {makeView} from './view.js'
const $=id=>document.getElementById(id)
const icons={Shapes,Undo2,Redo2,Pencil,Shuffle,Play,Ellipsis,FilePlus2,Blocks,Download,FolderOpen,CircleHelp,ChevronLeft,Box,Plus,Minus,Scan,Grid3x3,MousePointer2,Hand,RotateCw,Eraser,Pause,RotateCcw,Square,Move,Trash2,Copy,X:Close,ArrowUp,ArrowDown,FlipHorizontal,Magnet,ArrowLeftRight,Check,Layers}
function icon(name){return createElement(icons[name.split('-').map(t=>t[0].toUpperCase()+t.slice(1)).join('')])}
document.querySelectorAll('[data-i]').forEach(b=>{b.prepend(icon(b.dataset.i));if(b.title)b.setAttribute('aria-label',b.title)})
document.querySelectorAll('[data-icon]').forEach(b=>b.replaceWith(icon(b.dataset.icon)))
for(const [k,[name]] of Object.entries(kit)){
 const b=document.createElement('button');b.id='part-'+k
 b.innerHTML='<img id="img-'+k+'" alt="" draggable="false">'+name
 $('parts').append(b)
}
const palette=['Blue','Aqua','Green','Yellow','Orange','Red','Purple','Pink']
for(const c of [-1,5,4,3,2,1,0,6,7]){
 const b=document.createElement('button');b.title=palette[c]||'Auto'
 b.id='swatch'+c;b.setAttribute('aria-label',b.title)
 b.style.setProperty('--color',colors[c]||'conic-gradient(#fe4869,#ffac29,#f9db28,#20cc90,#24bcff,#5c49ff,#fe4869)')
 b.classList.toggle('active',c===-1);$('swatches').append(b)
}
const view=makeView($('stage'))
let parts=example()
function counts(){
 const n=parts.filter(a=>a.k==='ball').length
 $('ballcount').textContent=n;$('piececount').textContent=parts.length-n
}
import {targets,snapped,freeAt,turnAt,collides} from './snap.js'
import {autoBall,launch} from './play.js'
const dialog=document.querySelector('dialog'), project=$('name').querySelector('span')
const on=(id,fn)=>$(id).onclick=fn
let undo=[],redo=[],mode='select',chosen=null,draft=null,paint=-1,playback=null,rate=1,angleView=0
const snapshot=()=>({title:project.textContent,parts})
function valid(data){
 return typeof data?.title==='string'&&Array.isArray(data.parts)&&data.parts.length<2000&&data.parts.every(a=>
   Object.hasOwn(kit,a.k)&&Number.isInteger(a.c)&&colors[a.c]&&[1,-1].includes(a.flip)&&
   Array.isArray(a.p)&&a.p.length===3&&a.p.every(n=>Number.isFinite(n)&&Math.abs(n)<1e4)&&
   Array.isArray(a.q)&&a.q.length===4&&a.q.every(Number.isFinite)&&Math.abs(rot(a).length()-1)<.001)
}
try{
 const saved=JSON.parse(localStorage.getItem('marble-lab'))
 if(valid(saved)){parts=saved.parts;project.textContent=saved.title}
}catch{}
function renderProject(fit=false){
 view.update(parts);counts()
 if(fit)view.fit(true)
 $('undo').disabled=!undo.length||!!playback
 $('redo').disabled=!redo.length||!!playback
 try{localStorage.setItem('marble-lab',JSON.stringify(snapshot()))}catch{}
}
function change(next,title=project.textContent,fit=false){
 stop();cancel();undo.push(snapshot());if(undo.length>100)undo.shift()
 redo=[];parts=next;project.textContent=title
 renderProject(fit)
}
function history(back){
 if(playback)return
 const [src,dst]=back?[undo,redo]:[redo,undo]
 if(!src.length)return
 cancel();dst.push(snapshot());const data=src.pop()
 const fit=Math.abs(data.parts.length-parts.length)>3||data.title!==project.textContent
 parts=data.parts;project.textContent=data.title;renderProject(fit)
}
on('undo',()=>history(true));on('redo',()=>history(false))
let toastTimeout
function toast(message,ms=2600){
 clearTimeout(toastTimeout);$('toast').textContent=message;$('toast').hidden=false
 toastTimeout=setTimeout(()=>$('toast').hidden=true,ms)
}
function modal(title,body,submit,action='Got it'){
 $('dialogbody').innerHTML='<form><h2>'+title+'</h2>'+body+'<footer>'+(submit?'<button type="button" id="dismiss">Cancel</button>':'')+'<button class="primary">'+action+'</button></footer></form>'
 if(submit)on('dismiss',()=>dialog.close())
 dialog.querySelector('form').onsubmit=e=>{e.preventDefault();dialog.close();submit?.()}
 dialog.showModal()
}
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
function help(){
 modal('Building in Marble Lab',`
 <p><b>Look around</b> · Drag the background to orbit. Scroll or pinch to zoom. Right-drag or use Pan to move the view. F fits your build.</p>
 <p><b>Build</b> · Choose a part and click a blue socket or the grid. Drag from the library for quick placement. Tap a socket on touchscreens, then use the checkmark to confirm. A ring joins two exposed track ends.</p>
 <p><b>Rotate</b> · Press R for a 45° turn, or X, Y or Z for a free axis. Use the double arrow to swap the attaching end and the magnet to toggle snapping. Square tiles can hinge at their green edge points. Select a straight or turn and click the layers icon to close the channel with another half.</p>
 <p><b>Edit</b> · Select an object to move, copy, recolor or delete it. Escape cancels. Ctrl Z undoes. Start an empty build or save a file from the ••• menu.</p>
 <p><b>Run</b> · Place a marble on a channel and press Space. Marbles follow connected paths, lose speed uphill and fall at gaps. Runs use guided motion and don’t test structural stability.</p>`)
}
on('help',help);on('helpMenu',help)
on('name',()=>{
 modal('Rename build','<input id="title" maxlength="48" required>',()=>change(parts,$('title').value.trim()||'Untitled build'),'Rename')
 $('title').value=project.textContent;$('title').select()
})
on('more',()=>{$('menu').hidden=!$('menu').hidden})
document.addEventListener('click',e=>{if(!e.target.closest('#more'))$('menu').hidden=true})
on('new',()=>{change([],'Untitled build',true);toast('Choose a part to start building')})
on('restore',()=>change(example(),'Rainbow Falls',true))
on('save',()=>{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify(snapshot())],{type:'application/json'}))
 link.download=project.textContent+'.json';link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),1000)
})
on('load',()=>$('file').click())
$('file').onchange=async()=>{
 const file=$('file').files[0];if(!file)return
 try{
   const data=JSON.parse(await file.text());if(!valid(data))throw Error()
   change(data.parts,data.title,true)
 }catch{toast('This file is not a Marble Lab build')}
 $('file').value=''
}
on('random',()=>{
 const seed=Math.floor(Math.random()*4294967296)
 change(solve(seed),'Random run '+(seed%10000),true)
})
on('plus',()=>view.zoom(1.2));on('minus',()=>view.zoom(1/1.2))
on('fit',()=>view.fit(true))
on('grid',()=>$('grid').classList.toggle('active',view.grid()))
on('view',()=>view.fit(true,[V(.001,1,.001),V(0,.1,1),V(1,.1,0),undefined][angleView++%4]))
function collapse(){
 $('library').classList.toggle('collapsed');view.fit()
}
on('collapse',e=>{e.stopPropagation();collapse()})
document.querySelector('.heading').onclick=()=>{if($('library').classList.contains('collapsed'))collapse()}
window.addEventListener('resize',()=>{view.resize();view.fit()})
const context=$('context')
function command(text,name,label,fn,active=false){
 const b=document.createElement('button');b.title=label;b.setAttribute('aria-label',label)
 if(name)b.append(icon(name))
 if(text)b.append(text)
 b.onclick=fn;b.classList.toggle('active',active);context.append(b)
}
function setMode(next){
 mode=next
 for(const tool of ['select','pan','erase','rotate'])$(tool).classList.toggle('active',mode===tool)
 view.canvas.style.cursor=mode==='pan'?'grab':mode==='erase'?'not-allowed':draft?'crosshair':'default'
 view.controls.mouseButtons.LEFT=mode==='pan'?MOUSE.PAN:MOUSE.ROTATE
}
function cancel(next='select'){
 if(draft?.original)view.objects.children.find(o=>o.userData.part===draft.original).visible=true
 draft=null;chosen=null;$('rotate').querySelector('b').textContent='45°'
 view.preview();view.highlight()
 $('parts').querySelector('.active')?.classList.remove('active')
 context.hidden=true;$('toast').hidden=true
 setMode(next);refreshSwatch();clearMarkers()
}
function refreshSwatch(){
 const c=chosen?.c??paint
 $('swatches').querySelector('.active')?.classList.remove('active')
 $('swatch'+c).classList.add('active');$('colorname').textContent=palette[c]||'Auto'
}
for(const c of [-1,0,1,2,3,4,5,6,7])on('swatch'+c,()=>{
 if(playback)stop()
 paint=c
 if(chosen)replaceChosen({...chosen,c:c===-1?kit[chosen.k][1]:c})
 if(draft){
   draft.a.c=c===-1?kit[draft.a.k][1]:c
   updatePreview()
 }
 refreshSwatch()
})
function choose(a){
 cancel();if(!a)return
 chosen=a;view.highlight(a);refreshSwatch()
 context.hidden=false;context.innerHTML='<strong>'+kit[a.k][0]+'</strong><i class="sep"></i>'
 command('Move','move','Move part',()=>start(a,true))
 command('Copy','copy','Copy part',()=>start(a))
 if(['turn','u','funnel'].includes(a.k))command('','flip-horizontal','Mirror',()=>replaceChosen({...a,flip:-a.flip}))
 const other=cover(a)
 if(other&&!collides(other,parts))command('','layers','Close channel with a second half',()=>change([...parts,other]))
 command('','trash-2','Delete part' ,()=>remove(a))
 command('','x','Deselect',()=>cancel())
}
function replaceChosen(a){
 const next=parts.map(p=>p===chosen?a:p)
 if(collides(a,next.filter(p=>p!==a)))return toast('That socket is occupied')
 change(next);choose(a)
}
function remove(a,keep=false){change(parts.filter(p=>p!==a));if(keep)setMode('erase')}
for(const tool of ['select','pan','erase'])on(tool,()=>cancel(tool))
function rotate(which){
 if(draft){
   if(which){draft.axis=which;draft.snap=false;draft.target=null;clearMarkers()}
   if(draft.target)draft.steps=(draft.steps+1)%8
   else draft.a=turnAt(draft.a,draft.axis,V())
   updatePreview();draftToolbar();return
 }
 if(chosen){
   const p=ports(chosen)[0]
   replaceChosen(turnAt(chosen,which||p?.n||Y,p?.p||pos(chosen)))
 }else setMode(mode==='rotate'?'select':'rotate')
}
on('rotate',()=>rotate())
let markers=[]
function clearMarkers(){for(const m of markers)m.el.remove();markers=[]}
function showMarkers(){
 clearMarkers()
 if(!draft?.snap||draft.a.k==='ball')return
 for(const t of draft.targets){
   const el=document.createElement('div');el.className='marker'+(t.edge?' edge':'')
   $('stage').append(el);markers.push({t,el})
 }
 positionMarkers()
}
function positionMarkers(){
 for(const {t,el} of markers){
   const {x,y}=view.toScreen(t.p)
   el.style.left=x+'px';el.style.top=y-view.canvas.getBoundingClientRect().top+'px'
   el.classList.toggle('hot',draft.target===t)
 }
}
view.controls.addEventListener('change',positionMarkers)
function draftToolbar(){
 const d=draft,k=d.a.k
 context.hidden=false;context.innerHTML='<strong>'+kit[k][0]+'</strong>'
 command('','magnet','Toggle snapping',()=>{d.snap=!d.snap;d.target=null;showMarkers();updatePreview();draftToolbar()},d.snap)
 if(k!=='ball'){
   if(!joint(k)&&d.snap&&!d.target?.edge){
     if(d.target&&joint(d.target.a.k)&&d.targets.some(t=>t.a===d.target.a&&t.i!==d.target.i)){
       command('','rotate-ccw','Opposite face',()=>{d.reverse=!d.reverse;d.target=d.targets.find(t=>t.a===d.target.a&&t.i!==d.target.i);updatePreview();positionMarkers()})
     }
     command('','arrow-left-right','Swap attaching end',()=>{d.port=(d.port+1)%localPorts(k).length;updatePreview()})
   }
   if(!d.target)command('XYZ'[[X,Y,Z].indexOf(d.axis)],null,'Change rotation axis',()=>{d.axis=d.axis===X?Y:d.axis===Y?Z:X;draftToolbar()})
   if(['turn','u','funnel'].includes(k))command('','flip-horizontal','Mirror',()=>{d.a.flip*=-1;updatePreview()})
 }
 if(!d.target){
   command('','arrow-down','Lower half a tile',()=>lift(-.5))
   command('','arrow-up','Raise half a tile',()=>lift(.5))
 }
 command('','check','Place part',place,true)
 command('','x','Cancel placement',()=>cancel())
}
function lift(v){
 if(!draft)return
 draft.height=Math.max(D.half,draft.height+v);draft.position.y=draft.height
 draft.target=null;updatePreview();draftToolbar()
}
function start(a,moving=false){
 stop();cancel()
 const rest=moving?parts.filter(b=>b!==a):parts
 const position=pos(a)
 const center=view.controls.target
 if(!parts.includes(a)){
   position.x=Math.round(center.x*2)*.5
   position.z=Math.round(center.z*2)*.5
   position.y=D.half+(joint(a.k)?0:['slope','steps'].includes(a.k)?1.5:a.k==='funnel'?1:.5)
 }else if(!moving)position.z+=1
 draft={a:{...a},rest,original:moving?a:null,targets:targets(rest,a.k),target:null,axis:Y,steps:0,port:0,position,height:position.y,snap:true}
 if(moving)view.objects.children.find(o=>o.userData.part===a).visible=false
 $('part-'+a.k).classList.add('active')
 showMarkers();draftToolbar();updatePreview();setMode('select')
 toast(a.k==='ball'?'Click a track to set the start':'Click a socket or the grid to place',2000)
}
function aim(x,y){
 if(!draft)return
 const d=draft
 let best=(d.a.k==='ball'?.45:.38)*view.cam.zoom
 best=Math.max(21,Math.min(62,best))
 let target=null
 if(d.snap)for(const t of d.targets){
   const s=view.toScreen(t.p)
   const dist=Math.hypot(x-s.x,y-s.y)
   if(dist<best){best=dist;target=t}
 }
 const p=view.project(x,y,d.height)
 if(!target&&p){
   d.position=V(Math.round(p.x*2)/2,d.height,Math.round(p.z*2)/2)
 }
 if(target&&!target.edge&&joint(target.a.k)){
   const twin=d.targets.find(t=>t.a===target.a&&t.i!==target.i&&!t.edge)
   if(twin&&((target.n.dot(view.cam.position.clone().sub(view.controls.target))<0)!==!!d.reverse))target=twin
 }
 const changed=d.target!==target
 d.target=target
 if(changed){draftToolbar();positionMarkers()}
 updatePreview()
}
function updatePreview(){
 const d=draft
 d.preview=d.target?snapped(d,d.target):[freeAt(d.a,d.position)]
 if(d.target&&d.steps)$('rotate').querySelector('b').textContent=(45*d.steps)+'°'
 else $('rotate').querySelector('b').textContent='45°'
 view.preview(d.preview)
}
function place(){
 if(!draft)return
 const d=draft
 if(d.preview.some(a=>collides(a,d.rest)))return toast('That position is occupied. Try another socket.')
 change(d.rest.concat(d.preview))
}
let dragPart=null,pressed=null
for(const k in kit){
 const b=$('part-'+k)
 b.onclick=()=>{if(draft?.a.k===k&&!draft.original)cancel();else start(part(k,paint<0?kit[k][1]:paint))}
 b.addEventListener('pointerdown',e=>{
   if(e.button===0&&e.pointerType==='mouse')dragPart={k,x:e.clientX,y:e.clientY,started:false}
 })
}
window.addEventListener('pointermove',e=>{
 if(!dragPart)return
 const {k,x,y}=dragPart
 if(!dragPart.started&&Math.hypot(e.clientX-x,e.clientY-y)>6){
   start(part(k,paint<0?kit[k][1]:paint));dragPart.started=true
 }
 if(dragPart.started)aim(e.clientX,e.clientY)
})
window.addEventListener('pointerup',e=>{
 if(dragPart?.started&&e.target===view.canvas)place()
 dragPart=null
})
view.canvas.addEventListener('pointerdown',e=>{
 if(e.button===0)pressed={x:e.clientX,y:e.clientY}
})
view.canvas.addEventListener('pointermove',e=>{
 if(pressed&&Math.hypot(e.clientX-pressed.x,e.clientY-pressed.y)>5)pressed=null
 if(draft&&!e.buttons&&!dragPart&&e.pointerType!=='touch')aim(e.clientX,e.clientY)
})
view.canvas.addEventListener('pointerup',e=>{
 if(!pressed||e.button!==0||playback||mode==='pan')return
 pressed=null
 if(draft){aim(e.clientX,e.clientY);if(e.pointerType!=='touch')place();return}
 const a=view.pick(e.clientX,e.clientY)
 if(mode==='erase'){if(a)remove(a,true);return}
 if(mode==='rotate'){if(a){choose(a);rotate()}return}
 choose(a)
})
window.addEventListener('pointercancel',()=>{pressed=dragPart=null})
function togglePlayUI(active){
 $('tools').hidden=active;$('player').hidden=!active
 $('play').replaceChildren(icon(active?'square':'play'))
 const s=document.createElement('span');s.textContent=active?'Stop run':'Run marbles';$('play').append(s)
 $('play').title=s.textContent
 $('undo').disabled=active||!undo.length;$('redo').disabled=active||!redo.length
}
function run(){
 cancel()
 let balls=parts.filter(a=>a.k==='ball')
 if(!balls.length){
   const a=autoBall(parts)
   if(!a)return toast('Add a track or marble to run')
   balls=[a];view.update([...parts,a])
 }
 const sims=balls.map(a=>({sim:launch(parts,a),obj:view.objects.children.find(o=>o.userData.part===a)}))
 playback={sims,elapsed:0,paused:false,finished:false}
 togglePlayUI(true)
 $('pause').replaceChildren(icon('pause'));$('pause').title='Pause'
}
function stop(){
 if(!playback)return
 playback=null;togglePlayUI(false);view.update(parts);$('toast').hidden=true
}
function pause(){
 if(!playback)return
 if(playback.finished)return run()
 playback.paused=!playback.paused
 $('pause').title=playback.paused?'Resume':'Pause'
 $('pause').replaceChildren(icon(playback.paused?'play':'pause'))
}
on('play',()=>playback?stop():run())
on('stop',stop);on('pause',pause);on('restart',run)
on('speed',()=>{
 rate=rate===1?2:rate===2?.5:1;$('speed').textContent=rate+'×'
})
function tick(dt){
 const p=playback
 if(!p||p.paused||p.finished)return
 p.elapsed+=dt*rate
 $('timer').textContent=p.elapsed.toFixed(1)+' s'
 let finished=true
 for(const {sim,obj} of p.sims){
   sim.advance(dt*rate*.38)
   obj.position.copy(sim.position)
   if(!sim.done)finished=false
 }
 if(finished){
   p.finished=true;$('pause').replaceChildren(icon('play'));$('pause').title='Run again'
   toast('Run complete · '+p.elapsed.toFixed(1)+' s')
 }
 view.invalidate()
}
document.addEventListener('keydown',e=>{
 if(dialog.open||e.target.nodeName==='INPUT')return
 const k=e.key.toLowerCase()
 if(k==='escape'){$('menu').hidden=true;if(playback)stop();else cancel();return}
 if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();history(!e.shiftKey);return}
 if(e.ctrlKey||e.metaKey||e.altKey)return
 if(k===' '){e.preventDefault();if(playback)pause();else run();return}
 if(k==='f')view.fit(true)
 if(playback)return
 if(k==='r')rotate()
 if('xyz'.includes(k)&&(draft||chosen))rotate({x:X,y:Y,z:Z}[k])
 if(k==='v')cancel()
 if(k==='h')cancel('pan')
 if(k==='e')cancel('erase')
 if(k==='t'&&draft&&!joint(draft.a.k)&&draft.a.k!=='ball'){draft.port=(draft.port+1)%localPorts(draft.a.k).length;updatePreview()}
 if(k==='enter'&&draft){e.preventDefault();place()}
 if(k==='arrowup'||k==='arrowdown')lift(k==='arrowup'?.5:-.5)
 if((k==='delete'||k==='backspace')&&chosen)remove(chosen)
})
renderProject(true)
let previous=performance.now()
function animate(now){
 requestAnimationFrame(animate)
 tick(Math.min(.2,(now-previous)*.001))
 previous=now;view.render()
}
requestAnimationFrame(animate)
