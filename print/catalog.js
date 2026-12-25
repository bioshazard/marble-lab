import './style.css'
import {createElement,BookOpen,ArrowLeft,Download,ChevronDown,Box,X,SlidersHorizontal} from 'lucide'
import parts from './generated/parts.json'
const $=id=>document.getElementById(id)
const icon=n=>createElement(n)
const icons={book:BookOpen,arrow:ArrowLeft,download:Download,chevron:ChevronDown,close:X,sliders:SlidersHorizontal}
document.querySelectorAll('[data-icon]').forEach(i=>i.replaceWith(icon(icons[i.dataset.icon])))
const base=import.meta.env.DEV?'./generated/':'./'
const gauge=parts.find(p=>p.key==='gauge')
$('zip').href=base+'marble-lab-stl.zip'
$('sample').href=base+gauge.files[0]
$('trySample').href=$('sample').href
$('gauge').src=base+gauge.preview
$('guideFile').href=$('notes').href=base+'print-guide.txt'
$('tests').href=base+'roll-tests.json'
const sizes=p=>p.dimensions.join(' × ')+' mm'
const file=p=>base+p.files[p.files.length===1?0:Number($('fit').value)]
const items=parts.filter(p=>p!==gauge)
const isConnector=p=>p.files.length===3||['corner','flat','angle','cliptest'].includes(p.key)
const groups={'All parts':items,Tracks:items.filter(p=>!isConnector(p)&&p.key!=='ball'),Connectors:items.filter(isConnector),Marble:items.filter(p=>p.key==='ball')}
const details={
 angle:'Fold the seam 45° from flat for a 135° inside angle. Seat two clips inside the bend. Push the tiles onto the clip legs from the outside.',
 cliptest:'Print both tile samples and the corner clip as laid out. Put the two beveled edges together at 90° with the clip on the inside. Check the latch before printing a full tile.',
 flat:'Use two clips for a straight seam. Align the beveled tile edges, push each pair of tabs through the matching slots, then check that the shoulders seat on the other side.',
 corner:'Use two clips inside a 90° corner. Push the first tile onto one leg of each clip, then bring the second tile onto the other legs from outside the corner. Print on the flat side in PETG.',
 ball:'A reference sphere for checking clearance. A smooth 30–31 mm ball will roll more reliably. Keep marbles away from young children.',
 funnel:'Support the underside and the four outlet pegs. Mirror in your slicer for the opposite inlet direction.',
 slope:'The smooth slide drops 75 mm. Try printing on its side with supports. Remove any burrs before rolling a marble.',
 steps:'Eight 9.375 mm drops sit between smooth rails. Print on the side with supports, then clean the treads.',
 tile:'Lay flat. Use two flat or corner clips per seam, or narrow cable ties through the slots. This plate has no magnets.'
}
const note=p=>details[p.key]||(isConnector(p)?'Print flat with the socket holes facing up. The eight holes index the peg pair in 45° increments.':'Print with the open channel facing down. Check bridge spans and support the pegs. Pair matching halves to enclose the track.')
let active='All parts',viewer,previewId=0
async function inspect(p){
 const d=$('detail'),area=$('viewport'),id=++previewId
 d.querySelector('h2').textContent=p.name
 d.querySelector('.size').textContent=sizes(p)+(p.files.length>1?' · '+$('fit').selectedOptions[0].textContent:'')
 d.querySelector('p').textContent=note(p)
 $('one').href=file(p)
 const image=new Image()
 image.alt=p.name
 image.src=base+p.preview
 area.replaceChildren(image)
 d.showModal()
 try{
   const {show}=await import('./viewer.js')
   const response=await fetch(file(p))
   if(!response.ok)throw Error('Preview unavailable')
   const stl=await response.arrayBuffer()
   if(id!==previewId)return
   viewer=show(area,stl,p)
 }catch{ /* The offline thumbnail and download remain usable without WebGL. */ }
}
$('detail').onclose=()=>{previewId++;viewer?.();viewer=null}
for(const d of document.querySelectorAll('dialog')){
 d.querySelector('.close').onclick=()=>d.close()
 d.onclick=e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}}
}
function guide(){
 $('manual').showModal()
 $('manual').scrollTop=0
}
$('guide').onclick=$('fitGuide').onclick=guide
$('check').onclick=()=>$('calculator').showModal()
function draw(){
 $('cards').replaceChildren()
 for(const b of $('groups').children)b.setAttribute('aria-pressed',b.dataset.name===active)
 for(const p of groups[active]){
   const card=document.createElement('article')
   card.innerHTML='<button class="preview"><img alt=""></button><div class="meta"><div><h3></h3><div class="size"></div></div><a download>STL</a></div>'
   const open=card.querySelector('button'),dl=card.querySelector('a')
   open.setAttribute('aria-label','Preview '+p.name+' in 3D')
   open.append(icon(Box))
   open.onclick=()=>inspect(p)
   card.querySelector('img').src=base+p.preview
   card.querySelector('h3').textContent=p.name
   card.querySelector('.size').textContent=sizes(p)
   dl.href=file(p);dl.prepend(icon(Download))
   dl.setAttribute('aria-label','Download '+p.name+' STL')
   $('cards').append(card)
 }
 document.querySelectorAll('[data-fit]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.fit===$('fit').value))
}
for(const [name,group] of Object.entries(groups)){
 const b=document.createElement('button')
 b.dataset.name=name;b.textContent=name
 b.onclick=()=>{active=name;draw()}
 $('groups').append(b)
}
$('fit').onchange=draw
document.querySelectorAll('[data-fit]').forEach(b=>b.onclick=()=>{
 $('fit').value=b.dataset.fit;draw();$('manual').close();$('calculator').close()
})
function calculate(){
 const err=Number($('bias').value),each=Number($('spread').value)
 $('biasVal').textContent=err.toFixed(2)+' mm'
 $('spreadVal').textContent='±'+each.toFixed(2)+' mm'
 for(const [i,b] of Array.from(document.querySelectorAll('.outcome')).entries()){
   const gap=(i-1)*.2+.1-err,low=gap-2*each,high=gap+2*each
   const fmt=n=>(Math.abs(n)<1e-6?0:n).toFixed(2)
   b.textContent=fmt(low)+' to '+fmt(high)+' mm'
   b.nextElementSibling.textContent=high<-.00001?'Interference':low>.00001?'Clearance':'Varies'
 }
}
$('bias').oninput=$('spread').oninput=calculate
calculate()
draw()
