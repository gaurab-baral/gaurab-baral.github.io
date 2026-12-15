import * as T from './walk/three.js'
import {height,river} from './valley.js'

// Cull whole groups of small details instead of submitting every twig twice
// for the main view and the water reflection.
const detailBatches=[]
export function updateScenery(camera){
 for(const {batch,range} of detailBatches){
  batch.visible=batch.boundingSphere.center.distanceToSquared(camera.position)<range*range
 }
}
const V=T.Vector3
const {sin,cos,PI,hypot,min}=Math
let seed=234
const random=()=> (seed=seed*16807%2147483647)/2147483647
const sites=[
 ['Fire lookout',-187,670],['Beacon Island',17,-485],
 ['Sunstone Gate',152,938],['Highland circle',-1050,550]
]
export const landmarks=sites.map(([name,x,z])=>({name,pos:new V(x,height(x,z),z)}))

// Keep trees away from the structures, outcrops and the home opening.
export function clearing(x,z){
 return hypot(x+60,z-720)<11||landmarks.some(site=>hypot(x-site.pos.x,z-site.pos.z)<26)
}

function instances(scene,geometry,material){
 const cells=new Map(),dummy=new T.Object3D()
 return {
  add(pos,scale,color,rotation){
   dummy.position.copy(pos)
   dummy.scale.set(...scale)
   dummy.quaternion.copy(rotation||new T.Quaternion())
   dummy.updateMatrix()
   const cell=Math.floor(pos.x/380)+','+Math.floor(pos.z/380)
   if(!cells.has(cell))cells.set(cell,[])
   cells.get(cell).push([dummy.matrix.clone(),new T.Color(color)])
  },
  finish(){
   for(const entries of cells.values()){
    const batch=new T.InstancedMesh(geometry,material,entries.length)
   entries.forEach(([matrix,color],i)=>{
    batch.setMatrixAt(i,matrix)
    batch.setColorAt(i,color)
   })
    batch.computeBoundingSphere()
    detailBatches.push({batch,range:batch.boundingSphere.radius+(geometry.type==='DodecahedronGeometry'?510:1050)})
    scene.add(batch)
   }
  }
 }
}
function leaves(){
 // Radial stems and separated sprays preserve negative space at the edges.
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const c=canvas.getContext('2d')
 let state=61
 const rng=()=> (state=state*16807%2147483647)/2147483647
 function twig(x,y,angle,r,depth){
  const a=x+cos(angle)*r,b=y+sin(angle)*r
  c.strokeStyle='#565442'
  c.lineWidth=depth+.7
  c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()
  if(depth>0){
   for(let i=-1;i<=1;i++)twig(a,b,angle+i*.76+rng()*.42,r*(.49+rng()*.28),depth-1)
   return
  }
  const l=174+(256-b)*.24
  for(let j=0;j<35;j++){
   const t=rng()*6.28,dist=rng()*26
   const n=l+92*(rng()-.5)
   c.fillStyle='rgb('+n+','+n+','+n+')'
   c.beginPath();c.ellipse(a+dist*cos(t),b+dist*sin(t),3+rng()*7,2+rng()*3,t,0,PI*2);c.fill()
  }
 }
 for(let i=0;i<11;i++)twig(256,256,i*2.4,56+rng()*44,3)
 const map=new T.CanvasTexture(canvas)
 map.anisotropy=2
 return new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.41})
}

