import {mount,pin,el,v,mix,unit,camera} from './shared';
const cfg={
  desktop:{length:148,x:.715,y:.53,height:.68,close:.86},
  mobile:{length:127,x:.50,y:.6,height:.46,close:.58},
  query:'(max-aspect-ratio:4/5)',scrub:.6,cutout:.93,blur:6,zoom:1.1,
  depth:.6,fade:.76, // late fade after occlusion
  sweepStart:.08/.3,sweepEnd:.28/.3,band:.16,shade:.54
};
mount(`<div class="track" style="height:${(matchMedia(cfg.query).matches?cfg.mobile:cfg.desktop).length}svh"><div class="stage"><img class="plate" src="/plate.webp" alt="">
<h1>Meet me at<br>Seventeen.</h1><div class="front"><img src="/cup.webp" alt="Matcha Egg Brûlée"><div class="sweep"></div></div>
</div></div>`,reduce=>{
  const stage=el('.stage'),plate=el('.plate').style,front=el('.front').style;
  const title=el('h1').style,light=el('.sweep').style;
  const portrait=matchMedia(cfg.query);
  let w:number,h:number,start:number,end:number,x:number,y:number,left:number,top:number;
  return pin((portrait.matches?cfg.mobile:cfg.desktop).length,cfg.scrub,reduce,()=>{
    const f=portrait.matches?cfg.mobile:cfg.desktop;
    w=stage.clientWidth; h=stage.clientHeight; x=f.x*w;y=f.y*h;
    start=Math.min(f.height*h,w*.9)/cfg.cutout;end=Math.min(f.close*h,w*1.05)/cfg.cutout;
    front.width=start+'px';
    left=el('h1').offsetLeft;top=el('h1').offsetTop-(portrait.matches?0:el('h1').offsetHeight/2);
    if(!reduce) el('.track').style.height=f.length+'svh';
  },p=>{
    const push=camera(p),size=mix(start,end,push),L=x-size/2,T=y-size/2;
    plate.transform=`scale(${mix(1,cfg.zoom,push)})`;
    plate.filter=`blur(${cfg.blur*push}px) brightness(${cfg.shade})`;
    front.transform=`translate(${L}px,${T}px) scale(${size/start})`;
    const a=!reduce && v==='a'?push*cfg.depth:0;
    title.transform=`translate(${portrait.matches?0:(x-left)*a}px,${portrait.matches?(y-top)*a+'px':'-50%'}) scale(${1+a*(end/start-1)})`;
    title.opacity=String(reduce?1:1-camera(unit((p-cfg.fade)/(1-cfg.fade))));
    const s=unit((p-cfg.sweepStart)/(cfg.sweepEnd-cfg.sweepStart));
    const width=w*cfg.band,beam=mix(-width,w+width,s);
    // Same world-space beam projected into the cup and text boxes.
    const beamStyle=(scale:number,dx:number,dy:number)=>({
      backgroundImage:'url(/beam.png)',backgroundRepeat:'no-repeat',
      backgroundPosition:`${(beam-width-dx)/scale}px ${-dy/scale}px`,
      backgroundSize:`${2*width/scale}px ${h/scale}px`
    });
    Object.assign(light,beamStyle(size/start,L,T));
    light.opacity=String(Math.sin(Math.PI*s));
    if(v==='b') Object.assign(title,beamStyle(1,left,top),{
      backgroundColor:'#f3ebdf',backgroundClip:'text',color:'transparent'
    });
  });
});

