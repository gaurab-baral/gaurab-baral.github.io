import * as T from './walk/three.js'
import {Water} from './walk/Water.js'
const {sin,cos,abs,max,min,floor}=Math
let seed=573
export const rand=()=> (seed=seed*16807%2147483647)/2147483647
const values=Float32Array.from({length:65536},rand)
const lerp=(a,b,t)=>a+(b-a)*t
function noise(x,z){
 const i=floor(x),j=floor(z),u=x-i,v=z-j,k=i+256*j
 return lerp(lerp(values[k&65535],values[(k+1)&65535],u),lerp(values[(k+256)&65535],values[(k+257)&65535],u),v)
}
export const river=z=>110*sin((z-550)*.006)+64*sin((z-550)*.012)
const size=4096,N=512,step=size/N,heights=new Float32Array((N+1)**2)
for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
 const x=i*step-size/2,z=j*step-size/2
 let d=abs(x-river(z))-(118+46*sin(.011*z)+60*noise(x/110,z/110))
 // Two side basins and a rocky island on the northern reach.
 d=min(d,Math.hypot((x-820)*.82,z+620)-310,Math.hypot(x+790,(z-550)*.69)-245)
 d=max(d,76-Math.hypot((x-river(-485))*1.35,(z+485)*.72))
 let rock=0
 for(let f=420;f>5;f/=2)rock+=f*(.5-abs(noise(x/f,z/f)-.5))
 const edge=max(abs(x),abs(z))
 heights[j*(N+1)+i]=max(-50,d*.19+min(1,max(0,d/320))*(rock-115)+
  (noise(x/36,z/36)-.5)*min(14,abs(d)*.22)+max(0,edge-1620)*(.31+rock*.001))
}
export function height(x,z){
 const a=T.MathUtils.clamp(x/step+N/2,0,N-.001),b=T.MathUtils.clamp(z/step+N/2,0,N-.001)
 const i=floor(a),j=floor(b),u=a-i,v=b-j,k=j*(N+1)+i,h=heights
 return u+v<1?h[k]*(1-u-v)+u*h[k+1]+v*h[k+N+1]:
 h[k+N+2]*(u+v-1)+(1-u)*h[k+N+1]+(1-v)*h[k+1]
}
export function valley(scene){
 const sun=new T.Vector3(-.69,.51,-.85).normalize()
 scene.fog=new T.FogExp2(0xb9d4de,.00069)
 scene.add(new T.HemisphereLight(0xd9efff,0xc4a784,1.45))
 const light=new T.DirectionalLight(0xffdfa3,2.45)
 light.position.copy(sun);scene.add(light)
 const sky=new T.Mesh(new T.SphereGeometry(4900,32,16),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 d;
 float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float noise(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec3 n=normalize(d);
 float s=max(0.,dot(n,normalize(vec3(-.69,.51,-.85))));
 vec3 c=mix(vec3(.75,.86,.92),vec3(.032,.24,.49),smoothstep(-.06,.58,n.y));
 vec2 p=n.xz/max(.04,n.y)*1.7;
 float a=0.,b=.52;
 for(int i=0;i<6;i++){a+=b*noise(p);p=p*2.07+3.;b*=.49;}
 c=mix(c,vec3(1.,.96,.88),smoothstep(.49,.79,a)*smoothstep(.01,.18,n.y));
 c+=vec3(1.,.68,.32)*(.52*pow(s,8.)+1.3*pow(s,140.)+4.*pow(s,3600.));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`
 }))
 scene.add(sky)
 const data=new Uint8Array(256*256*4)
 for(let i=0;i<data.length;i+=4){
  const n=128+rand()*127
  data.set([n,n,n,255],i)
 }
 const tex=new T.DataTexture(data,256,256)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(8,8)
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 const mat=new T.MeshLambertMaterial({vertexColors:true,map:tex})
 // Crossed evergreen crowns with individual branch silhouettes.
 const canvas=document.createElement('canvas')
 canvas.width=192;canvas.height=384
 const ctx=canvas.getContext('2d')
 let s=145
 const random=()=> (s=s*16807%2147483647)/2147483647
 function stroke(x,y,a,b,width,c){
  ctx.strokeStyle='rgb('+c+','+c+','+c+')';ctx.lineWidth=width
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke()
 }
 stroke(96,20,96,384,7,98)
 for(let i=0;i<160;i++){
  const y=322-i*2,sign=i%2?1:-1
  const len=(.25+.75*random())*(y*.24+6)
  const shade=130+random()*90
  stroke(96,y,96+sign*len,y+len*.35,4,shade)
  for(let j=0;j<52;j++){
   const u=j/52,x=96+sign*len*u,b=y+len*.35*u
   stroke(x,b,x+sign*random()*14,b+(random()-.43)*(9+len*.48),2+random()*3,shade+random()*35)
  }
 }
 const map=new T.CanvasTexture(canvas)
 map.anisotropy=4
 const treeMat=new T.MeshBasicMaterial({map,alphaTest:.39,side:T.DoubleSide})
 const pine=new T.PlaneGeometry(1,1),dummy=new T.Object3D()
 for(let row=0;row<8;row++)for(let col=0;col<8;col++){
  const cx=col*512-1792,cz=row*512-1792
  const geo=new T.PlaneGeometry(512,512,64,64).rotateX(-Math.PI/2)
  const pos=geo.attributes.position,colors=[]
  for(let i=0;i<pos.count;i++){
   const x=cx+pos.getX(i),z=cz+pos.getZ(i),h=height(x,z)
   pos.setY(i,h)
   const c=new T.Color(0x355639).lerp(new T.Color(0xb7b55f),noise(x/63,z/63))
   const slope=Math.hypot(height(x+5,z)-h,height(x,z+5)-h)
   c.lerp(new T.Color(0x706c60),T.MathUtils.smoothstep(h+12*slope,115,213))
   c.lerp(new T.Color(0xfafaff),T.MathUtils.smoothstep(h-13*slope+rand()*22,214,265))
   if(h<5)c.lerp(new T.Color(0xdabe8a),max(0,1-h/5))
   let shade=1
   for(let l=12;l<400;l*=1.6)if(height(x+sun.x*l,z+sun.z*l)>h+sun.y*l){shade=.52;break}
   c.multiplyScalar(shade*(.78+.33*rand()))
   colors.push(c.r,c.g,c.b)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
  const tile=new T.Mesh(geo,mat);tile.position.set(cx,0,cz);scene.add(tile)
  const trees=new T.InstancedMesh(pine,treeMat,5000)
  let count=0
  for(let i=0;i<2500;i++){
   const x=cx+rand()*512-256,z=cz+rand()*512-256,h=height(x,z)
   if(h<3||h>143||noise(x/86,z/86)<.29+rand()*.26)continue
   const tall=7+rand()*15,c=new T.Color(0x0d3125).lerp(new T.Color(0x546622),rand()*.64)
   for(let j=0;j<2;j++){
    dummy.position.set(x,h+tall*.40,z)
    dummy.rotation.y=x+j*Math.PI/2
    dummy.scale.set(tall*.55,tall*1.15,1)
    dummy.updateMatrix();trees.setMatrixAt(count,dummy.matrix);trees.setColorAt(count++,c)
   }
  }
  trees.count=count;if(count)scene.add(trees)
 }
 const pixels=new Uint8Array(256*256*4)
 for(let i=0;i<pixels.length;i+=4){
  const x=i/4%256*.02454,y=floor(i/1024)*.02454
  pixels.set([128+6*sin(8*x+3*sin(7*y))+rand()*4-2,128+10*cos(21*y+sin(7*x)*4)+rand()*4-2,255,255],i)
 }
 const normal=new T.DataTexture(pixels,256,256)
 normal.wrapS=normal.wrapT=T.RepeatWrapping
 normal.magFilter=normal.minFilter=T.LinearFilter;normal.needsUpdate=true
 const water=new Water(new T.PlaneGeometry(size,size),{waterNormals:normal,sunDirection:sun,
 sunColor:0xffefce,waterColor:0x008590,distortionScale:3.4,textureWidth:512,textureHeight:256,fog:true})
 water.rotation.x=-Math.PI/2
 water.material.uniforms.size.value=1.6
 water.material.fragmentShader=water.material.fragmentShader.replace('float rf0 = 0.3','float rf0 = 0.13').replace('vec3( 0.1 )','vec3( 0.01 )')
 scene.add(water)
 return (camera,t)=>{sky.position.copy(camera.position);water.material.uniforms.time.value=t}
}
