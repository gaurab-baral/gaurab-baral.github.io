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
export const pines=[]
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
 // Western snowfields and weathered red terraces above the east basin.
 const west=T.MathUtils.smoothstep(-x,560,1400)
 const east=T.MathUtils.smoothstep(x,500,1220)
 const inland=T.MathUtils.smoothstep(d,35,235)
 const terrace=32*Math.tanh(3*sin(d*.037+noise(z/115,x/98)*2))
 const relief=inland*(west*(rock*.66-13)+east*(terrace-31)+
  T.MathUtils.smoothstep(z,790,1400)*(-rock*.25+28*sin(x*.026)*cos(z*.015)))
 heights[j*(N+1)+i]=max(-50,relief+d*.19+min(1,max(0,d/320))*(rock-115)+
  (noise(x/36,z/36)-.5)*min(14,abs(d)*.22)+max(0,edge-1620)*(.31+rock*.001))
}
export function height(x,z){
 const a=T.MathUtils.clamp(x/step+N/2,0,N-.001),b=T.MathUtils.clamp(z/step+N/2,0,N-.001)
 const i=floor(a),j=floor(b),u=a-i,v=b-j,k=j*(N+1)+i,h=heights
 return u+v<1?h[k]*(1-u-v)+u*h[k+1]+v*h[k+N+1]:
 h[k+N+2]*(u+v-1)+(1-u)*h[k+N+1]+(1-v)*h[k+1]
}
export function valley(scene){
 const sun=new T.Vector3(-.39,.265,-1.0).normalize()
 scene.fog=new T.FogExp2(0xb9cedc,.00079)
 scene.add(new T.HemisphereLight(0xcce4ff,0xffe1c0,1.37))
 const light=new T.DirectionalLight(0xffe2b4,3.1)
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
 float s=max(0.,dot(n,normalize(vec3(-.39,.265,-1.0))));
 vec3 c=mix(vec3(1.,.89,.72),vec3(.025,.175,.365),smoothstep(-.06,.58,n.y));
 vec2 p=n.xz/max(.04,n.y)*1.7;
 float a=0.,b=.52;
 for(int i=0;i<6;i++){a+=b*noise(p);p=p*2.07+3.;b*=.49;}
 c=mix(c,vec3(1.,.96,.88),smoothstep(.49,.74,a)*smoothstep(.01,.18,n.y));
 c+=vec3(1.,.68,.32)*(.43*pow(s,12.)+.71*pow(s,110.)+1.62*pow(s,1200.)+6.*smoothstep(.99984,.9999,s));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`
 }))
 sky.renderOrder=5
 scene.add(sky)
 // Tileable noise channels for rock ribs, vegetation patches, and fine grit.
 const data=new Uint8Array(512*512*4)
 for(let j=0;j<512;j++)for(let i=0;i<512;i++){
  let ridges=0,field=0,weight=.35
  for(let k=4;k<=256;k*=2){
   const x=i*k/512,z=j*k/512,u=x%1,v=z%1
   const a=floor(x),b=floor(z)
   const sample=(dx,dz)=>values[((a+dx)%k+257*((b+dz)%k)+k*11)&65535]
   const n=lerp(lerp(sample(0,0),sample(1,0),u),lerp(sample(0,1),sample(1,1),u),v)
   ridges+=weight*abs(n*2-1);field+=weight*n;weight*=.7
  }
  const p=4*(i+j*512)
  data[p]=min(255,ridges*316);data[p+1]=min(255,field*250)
  data[p+2]=values[(i+j*157)&65535]*255;data[p+3]=255
 }
 const tex=new T.DataTexture(data,512,512)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 const cover=document.createElement('canvas')
 cover.width=cover.height=3072
 const shadePen=cover.getContext('2d')
 shadePen.fillStyle='white';shadePen.fillRect(0,0,3072,3072)
 shadePen.scale(.75,.75);shadePen.translate(2048,2048)
 const shadows=new T.CanvasTexture(cover)
 shadows.flipY=false
 const loader=new T.TextureLoader()
 function tileMap(url){
  const texture=loader.load(url)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.anisotropy=4
  return texture
 }
 const rockAlbedo=tileMap('./textures/rock023_alb_ht.jpg')
 const rockNormal=tileMap('./textures/rock023_nrm_rgh.jpg')
 const grassAlbedo=tileMap('./textures/ground037_alb_ht.jpg')
 const mat=new T.MeshLambertMaterial({vertexColors:true})
 mat.onBeforeCompile=shader=>{
  shader.uniforms.crag={value:rockAlbedo}
  shader.uniforms.fissure={value:rockNormal}
  shader.uniforms.litter={value:grassAlbedo}
  shader.uniforms.strata={value:tex};shader.uniforms.shadeMap={value:shadows}
  shader.vertexShader='varying vec3 groundPos; varying vec3 slopeNormal;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   groundPos=(modelMatrix*vec4(position,1.)).xyz;
   slopeNormal=normal;
  `)
  shader.fragmentShader='uniform sampler2D crag, fissure, litter, strata; uniform sampler2D shadeMap; varying vec3 groundPos; varying vec3 slopeNormal;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 uv=groundPos.xz;
   vec3 macro=texture2D(strata,uv/368.).rgb;
   vec3 mid=texture2D(strata,uv/89.+macro.rg*.035).rgb;
   float h=groundPos.y;
   vec3 ribs=texture2D(strata,vec2(uv.x-uv.y*.43,h*2.35+uv.y*.54)/65.+mid.gr*.042).rgb;
   float rock=smoothstep(.12,.38,1.-slopeNormal.y+macro.r*.27+mid.r*.21-.17);
   float snow=smoothstep(208.,248.,h+42.*macro.r-105.*(1.-slopeNormal.y)-22.*mid.r);
   // Project the cliff material onto all three axes to avoid stretched
   // horizontal bands on steep slopes. The finer sample breaks up repetition.
   vec3 axis=pow(abs(normalize(slopeNormal)),vec3(5.));
   axis/=dot(axis,vec3(1.));
   vec3 p=groundPos/55.+vec3(mid.grg)*.055;
   vec3 wall=texture2D(crag,p.zy).rgb*axis.x+texture2D(crag,p.xy).rgb*axis.z+texture2D(crag,p.xz).rgb*axis.y;
   vec2 cut=vec2(uv.x+uv.y*.63,h+.48*uv.y)/16.;
   vec3 grain=texture2D(crag,cut).rgb;
   vec3 detail=texture2D(fissure,cut).xyz*2.-1.;
   float relief=clamp(.87+dot(detail,vec3(-.68,.76,.17)),.28,1.55);
   vec3 moss=texture2D(litter,uv/11.).rgb;
   vec3 grass=mix(diffuseColor.rgb,moss*moss*.69,.52)*(.47+mid.r*.94+macro.g*.36);
   grass*=.23+1.1*texture2D(litter,uv/49.).rgb;
   vec3 stone=wall*wall*(.64+macro.r*.32)*(grain*1.75+.11)*relief;
   stone*=mix(vec3(1.07,1.05,1.),vec3(1.7,.73,.44),smoothstep(450.,1050.,uv.x));
   float stoneWeight=max(rock,smoothstep(122.,215.,h+45.*(ribs.r-.5)));
   vec3 land=mix(grass,stone,stoneWeight);
   land=mix(land,vec3(.94,.965,1.)*(.64+.38*mid.g+.24*relief),snow);
   land=mix(vec3(.54,.43,.34)*grain*grain*1.8*relief,land,smoothstep(.1,4.9,h+macro.r*4.-1.));
   float treeShadow=texture2D(shadeMap,uv/4096.+.5).r;
   diffuseColor.rgb=land*mix(vec3(.29,.37,.5),vec3(1.),treeShadow);
  `)
 }
 // Crossed evergreen crowns with individual branch silhouettes.
 // Branch sprays projected into a reusable crown. Each whorl casts shade
 // on the one below it, leaving holes between the sunlit tips.
 const canvas=document.createElement('canvas')
 canvas.width=384;canvas.height=864
 const ctx=canvas.getContext('2d')
 let s=145
 const random=()=> (s=s*16807%2147483647)/2147483647
 function stroke(x,y,a,b,width,c){
  ctx.strokeStyle='rgb('+c+','+c+','+c+')';ctx.lineWidth=width
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke()
 }
 stroke(192,12,192,864,7,87)
 for(let i=0;i<44;i++){
  const t=i/44,y=38+698*t
  const wide=22+148*t**.73
  for(let k=0;k<7;k++){
   const angle=i*2.41+k*.89
   const len=wide*(.48+random()*.51),dx=sin(angle)*len
   const dy=(.17+.27*t+.2*cos(angle))*len-10
   const bright=125+53*cos(angle+.78)+37*(1-t)+random()*26
   stroke(192,y,192+dx,y+dy,2.5,76)
   for(let j=0;j<24;j++){
    const u=j/24,x=192+dx*u,b=y+dy*u+6*sin(Math.PI*u)
    const l=7+random()*19*(1.1-u*.68)
    const end=x+(j%2?1:-1)*l+dx*.072
    const ey=b+l*(random()*1.55-.52)-7*u
    const lightness=bright*(.53+u*.66)
    stroke(x,b,end,ey,2.1,lightness)
    for(let m=0;m<9;m++){
     const f=m/9
     stroke(x+(end-x)*f,b+(ey-b)*f,x+(end-x)*f+random()*8-4,b+(ey-b)*f+random()*13-7,1.2,lightness+random()*49)
    }
   }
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
   const c=new T.Color(0x384c2b).lerp(new T.Color(0xb9ae53),noise(x/63,z/63))
   const slope=Math.hypot(height(x+5,z)-h,height(x,z+5)-h)
   c.lerp(new T.Color(0x706c60),T.MathUtils.smoothstep(h+12*slope,115,213))
   c.lerp(new T.Color(0xfafaff),T.MathUtils.smoothstep(h-13*slope+rand()*22,214,265))
   if(h<5)c.lerp(new T.Color(0xdabe8a),max(0,1-h/5))
   let shade=1
   for(let l=12;l<400;l*=1.6)if(height(x+sun.x*l,z+sun.z*l)>h+sun.y*l){shade=.52;break}
   c.multiplyScalar(shade*(.82+.28*rand()))
   colors.push(c.r,c.g,c.b)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
  const tile=new T.Mesh(geo,mat);tile.position.set(cx,0,cz);scene.add(tile)
  const trees=new T.InstancedMesh(pine,treeMat,5000)
  let count=0
  for(let i=0;i<2500;i++){
   const x=cx+rand()*512-256,z=cz+rand()*512-256,h=height(x,z)
   if(h<3||h>143||noise(x/86,z/86)<.29+rand()*.26)continue
   if(Math.hypot(x+60,z-720)<10)continue
   pines.push({x,z})
   const tall=7+rand()*15,c=new T.Color(0x193f36).lerp(new T.Color(0x667337),rand()*.74)
   // Project each crown along the sun direction to the first rise in the slope.
   let reach=6
   for(;reach<tall/sun.y;reach+=5){
    if(height(x-reach*sun.x,z-reach*sun.z)>h+tall-reach*sun.y)break
   }
   shadePen.fillStyle='rgba(4,10,18,.65)'
   shadePen.beginPath()
   shadePen.moveTo(x-tall*.26,z+1)
   shadePen.lineTo(x-reach*sun.x,z-reach*sun.z)
   shadePen.lineTo(x+tall*.26,z-1)
   shadePen.fill()
   shadePen.beginPath()
   shadePen.arc(x,z,tall*.235,0,6.29)
   shadePen.fill()
   if(height(x+sun.x*85,z+sun.z*85)>h+sun.y*85+tall)c.multiplyScalar(.48)
   for(let j=0;j<2;j++){
    dummy.position.set(x,h+tall*.40,z)
    dummy.rotation.y=x+j*Math.PI/2
    dummy.scale.set(tall*.54,tall*1.13,1)
    dummy.updateMatrix();trees.setMatrixAt(count,dummy.matrix);trees.setColorAt(count++,c)
   }
  }
  trees.count=count;if(count)scene.add(trees)
 }
 // Derive normals from the slope of a periodic wave field at multiple scales.
 const pixels=new Uint8Array(256*256*4)
 for(let i=0;i<pixels.length;i+=4){
  const x=i/4%256*2*Math.PI/256,y=floor(i/1024)*2*Math.PI/256
  let u=0,v=0
  for(let k=1;k<=16;k++){
   const a=Math.round(4*sin(k*4)+k*.5),b=Math.round(3+k*1.47)
   const slope=cos(a*x+b*y+2*sin(x*3-k*y))*.012
   u+=slope*a/b;v+=slope
  }
  pixels.set([128+u*128,128+v*128,255,255],i)
 }
 const normal=new T.DataTexture(pixels,256,256)
 normal.wrapS=normal.wrapT=T.RepeatWrapping
 normal.magFilter=T.LinearFilter;normal.minFilter=T.LinearMipmapLinearFilter
 normal.generateMipmaps=true;normal.needsUpdate=true
 const water=new Water(new T.PlaneGeometry(size,size),{waterNormals:normal,sunDirection:sun,
 sunColor:0xffe2a5,waterColor:0x00637c,distortionScale:1.9,textureWidth:768,textureHeight:384,fog:true})
 water.rotation.x=-Math.PI/2
 water.material.uniforms.size.value=2.8
 const depth=new T.DataTexture(Uint8Array.from(heights,h=>min(255,max(0,-h*11))),N+1,N+1,T.RedFormat)
 depth.magFilter=depth.minFilter=T.LinearFilter;depth.needsUpdate=true
 water.material.uniforms.depthMap={value:depth}
 water.material.fragmentShader='uniform sampler2D depthMap;\n'+water.material.fragmentShader
  .replace('100.0, 2.0','540.0, 3.5')
  .replace('vec3 outgoingLight = albedo;',`
   float depth=texture2D(depthMap, worldPosition.xz/4104.+.5).r;
   depth=clamp(depth+noise.r*.34+noise.g*.22,0.,1.);
   vec3 shallow=mix(vec3(.13,.38,.29),vec3(.008,.235,.209),smoothstep(.0,.42,depth));
   vec3 lake=mix(shallow,vec3(.006,.075,.098),smoothstep(.19,1.,depth));
   float fresnel=.08+.75*pow(1.-theta,3.4);
   vec3 outgoingLight=mix(lake*(.67+diffuseLight*.53+noise.g*1.15),reflectionSample,fresnel)+specularLight*.81;
  `)
 scene.add(water)
 return (camera,t)=>{sky.position.copy(camera.position);water.material.uniforms.time.value=t}
}
