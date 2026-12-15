import * as T from './walk/three.js'

const {sin,cos,PI,abs,sqrt,max,min}=Math
const V=T.Vector3, tau=2*PI
const group=(parent,x=0,y=0,z=0)=>{
 const child=new T.Group()
 child.position.set(x,y,z)
 parent.add(child)
 return child
}

// All vanes attached to a joint share one geometry and a single draw call.
let quills
function featherMaterial(){
 if(quills)return quills
 const sheet=document.createElement('canvas')
 sheet.width=256;sheet.height=512
 const pen=sheet.getContext('2d')
 const gradient=pen.createLinearGradient(0,0,256,0)
 for(const [t,c] of [[0,'#fff8ed'],[.08,'#b3a595'],[.48,'#f8f8f4'],[.52,'#ae9c8f'],[.95,'#ded9d0'],[1,'#fff']])gradient.addColorStop(t,c)
 pen.fillStyle=gradient;pen.fillRect(0,0,256,512)
 for(let i=-120;i<540;i++)for(const s of [-1,1]){
  pen.strokeStyle=sin(i*312.3)>.1?'#47393066':'#fff8e940'
  pen.beginPath();pen.moveTo(128,i)
  pen.quadraticCurveTo(128+s*62,i+50,128+s*135,i+88+6*sin(i*.069))
  pen.stroke()
 }
 pen.fillStyle='#fff3cba8';pen.beginPath()
 pen.moveTo(123,0);pen.lineTo(128,492);pen.lineTo(133,0);pen.fill()
 const map=new T.CanvasTexture(sheet)
 map.anisotropy=4
 quills=new T.MeshStandardMaterial({map,vertexColors:true,roughness:.76,side:T.DoubleSide})
 return quills
}
function surface(parent,plumes=false){
 const xyz=[],uv=[],indices=[],rgb=[]
 return {
  grid(nx,ny,color,point){
   const c=new T.Color(color),start=xyz.length/3
   for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const u=i/nx,v=j/ny
    const [x,y,z,l]=point(u,v)
    xyz.push(x,y,z);uv.push(u,1-v);rgb.push(c.r*l,c.g*l,c.b*l)
    if(i&&j){
     const a=start+j*(nx+1)+i
     indices.push(a-nx-2,a-nx-1,a,a-nx-2,a,a-1)
    }
   }
  },
  finish(){
   const geo=new T.BufferGeometry()
   for(const [key,arr,size] of [['position',xyz,3],['uv',uv,2],['color',rgb,3]])
    geo.setAttribute(key,new T.Float32BufferAttribute(arr,size))
   geo.setIndex(indices);geo.computeVertexNormals()
   const mat=plumes?featherMaterial():new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.68})
   parent.add(new T.Mesh(geo,mat))
  }
 }
}

