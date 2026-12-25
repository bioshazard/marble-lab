import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {unzipSync} from 'fflate'

const site='https://bios.dev/marble-lab/'
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
try{
 const page=await browser.newPage({viewport:{width:1366,height:900}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 if(!process.env.LIVE)await page.route(site+'**',route=>{
   let path=route.request().url().slice(site.length)
   if(!path||path.endsWith('/'))path+='index.html'
   return route.fulfill({path:'dist/'+path})
 })
 await page.goto(site+'print/')
 await page.waitForSelector('#cards article',{timeout:12000})
 await page.waitForLoadState('networkidle')
 await page.screenshot({path:'/tmp/marble-print.png',fullPage:true})
 assert.equal(await page.locator('article').count(),16)
 assert(await page.locator('img').evaluateAll(images=>images.every(i=>i.naturalWidth>0)))
 await page.locator('#groups button').getByText('Connectors').click()
 assert.equal(await page.locator('article').count(),7)
 await page.selectOption('#fit','2')
 assert((await page.locator('.meta a').first().getAttribute('href')).endsWith('square-tile-easy.stl'))
 await page.locator('.preview').first().click()
 await page.waitForSelector('#viewport canvas',{timeout:8000})
 await page.keyboard.press('Escape')
 await page.locator('#check').click()
 await page.locator('#bias').fill('0.3')
 assert.equal(await page.locator('.outcome').first().textContent(),'-0.50 to -0.30 mm')
 await page.keyboard.press('Escape')
 await page.setViewportSize({width:390,height:844})
 await page.reload({waitUntil:'networkidle'})
 assert(await page.evaluate(()=>document.body.scrollWidth<=window.innerWidth))
 await page.screenshot({path:'/tmp/marble-mobile.png'})
 await page.locator('#guide').click()
 await page.locator('[data-fit="0"]').click()
 assert.equal(await page.locator('#fit').inputValue(),'0')
 assert.equal(await page.locator('#zip').getAttribute('href'),'./marble-lab-stl.zip')
 let bytes=readFileSync('dist/print/marble-lab-stl.zip')
 if(process.env.LIVE){
   const [dl]=await Promise.all([page.waitForEvent('download'),page.click('#zip')])
   bytes=readFileSync(await dl.path())
 }
 const zip=unzipSync(bytes)
 assert.equal(Object.keys(zip).filter(n=>n.endsWith('.stl')).length,23)
 for(const [path,bytes] of Object.entries(zip))assert.deepEqual(Buffer.from(bytes),readFileSync('dist/print/'+path))
 assert.deepEqual(errors,[])
 console.log('Catalog desktop, mobile, fit selection, preview and ZIP verified')
} finally {await browser.close()}
