import { chromium } from 'playwright'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import assert from 'node:assert/strict'

const base=process.env.BASE_URL || 'http://localhost:4173'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
const errors=[], results=[]
await mkdir('shots',{recursive:true})
async function open(route,width,height,options={}){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<600,...options})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const cdp=await page.context().newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.setCacheDisabled',{cacheDisabled:true})
  let bytes=0
  const js=new Set()
  cdp.on('Network.loadingFinished',e=>bytes+=e.encodedDataLength)
  page.on('response',r=>{if(r.request().resourceType()==='script')js.add(new URL(r.url()).pathname)})
  if(options.noGL)await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type==='webgl2'?null:original.call(this,type,...args)
    }
  })
  await page.goto(base+'/'+route+'.html')
  await page.waitForSelector('body.ready,body.static',{timeout:45000})
  await page.waitForLoadState('networkidle')
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  return {page,cdp,bytes:()=>bytes,js}
}
try{
for(const route of process.argv.slice(2).length?process.argv.slice(2):['photo','3d']){
 for(const [width,height] of [[390,844],[1440,900]]){
  const {page,cdp,bytes,js}=await open(route,width,height)
  assert(await page.locator('body.ready').count(),route+' used the poster fallback')
  const first=bytes()
  const distance=await page.evaluate(()=>document.querySelector('.track').offsetHeight-innerHeight)
  const go=async p=>{
    await page.evaluate(y=>scrollTo(0,y),Math.round(distance*p))
    await page.waitForTimeout(950)
  }
  const stats=await page.locator('canvas').count()?JSON.parse(await page.locator('canvas').getAttribute('data-stats')):null
  for(const p of (process.env.POINTS?process.env.POINTS.split(',').map(v=>v==='reverse'?v:+v):[0,.25,.5,.75,1,'reverse'])){
    await go(p==='reverse'?0:p)
    await page.screenshot({path:'shots/'+route+'-'+width+'-'+p+'.png'})
  }
  const full=bytes()
  let gzip=0
  if(!process.env.BASE_URL)for(const path of js)gzip+=gzipSync(await readFile('dist'+path)).length
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:4})
  const fps=await page.evaluate(distance=>new Promise(resolve=>{
    let start,frames=0
    function step(t){
      start??=t
      const elapsed=t-start
      scrollTo(0,distance*Math.min(1,elapsed/4000))
      if(elapsed>=4000)resolve(+(frames*1000/elapsed).toFixed(1))
      else {frames++;requestAnimationFrame(step)}
    }
    requestAnimationFrame(step)
  }),distance)
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:1})
  const result={route,width,first,full,gzip,stats,fps}
  results.push(result)
  console.log(result)
  await writeFile('shots/metrics.json',JSON.stringify(results,null,2))
  await go(.75)
  const opacity=()=>page.locator('.seal').evaluate(el=>Number(el.style.opacity))
  const before=await opacity()
  await page.reload()
  await page.waitForSelector('body.ready')
  assert(Math.abs(await opacity()-before)<.04,'reload progress')
  await page.locator('.nav a[href="#menu"]').click()
  assert(await page.locator('#menu').evaluate(el=>el.getBoundingClientRect().top<=1))
  await page.close()
 }
 for(const options of [{},{reducedMotion:'reduce'},...(route==='3d'?[{noGL:true}]:[])]){
  const {page}=await open(route,360,800,options)
  if(options.reducedMotion)assert.equal(await page.locator('.frames figure:visible').count(),2)
  if(options.noGL)assert.equal(await page.locator('.poster:visible').count(),1)
  await page.close()
 }
}
}finally{await browser.close();assert.deepEqual(errors,[])}