export function wilds(scene){
 const canvas=document.createElement('canvas')
 canvas.width=256;canvas.height=512
 const bark=canvas.getContext('2d')
 bark.fillStyle='#ddd';bark.fillRect(0,0,256,512)
 for(let i=0;i<12000;i++){
  const n=135+110*sin(i*13)
  bark.fillStyle='rgba('+n+','+n+','+n+',.37)'
  bark.fillRect(128+128*cos(i*3),256+256*sin(i*7.1),2+3*sin(i*7),3+23*cos(i*.75))
 }
 const grain=new T.CanvasTexture(canvas)
 grain.wrapT=T.RepeatWrapping;grain.repeat.y=4
 const timber=instances(scene,new T.CylinderGeometry(.74,1,1,8),new T.MeshLambertMaterial({map:grain}))
 const canopy=instances(scene,new T.PlaneGeometry(),leaves())
 const rock=instances(scene,new T.DodecahedronGeometry(1,0),new T.MeshStandardMaterial({flatShading:true}))
 const yAxis=new V(0,1,0)
 function log(a,b,r,color=0x594030){
  const dir=b.clone().sub(a)
  timber.add(a.clone().lerp(b,.5),[r,dir.length(),r],color,new T.Quaternion().setFromUnitVectors(yAxis,dir.normalize()))
 }
 const perches=[]
 function tree(x,z,species,angle){
  const base=new V(x,height(x,z)-1,z)
  const high=14+random()*10
  const top=base.clone().add(new V(.32,high,0))
  const tint=species===0?0x563d2b:0xaf9c75
  log(base,top,.46,tint)
  const crown=species===0?0x435d26:species===1?0xb19434:0xb45827
  for(let j=0;j<7;j++){
   const a=angle+2.4*j
   const spread=j<2?5.9:3.35
   const start=base.clone().lerp(top,.42+j*.078)
   const end=start.clone().add(new V(cos(a)*spread,1.6,sin(a)*spread))
   const joint=start.clone().lerp(end,.33)
   joint.y+=.98
   log(start,joint,.265,tint);log(joint,end,.206,tint)
   if(j<2){
    const pos=joint.clone().lerp(end,.68)
    pos.y+=.18
    perches.push({pos,base,angle:a,name:['Oak branch','Aspen branch','Maple branch'][species]})
   }
   const tip=end.clone().add(new V(cos(a)*.72,2.6,sin(a)*.72))
   log(end,tip,.082,tint)
   if(j<2){
    for(let k=0;k<3;k++){
     const center=tip.clone().add(new V(.36*sin(4*k),-.4*k,.34*cos(4*k)))
     canopy.add(center,[2.4,2,1],new T.Color(crown),new T.Quaternion().setFromEuler(new T.Euler(k*.4,k*.89,0)))
    }
    continue
   }
   for(let k=0;k<5;k++){
    const center=tip.clone().add(new V(random()*3-1.5,random()*2-1,random()*3-1.5))
    const radius=3.5+random()*3
    const color=new T.Color(crown).multiplyScalar(.48+random()*.62+j*.065)
    canopy.add(center,[radius,radius*.85,1],color,new T.Quaternion().setFromEuler(new T.Euler((random()-.5)*1.6,k*1.54,0,'YXZ')))
   }
  }
 }
 // Two accessible perches on each tree. Aspen and maple groves follow the banks.
 tree(-79,657,1,.54);tree(89,484,2,2.3)
 for(let i=0;i<4200;i++){
  const z=random()*3090-1545,x=river(z)+(random()-.5)*1050
  const h=height(x,z)
  if(h<2||h>108||clearing(x,z))continue
  const patch=sin(x*.015+z*.009)+sin(z*.029)
  if(patch<-.4&&random()<.72)continue
  tree(x,z,patch>.65?(patch>1.58?2:1):0,random()*2*PI)
 }
 for(let i=0;i<18500;i++){
  const z=random()*3200-1600,x=river(z)+(random()-.5)*950,h=height(x,z)
  if(h< -2||h>2.6&&h<135||clearing(x,z))continue
  const size=.32+random()**3*(h<3?2.2:5.5)
  rock.add(new V(x,h-.16,z),[size*1.4,size*.65,size],new T.Color(0x756d60).multiplyScalar(.62+random()*.61),
    new T.Quaternion().setFromEuler(new T.Euler(random()*.7,random()*6.28,0)))
 }
 const box=new T.BoxGeometry()
 function piece(group,geo,col,x,y,z,w,h,d){
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({color:col}))
  mesh.position.set(x,y,z);mesh.scale.set(w,h,d);group.add(mesh);return mesh
 }
 const groups=landmarks.map(site=>{
  const g=new T.Group();g.position.copy(site.pos);scene.add(g);return g
 })
 const [tower,island,gate,circle]=groups
 for(const s of [-1,1])for(const r of [-1,1]){
  const foot=tower.position.clone().add(new V(s*4,-9,r*4))
  log(foot,tower.position.clone().add(new V(s*3,18,r*3)),.43)
  log(tower.position.clone().add(new V(s*4,0,r*4)),tower.position.clone().add(new V(-s*3,18,r*3)),.23)
 }
 piece(tower,box,0x573723,0,18,0,12,.75,12)
 piece(tower,box,0x9d4528,0,20,0,8,4,8)
 piece(tower,box,0x264051,0,21,0,8.12,1.75,8.12)
 piece(tower,new T.ConeGeometry(7.8,3,4),0x563632,0,23,0,1,1,1).rotation.y=PI/4
 for(let i=0;i<6;i++){
  piece(island,new T.CylinderGeometry(4.5-i*.38,4.88-i*.38,6,24),i%2?0xa63022:0xf9e3c3,0,i*6,0,1,1,1)
 }
 piece(island,new T.CylinderGeometry(4.35,4.35,1,24),0x272b2b,0,33,0,1,1,1)
 const lamp=piece(island,new T.CylinderGeometry(2,2,4,12),0xffcd66,0,35,0,1,1,1)
 lamp.material.emissive.set(0xffae46)
 piece(island,new T.ConeGeometry(3.6,3,16),0x303035,0,38,0,1,1,1)
 for(let i=0;i<=16;i++){
  const a=i*PI/16
  const block=piece(gate,box,i%2?0x9a6140:0xcb915f,24*cos(a),9+24*sin(a),0,9,5,11+random()*3)
  block.rotation.z=a
 }
 for(const side of [-1,1])piece(gate,box,0xa5704c,side*24,-1,0,10,20,14)
 for(let i=0;i<15;i++){
  const a=i*PI*2/15
  const stone=piece(circle,box,0x787368,19*cos(a),3,19*sin(a),5,17+random()*4,4)
  stone.rotation.set(.1,-a,.17*random())
  if(i%2===0)piece(circle,box,0x807d73,19*cos(a+.21),12,19*sin(a+.21),5,2,12).rotation.y=-a-.21
 }
 timber.finish();canopy.finish();rock.finish()
 return perches
}

