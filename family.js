import * as T from './walk/three.js'
import {height} from './valley.js'

const {sin,cos,PI,max,min,hypot,atan2}=Math
const V=T.Vector3
export const home=new V(-60,height(-60,720)+33,720)
const sphere=new T.SphereGeometry(1,14,10)
const materials=new Map()
function part(parent,geo,color,x,y,z,w,h,d){
 if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.86}))
 const mesh=new T.Mesh(geo,materials.get(color))
 mesh.position.set(x,y,z);mesh.scale.set(w,h,d)
 parent.add(mesh)
 return mesh
}
function egg(parent,...args){return part(parent,sphere,...args)}
const stick=new T.CylinderGeometry(.73,1,1,8)
function branch(group,a,b,r,c){
 const center=a.clone().lerp(b,.5),dir=b.clone().sub(a)
 const rod=part(group,stick,c,...center,r,dir.length(),r)
 rod.quaternion.setFromUnitVectors(new V(0,1,0),dir.normalize())
 return rod
}

// Resting posture, with folded wings, overlapping coverts, and talons on the rim.
export function perchedEagle(parent,color){
 const bird=new T.Group(),head=new T.Group()
 parent.add(bird);bird.add(head)
 egg(bird,color,0,.56,0,.326,.5,.337).rotation.x=.28
 egg(bird,0xfff8e1,0,.27,-.53,.21,.065,.34).rotation.x=-.32
 for(const s of [-1,1]){
  egg(bird,0x39261f,s*.278,.53,-.118,.115,.44,.257).rotation.x=.61
  for(let i=0;i<5;i++){
   const f=egg(bird,0x59402a+i*0x020202,s*(.32+i*.008),.45+i*.037,-.285+i*.072,.054,.28,.071)
   f.rotation.x=.77
  }
  for(let j=0;j<3;j++)for(let k=0;k<6;k++){
   const covert=egg(bird,0x4c3428+k*0x030202,s*(.371-.006*k),.54+.043*j-k*.024,.095-.062*k-.021*j,.031,.154,.061)
   covert.rotation.x=.49+.19*j
  }
  egg(bird,0x865728,s*.14,.14,.056,.075,.136,.076)
  egg(bird,0xf6ac36,s*.154,.04,.064,.103,.056,.151)
  for(let i=-1;i<=1;i++)egg(bird,0xc67d14,s*.154+i*.048,.032,.18,.023,.032,.094)
 }
 head.position.set(0,1,.19)
 egg(head,0xfff9ea,0,.02,0,.231,.192,.265)
 egg(head,0xebdfcc,0,-.12,-.04,.239,.167,.226)
 egg(head,0xffbc31,0,-.02,.246,.093,.066,.158)
 egg(head,0xe89e1f,0,-.067,.36,.046,.076,.043)
 for(const s of [-1,1]){
  egg(head,0xf9ae2e,s*.163,.055,.189,.036,.033,.03)
  egg(head,0x20180e,s*.168,.055,.21,.021,.022,.017)
  egg(head,0xfff9ec,s*.157,.093,.176,.082,.021,.049).rotation.z=s*.31
 }
 for(let i=0;i<15;i++){
  const a=2*PI*i/15
  const collar=egg(head,0xf4eddf,.194*sin(a),-.19,.174*cos(a)-.048,.049,.127,.044)
  collar.rotation.x=-.42*cos(a)
  collar.rotation.z=.33*sin(a)
 }
 return {bird,head}
}

function chick(nest,side){
 const fledgling=perchedEagle(nest,0x694832)
 fledgling.bird.position.set(side*.73,.118,-.54)
 fledgling.bird.rotation.y=-side*.48
 fledgling.bird.scale.setScalar(.94)
 const bird=new T.Group()
 bird.position.set(side*.55,.06,-.52)
 bird.rotation.y=-side*.38
 nest.add(bird)
 const head=new T.Group()
 head.position.set(0,.57,.09)
 bird.add(head)
 egg(bird,0xc4b5a1,0,.28,0,.31,.34,.3)
 egg(bird,0xeee6d3,0,.31,.088,.272,.315,.268)
 egg(head,0xf8f0de,0,.04,0,.286,.263,.262)
 for(const s of [-1,1]){
  egg(bird,0x80664e,s*.263,.3,-.04,.097,.227,.214).rotation.x=.42
  egg(head,0x261911,s*.132,.068,.224,.042,.049,.032)
  egg(head,0xffffff,s*.132+.01,.082,.251,.013,.013,.009)
  egg(bird,0xde9521,s*.12,.047,.19,.076,.046,.12)
 }
 egg(head,0xf4b238,0,-.006,.273,.086,.058,.105).rotation.x=.28
 const jaw=egg(head,0xba722a,0,-.071,.268,.063,.023,.082)
 return (t,meals,feeding,atHome)=>{
  fledgling.bird.visible=atHome&&meals>=2
  fledgling.head.rotation.y=.36*sin(t*1.64+side)
  bird.visible=meals<2
  bird.scale.setScalar(meals===1?1.32:1)
  head.rotation.y=.34*sin(t*1.8+side)
  head.rotation.x=(feeding?-.45:0)+.14*sin(t*4+side)
  jaw.rotation.x=feeding ? .55+.42*sin(t*16):.2+.14*sin(t*4)
  bird.position.y=.06+(feeding ? .09*absSin(t*8):0)
 }
}
const absSin=a=>Math.abs(sin(a))

