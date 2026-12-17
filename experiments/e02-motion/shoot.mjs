import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const base='http://localhost:4174';
const studies={torch:'ab',type:'ab',hinge:'abc'};
const errors=[],results=[];
mkdirSync('shots',{recursive:true});
const browser=await chromium.launch();
const tab=await browser.newPage();
await tab.addInitScript(()=>{
  window.shifts=0;
  new PerformanceObserver(list=>{
    for(const event of list.getEntries()) if(!event.hadRecentInput) window.shifts+=event.value;
  }).observe({type:'layout-shift',buffered:true});
});
const cdp=await tab.context().newCDPSession(tab);
tab.on('pageerror',e=>errors.push(String(e)));
tab.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
const throttle=rate=>cdp.send('Emulation.setCPUThrottlingRate',{rate});
const scroll=p=>tab.evaluate(p=>scrollTo(0,(document.documentElement.scrollHeight-innerHeight)*p),p);
async function open(page,v,width,extra='',reduce=false){
  await tab.goto("about:blank");
  await tab.setViewportSize({width,height:width===1440?900:844});
  await tab.emulateMedia({reducedMotion:reduce?'reduce':'no-preference'});
  await tab.goto(`${base}/${page}.html?v=${v}${extra}`);
  await tab.waitForSelector('body.ready',{timeout:10000});
  await tab.waitForTimeout(110);
  assert(await tab.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),page+v+' overflow '+width);
}
async function bench(page,v,width,extra=''){
  await open(page,v,width,extra);
  const js=await tab.evaluate(()=>performance.getEntriesByType('resource').map(e=>new URL(e.name).pathname).filter(s=>s.endsWith('.js')));
  const bytes=[...new Set(js)].reduce((sum,path)=>sum+gzipSync(readFileSync('dist'+path)).length,0);
  await throttle(4);
  const stats=await tab.evaluate(torch=>new Promise(resolve=>{
    const range=torch?document.documentElement.scrollHeight-innerHeight:document.querySelector('.track').clientHeight-innerHeight;
    const times=[];
    function tick(now){
      times.push(now);
      const elapsed=now-times[0];
      scrollTo(0,torch?range:range*Math.min(1,elapsed/1800));
      if(elapsed<(torch?1260:1850)) requestAnimationFrame(tick);
      else resolve({fps:+(1000*(times.length-1)/elapsed).toFixed(1),
        worst:+Math.max(...times.slice(1).map((t,i)=>t-times[i])).toFixed(1)});
    }
    requestAnimationFrame(tick);
  }),page==='torch');
  await throttle(1);
  if(page==='torch'){await tab.waitForSelector('body.triggered'); await tab.waitForFunction(()=>[...document.querySelectorAll('canvas')].every(c=>c.hidden),null,{timeout:3000})}
  const result={page,v,width,mask:page==='torch'?(width===390&&!extra?'full':'half'):undefined,...stats,bytes};
  results.push(result);console.log(result);
}
async function capture(page,v,width){
  const torch=page==='torch';
  await open(page,v,width,torch?'&capture':'');
  const shot=k=>tab.screenshot({path:`shots/${page}-${v}-${width}-${k}.png`});
  if(torch){
    assert(!await tab.locator('body.triggered').count());
    await scroll(.15);
    await tab.waitForTimeout(80);
    assert(!await tab.locator('body.triggered').count());
    await shot('before');
    await scroll(.25);
    await tab.waitForSelector('body.triggered',{timeout:2000});
    await scroll(1);
    await tab.waitForSelector('body.triggered');
    for(const ms of [300,600,1260]){
      await tab.evaluate(ms=>document.dispatchEvent(new CustomEvent('checkpoint',{detail:ms/1000})),ms);
      if(ms===1260) assert.equal(await tab.locator('canvas:visible').count(),0);
      await shot(ms===1260?'end':ms);
    }
    assert.equal(await tab.evaluate(()=>window.shifts),0,'torch CLS');
    await scroll(0);await tab.waitForTimeout(100);await scroll(1);
    assert.equal(await tab.locator('canvas:visible').count(),0);
    await tab.reload();await tab.waitForSelector('body.ready');
    if(await tab.locator('canvas:visible').count()){
      throw Error('torch replayed on reload at end');
    }
  }else{
    const range=await tab.locator('.track').evaluate(e=>e.clientHeight-innerHeight);
    for(const p of [0,.25,.5,.75,1]){
      await tab.evaluate(y=>scrollTo(0,y),range*p);
      if(p) await tab.waitForTimeout(720);
      await shot(p);
    }
    await tab.evaluate(y=>scrollTo(0,y),range*.5);
    await tab.waitForTimeout(730);
    const key=page==='type'?'.front':'.seal';
    const transform=()=>tab.locator(key).evaluate(e=>e.style.transform);
    const reverse=await transform();
    await tab.reload();await tab.waitForSelector('body.ready');await tab.waitForTimeout(120);
    assert.equal(await transform(),reverse,'reload '+page+v);
  }
}
try{
  await tab.goto(base);
  assert.equal(await tab.locator('main a').count(),7);
  for(const [page,variants] of Object.entries(studies)){
    if(process.argv[2] && page!==process.argv[2]) continue;
    for(const v of variants){
      if(!process.env.BENCH){
        await open(page,v,360);
        for(const width of [390,1440]) await capture(page,v,width);
        await open(page,v,390,'',true);
        await tab.waitForTimeout(250);
        assert(await tab.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
          !document.querySelector('canvas') && (!document.querySelector('.track') ||
          document.querySelector('.track').clientHeight<=innerHeight)));
        if(v==='a') await tab.screenshot({path:`shots/${page}-a-390-reduced.png`});
      }
      await bench(page,v,1440);
      if(page==='torch') for(const extra of ['&halfMask','']) await bench(page,v,390,extra);
    }
    if(!process.env.BENCH)execFileSync('python',['sheet.py',page,variants]);
  }
  assert.deepEqual(errors,[]);
  writeFileSync('shots/'+(process.argv[2]||'metrics')+'.json',JSON.stringify(results,null,2));
  console.log('Passed');
}finally{console.log({errors});await browser.close()}





