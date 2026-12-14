import * as T from './three.js'
const $=id=>document.getElementById(id)
const {sin,cos,hypot,atan2,PI,max,min,abs,sqrt}=Math
let seed=79
const rand=()=> (seed=seed*16807%2147483647)/2147483647
const scene=new T.Scene(),camera=new T.PerspectiveCamera(70,1,.08,340)
let renderer
try{renderer=new T.WebGLRenderer({antialias:true})}catch{
 $('goal').textContent='Enable WebGL 2 to start this walk.'
 throw Error('WebGL unavailable')
}
document.body.prepend(renderer.domElement)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
renderer.shadowMap.needsUpdate=true
function resize(){
 renderer.setPixelRatio(min(1.5,devicePixelRatio,1600/innerWidth))
 renderer.setSize(innerWidth,innerHeight)
 camera.aspect=innerWidth/innerHeight
 camera.updateProjectionMatrix()
}
onresize=resize
resize()
const color=c=>new T.Color(c)
scene.fog=new T.FogExp2(0xffebcc,.009)
scene.add(new T.HemisphereLight(0xe2f3ff,0xc79c73,1.48))
const light=new T.DirectionalLight(0xffe0a2,3.1)
light.position.set(-52,46,-62)
light.castShadow=true
light.shadow.mapSize.set(1536,1536)
Object.assign(light.shadow.camera,{left:-62,right:62,top:62,bottom:-62,far:190})
light.shadow.normalBias=.035
light.shadow.bias=-.00018
scene.add(light)
function mesh(geo,mat,x=0,y=0,z=0){
 const ob=new T.Mesh(geo,mat)
 ob.position.set(x,y,z)
 scene.add(ob)
 return ob
}
const sky=mesh(new T.SphereGeometry(270,48,32),new T.ShaderMaterial({
 side:T.BackSide,
 vertexShader:`varying vec3 dir; void main(){dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 dir;
 void main(){
 vec3 d=normalize(dir);
 float s=max(0.,dot(d,normalize(vec3(-.52,.46,-.62))));
 vec3 col=mix(vec3(1.,.87,.65),vec3(.12,.46,.82),smoothstep(.01,.78,d.y));
 col+=vec3(1.,.67,.29)*(.64*pow(s,12.)+1.6*pow(s,180.)+3.*pow(s,4000.));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`
}))
const shore=(x,z)=>hypot(x+24,z+12)-32+sin(z*.47)*.65+sin(x*.63)*.38
const path=z=>max(9+3.6*sin(z*.14)+2*cos(z*.26),-20+sqrt(max(0,32**2-(z+12)**2))+.7*sin(z*.42))
const ground=(x,z)=>{
 const d=shore(x,z)
 const roll=sin(x*.23+z*.13)*.38+sin(z*.38)*.18+sin(x*.8+z*.6)*.055
 return min(d*.34,1.15+roll+max(0,d-12)*(.082+.04*sin(z*.24))+max(0,hypot(x,z)-48)*.37)
}
function surface(size,n,fn,material){
 const geo=new T.PlaneGeometry(size,size,n,n).rotateX(-PI/2)
 const v=geo.attributes.position,colors=[]
 for(let i=0;i<v.count;i++){
  const [y,c]=fn(v.getX(i),v.getZ(i))
  v.setY(i,y);colors.push(c.r,c.g,c.b)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.computeVertexNormals()
 const ob=mesh(geo,material)
 ob.receiveShadow=true
 return ob
}
const textureCanvas=document.createElement('canvas')
textureCanvas.width=textureCanvas.height=512
const brush=textureCanvas.getContext('2d')
brush.fillStyle='#ddd';brush.fillRect(0,0,512,512)
for(let i=0;i<85000;i++){
 brush.fillStyle='rgba('+Array(3).fill(rand()>.5?255:30).join(',')+','+rand()*.44+')'
 brush.fillRect(rand()*512,rand()*512,1+rand()*4,1+rand()*2)
}
const soil=new T.CanvasTexture(textureCanvas)
soil.wrapS=soil.wrapT=T.RepeatWrapping;soil.repeat.set(32,32);soil.anisotropy=4
surface(164,254,(x,z)=>{
 const dist=abs(x-path(z))+rand()*.39
 const c=color(0x819343).lerp(color(0x475e29),.48+.29*sin(x*.7)*sin(z*.4))
 c.lerp(color(0xc49e70),T.MathUtils.smoothstep(1.72-dist,0,.65))
 c.lerp(color(0xb4a887),T.MathUtils.smoothstep(2-shore(x,z),0,2))
 return [ground(x,z),c.multiplyScalar(.74+rand()*.46)]
},new T.MeshLambertMaterial({vertexColors:true,map:soil}))
surface(390,132,(x,z)=>{
 const r=hypot(x,z),a=atan2(x,z)
 const h=min(1,max(0,(r-61)/48))*(36+14*sin(a*11)+10*cos(a*19)+6*sin(x*.18+z*.1)+rand()*5)-9
 return [h,color(h>32+rand()*6?0xeee6df:0x536575)]
},new T.MeshLambertMaterial({vertexColors:true,flatShading:true}))
// Batch the forest into a handful of draw calls.
const tmp=new T.Object3D()
function batch(geo,mat,items,shadow=true){
 if(items.length>1800){
  const cells=new Map()
  for(const it of items){
   const k=Math.floor(it[0]/22)+','+Math.floor(it[2]/22)
   if(!cells.has(k))cells.set(k,[])
   cells.get(k).push(it)
  }
  if(cells.size>1){
   for(const group of cells.values())batch(geo,mat,group,shadow)
   return
  }
 }
 const obj=new T.InstancedMesh(geo,mat,items.length)
 items.forEach(([x,y,z,w,h,d,shade,rot=0,lean=0],i)=>{
  tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(lean,rot,0,'YXZ')
  tmp.updateMatrix();obj.setMatrixAt(i,tmp.matrix);obj.setColorAt(i,shade)
 })
 obj.castShadow=shadow;obj.receiveShadow=true
 scene.add(obj)
 return obj
}
const cores=[],trunks=[],branches=[],rocks=[],grass=[],flowers=[],solid=[]
const bark=new T.MeshLambertMaterial()
const targets=[13,-9,-33].map(z=>[path(z)+1.15,z])
for(let i=0;i<1270;i++){
 const x=rand()*144-72,z=rand()*144-72,y=ground(x,z)
 if(shore(x,z)<2||abs(x-path(z))<2.8||hypot(x-path(31),z-31)<4)continue
 if(x<path(z)&&z>1&&z<37&&rand()<.94)continue
 const h=5+rand()*13,r=h*.014
 trunks.push([x,y+h*.45-.3,z,r,h,r,color(0x60412e).multiplyScalar(.55+rand())])
 solid.push([x,z,r+.24])
 const tint=color(0x214735).lerp(color(0x72833e),rand()*.66)
 for(let k=0;k<4;k++){
  const r=h*(.076-.014*k)
  cores.push([x,y+h*(.385+.157*k),z,r,h*(.36-.025*k),r,tint.clone().multiplyScalar(.52+k*.1),k])
 }
 const count=hypot(x,z)<48?44:18
 for(let j=0;j<count;j++){
  const f=j/count,a=j*2.4+rand()*.4
  const len=h*(.15-.126*f)*(.64+rand()*.6)
  branches.push([x+sin(a)*len*.45,y+h*(.19+.8*f),z+cos(a)*len*.45,len*.55,len*.36,len*.74,tint.clone().multiplyScalar(.48+f*.67+rand()*.32),a,.22+rand()*.45])
 }
}
batch(new T.ConeGeometry(1,1,7),bark,cores)
batch(new T.CylinderGeometry(.3,1,1,8),bark,trunks)
const twig=new T.IcosahedronGeometry(1,0)
// Cut each branch into a spray of smaller twigs and needles.
const needles=document.createElement('canvas')
needles.width=needles.height=256
const c=needles.getContext('2d')
function stroke(x,y,u,v,w){
 c.lineWidth=w;c.strokeStyle='#fff';c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
}
stroke(128,0,128,252,8)
for(let i=0;i<44;i++){
 const y=i*5.6,dx=(i%2?1:-1)*(1-y/265)*(70+rand()*56)
 stroke(128,y,128+dx,y+60,4)
 for(let j=0;j<25;j++){
  const f=j/25,u=128+dx*f,v=y+60*f
  stroke(u,v,u+dx*(rand()-.27)*.42,v+rand()*35,2+rand()*4)
 }
}
const foliage=new T.CanvasTexture(needles)
const spray=new T.PlaneGeometry(1.65,2,2,1).rotateX(-PI/2)
for(let i=0;i<6;i++)spray.attributes.position.setY(i,i%3===1?.32:-.27)
spray.computeVertexNormals()
batch(spray,new T.MeshLambertMaterial({map:foliage,side:T.DoubleSide,alphaTest:.36}),branches)
for(let i=0;i<2400;i++){
 const x=rand()*96-48,z=rand()*102-51
 const r=abs(path(z)-x)<1.6?.02+rand()*.05:.045+rand()**4*1.18
 if(shore(x,z)<-2)continue
 rocks.push([x,ground(x,z),z,r,r*.76,r*.9,color(0x807970).multiplyScalar(rand()*.8+.42),rand()*6,rand()])
 if(r>.34)solid.push([x,z,r+.12])
}
const stone=new T.DodecahedronGeometry(1,1)
const points=stone.attributes.position
for(let i=0;i<points.count;i++){
 const x=points.getX(i),y=points.getY(i),z=points.getZ(i)
 const scale=1+.10*sin(x*4+y*3)*cos(z*6)
 points.setXYZ(i,x*scale,min(.74,y*scale),z*scale)
}
stone.computeVertexNormals()
batch(stone,new T.MeshLambertMaterial({map:soil}),rocks)
seed=44
const blades=new T.BufferGeometry(),verts=[]
for(let j=0;j<7;j++){
 const x=rand()-.5,z=rand()-.5
 verts.push(x-.044,0,z,x+.044,0,z,x*1.6,.36+rand()*.72,z*1.5)
}
blades.setAttribute('position',new T.Float32BufferAttribute(verts,3));blades.computeVertexNormals()
for(let j=0;j<29000;j++){
 const z=rand()*92-46,x=rand()*58-15
 if(shore(x,z)<1||abs(x-path(z))<1+rand()*.52)continue
 const y=ground(x,z)-.04,h=.14+rand()*.48
 grass.push([x,y,z,.45,h,.45,color(0x597627).lerp(color(0xc5bc48),rand()*.8),rand()*PI])
 if(rand()<.054)flowers.push([x,y+h*.85,z,.05,.044,.05,color(rand()<.6?0xffcb30:0xf5f2e2)])
}
batch(blades,new T.MeshLambertMaterial({side:T.DoubleSide}),grass,false)
batch(twig,bark,flowers,false)
import {Water} from './Water.js'
const normals=new Uint8Array(256*256*4)
for(let i=0;i<normals.length;i+=4){
 const x=(i/4%256)*PI/128,y=Math.floor(i/1024)*PI/128
 normals.set([128+8*sin(11*x+4*sin(7*y))+rand()*5-2,128+12*cos(19*y+sin(8*x)*3)+rand()*6-3,255,255],i)
}
const normal=new T.DataTexture(normals,256,256)
normal.wrapS=normal.wrapT=T.RepeatWrapping
normal.magFilter=normal.minFilter=T.LinearFilter;normal.needsUpdate=true
const lake=new Water(new T.PlaneGeometry(72,72),{
 waterNormals:normal,sunDirection:light.position.clone().normalize(),sunColor:0xffefbc,
 waterColor:0x077f94,distortionScale:.68,textureWidth:512,textureHeight:512
})
lake.rotation.x=-PI/2;lake.position.set(-24,0,-12)
lake.material.uniforms.size.value=2
scene.add(lake)
const lamps=targets.map(([x,z])=>{
 const y=ground(x,z)
 const post=mesh(new T.BoxGeometry(.23,1.7,.23),new T.MeshLambertMaterial({color:0x704327}),x,y+.8,z)
 post.castShadow=true
 mesh(new T.BoxGeometry(.32,.07,.32),bark.clone(),x,y+1.9,z).material.color.set(0x35281b)
 return mesh(new T.BoxGeometry(.21,.25,.21),new T.MeshBasicMaterial({color:0xffc344}),x,y+1.75,z)
})
let x,z,yaw,pitch,found,steps
const keys=new Set()
function reset(){
 x=path(31);z=31;yaw=.015;pitch=-.07;found=steps=0
 lamps.forEach(l=>l.material.color.set(0xffc344))
 $('goal').textContent='Follow the diamond to the first marker'
 $('pin').hidden=false
}
reset()
$('reset').onclick=reset
onkeydown=e=>keys.add(e.code)
onkeyup=e=>keys.delete(e.code)
let joyX=0,joyY=0
function drag(el,fn,end){
 let id=null,lastX,lastY
 el.onpointerdown=e=>{
  if(id!==null)return
  id=e.pointerId;el.setPointerCapture(id);lastX=e.clientX;lastY=e.clientY
 }
 el.onpointermove=e=>{
  if(id!==e.pointerId)return
  fn(e.clientX-lastX,e.clientY-lastY,e)
  lastX=e.clientX;lastY=e.clientY
 }
 el.onlostpointercapture=()=>{id=null;end?.()}
}
drag(renderer.domElement,(dx,dy)=>{yaw+=dx*.004;pitch-=dy*.004})
const stick=$('stick')
function joystick(a,b){
 const scale=max(36,hypot(a,b))
 joyX=a/scale;joyY=b/scale
 stick.firstChild.style.transform='translate('+joyX*36+'px,'+joyY*36+'px)'
}
drag(stick,(_,__,e)=>{
 const rect=stick.getBoundingClientRect()
 joystick(e.clientX-rect.left-54,e.clientY-rect.top-54)
},()=>joystick(0,0))
onblur=()=>{keys.clear();joystick(0,0)}
function clear(a,b){
 return abs(a)<46&&abs(b)<46&&shore(a,b)>.48&&!solid.some(([u,v,r])=>(a-u)**2+(b-v)**2<r*r)
}
const key=k=>Number(keys.has(k))
function update(dt){
 yaw+=(key('ArrowRight')-key('ArrowLeft'))*dt*1.8
 pitch=T.MathUtils.clamp(pitch+(key('ArrowUp')-key('ArrowDown'))*dt,-1.3,1.3)
 const f=key('KeyW')-key('KeyS')-joyY,s=key('KeyD')-key('KeyA')+joyX
 const speed=dt*(key('ShiftLeft')||key('ShiftRight')?6:3.4)/max(1,hypot(f,s))
 const nx=x+(sin(yaw)*f+cos(yaw)*s)*speed,nz=z+(-cos(yaw)*f+sin(yaw)*s)*speed
 const oldX=x,oldZ=z
 if(clear(nx,z))x=nx
 if(clear(x,nz))z=nz
 steps+=hypot(x-oldX,z-oldZ)
 camera.position.set(x,ground(x,z)+1.67+sin(steps*4)*.035,z)
 camera.rotation.set(pitch,-yaw,0,'YXZ')
 sky.position.copy(camera.position)
 $('bearing').textContent=['N','NE','E','SE','S','SW','W','NW'][(Math.round(yaw*4/PI)%8+8)%8]
 if(found===3)return
 const [a,b]=targets[found],dist=hypot(a-x,b-z)
 const angle=atan2(a-x,z-b)-yaw
 const offset=atan2(sin(angle),cos(angle))
 const half=atan2(camera.aspect*Math.tan(camera.fov*PI/360),1)
 $('pin').style.left=50+T.MathUtils.clamp(Math.tan(T.MathUtils.clamp(offset,-half,half))/Math.tan(half)*50,-44,44)+'%'
 $('pin').textContent=(offset<-half?'‹ ':'')+Math.ceil(dist)+' m'+(offset>half?' ›':'')
 if(dist<2.25){
  lamps[found++].material.color.set(0x93ffba)
  $('goal').textContent=found===3?'Trail complete · Keep exploring or restart':'Marker found · Follow the next diamond'
  $('pin').hidden=found===3
 }
 $('progress').textContent='TRAIL MARKERS · '+found+' / 3'
}
let audio
$('audio').onclick=async()=>{
 if(!audio){
  audio=new AudioContext()
  const src=audio.createBufferSource(),buffer=audio.createBuffer(1,audio.sampleRate*12,audio.sampleRate)
  const data=buffer.getChannelData(0)
  let v=0
  for(let i=0;i<data.length;i++){
   v=.977*v+.02*(Math.random()-.5)
   data[i]=v*(.7+.23*sin(4*PI*i/data.length))
  }
  src.buffer=buffer;src.loop=true;src.connect(audio.destination);src.start()
 }
 const enabled=$('audio').getAttribute('aria-pressed')==='false'
 await (enabled?audio.resume():audio.suspend())
 $('audio').setAttribute('aria-pressed',enabled)
 $('soundIcon').setAttribute('d',enabled?'M16 9q3 3 0 6m3-9q6 6 0 12':'m16 9 6 6m0-6-6 6')
}
let last=performance.now()
function frame(time){
 const dt=min(.1,(time-last)/1000);last=time
 update(dt)
 lake.material.uniforms.time.value=time/1000
 renderer.render(scene,camera)
 requestAnimationFrame(frame)
}
frame(last)
