import { animate, framing as cfg, state, type Draw } from './timeline'

const art=document.querySelector<HTMLElement>('.art')!
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
reduced.addEventListener('change',()=>location.reload())
const decode=(root:ParentNode)=>Promise.all(Array.from(root.querySelectorAll('img'),i=>i.decode()))

const clamp01=(v:number)=>Math.min(1,Math.max(0,v))
const ramp=(v:number,a:number,b:number)=>{const t=clamp01((v-a)/(b-a));return t*t*(3-2*t)}
const mixN=(a:number,b:number,t:number)=>a+(b-a)*t

async function photograph():Promise<Draw>{
  const stage=document.querySelector<HTMLElement>('.stage')!
  const h1=stage.querySelector('h1')!
  art.innerHTML='<img class="plate" src="/plate.webp" alt="">'
  // Depth order: plate < headline < cup < top-down crust < ring < seal
  const layers=document.createElement('div')
  layers.setAttribute('aria-hidden','true')
  layers.innerHTML='<div class="layer front"><img src="/cup.webp" alt=""><div class="sweep"></div></div>'+
    '<img class="layer top" src="/top.webp" alt="">'+
    '<svg class="ring"><circle/></svg>'
  h1.after(...Array.from(layers.children))
  const plate=art.querySelector<HTMLElement>('.plate')!.style
  const front=stage.querySelector<HTMLElement>('.front')!.style
  const top=stage.querySelector<HTMLElement>('.top')!.style
  const sweep=stage.querySelector<HTMLElement>('.sweep')!.style
  const circle=stage.querySelector<SVGCircleElement>('.ring circle')!
  const seal=stage.querySelector<HTMLElement>('.seal')!.style
  const dockTarget=document.querySelector<HTMLElement>('.brand-seal')!
  await decode(stage)
  return ({w,h,x,y,height,diameter})=>{
    const e=state.rise
    // push-in: background zooms and softens (focus pulls to the print)
    plate.transform=`scale(${1+(cfg.parallax-1)*state.push})`
    plate.filter=`blur(${cfg.focusBlur*state.push}px) brightness(${1-.55*e})`
    plate.opacity=String(1-state.cool)
    // cup at rest; rim ellipse measured in the cutout
    const S=height/cfg.cutoutHeight
    const L=x-S/2, T=y-S/2
    const rcx=L+cfg.rimX*S, rcy=T+cfg.rimY*S, rrx=cfg.rimRx*S, rry=cfg.rimRy*S
    // rise: the rim ellipse opens into the top-down circle at stage centre
    const R=diameter/2
    const cx=mixN(rcx,w/2,e), cy=mixN(rcy,h/2,e), rx=mixN(rrx,R,e), ry=mixN(rry,R,e)
    const k=rx/rrx
    front.width=S+'px'
    front.transform=`translate(${cx-cfg.rimX*S*k}px,${cy-cfg.rimY*S*k}px) scale(${k})`
    front.opacity=String(1-ramp(e,.2,.7))
    sweep.backgroundPosition=`${100-100*state.sweep}% 50%`
    sweep.opacity=String(Math.sin(Math.PI*state.sweep))
    // top-down crust mapped into the ellipse; the counter around it is revealed late in the rise
    const side=2*rx/cfg.topDiameter, ky=ry/rx
    top.width=side+'px'
    top.transform=`translate(${cx-cfg.topX*side}px,${cy-cfg.topY*side*ky}px) scale(1,${ky})`
    // soft vignette: never shows the photo's square edges
    // starts strictly inside the front cup's rim (fades inward), so no counter shows until the front cup is gone
    const g=ramp(e,.55,1)
    const reveal=mixN(cfg.topDiameter/2*side*.9,side*.52,g), feather=mixN(side*.05,side*.12,g)
    top.maskImage=`radial-gradient(circle at ${cfg.topX*100}% ${cfg.topY*100}%, #000 ${reveal-feather}px, transparent ${reveal}px)`
    top.opacity=String(ramp(e,0,.12)*(1-state.seal))
    const c=state.crust
    top.filter=`brightness(${1+.12*c}) saturate(${1-.15*c})`
    // ring draws around the crust; its band equals the seal's printed ring
    const sealSide=2*R/cfg.sealInner, band=sealSide/2-R, r=R+band/2, C=2*Math.PI*r
    circle.setAttribute('cx',String(w/2)); circle.setAttribute('cy',String(h/2)); circle.setAttribute('r',String(r))
    circle.style.strokeWidth=band+'px'
    circle.style.strokeDasharray=String(C)
    circle.style.strokeDashoffset=String(C*(1-state.ring))
    circle.style.transform=`rotate(-90deg)`; circle.style.transformOrigin=`${w/2}px ${h/2}px`
    circle.style.opacity=String(state.ring>0&&state.dock===0?1:0)
    // seal settles on the ring, then docks into the nav logo
    const t=dockTarget.getBoundingClientRect()
    const d=state.dock
    const size=mixN(sealSide,t.width,d)
    seal.width=size+'px'
    seal.transform=`translate(${mixN(w/2-sealSide/2,t.left,d)}px,${mixN(h/2-sealSide/2,t.top,d)}px)`
  }
}
async function start(){
  const body=document.body
  const fallback=()=>body.classList.add('static')
  if(reduced.matches)return fallback()
  const studio=body.dataset.route==='3d'
  if(studio && !document.createElement('canvas').getContext('webgl2'))return fallback()
  try{
    const [draw]=await Promise.all([
      studio ? import('./studio').then(m=>m.mount(art)) : photograph(),
      document.fonts.ready, decode(document.querySelector('.stage')!)
    ])
    const stop=animate(draw)
    body.classList.add('ready')
    window.addEventListener('pagehide',e=>{if(!e.persisted)stop()})
  }catch(error){console.warn('Using the studio poster',error);fallback()}
}
void start()
