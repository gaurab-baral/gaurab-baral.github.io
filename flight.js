import * as T from './walk/three.js'
import {perchedEagle,home,makeNest,makeFlock} from './family.js'
import {eagle} from './eagle.js'
import {updateScenery,meadow,wilds,clearing,landmarks} from './wilds.js'
import {valley,height,rand,river,pines} from './valley.js'
const $=id=>document.getElementById(id)
const {sin,cos,min,max,abs,hypot,atan2,PI}=Math
const clamp=T.MathUtils.clamp, damp=T.MathUtils.damp
const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.095,5500)
let renderer
try{renderer=new T.WebGLRenderer({antialias:true})}
catch(error){$('launch').textContent='Enable WebGL in your browser to fly.';throw error}
document.body.prepend(renderer.domElement)
let resolution=1
function resize(){
 renderer.setPixelRatio(resolution*min(1.6,devicePixelRatio,1740/max(innerWidth,innerHeight)))
 renderer.setSize(innerWidth,innerHeight)
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
}
onresize=resize;resize()
const updateValley=valley(scene)
function lightScene(camera,t){
 updateScenery(camera)
 updateValley(camera,t)
}
const branches=wilds(scene)
const groundPatch=meadow(scene)
const {body,pose}=eagle()
scene.add(body)
const fish=[]
const ring=new T.RingGeometry(1.97,2.06,48)
const ripple=new T.MeshBasicMaterial({color:0xd3ffff,transparent:true,opacity:.68})
// Taper the trout from gills to caudal peduncle and flex the tail in the shader.
const profile=[[0,.012],[.09,.128],[.24,.225],[.43,.244],[.66,.166],[.81,.062],[.88,.108],[1,.208]]
const troutGeometry=new T.PlaneGeometry(1,1,20,32)
const positions=troutGeometry.attributes.position,fishColors=[]
for(let i=0;i<positions.count;i++){
 const a=(positions.getX(i)+.5)*2*PI
 const v=.5-positions.getY(i)
 const section=profile.findIndex(([t])=>t>=v)
 const [a0,r0]=profile[max(0,section-1)],[a1,r1]=profile[section]
 const r=T.MathUtils.lerp(r0,r1,(v-a0)/max(.01,a1-a0))
 const tail=T.MathUtils.smoothstep(v,.8,.93)
 const color=new T.Color(0xecc881).lerp(new T.Color(0xbd5d30),1-abs(sin(a))).lerp(new T.Color(0x6f6744),max(0,sin(a)))
 if(v>.17&&v<.75&&sin(i*341.12)>.87)color.multiplyScalar(.36)
 fishColors.push(color.r,color.g,color.b)
 positions.setXYZ(i,cos(a)*r*(.74-tail*.61),sin(a)*r,-1+2.12*v-tail*.11*cos(a)**2)
}
troutGeometry.setAttribute('color',new T.Float32BufferAttribute(fishColors,3))
troutGeometry.computeVertexNormals()
const swim={value:0}
const scales=new T.MeshStandardMaterial({vertexColors:true,roughness:.31,metalness:.14,side:T.DoubleSide})
scales.onBeforeCompile=s=>{
 s.uniforms.swim=swim
 s.vertexShader='uniform float swim;\n'+s.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  transformed.x+=sin(swim*8.-position.z*3.+modelMatrix[3].x)*.21*smoothstep(-.55,1.,position.z);
 `)
}
for(let i=0;i<136;i++){
 let z=i===0?545:rand()*2870-1435
 let x=i===0?0:river(z)+(rand()-.5)*147
 if(i===1){x=110;z=682}
 if(i>104){
  const east=i%2===0
  x=(east?820:-790)+(rand()-.5)*330
  z=(east?-620:550)+(rand()-.5)*320
 }
 if((i>0&&abs(x)<15&&z>510&&z<680)||height(x,z)>-5||fish.some(f=>hypot(f.x-x,f.z-z)<18))continue
 const group=new T.Group()
 const hoop=new T.Mesh(ring,ripple);hoop.rotation.x=-PI/2
 group.add(hoop)
 const trout=new T.Mesh(troutGeometry,scales)
 group.add(trout);scene.add(group)
 fish.push({x,z,group,hoop,wait:0})
}
const dot=document.createElement('canvas')
dot.width=dot.height=32
const brush=dot.getContext('2d')
brush.fillStyle='white';brush.beginPath();brush.arc(16,16,14,0,2*PI);brush.fill()
const splash=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(Array.from({length:180},()=>rand()-.5),3)),new T.PointsMaterial({color:0xffffff,size:.048,map:new T.CanvasTexture(dot),alphaTest:.55}))
splash.visible=false;scene.add(splash)
let points=0,peak=0
let flying=false,started=false,x=0,y=76,z=680,yaw=0,bank=0,pitch=0,speed=18,time=0,flap=0,dive=0,score=0,notice='',until=0,caught=-10
const held=new Set()
const animateNest=makeNest(scene),flock=makeFlock(scene)
const meal=fish[0].group.clone()
meal.remove(meal.children[0])
meal.scale.setScalar(.27)
meal.rotation.y=PI/2
meal.visible=false
scene.add(meal)
const carried=meal.clone()
carried.scale.setScalar(.37)
carried.position.set(0,-.15,.32)
carried.visible=false
body.add(carried)
let fed=0
try{
 const saved=Number(localStorage.getItem('skybound.meals'))
 if(Number.isInteger(saved))fed=clamp(saved,0,4)
}catch{/* Storage may be disabled. Continue this flight without saving. */}
let cargo=0,health=3,hitAt=-10,returning=false,perched=false,feeding=false
let nestTime=0,mealStart=0,resting=false
const youngCount=()=>Math.floor(fed/2)
function updateNest(){
 $('nestTitle').textContent=resting?'Safe at home':fed===4?'The flock is ready':'Home nest'
 $('nestStats').textContent=fed+' / 4 meals　·　'+youngCount()+' / 2 fledged　·　'+cargo+' fish carried'
 $('feed').hidden=fed===4||!cargo
 $('feed').disabled=feeding
 $('leave').disabled=feeding
 $('leave').textContent=fed===4?'Fly together →':'Fly out →'
 $('report').textContent=feeding?'Feeding an eaglet…':
  resting?'You’re safe again. Your health is restored.':
  fed===4?'Both young eagles will fish and defend you.':
  fed===2?'Your first eaglet can fly! Two meals left for its sibling.':
  cargo?'Give an eaglet a fish. Two meals help each one grow.':
  'Bring back '+(2-fed%2)+' more fish to raise the next eaglet.'
}
function land(injured=false){
 resting=injured
 if(injured)cargo=0
 perched=true;returning=false;health=3;nestTime=0
 held.clear();swipe=null
 flock.settle(time)
 splash.visible=false
 $('game').hidden=true;$('roost').hidden=false
 updateNest()
}
function feed(){
 if(!perched||feeding||!cargo||fed===4)return
 mealStart=nestTime;feeding=true;meal.visible=true
 updateNest()
}
function depart(){
 if(!perched||feeding)return
 perched=false;resting=false
 $('roost').hidden=true;$('game').hidden=false
 lastDeparture=time
 x=home.x;y=home.y+2;z=home.z
 const next=fish[0].wait<=time?fish[0]:fish.find(f=>f.wait<=time&&hypot(f.x-home.x,f.z-home.z)<260)
 yaw=next?atan2(next.x-x,z-next.z):.33
 speed=19;pitch=.09;bank=dive=flap=0;peak=y
 hitAt=caught=-10
 held.clear();swipe=null
 resetMotion()
 message(youngCount()?'Your young eagles are flying with you':'Hold dive toward a gold ring',3)
}
function roost(dt){
 nestTime+=dt
 if(feeding){
  const f=min(1,(nestTime-mealStart)/1.15)
  meal.position.copy(home).add(new T.Vector3(.22+((fed<2?-.55:.55)-.22)*f,1.13+.21*sin(f*PI)-.37*f,.5-.74*f))
  if(f===1){
   feeding=meal.visible=false;fed++;cargo--
   try{localStorage.setItem('skybound.meals',String(fed))}catch{}
   updateNest()
  }
 }
 cam.fov=60;cam.updateProjectionMatrix()
 const t=nestTime
 animateNest(t,fed,feeding?youngCount():-1,true)
 body.visible=false
 const distance=5.1*max(1,1.05/cam.aspect)
 cam.position.copy(home).add(new T.Vector3(-.52,.46,.72).normalize().multiplyScalar(distance))
 cam.lookAt(home.x,home.y+.42,home.z)
 lightScene(cam,time+t)
 renderer.render(scene,cam)
}
// Select a real branch or a walkable patch of the terrain in the flight direction.
const sleeper=perchedEagle(scene,0x4a2f21)
sleeper.bird.visible=false
let approach=null,rest=null,orbit=0,site=-1,visited=false
function selectLanding(branch){
 if(!flying||perched||rest)return
 if(approach){approach=null;message('Landing canceled',1);return}
 const forward=new T.Vector3(sin(yaw),0,-cos(yaw))
 let choice=null,best=Infinity
 function consider(candidate){
  const p=candidate.pos
  const dist=hypot(p.x-x,p.z-z)
  const facing=((p.x-x)*forward.x+(p.z-z)*forward.z)/max(1,dist)
  const rank=dist*(1.52-.52*facing)+max(0,14-dist)*1.8+abs(y-p.y)*.12
  if(rank<best){choice=candidate;best=rank}
 }
 if(branch){
  for(const tree of branches)consider(tree)
 }else{
  const candidates=[]
  for(let radius=0;radius<=460;radius+=radius<40?4:13){
   for(let j=0;j<32;j++){
    const a=yaw+j*PI/16,u=x+sin(a)*radius,v=z-cos(a)*radius
    const h=height(u,v)
    if(h<5||hypot(u,v)>1650||clearing(u,v))continue
    const slope=hypot(height(u+.6,v)-height(u-.6,v),height(u,v+.6)-height(u,v-.6))
    if(slope>.57)continue
    candidates.push({pos:new T.Vector3(u,h,v),angle:-yaw,name:'Valley floor'})
   }
   if(candidates.length>45)break
  }
  for(const c of candidates){
   const p=c.pos
   if(pines.some(q=>(q.x-p.x)**2+(q.z-p.z)**2<19))continue
   if(branches.some(q=>q.base.distanceToSquared(p)<23))continue
   consider(c)
  }
 }
 if(!choice||choice.pos.distanceTo(new T.Vector3(x,y,z))>550){
  message(branch?'No branches nearby · fly toward a leafy grove':'No clear ground nearby · fly toward a meadow',3)
  return
 }
 returning=false;held.clear();swipe=null
 const from=new T.Vector3(x,y,z),distance=from.distanceTo(choice.pos)
 const duration=clamp(distance/38,1.6,13)
 flock.settle(time)
 approach={choice,from,duration,elapsed:0}
 message('Landing on '+choice.name.toLowerCase()+' · steer to cancel',duration)
}
function descend(dt){
 const {from,choice,duration}=approach
 approach.elapsed+=dt
 const f=min(1,approach.elapsed/duration)
 const dest=choice.pos
 const next=from.clone().lerp(dest,f*(2-f))
 const dx=dest.x-x,dz=dest.z-z,delta=atan2(dx,-dz)-yaw
 yaw+=atan2(sin(delta),cos(delta))*min(1,dt*4)
 x=next.x;z=next.z
 const remaining=hypot(dest.x-x,dest.z-z)
 y=max(next.y+sin(PI*f)*min(29,duration*5),height(x,z)+min(21,.42*remaining),.85)
 pitch=damp(pitch,f>.84 ? .18:-.28,5,dt)
 speed=2*from.distanceTo(dest)*(1-f)/duration
 bank=damp(bank,0,5,dt);dive=0;flap=f>.7 ? .91:.16
 if(f<1)return
 rest=choice;approach=null
 flock.settle(time);held.clear();swipe=null
 if(!rest.base)groundPatch(dest)
 sleeper.bird.position.copy(dest)
 sleeper.bird.rotation.y=rest.base?PI/2-rest.angle:PI-yaw
 sleeper.bird.visible=true;body.visible=splash.visible=false
 orbit=sleeper.bird.rotation.y+.78
 $('game').hidden=true;$('rest').hidden=false
 $('spot').textContent=rest.name
}
function launch(){
 if(!rest)return
 flock.settle(time)
 $('rest').hidden=true;$('game').hidden=false
 yaw=rest.base?rest.angle+PI/2:yaw
 groundPatch(null)
 y=rest.pos.y+2
 rest=null;lastDeparture=time;pitch=.42;speed=15;flap=1;dive=bank=0
 sleeper.bird.visible=false;body.visible=true
 resetMotion()
 message('Back in flight',1.5)
}
function lookAround(dt){
 cam.fov=60;cam.updateProjectionMatrix()
 time+=dt
 sleeper.head.rotation.y=.39*sin(time*1.6)
 const pos=rest.pos
 const d=max(3.8,2.6/cam.aspect)
 cam.position.set(pos.x+sin(orbit)*d,pos.y+1.7,pos.z+cos(orbit)*d)
 cam.position.y=max(cam.position.y,height(cam.position.x,cam.position.z)+1.1)
 cam.lookAt(pos.x,pos.y+.52,pos.z)
 lightScene(cam,time);renderer.render(scene,cam)
}
function explore(){
 site=site===landmarks.length-1?-1:site+1;visited=false
 message(site<0?'Waypoint hidden':landmarks[site].name+' · Explore to change destination',2)
}
$('branch').onclick=()=>selectLanding(true)
$('ground').onclick=()=>selectLanding(false)
$('explore').onclick=explore
$('takeoff').onclick=launch

function toggleHome(){
 if(!flying||perched)return
 approach=null;returning=!returning;held.clear();swipe=null
 message(returning?'Flying home · steer to cancel':'Free flight',2)
}
$('home').onclick=toggleHome
$('feed').onclick=feed
$('leave').onclick=depart
function guide(dt){
 const dist=hypot(home.x-x,home.z-z)
 const delta=atan2(home.x-x,z-home.z)-yaw
 const angle=atan2(sin(delta),cos(delta))
 const turn=clamp(angle*2,-1.48,1.48)
 yaw+=turn*dt
 bank=damp(bank,turn*.56,5,dt)
 const rate=abs(angle)>.85?12:clamp(dist*.56,9,56)
 speed=damp(speed,rate,3,dt)
 const dx=sin(yaw),dz=-cos(yaw)
 if(dist>5){
  x+=dx*speed*dt;z+=dz*speed*dt
 }
 const nextHeight=home.y+min(52,dist*.32)
 let floor=2
 for(let i=0;i<=min(60,dist);i+=8){
  const h=height(x+dx*i,z+dz*i)
  if(h>0)floor=max(floor,h+24-i*.23)
 }
 const vy=clamp((nextHeight-y)*1.4,-38,24)
 y=max(floor,y+vy*dt)
 pitch=damp(pitch,clamp(atan2(vy,speed),-.65,.52),4,dt)
 flap=damp(flap,vy>0?1:.1,5,dt);dive=0
 if(dist<10&&abs(y-home.y)<9)land()
}
function damage(){
 health--;hitAt=time
 if(!health)land(true)
 else message('Hawk strike · Rest at the nest to heal',2.8)
}
function collect(prey,helper=false){
 prey.wait=time+22;prey.group.visible=false
 splash.position.copy(prey.group.position);caught=time
 const plunge=!helper&&peak>32&&speed>29
 const bonus=plunge?250:100
 score++;points+=bonus
 if(cargo+fed<4)cargo++
 const action=helper?'Your eaglet caught a fish':plunge?'High dive!':'Fish caught!'
 message(action+'  +'+bonus+(cargo?' · Fly to the nest to feed':''),3.2)
 if(!helper){peak=0;speed=max(speed,24);pitch=.19;flight.load=1}
}

function message(text,duration){notice=text;until=time+duration}
function pause(){
 flying=false;held.clear();swipe=null
 $('story').hidden=true
 $('menu').hidden=false;$('game').hidden=true
 $('start').innerHTML='Resume flight<span>→</span>'
}
function play(){
 if(flying)return
 const first=!started
 flying=started=true
 $('menu').hidden=true;$('game').hidden=false
 if(first)message('Hold W or drag down · skim through the gold ring',4.5)
}
$('pause').onclick=pause
$('start').onclick=play
onblur=()=>{if(flying&&!perched&&!rest)pause()}
onkeydown=e=>{
 if(e.target===$('story'))return
 if(rest){
  if(!e.repeat&&(e.code==='Space'||e.code==='Enter'))launch()
  return
 }
 if(!perched&&flying&&!e.repeat){
  if(e.code==='KeyE')return selectLanding(true)
  if(e.code==='KeyG')return selectLanding(false)
  if(e.code==='KeyM')return explore()
 }
 if(perched){
  if(!e.repeat&&e.code==='KeyF')feed()
  if(!e.repeat&&e.code==='Space')depart()
  if(e.code==='Space')e.preventDefault()
  return
 }
 if(e.code==='KeyN'){if(!e.repeat)toggleHome();return}
 if(e.code==='Escape'||e.code==='KeyP'){
  if(!e.repeat)flying?pause():play()
  return
 }
 if(!['KeyA','KeyD','KeyW','KeyS','Space','ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Enter'].includes(e.code))return
 e.preventDefault()
 if(!flying&&!e.repeat)play()
 if(flying&&e.code!=='Enter'&&!e.repeat){approach=null;returning=false;held.add(e.code)}
}
onkeyup=e=>held.delete(e.code)
for(const b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{approach=null;returning=false;b.setPointerCapture(e.pointerId);held.add(b.dataset.key)}
 b.onlostpointercapture=()=>held.delete(b.dataset.key)
}
// A spring recenters the bank. Keep the velocity when changing directions so
// a tap trims the heading and a long press builds into a full carving turn.
const flight={rollRate:0,phase:0,load:0,reach:0,heave:0,skim:0}
let swipe=null
const key=(a,b)=>Number(held.has(a)||held.has(b))
function resetMotion(){
 Object.assign(flight,{rollRate:0,load:0,reach:0,heave:0,skim:0})
 swipe=null
 cameraHeading=yaw
 cameraTilt=.15
}
renderer.domElement.onpointerdown=e=>{
 if(rest){
  renderer.domElement.setPointerCapture(e.pointerId)
 }else if(flying&&!perched&&!swipe){
  swipe={id:e.pointerId,startX:e.clientX,startY:e.clientY,x:0,y:0}
  renderer.domElement.setPointerCapture(e.pointerId)
 }
}
renderer.domElement.onpointermove=e=>{
 if(rest&&renderer.domElement.hasPointerCapture(e.pointerId))orbit-=e.movementX*.012
 if(swipe?.id!==e.pointerId)return
 const range=clamp(min(innerWidth,innerHeight)*.155,58,124)
 const axis=n=>Math.sign(n)*clamp((abs(n)-4)/range,0,1)
 swipe.x=axis(e.clientX-swipe.startX)
 swipe.y=axis(e.clientY-swipe.startY)
 if(swipe.x||swipe.y){approach=null;returning=false}
}
renderer.domElement.onlostpointercapture=e=>{if(swipe?.id===e.pointerId)swipe=null}

function steer(dt){
 const turn=clamp(key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')+(swipe?.x||0),-1,1)
 const up=max(key('KeyS','ArrowDown'),-(swipe?.y||0))
 const stroke=key('Space')
 const down=up||stroke?0:max(key('KeyW','ArrowUp'),swipe?.y||0)
 const response=turn?14:10
 flight.rollRate+=dt*((turn-bank)*response*response-1.65*response*flight.rollRate)
 bank=clamp(bank+flight.rollRate*dt,-1.04,1.04)
 // A short initial yaw response makes fine aiming possible even at high speed.
 const agility=1.82/(1+.016*max(0,speed-18))
 yaw+=dt*(.23*turn+.77*bank)*agility
 const radius=hypot(x,z)
 if(radius>1660){
  const target=atan2(-x,z),delta=target-yaw
  yaw+=atan2(sin(delta),cos(delta))*dt*3.6
  message('Returning to the valley',1.3)
 }

 // Unfold before reaching the ground. The look-ahead increases with airspeed.
 let floor=.83
 const terrain=height(x,z)
 for(let i=0;i<=8;i++){
  const ahead=i*max(4.5,speed*.15)
  const h=height(x+sin(yaw)*ahead,z-cos(yaw)*ahead)
  floor=max(floor,h+clamp(h*2+10,4,24)-ahead*.55)
 }
 const opening=clamp((time-lastDeparture)/2,0,1)
 if(opening<1)floor=max(.83,terrain+1.2,min(floor,terrain+1.2+opening*23))
 const clearance=max(0,y-floor)
 const room=clamp(clearance/max(4,speed*.39),0,1)
 const tuck=down*room
 const previousPitch=pitch
 const glide=-.046-.034*abs(bank)
 const climb=max(up*.62,stroke*.68)
 const requested=climb||glide*(1-down)-1.02*tuck
 pitch=damp(pitch,requested,tuck>.05?6.8:climb?5.6:4.7,dt)
 const pull=clamp((pitch-previousPitch)/dt*.37,0,1)
 flight.load=damp(flight.load,pull,7,dt)
 dive=damp(dive,tuck,tuck>dive?7:10,dt)
 const sustain=(1-tuck)*clamp((14+down*8-speed)/7,0,1)
 flap=damp(flap,max(stroke,sustain),stroke?13:6,dt)
 flight.phase+=dt*(11.6+1.9*flap-.024*speed)
 const beat=cos(flight.phase)
 flight.heave=damp(flight.heave,-beat*flap*.078,14,dt)
 // Gravity trades height for speed. Closing the wings cuts drag. Flaps
 // deliver most of their thrust on the downstroke, with a soft speed ceiling.
 const drag=(.0039-.0022*dive)*speed*speed
 const thrust=flap*(14+10*max(0,-beat))
 const gravity=-sin(pitch)*(pitch<0?26:18)
 const turning=abs(bank)*(1.05+speed*.036)
 speed=clamp(speed+dt*(gravity+thrust-drag-turning),10,68)
 peak=max(peak,y)
 if(time-caught>3&&y>10&&!down)peak=y
 const travel=speed*cos(pitch)*dt
 x+=sin(yaw)*travel;z-=cos(yaw)*travel
 y=clamp(y+speed*sin(pitch)*dt,floor,620)
 if(y<=floor+.01)pitch=max(0,pitch)
 if(y>=620)pitch=min(0,pitch)
 // Near the surface the wings flare and the feet extend for the strike.
 flight.reach=damp(flight.reach,down*clamp(1-(y-1)/6,0,1),12,dt)
 flight.skim=damp(flight.skim,down,10,dt)
}
function advance(dt){
 if(perched||rest)return
 time+=dt
 if(approach||returning){
  flight.phase+=dt*12
  flight.heave=flight.reach=flight.skim=flight.rollRate=flight.load=0
 }
 if(approach){descend(dt);return}
 if(returning)guide(dt)
 else steer(dt)
 if(perched)return
 body.position.set(x,y,z)
 if(!returning&&hypot(x-home.x,z-home.z)<18&&abs(y-home.y)<24&&time-lastDeparture>3){
  land();return
 }
 hunt(time)
 flock.update(dt,time,body.position,yaw,speed,youngCount(),fish,damage,f=>collect(f,true),message,cam.aspect<.8?3.85:4.8)
}
let targetFish=null,lastDeparture=-10
function hunt(t){
 swim.value=t
 let nearest=null,best=Infinity
 for(const prey of fish){
  const {group,hoop}=prey
  group.visible=prey.wait<=time
  if(!group.visible)continue
  group.position.set(prey.x+sin(t*.82+prey.z)*1.7,.012,prey.z+cos(t*.62)*1.2)
  group.rotation.y=atan2(-1.394*cos(t*.82+prey.z),.744*sin(t*.62))
  hoop.scale.setScalar(1+.22*sin(t*3+prey.z))
  const dx=group.position.x-x,dz=group.position.z-z,dist=hypot(dx,dz)
  const angle=atan2(dx,-dz)-yaw
  const tutorial=score===0&&prey===fish[0]&&cos(angle)>.75
  const rank=dist*(1+3*(1-cos(angle)))*(tutorial ? .18 : 1)
  if(rank<best){nearest=prey;best=rank}
  if(flying&&!returning&&dist<5&&y<3.4&&speed>17&&(flight.skim>.12||pitch<-.08)){
   collect(prey)
  }
 }
 targetFish=nearest
}
function locate(marker,world,limit=.85){
 const point=world.clone().project(cam)
 const angle=atan2(world.x-x,z-world.z)-cameraHeading
 const behind=cos(angle)<0||point.z>1
 const px=behind?(sin(angle)<0?-1:1):point.x
 marker.style.left=50+clamp(px,-limit,limit)*50+'%'
 marker.style.top=50-clamp(behind?0:point.y,-.42,.48)*50+'%'
 return (px< -limit?'‹ ':'')+Math.round(world.distanceTo(body.position))+' m'+(px>limit?' ›':'')
}
function hud(){
 const age=time-caught
 splash.visible=age<.65
 if(splash.visible){
  splash.scale.setScalar(age*9);splash.position.y=6*age-9*age*age
 }
 const pin=$('pin')
 pin.hidden=!approach&&site<0
 if(!pin.hidden){
  const goal=approach?approach.choice:landmarks[site]
  pin.textContent=goal.name+' · '+locate(pin,goal.pos,.58)
  if(!approach&&!visited&&body.position.distanceTo(goal.pos)<90){
   visited=true;message('Discovered '+goal.name,3)
  }
 }
 const marker=$('target')
 const beacon=$('beacon')
 const range=locate(beacon,home,cam.aspect<.85 ? .66:.84)
 $('range').textContent='Nest · '+range
 if(!pin.hidden&&Math.abs(pin.offsetLeft-beacon.offsetLeft)<135&&Math.abs(pin.offsetTop-beacon.offsetTop)<54)pin.style.top='27%'
 const near=hypot(x-home.x,z-home.z)<95&&time-lastDeparture>3
 marker.hidden=!!approach||returning||!targetFish?.group.visible
 if(!marker.hidden){
  marker.textContent=locate(marker,targetFish.group.position)
  if(!pin.hidden&&Math.abs(marker.offsetLeft-pin.offsetLeft)<112&&Math.abs(marker.offsetTop-pin.offsetTop)<50)marker.hidden=true
  if(Math.abs(marker.offsetLeft-beacon.offsetLeft)<82&&Math.abs(marker.offsetTop-beacon.offsetTop)<55){
   if(cargo||near)marker.hidden=true
   else beacon.style.top='32%'
  }
 }
 $('home').classList.toggle('active',returning||cargo>0)
 $('home').textContent=returning?'Cancel return':'Auto return'
 $('health').textContent='♥'.repeat(health)+'♡'.repeat(3-health)
 $('health').ariaLabel=health+' of 3 health'
 $('score').textContent=(fed<4?cargo+' fish held':score+' fish')+' · '+points+' pts'
 $('growth').textContent=fed===4?'Flock of 3':fed+' / 4 fed'
 document.querySelectorAll('#brood i').forEach((el,i)=>el.classList.toggle('fed',fed>i))
 const attacking=flock.phase==='pursuit'||flock.phase==='strike'
 $('threat').hidden=$('foe').hidden=!attacking
 if(attacking){
  locate($('foe'),flock.hawk.pos)
  $('threat').textContent=flock.phase==='strike'?'Bank now to dodge!':'Hawk approaching'
 }
 $('hit').style.opacity=clamp(1-(time-hitAt)*1.5,0,1)
 $('stats').textContent=Math.round(y)+' m　·　'+Math.round(speed*3.6)+' km/h'
 const nearHome=near&&cos(atan2(home.x-x,z-home.z)-yaw)>.55
 const advice=y>home.y+23?'Dive toward the nest':y<home.y-23?'Flap to reach the nest':'Fly close to land'
 $('hint').textContent=time<until?notice:returning?'Flying to the nest':nearHome?advice:cargo?'Follow the green nest marker to feed your chicks':y<4?'Skim through a ring while diving':''
}
let cameraHeading=0,cameraTilt=.15
function render(t,dt=1/60){
 const intro=!started
 body.visible=true;carried.visible=cargo>0
 body.position.set(x,y+flight.heave,z)
 // Limit roll close to the water so the lower wing can clear a skim.
 const roll=bank*clamp((y-.25)/2.1,.22,.99)
 body.rotation.set(intro ? .07:pitch,-yaw,intro?-.085:-roll,'YXZ')
 pose(t,flap,dive,bank,pitch,flight.load,intro?t*10:flight.phase,flight.reach)
 const rush=clamp((speed-19)/39,0,1)
 const fov=intro?57:60+13*rush
 cam.fov=intro?fov:damp(cam.fov,fov,5,dt)
 cam.updateProjectionMatrix()
 const distance=(intro?5.45:5.95+rush*.36)*max(1,1.35/cam.aspect)
 const safe=clamp((y-max(1,height(x,z)+16))/max(12,speed*.61),0,1)
 const targetTilt=.16+max(0,-pitch)*.91*safe-min(.39,max(0,pitch)*.72)
 cameraTilt=intro ? .149:damp(cameraTilt,targetTilt,8,dt)
 const delta=yaw-cameraHeading
 cameraHeading+=atan2(sin(delta),cos(delta))*(1-Math.exp(-8*dt))
 const rise=cameraTilt+.093
 cam.position.set(x-sin(cameraHeading)*distance*cos(rise),y+distance*sin(rise),z+cos(cameraHeading)*distance*cos(rise))
 cam.position.y=max(cam.position.y,height(cam.position.x,cam.position.z)+1.2,1.1)
 const vertical=atan2(cam.position.y-y,distance*cos(rise))-.093
 cam.rotation.set(-vertical,-cameraHeading,-bank*.19,'YXZ')
 cam.updateMatrixWorld()
 lightScene(cam,t);animateNest(t,fed,-1)
 if(intro)hunt(t)
 else hud()
 renderer.render(scene,cam)
}
// Keep text at native resolution while adjusting WebGL resolution to frame time.
let sampleSeconds=0,sampleFrames=0
function adapt(dt){
 sampleFrames++;sampleSeconds+=dt
 if(sampleFrames<36||sampleSeconds<1)return
 const fps=sampleFrames/sampleSeconds
 const next=clamp(resolution+(fps<34?-.12:fps>56 ? .055:0),.58,1)
 if(next!==resolution){resolution=next;resize()}
 sampleSeconds=sampleFrames=0
}
let previous=performance.now()
function frame(now){
 const dt=clamp((now-previous)/1000,0,.12);previous=now
 if(flying){
  adapt(dt)
  const steps=Math.ceil(dt*60)
  for(let i=0;i<steps;i++)advance(dt/steps)
 }
 if(rest)lookAround(dt)
 else if(perched)roost(dt)
 else if(flying||!started)render(started?time:now*.001,dt)
 requestAnimationFrame(frame)
}
frame(previous)