// The bowl sits in a fork, with the leader and live crown continuing overhead.
// Define the limbs relative to the nest camera so the opening faces the valley.
function oldPine(nest){
 let seed=137
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 const wood=0x674128
 const at=(right,y,front)=>new V(.81*right-.586*front,y,.586*right+.81*front)
 const bark=document.createElement('canvas')
 bark.width=bark.height=256
 const pen=bark.getContext('2d')
 pen.fillStyle='#baa28a';pen.fillRect(0,0,256,256)
 for(let i=0;i<3700;i++){
  pen.fillStyle=random()>.47?'#42291960':'#ffebcc45'
  pen.fillRect(random()*256,random()*256,1+random()*6,2+random()*40)
 }
 const skin=new T.CanvasTexture(bark)
 skin.wrapS=skin.wrapT=T.RepeatWrapping;skin.repeat.set(3,3)
 const barkMat=new T.MeshStandardMaterial({color:0x89664b,map:skin,bumpMap:skin,bumpScale:.13})
 function limb(from,to,r){
  const rod=branch(nest,from,to,r,wood)
  rod.material=barkMat
 }
 const root=at(.2,-37,-.45),fork=at(0,-4,-.74)
 const right=at(2.34,.84,-2.24),left=at(-2.32,.18,-1.55)
 limb(root,fork,1.35)
 limb(fork,right,.94);limb(right,at(2.85,9,-2.95),.65)
 limb(fork,left,.68);limb(left,at(-4.9,4,-2.25),.46)
 for(const side of [-1,1]){
  const elbow=at(side*1.42,-.78,.99)
  limb(fork,elbow,.51)
  limb(elbow,at(side*3.74,-.35,.9),.32)
  limb(elbow,at(side*.26,-.64,1.18),.21)
 }
 // Sprays of needles, arranged on crossed planes along each green bough.
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=256
 const c=canvas.getContext('2d')
 function line(x,y,u,v,w,color){
  c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
 }
 line(128,255,128,7,4,'#9d8150')
 for(let i=0;i<40;i++){
  const y=245-i*5.4,dx=(i%2?1:-1)*(.25+random()*.2)*y
  line(128,y,128+dx,y-53,2,'#6f7f46')
  for(let j=0;j<54;j++){
   const f=j/54,x=128+dx*f,v=y-53*f
   line(x,v,x+(random()-.36)*40*Math.sign(dx),v-random()*32,1+random()*2,random()>.5?'#ffffff':'#aab978')
  }
 }
 const leaves=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshLambertMaterial({
  map:new T.CanvasTexture(canvas),alphaTest:.36,side:T.DoubleSide
 }),3000)
 const tmp=new T.Object3D()
 let n=0
 function bough(start,end,len){
  limb(start,end,len*.064)
  const a=atan2(end.x-start.x,end.z-start.z)
  for(let i=0;i<27;i++){
   const f=.24+.82*random()
   tmp.position.lerpVectors(start,end,f)
   tmp.position.y+=random()*.32
   const angle=a+(i%2?1:-1)*random()*1.48
   const scale=len*(.56+.56*random())
   tmp.position.x+=sin(angle)*scale*.29
   tmp.position.z+=cos(angle)*scale*.29
   tmp.rotation.set(1.25+random()*.55,angle,random()-.5,'YXZ')
   tmp.scale.set(scale*.87,scale,1);tmp.updateMatrix()
   leaves.setMatrixAt(n,tmp.matrix)
   leaves.setColorAt(n++,new T.Color(0x15412f).lerp(new T.Color(0x77964a),random()*.88))
  }
 }
 for(let i=0;i<47;i++){
  const a=i*2.4,level=-23+i*.43,r=5+random()*3
  bough(at(0,level,-.65),at(cos(a)*r,level+1.2,sin(a)*r),3.5)
 }
 for(const side of [-1,1]){
  const base=side<0?left:right
  for(let i=0;i<9;i++){
   bough(base,at(side*(3+random()*3),random()*2-.22,-4+random()*5),1.88)
   bough(at(side*1.6,-.75,.96),at(side*(2.8+random()*2),-.68-random(),random()*2.5),1.65)
  }
 }
 for(let i=0;i<22;i++){
  const a=i*2.4,r=4.6-i*.15
  bough(at(2.6,3+i*.27,-2.7),at(2.6+cos(a)*r,3.2+i*.31,-2.7+sin(a)*r),2.38)
 }
 leaves.count=n
 nest.add(leaves)
}

