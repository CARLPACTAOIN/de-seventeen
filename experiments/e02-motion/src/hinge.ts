import {mount,pin,el,v,mix,unit,camera,series} from './shared';

const cfg={
  length:200, scrub:.6, rim:.62, inner:.934, // fractions of short side and seal
  settle:.53, dockEnd:.97, // split the scroll between cooling and docking
  roast:[23,20,17], cream:[250,246,240], oat:[239,226,210], amber:[217,138,46],
  peak:.35, oatAt:.74, heat:.35, blur:6, dim:.45, plateAlpha:.45
};
const blend=(a:number[],b:number[],t:number)=>a.map((n,i)=>Math.round(mix(n,b[i],t)));
const rgb=(c:number[])=>'rgb('+c.join(',')+')';
function luminance(c:number[]){
  return c.reduce((sum,n,i)=>{
    const s=n/255;
    return sum+[.2126,.7152,.0722][i]*(s<=.04045?s/12.92:((s+.055)/1.055)**2.4);
  },0);
}
mount(`<header><img src="/seal.webp" alt=""><span>De Seventeen Brew Haven</span><a href="#series">Series</a></header>
<div class="track" style="height:${cfg.length}svh"><div class="stage"><img class="plate" src="/plate.webp" alt="">
<div class="paper"></div><div class="ring"></div><img class="seal" src="/seal.webp" alt="De Seventeen"></div></div>
<div id="series">${series}</div>`,reduce=>{
  const stage=el('.stage'), plate=el('.plate').style, seal=el('.seal').style;
  const paper=el('.paper').style,ring=el('.ring').style,nav=el('header').style;
  let w:number,h:number,R:number,side:number,corner:number,target:DOMRect;
  return pin(cfg.length,cfg.scrub,reduce,()=>{
    w=stage.clientWidth; h=stage.clientHeight; target=el('header img').getBoundingClientRect();
    R=Math.min(w,h)*cfg.rim/2; side=2*R/cfg.inner; corner=Math.hypot(w,h)/2;
    seal.width=side+'px';
  },p=>{
    const t=camera(unit(p/cfg.settle)),d=camera(unit((p-cfg.settle)/(cfg.dockEnd-cfg.settle)));
    const {roast,cream,oat,amber,peak,oatAt}=cfg;
    let base=blend(roast,cream,t);
    if(v==='c'){
      base=t<oatAt?blend(roast,oat,unit((t-peak)/(oatAt-peak))):blend(oat,cream,(t-oatAt)/(1-oatAt));
      const heat=cfg.heat*Math.sin(Math.PI*.5*unit(t/peak))*unit((oatAt-t)/(oatAt-peak));
      stage.style.background=`radial-gradient(circle closest-corner,${rgb(blend(base,amber,heat))} 30%,${rgb(base)})`;
    } else stage.style.background=rgb(v==='b'?roast:base);
    plate.filter=`blur(${cfg.blur}px) brightness(${cfg.dim+(v==='c'?t:0)}) saturate(${v==='c'?1-t:1})`;
    plate.opacity=String(cfg.plateAlpha*(1-t));
    const radius=mix(R,corner,t), band=(side/2-R)*(1-t);
    paper.clipPath=`circle(${radius}px at center)`;
    paper.display=ring.display=v==='b'?'block':'none';
    ring.width=ring.height=2*(radius+band)+'px'; ring.borderWidth=band+'px';
    // Let the print recede, then restore it for docking.
    seal.opacity=String(d===1?0:v==='b'?1-.93*Math.sin(Math.PI*t):1);
    seal.transform=`translate(${mix((w-side)/2,target.left,d)}px,${mix((h-side)/2,target.top,d)}px) scale(${mix(1,target.width/side,d)})`;
    document.body.classList.toggle('docked',d===1);
    if(v==='b') base=blend(roast,cream,unit((radius/corner-.78)/.19));
    nav.setProperty('--back',rgb(base));
    const L=luminance(base);
    nav.color=L>.45?'#603527':L>.179?'black':L<.13?'#f3ebdf':'white';
  });
});



