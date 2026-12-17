import { createRoot } from 'react-dom/client'
import { useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { Mesh, PerspectiveCamera, Texture, Vector3, type Group } from 'three'
import { gsap } from 'gsap'
import { frame, framing as cfg, state, type Draw } from './timeline'

const rim=.0475, height=.115
const mix=gsap.utils.interpolate
const cap=matchMedia('(pointer:coarse)').matches?1.25:1.75
const initial=Math.min(cap,Math.max(1,devicePixelRatio))

function Scene({model,ready}:{model:Group,ready:(draw:Draw)=>void}){
  const {camera,advance,gl,setDpr,viewport,size}=useThree()
  const redraw=useRef<Draw | null>(null)
  const cam=camera as PerspectiveCamera
  useFrame(({scene})=>{
    // Render explicitly so the counters describe this frame, including transmission.
    gl.info.autoReset=false
    gl.info.reset()
    gl.render(scene,cam)
    const {triangles,calls}=gl.info.render
    gl.domElement.dataset.stats=JSON.stringify({triangles,calls})
  },1)
  useEffect(()=>{
    let dirty=true,visible=false
    const surface=gl.domElement
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;dirty=true})
    observer.observe(surface)
    const edge=new Vector3(), center=new Vector3()
    const draw:Draw=({w,h,x,y,height:pixels,diameter})=>{
      // Orbit about the print, then lift the target to the rim. At 90°
      // the camera looks down -Y with -Z up, avoiding a lookAt singularity.
      const {rise,push}=state
      const angle=mix(mix(cfg.elevation,cfg.closeElevation,push),90,rise)*Math.PI/180
      const focal=h/(2*Math.tan(cfg.fov*Math.PI/360))
      const distance=mix(height*focal/pixels,2*rim*focal/diameter,rise)
      const target=mix(height/2,height,rise)
      cam.position.set(0,target+Math.sin(angle)*distance,Math.cos(angle)*distance)
      cam.rotation.set(-angle,0,0)
      cam.setViewOffset(w,h,w/2-x,h/2-y,w,h)
      cam.updateMatrixWorld()
      center.set(0,height,0).project(cam)
      edge.set(rim,height,0).project(cam)
      surface.style.filter='blur('+((1-push)*cfg.focusSoftness)+'px)'
      dirty=true
      return Math.abs(edge.x-center.x)*w
    }
    redraw.current=draw
    draw(frame())
    let started=false
    const tick=(time:number)=>{
      if(!dirty || !visible || document.hidden)return
      dirty=false
      advance(time,false)
      if(!started){started=true;ready(draw)}
    }
    gsap.ticker.add(tick)
    return ()=>{observer.disconnect();gsap.ticker.remove(tick)}
  },[advance,cam,gl,ready])
  useEffect(()=>{redraw.current?.(frame())},[size,viewport.dpr])
  return <>
    <PerformanceMonitor onIncline={()=>setDpr(Math.min(cap,viewport.dpr+.25))}
      onDecline={()=>setDpr(Math.max(1,viewport.dpr-.25))}/>
    <hemisphereLight args={['#fff2db','#9a7356',1.65]}/>
    <directionalLight position={[-.35,.42,.25]} color="#ffe1bc" intensity={3.1}/>
    <directionalLight position={[.25,.25,-.4]} color="#ffd39b" intensity={2}/>
    <primitive object={model}/>
    <mesh rotation-x={-Math.PI/2} position-y={-.0002}>
      <planeGeometry args={[8,8]}/><meshStandardMaterial color="#211a15" roughness={.85}/>
    </mesh>
    <mesh rotation-x={-Math.PI/2} position={[.013,0,-.004]}>
      <planeGeometry args={[.19,.125]}/>
      <shaderMaterial transparent depthWrite={false}
        vertexShader="varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}"
        fragmentShader="varying vec2 v; void main(){gl_FragColor=vec4(0.,0.,0.,.94*(1.-smoothstep(.13,.5,length(v-.5))));}"/>
    </mesh>
  </>
}

export async function mount(container:HTMLElement):Promise<Draw>{
  const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/matcha.glb')
  const root=createRoot(container)
  window.addEventListener('pagehide',e=>{
    if(e.persisted)return
    root.unmount()
    scene.traverse(obj=>{
      if(!(obj instanceof Mesh))return
      obj.geometry.dispose()
      for(const material of [obj.material].flat()){
        for(const value of Object.values(material))if(value instanceof Texture)value.dispose()
        material.dispose()
      }
    })
  })
  return new Promise(resolve=>{
    root.render(<Canvas frameloop="never" dpr={initial} camera={{fov:cfg.fov,near:.005,far:10}}>
      <Scene model={scene} ready={resolve}/>
    </Canvas>)
  })
}


