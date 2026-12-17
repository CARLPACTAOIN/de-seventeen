import './style.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);
export { gsap, ScrollTrigger };
export const el = (s:string) => document.querySelector<HTMLElement>(s)!;
const page = document.body.className;
const choices = page === 'hinge' ? ['a','b','c'] : ['a','b'];
const requested = new URLSearchParams(location.search).get('v') || '';
export const v = choices.includes(requested) ? requested : 'a';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
reduced.onchange = () => location.reload();
export const series = `<section class="series"><h2><span>The Egg Brûlée<br>Series</span></h2>
<div class="trio">${['eggspresso','matcha','cocoa'].map(name =>
  `<div><img src="/trio-${name}.webp" alt="${name}"></div>`).join('')}</div></section>`;
export const mix = (a:number,b:number,t:number) => a+(b-a)*t;
export const unit = (x:number) => Math.max(0,Math.min(1,x));
// Invert cubic-bezier(.65,0,.35,1) on the time axis.
export function camera(x:number) {
  let t = x;
  for(let i=0;i<5;i++) t -= (t*(1.95+t*(-2.85+1.9*t))-x)/(1.95+t*(-5.7+5.7*t));
  return t*t*(3-2*t);
}

export async function mount(html:string, init:(reduce:boolean)=>void) {
  document.body.classList.toggle('reduced',reduced.matches);
  el('main').innerHTML = html;
  document.body.insertAdjacentHTML('beforeend',`<nav><a href="/">Studies</a>${choices.map(k =>
    `<a href="?v=${k}" ${v===k?'aria-current="page"':''}>${k.toUpperCase()}</a>`).join('')}</nav>`);
  const texture=new Image();
  if(page!=='torch') texture.src=page==='type'?'/beam.png':'/grain.png';
  await Promise.all([texture.src ? texture.decode() : null, document.fonts.load('400 56px "Bodoni Moda Variable"'),
    document.fonts.load('400 14px "Jost Variable"'), ...Array.from(document.images,i=>i.decode())]);
  await document.fonts.ready;
  const ctx = gsap.context(()=>init(reduced.matches));
  ScrollTrigger.refresh();
  document.body.classList.add('ready');
  addEventListener('pagehide',()=>ctx.revert(),{once:true});
  addEventListener('pageshow',e=>{if(e.persisted) location.reload()});
}

export function pin(length:number,scrub:number,reduce:boolean,measure:()=>void,paint:(p:number)=>void) {
  el('.track').style.height = reduce ? 'auto' : length+'svh';
  measure();
  if(reduce) {
    paint(1);
    const resize=()=>{measure();paint(1)};
    addEventListener('resize',resize);
    return ()=>removeEventListener('resize',resize);
  }
  const state={p:0};
  const tween=gsap.to(state,{p:1,ease:'none',onUpdate:()=>paint(state.p),
    scrollTrigger:{trigger:'.track',start:'top top',end:'bottom bottom',scrub,
      onRefreshInit:measure,onRefresh:self=>{self.animation?.progress(self.progress);paint(self.progress)}}});
  paint(tween.scrollTrigger!.progress);
}