export function makeNest(scene){
 const nest=new T.Group()
 scene.add(nest)
 nest.position.copy(home)
 oldPine(nest)
 egg(nest,0x553423,0,-.44,0,2.4,.47,2.4)
 egg(nest,0xc49350,0,-.1,0,2.18,.23,2.18)
 // Woven rim and loose straw, drawn together in one instanced mesh.
 const twigs=new T.InstancedMesh(stick,new T.MeshStandardMaterial(),440)
 const tmp=new T.Object3D()
 for(let i=0;i<440;i++){
  const angle=i*2.39996,straw=i>=260
  const r=straw?1.73*absSin(i*5):2.04+.27*sin(i*4)
  const w=straw ? .014:.026+.034*absSin(i*2)
  tmp.position.set(r*cos(angle),straw ? .108-.019*r*r+.01*sin(i):.038+.27*sin(i*.62),r*sin(angle))
  tmp.rotation.set(PI/2+.17*sin(i*12),-angle+(straw?i:.18*sin(i)),0,'YXZ')
  tmp.scale.set(w,(straw ? .48:1.45)+.34*sin(i),w)
  tmp.updateMatrix();twigs.setMatrixAt(i,tmp.matrix)
  twigs.setColorAt(i,new T.Color(straw?0xedbd72:0x95623b).multiplyScalar(.55+.53*absSin(i*11)))
 }
 nest.add(twigs)
 const shadowPlane=new T.PlaneGeometry(1,1)
 const shadowCanvas=document.createElement('canvas')
 shadowCanvas.width=shadowCanvas.height=64
 const pen=shadowCanvas.getContext('2d')
 const gradient=pen.createRadialGradient(32,32,0,32,32,32)
 gradient.addColorStop(0,'#321800bc')
 gradient.addColorStop(1,'#32180000')
 pen.fillStyle=gradient;pen.fillRect(0,0,64,64)
 const shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false})
 const shadows=[[-.55,-.52],[.55,-.52],[.91,.64]].map(([x,z])=>{
  const shadow=new T.Mesh(shadowPlane,shade)
  shadow.position.set(x,.144,z)
  shadow.rotation.x=-PI/2
  shadow.scale.set(1.16,1.05,1)
  nest.add(shadow)
  return shadow
 })
 const adult=perchedEagle(nest,0x543321)
 adult.bird.position.set(.91,.128,.64)
 adult.bird.rotation.y=-1.91
 adult.bird.scale.setScalar(1.24)
 const chicks=[chick(nest,-1),chick(nest,1)]
 return (t,fed,feeding,atHome=false)=>{
  shadows.forEach((s,i)=>s.visible=atHome||(i<2&&fed<(i+1)*2))
  adult.bird.visible=atHome
  adult.head.rotation.y=.34+.12*sin(t*2)
  adult.head.rotation.x=feeding>=0 ? .72:.24+.12*sin(t*1.6)
  chicks.forEach((animate,i)=>animate(t,max(0,fed-i*2),feeding===i,atHome))
 }
}

// Smaller silhouettes for the flock, with broad flight feathers and articulated wings.
function flyer(scene,rival){
 const body=new T.Group()
 const dark=rival?0x281e23:0x4a3021,light=rival?0xa74120:0xfff3d7
 scene.add(body)
 egg(body,dark,0,0,0,.185,.16,.52)
 egg(body,light,0,.06,-.41,.15,.14,.24)
 egg(body,0xe9a73c,0,.04,-.625,.066,.057,.12)
 egg(body,light,0,0,.53,.21,.045,.36)
 const wings=[]
 for(const side of [-1,1]){
  const wing=new T.Group()
  wing.scale.x=side
  body.add(wing);wings.push(wing)
  egg(wing,dark,.73,0,.015,.83,.091,.28)
  egg(wing,rival?0x8c3820:0x775539,.73,.045,-.085,.67,.061,.134)
  for(let i=0;i<6;i++){
   const tip=egg(wing,dark,1.46-i*.089,0,-.077+i*.081,.49-i*.024,.036,.08)
   tip.rotation.y=.12-i*.18
  }
 }
 body.scale.setScalar(rival?1.18:.83)
 body.visible=false
 return {body,pos:body.position,pose(t,effort){
  for(const wing of wings)wing.rotation.z=.08+(.09+effort*.46)*sin(t*9)
 }}
}