// Only populate the patch around a chosen ground landing.
export function meadow(scene){
 const patch=new T.Group()
 scene.add(patch)
 const blades=new T.BufferGeometry(),verts=[]
 for(let i=0;i<7;i++){
  const a=i*2.4,u=cos(a),v=sin(a),r=random()*.15
  verts.push(u*r-v*.016,0,v*r+u*.016,u*r+v*.016,0,v*r-u*.016,u*(r+.12),.14+random()*.23,v*(r+.12))
 }
 blades.setAttribute('position',new T.Float32BufferAttribute(verts,3));blades.computeVertexNormals()
 const grass=new T.InstancedMesh(blades,new T.MeshBasicMaterial({side:T.DoubleSide}),5600)
 const stones=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),new T.MeshLambertMaterial(),620)
 const dummy=new T.Object3D()
 patch.add(grass,stones)
 for(const group of [grass,stones])group.frustumCulled=false
 const mask=document.createElement('canvas');mask.width=mask.height=96
 const ctx=mask.getContext('2d'),grad=ctx.createRadialGradient(48,48,0,48,48,48)
 grad.addColorStop(0,'#00080cba');grad.addColorStop(1,'#00080c00')
 ctx.fillStyle=grad;ctx.fillRect(0,0,96,96)
 const contact=new T.Mesh(new T.PlaneGeometry(1.55,2.1,12,12).rotateX(-PI/2),new T.MeshBasicMaterial({
  map:new T.CanvasTexture(mask),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2
 }))
 patch.add(contact)
 patch.visible=false
 return pos=>{
  patch.visible=!!pos
  if(!pos)return
  const v=contact.geometry.attributes.position
  contact.position.set(pos.x+.1,0,pos.z+.24)
  for(let i=0;i<v.count;i++)v.setY(i,height(contact.position.x+v.getX(i),contact.position.z+v.getZ(i))+.012)
  v.needsUpdate=true;contact.geometry.computeBoundingSphere()
  for(const group of [stones,grass]){
   const grassy=group===grass
   for(let i=0;i<group.count;i++){
    const a=random()*PI*2,r=(grassy ? .43:.66)+random()**.76*9
    const x=pos.x+r*cos(a),z=pos.z+r*sin(a)
    const h=height(x,z)
    const scale=grassy?min(1,r*.69)*(.5+random()*1.05):.025+random()**5*.24
    dummy.position.set(x,h-(grassy ? .052:0),z)
    dummy.rotation.set(0,a,0)
    dummy.scale.set(scale,scale*(grassy?1:.54),scale)
    dummy.updateMatrix();group.setMatrixAt(i,dummy.matrix)
    const col=grassy?new T.Color(0x1e361a).lerp(new T.Color(0x928437),random()**2):new T.Color(0x807568)
    if(h>183)col.set(h>255?0xe7edea:0x665e47)
    group.setColorAt(i,col.multiplyScalar(.59+random()*.6))
   }
   group.instanceMatrix.needsUpdate=group.instanceColor.needsUpdate=true
  }
 }
}
