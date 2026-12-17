import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
gsap.registerPlugin(ScrollTrigger)

/*
  ONE editable config for the whole move. All "progress" values are fractions of the pinned scroll (0–1).
  length  : pinned distance in svh (includes the sticky viewport itself)
  x, y    : where the cup's centre sits at rest (fraction of the stage)
  height  : cup height at rest (fraction of stage height); close = cup height at the end of the push-in
  Beats   : push-in 0→push · rise to top-down push→overhead · hold → sealStart
            ring draws sealStart→sealAt · background cools sealAt→settle · seal docks into the nav settle→1
*/
export const framing = {
  desktop: { length:260, x:.715, y:.53, height:.68, close:.86 },
  mobile:  { length:190, x:.50, y:.6, height:.46, close:.58 },
  mobileQuery:'(max-aspect-ratio:4/5)',
  scrub:.6, push:.3, overhead:.55, sealStart:.62, sealAt:.74, settle:.8,
  rim:.62,              // final crust/seal-inner diameter, fraction of the shorter stage side
  focusBlur:6, parallax:1.1,
  // Measured in the square source images (see docs/tasks/002 notes), independent of viewport size.
  cutoutHeight:.93,                          // alpha height / image side of cup.webp
  rimY:.184, rimX:.498, rimRx:.39, rimRy:.141, // rim ellipse in cup.webp
  topDiameter:.727, topX:.493, topY:.48,      // crust circle in top.webp
  sealInner:.934,                            // parchment diameter / seal side (ring is the rest)
  // kept for the 3D route
  fov:32, elevation:12, closeElevation:5, focusSoftness:1.3, finalSeal:.52,
}
export const state = {push:0,rise:0,blend:0,ring:0,crust:0,seal:0,cool:0,dock:0,shrink:0,sweep:0}
export type Frame = ReturnType<typeof frame>
const mix = gsap.utils.interpolate
export function frame(){
  const {clientWidth:w,clientHeight:h}=document.querySelector<HTMLElement>('.stage')!
  const f=matchMedia(framing.mobileQuery).matches ? framing.mobile : framing.desktop
  const short=Math.min(w,h)
  const height=mix(Math.min(f.height*h,w*.9),Math.min(f.close*h,w*1.05),state.push)
  return {w,h,x:f.x*w,y:f.y*h,height,diameter:short*framing.rim}
}
export type Draw = (view:Frame)=>number | void
export function animate(draw:Draw){
  const track=document.querySelector<HTMLElement>('.track')!
  const seal=document.querySelector<HTMLElement>('.seal')!
  const art=document.querySelector<HTMLElement>('.art')!
  const body=document.body
  const cfg=framing
  function size(){
    track.style.setProperty('--length',(matchMedia(cfg.mobileQuery).matches?cfg.mobile:cfg.desktop).length+'svh')
  }
  size()
  function paint(){
    const view=frame()
    const legacy=draw(view)
    if(typeof legacy==='number'){ // 3D route: centred seal, no dock
      Object.assign(seal.style,{width:legacy+'px',transform:`translate(${view.w/2-legacy/2}px,${view.h/2-legacy/2}px)`})
      art.style.opacity=String(1-state.cool)
    }
    seal.style.opacity=String(state.seal*(state.dock<1?1:0))
    body.classList.toggle('light',state.cool>.5)
    body.classList.toggle('docked',state.dock>=1)
  }
  const ctx=gsap.context(()=>{
    const tl=gsap.timeline({onUpdate:paint,defaults:{ease:'power2.inOut'},
      scrollTrigger:{trigger:track,start:'top top',end:'bottom bottom',scrub:cfg.scrub,
        onRefreshInit:size,onRefresh:self=>{self.animation?.progress(self.progress);paint()}}})
    const ring=cfg.sealStart+(cfg.sealAt-cfg.sealStart)*.6
    tl.to(state,{push:1,duration:cfg.push},0)
      .to('.stage h1',{opacity:0,duration:.1,ease:'power1.in'},.03)
      .to('.caption',{opacity:1,duration:.07},.14)
      .to('.caption',{opacity:0,duration:.05},.27)
      .to(state,{sweep:1,duration:.2,ease:'none'},.08)
      .to(state,{rise:1,duration:cfg.overhead-cfg.push},cfg.push)
      .to(state,{blend:1,duration:cfg.overhead-cfg.push},cfg.push)
      .to(state,{crust:1,duration:ring-cfg.sealStart},cfg.sealStart)
      .to(state,{ring:1,duration:ring-cfg.sealStart,ease:'power1.inOut'},cfg.sealStart)
      .to(state,{seal:1,duration:cfg.sealAt-ring,ease:'none'},ring)
      .to(state,{cool:1,duration:cfg.settle-cfg.sealAt},cfg.sealAt)
      .to('.stage',{backgroundColor:'#faf6f0',duration:cfg.settle-cfg.sealAt},cfg.sealAt)
      .to(state,{dock:1,duration:.1,ease:'power3.inOut'},cfg.settle)
    ScrollTrigger.refresh()
    tl.progress(tl.scrollTrigger!.progress)
    paint()
  })
  return ()=>ctx.revert()
}