// Each station specifies longitudinal position, center height and both radii.
// Interpolate continuously between stations, from the bill back to the rump.
function contour(stations,v){
 const p=v*(stations.length-1),i=Math.floor(p),t=p-i
 const at=k=>stations[max(0,min(stations.length-1,k))]
 const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2)
 return b.map((n,j)=>n+.5*t*(c[j]-a[j]+t*(2*a[j]-5*n+4*c[j]-d[j]+t*(3*(n-c[j])+d[j]-a[j]))))
}
function loft(mesh,stations,color,rows=0){
 const ring=(v,a,out=0)=>{
  const [z,y,w,h]=contour(stations,v)
  return [(w+out)*cos(a),y+(h+out)*sin(a),z]
 }
 mesh.grid(28,stations.length*3,color,(u,v)=>[...ring(v,u*tau),.84+.16*sin(u*tau)])
 if(!rows)return
 for(let r=0;r<rows;r++)for(let i=0;i<24;i++){
  const mid=(i+.5*(r%2))*tau/24
  const variation=.94+.17*sin(53*i+3*r)
  mesh.grid(4,5,color,(u,v)=>{
   const edge=u*2-1,tip=sqrt(1-v**4)
   const t=.08+.83*(r+v*1.65*variation)/rows
   return [...ring(min(.993,t),mid+.184*edge*tip,.003+.012*v-.005*edge*edge),
    variation*(.59+.55*v+.25*v**6-.13*abs(edge))]
  })
 }
}
function vane(mesh,base,end,width,color,curve=0,rise=.02,split=0){
 const dx=end[0]-base[0],dz=end[2]-base[2],len=Math.hypot(dx,dz)
 mesh.grid(6,12,color,(u,v)=>{
  const edge=u*2-1
  const taper=(.76+.23*sin(PI*v))*sqrt(1-v**6)*(1-split*v**3)
  const w=width*edge*taper*.5+curve*v*v
  const arch=sin(PI*v)*rise+width*.11*(1-edge*edge)-.008*edge
  return [base[0]+dx*v+w*dz/len,base[1]+(end[1]-base[1])*v+arch,base[2]+dz*v-w*dx/len,
   .46+.77*v-.16*abs(edge)+.32*v**9+(u===.5?.16:0)]
 })
}
function talons(parent){
 const ankle=new T.Group()
 parent.add(ankle)
 const gold=new T.MeshStandardMaterial({color:0xeb9d28}),horn=new T.MeshStandardMaterial({color:0x272326})
 function tube(points,r,m){
  const path=new T.CatmullRomCurve3(points.map(p=>new V(...p)))
  ankle.add(new T.Mesh(new T.TubeGeometry(path,6,r,6),m))
 }
 for(const side of [-1,1]){
  const x=side*.092
  tube([[x,.155,.055],[x,.083,.041],[x,.021,0]],.022,gold)
  for(let i=-1;i<=2;i++){
   const dir=i===2?-1:1,end=x+(i===2?0:i*.057)
   tube([[x,.026,0],[end,.034,-dir*.062],[end,.014,-dir*.092]],.014,gold)
   tube([[end,.018,-dir*.086],[end,.014,-dir*.106],[end,-.009,-dir*.119]],.007,horn)
  }
 }
 return ankle
}
function anatomy(parent,hawk=false,chick=false){
 const torso=surface(parent,true)
 loft(torso,[[-.37,.035,.08,.077],[-.28,.018,.14,.139],[-.13,.001,.183,.17],[.08,.003,.166,.155],[.3,.019,.116,.091],[.52,.02,.044,.037],[.57,.03,.01,.01]],
  chick?0xad9f8e:hawk?0x693820:0x513628,13)
 torso.finish()
 const neck=group(parent,0,.044,-.306),head=group(neck)
 const crown=surface(head,true)
 loft(crown,[[-.319,.058,.019,.038],[-.266,.062,.088,.086],[-.183,.078,.116,.111],[-.088,.065,.135,.121],[.008,.022,.146,.133],[.109,-.009,.155,.14]],
  hawk?0x914522:chick?0xdfd6c1:0xfff6e3,11)
 crown.finish()
 const face=surface(head)
 loft(face,[[-.423,-.052,.002,.003],[-.431,-.008,.017,.027],[-.411,.038,.035,.045],[-.364,.066,.048,.045],[-.308,.073,.061,.047],[-.249,.067,.07,.064]],chick?0x514134:0xffb632)
 loft(face,[[-.404,.008,.006,.004],[-.359,.01,.038,.013],[-.285,.01,.062,.024],[-.236,.023,.071,.026]],chick?0x392c20:0xcc7911)
 for(const side of [-1,1]){
  function detail(c,x,y,z,w,h,d){
   face.grid(16,10,c,(u,v)=>[side*x+w*cos(tau*u)*sin(v*PI),y+h*cos(v*PI),z+d*sin(tau*u)*sin(v*PI),1])
  }
  detail(0x6c401c,.047,.079,-.36,.004,.006,.014)
  detail(0x251b17,.109,.101,-.211,.017,.024,.029)
  detail(chick?0x483427:0xe6a52e,.12,.101,-.214,.01,.018,.022)
  detail(0x07070b,.127,.101,-.216,.006,.012,.013)
  detail(0xffffff,.132,.107,-.221,.002,.003,.003)
  loftBrow(face,side,hawk)
 }
 face.finish()
 return {neck,head}
}
function loftBrow(mesh,side,hawk){
 mesh.grid(10,12,hawk?0x552e1d:0xfff8ec,(u,v)=>[
  side*(.076+.056*sin(v*2.5)+.012*cos(tau*u)),.116+v*.037+.012*sin(tau*u),-.288+.174*v,.7+.3*v])
}

// Airfoil, secondary flight feathers and three staggered rows of coverts.
function wing(parent,side,hawk){
 const mirror=group(parent)
 mirror.scale.x=side
 const shoulder=group(mirror,.105,.016,-.125)
 const wrist=group(shoulder,.92,.067,-.079)
 const inner=surface(shoulder,true),outer=surface(wrist,true)
 const brown=hawk?0x7a4426:0x513930
 inner.grid(24,22,brown,(u,v)=>{
  const a=u*tau
  return [v*.99,.069*v+.064*sin(a)*(1-.52*v*v),-.085*v+.075+(.17-.061*v)*cos(a),.87+.16*sin(a)]
 })
 for(let j=0;j<16;j++){
  const f=j/15
  vane(inner,[f*.88,.041+f*.06,-.074*f],[.09+1.07*f,-.044+f*.046,.51-.15*f+.053*sin(PI*f)],
   .14,j%2?0x392c27:0x45322b,.036,.04)
 }
 for(let r=0;r<4;r++)for(let j=0;j<19;j++){
  const f=(j+.4*(r%2))/19
  const x=.94*f,y=.055+f*.065+r*.007,z=-.081*f
  vane(inner,[x,y,z-.038],[x+.12+.091*f,y-.032,z+.395-r*.083+.02*sin(PI*f)],
   .104,[0x49352c,0x624332,0x674836,0x704f39][r],.012,.036)
 }
 inner.finish()
 // Long slotted outer primaries carry the most flex at the tips.
 const tips=[[.31,.48],[.46,.51],[.62,.505],[.78,.486],[.91,.42],[1.045,.34],[1.115,.22],[1.13,.095],[1.075,-.042],[.92,-.14],[.72,-.19]]
 for(let j=0;j<tips.length;j++){
  const [x,z]=tips[j],f=j/10
  vane(outer,[.24*f,.012,.09-.167*f],[x,.14*f-.06,z],.221,j%2?0x2e2421:0x362c2b,-.035,.02,.46*f)
 }
 for(let r=0;r<3;r++)for(let j=0;j<15;j++){
  const f=j/14
  vane(outer,[f*.35,.04+r*.014,-.09*f],[.14+.58*f-r*.079,.034,.39-.54*f-r*.052*(1-f)],.13,
   [0x49332b,0x583f32,0x634636][r],.01,.025)
 }
 outer.finish()
 return {shoulder,wrist,side}
}

