import * as T from './walk/three.js'

export function eagle(){
 const body=new T.Group(),wings=[]
 const ball=new T.SphereGeometry(1,20,12)
 function part(parent,color,x,y,z,a,b,c){
  const m=new T.Mesh(ball,new T.MeshStandardMaterial({color,roughness:.77}))
  m.position.set(x,y,z);m.scale.set(a,b,c);parent.add(m);return m
 }
 // The shaft and slanted barbs follow the UVs as each primary bends.
 const canvas=document.createElement('canvas')
 canvas.width=128;canvas.height=384
 const pen=canvas.getContext('2d')
 pen.fillStyle='#dfd8ce';pen.fillRect(0,0,128,384)
 for(let j=0;j<440;j++){
  for(const s of [-1,1]){
   pen.strokeStyle=j%3?'#5a42342e':'#fffbe770'
   pen.beginPath();pen.moveTo(64,j-45)
   pen.quadraticCurveTo(64+s*41,j-17,64+s*65,j+12*Math.sin(j*.042))
   pen.stroke()
  }
 }
 pen.fillStyle='#ffe7b599';pen.fillRect(62,0,4,384)
 const barbs=new T.CanvasTexture(canvas)
 barbs.anisotropy=4
 const plumage=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,map:barbs,roughness:.66})
 // Curved vanes with a raised shaft and a tapered end.
 function feather(parent,x,y,z,w,len,angle,color,tip=0){
  const geo=new T.PlaneGeometry(1,1,4,10),p=geo.attributes.position
  const colors=[]
  for(let i=0;i<p.count;i++){
   const u=p.getX(i)*2,t=.5-p.getY(i)
   const width=w*(.78+.25*Math.sin(t*3.14))*Math.sqrt(1-t**7)
   p.setXYZ(i,u*width*.5+.04*t*t,tip*t*t+.019*(1-u*u)+.018*Math.sin(t*3.14),t*len)
   const c=new T.Color(color).multiplyScalar((1-.32*Math.abs(u))*(.64+.58*t)+(u===0?.15:0))
   colors.push(c.r,c.g,c.b)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
  const m=new T.Mesh(geo,plumage)
  m.rotation.y=angle;m.position.set(x,y,z);parent.add(m)
 }
 for(let i=-6;i<=6;i++)feather(body,i*.015,-.03,.26,.115,.64-.002*i*i,i*.055,0xf8f1d9,-.045)
 for(const side of [-1,1]){
  const arm=new T.Group(),hand=new T.Group()
  arm.scale.x=side;body.add(arm);arm.add(hand);hand.position.set(.93,.07,-.15)
  wings.push({arm,hand})
  part(arm,0x473326,.54,.025,-.065,.59,.077,.225).rotation.y=.16
  part(hand,0x382920,.245,0,.08,.38,.055,.17).rotation.y=-.26
  for(let i=0;i<14;i++){
   const f=i/13
   feather(arm,.09+f*.86,.025+f*.054,-.072-f*.14,.155,.53-.075*f,.06+f*.4,0x31251f+i*0x010101,-.07)
  }
  for(let i=0;i<10;i++){
   const f=i/9
   feather(hand,.04+.33*f,0,-.028+.045*f,.157-.053*f,.51+.34*Math.sin(f*2.15),.43+1.22*f,0x211b1b,.025+.13*f*f)
  }
  for(let row=0;row<3;row++)for(let i=0;i<18;i++){
   const f=i/17
   feather(arm,.09+f*.86,.06+.058*f+row*.008,-.14-f*.12,.115,.42-row*.095,.12+f*.31, [0x533c2b,0x654831,0x735039][row],-.023)
  }
  for(let i=0;i<11;i++)feather(hand,.015+i*.038,.047,-.077+i*.005,.129,.355,.42+.081*i,0x4b3729,-.012)
  part(body,0xc48724,side*.076,-.105,.31,.036,.035,.112)
 }
 part(body,0x422e21,0,.02,0,.183,.154,.51)
 for(let i=-4;i<=4;i++)feather(body,i*.033,.156-i*i*.003,-.24,.082,.64-i*i*.009,-i*.022,0x513825,-.107)
 part(body,0xfffaeb,0,.089,-.405,.143,.141,.214)
 part(body,0xf2ad25,0,.066,-.613,.068,.062,.103).rotation.x=-.22
 for(const side of [-1,1])part(body,0x221912,side*.112,.123,-.506,.017,.019,.022)
 function pose(t,flap,dive){
  for(const {arm,hand} of wings){
   arm.rotation.z=.065+.045*Math.sin(t*2)+flap*.58*Math.sin(t*10)-dive*.2
   hand.rotation.z=-.11+flap*.48*Math.sin(t*10-.9)
   hand.rotation.y=-dive*.93
   arm.rotation.y=-dive*.53
  }
 }
 return {body,pose}
}
