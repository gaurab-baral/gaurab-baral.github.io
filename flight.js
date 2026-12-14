import * as T from './walk/three.js'
import {eagle} from './eagle.js'
import {valley,height,rand,river} from './valley.js'
const $=id=>document.getElementById(id)
const {sin,cos,min,max,abs,hypot,atan2,PI}=Math
const clamp=T.MathUtils.clamp, damp=T.MathUtils.damp
const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.095,5500)
let renderer
try{renderer=new T.WebGLRenderer({antialias:true})}
catch(error){$('launch').textContent='Enable WebGL in your browser to fly.';throw error}
document.body.prepend(renderer.domElement)
function resize(){
 renderer.setPixelRatio(min(1.6,devicePixelRatio,1740/max(innerWidth,innerHeight)))
 renderer.setSize(innerWidth,innerHeight)
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
}
onresize=resize;resize()
const lightScene=valley(scene)
const {body,pose}=eagle()
scene.add(body)
const fish=[]
const ring=new T.RingGeometry(1.97,2.06,48)
const ripple=new T.MeshBasicMaterial({color:0xd3ffff,transparent:true,opacity:.68})
const fishBody=new T.SphereGeometry(1,10,8)
const scales=new T.MeshStandardMaterial({color:0xffa039})
for(let i=0;i<136;i++){
 let z=i===0?545:rand()*2870-1435
 let x=i===0?0:river(z)+(rand()-.5)*147
 if(i>104){
  const east=i%2===0
  x=(east?820:-790)+(rand()-.5)*330
  z=(east?-620:550)+(rand()-.5)*320
 }
 if((i>0&&abs(x)<15&&z>510&&z<680)||height(x,z)>-5||fish.some(f=>hypot(f.x-x,f.z-z)<18))continue
 const group=new T.Group()
 const hoop=new T.Mesh(ring,ripple);hoop.rotation.x=-PI/2
 group.add(hoop)
 const trout=new T.Mesh(fishBody,scales)
 trout.scale.set(.29,.25,1.06)
 const tail=new T.Mesh(new T.ConeGeometry(.39,.57,4),scales)
 tail.rotation.x=-PI/2;tail.position.z=1.07
 group.add(trout,tail);scene.add(group)
 fish.push({x,z,group,hoop,wait:0})
}
const splash=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(Array.from({length:180},()=>rand()-.5),3)),new T.PointsMaterial({color:0xffffff,size:.11}))
splash.visible=false;scene.add(splash)
let points=0,peak=0
let flying=false,started=false,x=0,y=76,z=680,yaw=0,bank=0,pitch=0,speed=18,time=0,flap=0,dive=0,score=0,notice='',until=0,caught=-10
const held=new Set()
function message(text,duration){notice=text;until=time+duration}
function pause(){
 flying=false;held.clear()
 $('menu').hidden=false;$('game').hidden=true
 $('start').innerHTML='Resume flight<span>→</span>'
}
function play(){
 if(flying)return
 flying=started=true
 $('menu').hidden=true;$('game').hidden=false
 message('Dive toward the gold ring · '+(matchMedia('(pointer:coarse)').matches?'hold Dive':'hold W'),4.5)
}
$('pause').onclick=pause
$('start').onclick=play
onblur=()=>{if(flying)pause()}
onkeydown=e=>{
 if(e.code==='Escape'||e.code==='KeyP'){
  if(!e.repeat)flying?pause():play()
  return
 }
 if(!['KeyA','KeyD','KeyW','KeyS','Space','ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Enter'].includes(e.code))return
 e.preventDefault()
 if(!flying&&!e.repeat)play()
 if(flying)held.add(e.code)
}
onkeyup=e=>held.delete(e.code)
for(const b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);held.add(b.dataset.key)}
 b.onlostpointercapture=()=>held.delete(b.dataset.key)
}
const key=(a,b)=>Number(held.has(a)||held.has(b))
function advance(dt){
 time+=dt
 const turn=key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')
 const down=key('KeyW','ArrowUp'),up=key('KeyS','ArrowDown'),stroke=key('Space')
 bank=damp(bank,turn,5,dt)
 yaw+=bank*dt*(1.36-speed*.012)
 const radius=hypot(x,z)
 if(radius>1660){
  const target=atan2(-x,z),delta=target-yaw
  yaw+=atan2(sin(delta),cos(delta))*dt*3.6
  message('Returning to the valley',1.3)
 }
 const lift=stroke||up
 peak=max(peak,y)
 if(time-caught>3&&y>10&&!down)peak=y
 flap=damp(flap,stroke||speed<12?1:0,6,dt)
 dive=damp(dive,down&&!lift?1:0,4,dt)
 pitch=damp(pitch,lift?(stroke ? .54:.43):down?-.77:-.034,3.5,dt)
 speed=clamp(speed+dt*(-16*sin(pitch)+(stroke?9:0)-.26*(speed-16)-abs(bank)*1.8),10,49)
 x+=sin(yaw)*speed*cos(pitch)*dt;z-=cos(yaw)*speed*cos(pitch)*dt
 const terrain=height(x,z)
 // Ease over rising ground before the wings reach the forest.
 let floor=.85
 for(let ahead=0;ahead<=36;ahead+=6){
  const h=ahead?height(x+sin(yaw)*ahead,z-cos(yaw)*ahead):terrain
  floor=max(floor,h+clamp(h*2+10,4,24)-ahead*.58)
 }
 y=clamp(y+speed*sin(pitch)*dt,floor,620)
 if(y<=floor+.01)pitch=max(0,pitch)
 if(y>=620)pitch=min(0,pitch)
}
function hunt(t){
 let nearest=null,best=Infinity
 for(const prey of fish){
  const {group,hoop}=prey
  group.visible=prey.wait<=time
  if(!group.visible)continue
  group.position.set(prey.x+sin(t*.82+prey.z)*1.7,.13,prey.z+cos(t*.62)*1.2)
  group.rotation.y=t*.65+prey.z
  hoop.scale.setScalar(1+.22*sin(t*3+prey.z))
  const dx=group.position.x-x,dz=group.position.z-z,dist=hypot(dx,dz)
  const angle=atan2(dx,-dz)-yaw
  const tutorial=score===0&&prey===fish[0]&&cos(angle)>.75
  const rank=dist*(1+3*(1-cos(angle)))*(tutorial ? .18 : 1)
  if(rank<best){nearest=prey;best=rank}
  if(flying&&dist<5&&y<3.4&&speed>17&&(dive>.12||pitch<-.08)){
   prey.wait=time+45;group.visible=false
   splash.position.copy(group.position);caught=time
   const plunge=peak>32&&speed>29
   const bonus=plunge?250:100
   peak=0;score++;points+=bonus
   $('score').textContent=score+' fish · '+points
   message((plunge?'High dive!':'Fish caught!')+'  +'+bonus,2.3)
   speed=max(speed,24);pitch=.4
  }
 }
 if(!flying)return
 const age=time-caught
 splash.visible=age<.65
 if(splash.visible){
  splash.scale.setScalar(age*9);splash.position.y=6*age-9*age*age
 }
 const marker=$('target')
 marker.hidden=!nearest||!nearest.group.visible
 if(!marker.hidden){
  const world=nearest.group.position,point=world.clone().project(cam)
  const angle=atan2(world.x-x,z-world.z)-yaw
  const behind=cos(angle)<0
  const px=behind?Math.sign(sin(angle)):point.x
  marker.style.left=50+clamp(px,-.89,.89)*50+'%'
  marker.style.top=50-clamp(behind?0:point.y,-.44,.64)*50+'%'
  marker.textContent=(px<-.9?'‹ ':'')+Math.round(world.distanceTo(body.position))+' m'+(px>.9?' ›':'')
 }
 $('stats').textContent=Math.round(y)+' m　·　'+Math.round(speed*3.6)+' km/h'
 $('hint').textContent=time<until?notice:y<4?'Skim through a ring while diving':''
}
function render(t){
 const intro=!started
 body.position.set(x,y,z)
 body.rotation.set(intro ? .07:pitch,-yaw,intro?-.085:-bank*.87,'YXZ')
 pose(t,flap,dive)
 const distance=(intro?5.7:6.1)*max(1,1.35/cam.aspect)
 const angle=intro ? .225:.15+max(0,-pitch)*.66*clamp((y-max(1,height(x,z)+24))/24,0,1)-min(.13,max(0,pitch)*.42)
 const rise=angle+(intro ? .088:.085)
 cam.position.set(x-sin(yaw)*distance*cos(rise),y+distance*sin(rise),z+cos(yaw)*distance*cos(rise))
 cam.position.y=max(cam.position.y,height(cam.position.x,cam.position.z)+1)
 cam.rotation.set(-angle,-yaw,-bank*.13,'YXZ')
 cam.updateMatrixWorld()
 lightScene(cam,t);hunt(t)
 renderer.render(scene,cam)
}
let previous=performance.now()
function frame(now){
 const dt=min(.12,(now-previous)/1000);previous=now
 if(flying){
  const steps=Math.ceil(dt*60)
  for(let i=0;i<steps;i++)advance(dt/steps)
 }
 if(flying||!started)render(started?time:now*.001)
 requestAnimationFrame(frame)
}
frame(previous)
