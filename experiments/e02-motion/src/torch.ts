import {gsap,ScrollTrigger,el,mount,series,v,unit,mix} from './shared';

const cfg={
  threshold:.35, duration:.9, stagger:.12, cool:.5, fade:.18,
  ignition:.36, travel:.32, // join power3.in to expo.out
  phone:600, scale:.5, grain:32, glow:13, // mask resolution and CSS pixels
  baseline:.4, crust:.16, paper:'#faf6f0',amber:'#d98a2e',roast:'#171411'
};

function torch(t:number){
  const {ignition,travel}=cfg;
  return t<ignition?travel*(t/ignition)**4:
    mix(travel,1,gsap.parseEase('expo.out')((t-ignition)/(1-ignition)));
}

// An inverse mask over the real DOM. Cache signed travel distances once.
// Only the thin heated front is coloured, leaving the revealed pixels sharp.
function veil(node:HTMLElement,heading:boolean,scale:number){
  const canvas=document.createElement('canvas');
  node.append(canvas);
  const context=canvas.getContext('2d')!;
  const w=canvas.width=Math.ceil(node.clientWidth*scale);
  const h=canvas.height=Math.ceil(node.clientHeight*scale);
  const frame=context.createImageData(w,h), pixels=new Uint32Array(frame.data.buffer);
  const distance=new Int32Array(w*h);
  // Keep the glow on the drink silhouette instead of tracing the image box.
  const image=node.querySelector('img');
  if(image){
    const side=Math.min(w,h);
    context.drawImage(image,(w-side)/2,(h-side)/2,side,side);
  }
  const silhouette=image?context.getImageData(0,0,w,h).data:null;
  const ox=heading?0:w/2,oy=h*(heading?cfg.baseline:cfg.crust);
  let seed=17,max=0;
  for(let i=0;i<distance.length;i++){
    const x=i%w,y=Math.floor(i/w);
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const noise=cfg.grain*((seed/4294967296-.5)*.55+.23*Math.sin(y*.52+x*.17)+.1*Math.sin(x*.71-y*.92));
    distance[i]=Math.round((v==='a'?x:Math.hypot(x-ox,y-oy))/scale+noise);
    max=Math.max(max,distance[i]);
  }
  // Packed RGBA lookup from transparent through amber and hot sugar to paper.
  const rim=Array.from({length:cfg.glow},(_,i)=>{
    const heat=(i/cfg.glow)**2;
    return (Math.round(255*Math.sqrt(i/cfg.glow))<<24) |
      (Math.round(mix(46,138,heat))<<16) | (Math.round(mix(138,208,heat))<<8) | Math.round(mix(217,255,heat));
  });
  const tint=gsap.utils.interpolate(cfg.amber,cfg.roast);
  return (t:number)=>{
    canvas.hidden=t>=1;
    if(heading) node.style.color=tint(unit((t-.29)*cfg.duration/cfg.cool));
    if(t>=1)return;
    const edge=Math.round(mix(-cfg.grain,max+cfg.glow+1,torch(t)));
    for(let i=0;i<pixels.length;i++){
      const d=distance[i]-edge;
      pixels[i]=d>=0?0xfff0f6fa:d<=-cfg.glow || (silhouette && silhouette[4*i+3]<20)?0:rim[d+cfg.glow];
    }
    context.putImageData(frame,0,0);
  };
}

mount(`<div class="intro"><h1>Egg Brûlée</h1><p>Scroll to reveal the series</p></div>${series}`,reduce=>{
  if(reduce){
    gsap.from('.series',{opacity:0,duration:cfg.fade});
    return;
  }
  const nodes=Array.from(document.querySelectorAll<HTMLElement>('.series h2,.trio > div'));
  const scale=innerWidth<=cfg.phone && !new URLSearchParams(location.search).has('halfMask')?1:cfg.scale;
  const tl=gsap.timeline({paused:true});
  nodes.forEach((node,i)=>{
    const draw=veil(node,i===0,scale),state={t:0};
    draw(0);
    tl.to(state,{t:1,duration:cfg.duration,ease:'none',onUpdate:()=>draw(state.t)},i*cfg.stagger);
  });
  // Harness seeks a paused copy of the same reveal after the real trigger fires.
  const capture=new URLSearchParams(location.search).has('capture');
  if(capture) document.addEventListener('checkpoint',e=>tl.pause().time((e as CustomEvent<number>).detail,false));
  ScrollTrigger.create({trigger:'.series',start:`top+=${cfg.threshold*100}% bottom`,once:true,
    onEnter:()=>{
      document.body.classList.add('triggered');
      if(!capture) tl.play();
    }});
  if(scrollY>0 && el('.series').getBoundingClientRect().top<=innerHeight*(1-cfg.threshold)) tl.progress(1);
});