export function eagle(hawk=false){
 const body=new T.Group(),{neck}=anatomy(body,hawk)
 const wings=[wing(body,-1,hawk),wing(body,1,hawk)]
 const tail=group(body,0,.009,.31),fan=surface(tail,true)
 for(let i=-6;i<=6;i++){
  const a=i*.061
  vane(fan,[.012*i,0,0],[.68*sin(a),-.06-.003*abs(i),.7*cos(a)],.091,hawk?0x984721:0xfffae9,0,.012)
 }
 fan.finish()
 const feet=talons(body)
 function pose(t,flap,dive=0,bank=0,pitch=0,pull=0,phase=t*11,reach=0){
  const spread=1-.59*dive+.21*pull+.12*abs(bank)
  tail.scale.x=spread
  tail.rotation.set(.03+pull*.25-.08*dive+.04*sin(phase)*flap,-bank*.21,bank*.25)
  neck.rotation.set(-pitch*.36,-bank*.39,bank*.52,'YXZ')
  feet.position.set(0,-.133-.213*reach,.29-.32*reach)
  feet.rotation.x=-1.19*(1-reach)
  for(const {shoulder,wrist,side} of wings){
   const wave=phase+.048*side
   const power=flap*(1-dive*.9)
   const roll=sin(wave)+.13*sin(2*wave)
   const bend=sin(wave-1.12)
   const trim=sin(t*2.1+side*.58)*.032+sin(t*4.71+side)*.014
   const tuck=dive*(.92+.04*sin(t*6))
   shoulder.rotation.set(.045-.12*power*cos(wave),-.46*tuck+.13*power*cos(wave),
    .106+trim+.68*power*roll-.18*tuck+.21*pull+side*bank*.11,'YZX')
   wrist.rotation.set(.1*bend*power,-1.05*tuck-.22*power*max(0,cos(wave)),
    -.13+.44*power*bend-.11*power+.18*tuck-.09*pull+trim,'YZX')
  }
 }
 return {body,pose}
}

// Reuse the flight anatomy at rest, rotating the chest upright while keeping
// the gaze level. Folded primaries lie alongside the rump instead of splaying.
export function roostBird(parent,chick=false){
 const bird=group(parent)
 const scale=chick?1.42:1.78
 const skeleton=group(bird)
 skeleton.scale.setScalar(scale)
 skeleton.rotation.y=PI
 const trunk=group(skeleton,0,.327,0)
 trunk.rotation.x=.94
 const {neck,head}=anatomy(trunk,false,chick)
 neck.rotation.x=-.94
 head.scale.setScalar(chick?1.04:.84)
 const feathers=surface(trunk,true)
 for(const side of [-1,1]){
  for(let row=0;row<4;row++)for(let i=0;i<11;i++){
   const f=i/10
   const y=.126-f*.234
   const d=chick ? .55:1
   const x=.144+.045*sin(PI*f)+row*.007
   const len=d*(.72-.16*row-.085*f+.12*sin(f*PI))
   // Fold this vane down the flank in the bird's body coordinates.
   feathers.grid(5,10,chick?0x897967:[0x2e2622,0x473127,0x614130,0x76533d][row],(u,v)=>{
    const q=2*u-1
    return [side*(x+.047*sin(v*PI)-.092*v*v-.013*q*q-.074*(f-.5)**2),
     y+.033*q*sqrt(1-v**6)+.068*v*v+.01*sin(PI*v),-.176+v*len,.51+.6*v+.19*v**7-.26*abs(q)]
   })
  }
 }
 if(!chick)for(let i=-4;i<=4;i++){
  vane(feathers,[i*.014,.005,.19],[i*.035,.115,.672-.005*abs(i)],.079,0xfbf0db)
 }
 feathers.finish()
 talons(skeleton)
 return {bird,head}
}
