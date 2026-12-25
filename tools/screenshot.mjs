import {chromium} from 'playwright'
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:Number(process.argv[2])||1440,height:Number(process.argv[3])||900}})
page.on('console',m=>console.log(m.text().slice(0,900)))
page.on('pageerror',console.error)
await page.goto('file://'+process.cwd()+'/dist/index.html')
await page.waitForTimeout(900)
await page.screenshot({path:'/tmp/game.png'})
await browser.close()