function flyTo(bird,goal,speed,dt){
 const dir=goal.clone().sub(bird.pos)
 const distance=dir.length()
 if(distance>.01){
  bird.pos.addScaledVector(dir,min(1,dt*speed/distance))
  const yaw=atan2(dir.x,-dir.z)
  const pitch=atan2(dir.y,hypot(dir.x,dir.z))
  bird.body.rotation.set(pitch,-yaw,0,'YXZ')
 }
 const land=height(bird.pos.x,bird.pos.z)
 bird.pos.y=max(bird.pos.y,.52,land+2)
 return bird.pos.distanceTo(goal)
}

export function makeFlock(scene){
 const hawk=flyer(scene,true)
 const young=[flyer(scene,false),flyer(scene,false)]
 let phase='idle',nextAttack=10,stageEnd=0,escape=new V()
 for(const bird of young){bird.guardReady=0;bird.huntReady=0}
 function settle(t){
  phase='idle';nextAttack=t+6
  hawk.body.visible=false
  for(const bird of young){
   bird.body.visible=false;bird.prey=null;bird.guarding=false
  }
 }
 function retreat(t,forward,side){
  phase='leaving';stageEnd=t+2.6
  escape=hawk.pos.clone().addScaledVector(forward,50).addScaledVector(side,60)
  escape.y+=46
 }
 function update(dt,t,player,yaw,speed,count,fish,onHit,onCatch,notify,spacing){
  const forward=new V(sin(yaw),0,-cos(yaw)),side=new V(cos(yaw),0,sin(yaw))
  const safe=player.distanceTo(home)<74
  if(phase==='idle'&&!safe&&t>=nextAttack){
   hawk.pos.copy(player).addScaledVector(forward,108).addScaledVector(side,36)
   hawk.pos.y=max(player.y+27,height(hawk.pos.x,hawk.pos.z)+22)
   hawk.body.visible=true;phase='pursuit';stageEnd=t+9
  }
  if(phase==='pursuit'){
   if(safe||t>=stageEnd)retreat(t,forward,side)
   else if(flyTo(hawk,player,33,dt)<52){
    // Commit to a line so a well-timed bank or dive avoids the strike.
    phase='strike';stageEnd=t+2.2
    escape=player.clone().addScaledVector(forward,speed*52/(speed+38))
   }
  }else if(phase==='strike'){
   if(safe)retreat(t,forward,side)
   else if(hawk.pos.distanceTo(player)<4.5){
    retreat(t,forward,side)
    onHit()
    return
   }else if(flyTo(hawk,escape,38,dt)<.5||t>=stageEnd){
    retreat(t,forward,side);notify('Hawk evaded',1.6)
   }
  }else if(phase==='leaving'){
   flyTo(hawk,escape,37,dt)
   if(t>=stageEnd){hawk.body.visible=false;phase='idle';nextAttack=t+12}
  }
  hawk.pose(t,.65)
  for(let i=0;i<count;i++){
   const bird=young[i],sign=i===0?-1:1
   const slot=player.clone().addScaledVector(forward,6).addScaledVector(side,sign*spacing)
   slot.y+=1.1+.55*sin(t*2+i*3)
   if(!bird.body.visible){
    bird.pos.copy(slot);bird.body.visible=true
   }
   const threatened=phase==='pursuit'||phase==='strike'
   if(!threatened)bird.guarding=false
   if(threatened&&t>=bird.guardReady&&!young.some(b=>b.guarding)&&bird.pos.distanceTo(player)<24){
    bird.guarding=true;bird.prey=null
   }
   if(bird.guarding){
    if(flyTo(bird,hawk.pos,64,dt)<6){
     retreat(t,forward,side);bird.guarding=false;bird.guardReady=t+22
     notify('Your young eagle drove the hawk away',2.2)
    }
   }else{
    if(bird.prey&&(bird.prey.wait>t||bird.pos.distanceTo(player)>86))bird.prey=null
    if(!bird.prey&&!threatened&&t>=bird.huntReady&&player.y<38){
     bird.prey=fish.find(f=>{
      if(f.wait>t||young.some(other=>other.prey===f))return false
      const offset=f.group.position.clone().sub(player)
      return offset.length()<48&&offset.dot(forward)>-10&&Math.abs(offset.dot(side))>6
     })
     if(bird.prey)bird.huntReady=t+10
    }
    if(bird.prey){
     if(flyTo(bird,bird.prey.group.position,44,dt)<2){
      onCatch(bird.prey);bird.prey=null
     }
    }else{
     const gap=bird.pos.distanceTo(slot)
     flyTo(bird,slot,speed+12+gap*.8,dt)
     if(gap<2)bird.body.rotation.set(0,-yaw,0,'YXZ')
    }
   }
   bird.pose(t+.37*i,bird.guarding ? .92:.32)
  }
 }
 return {update,settle,hawk,young,get phase(){return phase}}
}
