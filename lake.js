const view=document.querySelector('canvas'), ctx=view.getContext('2d')
const layer=document.createElement('canvas'), g=layer.getContext('2d')
const tau=2*Math.PI, {sin,cos,abs,max,min,exp}=Math
let travel=0
let W,H,F,horizon,sunX,seed,pan=0,tilt=0,mode=1,dirty=true
const random=()=> (seed=seed*16807%2147483647)/2147483647
const clamp=(n,b)=>max(-b,min(b,n))
const palettes=[
 ['488ac5','abe3f1','fff2ca','93adcf','6887a5','335f76','164957','092e37','29778a','fffde0','f0ffff'],
 ['595386','e58691','ffcf8e','d78e93','996785','584769','342e50','191930','573958','fff8c6','ffbf9d'],
 ['0c1033','333678','9082ad','635e93','444676','242952','151939','090f28','142450','e2f5ff','969bd0']
].map(row=>row.map(v=>'#'+v))
function resize(){
 const scale=min(devicePixelRatio,2,2100/innerWidth)
 W=view.width=layer.width=Math.round(innerWidth*scale)
 H=view.height=layer.height=Math.round(innerHeight*scale)
 F=max(H,W*.65)
 dirty=true
}
onresize=resize
resize()
function polygon(c,color,...points){
 c.fillStyle=color;c.beginPath()
 for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
 c.fill()
}
function disc(c,x,y,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
}
function glow(c,x,y,r,color){
 const grad=c.createRadialGradient(x,y,0,x,y,r)
 grad.addColorStop(0,color);grad.addColorStop(1,color.slice(0,7)+'00')
 disc(c,x,y,r,grad)
}
function pine(x,y,h,color,c=g){
 const w=h*(.09+random()*.08)
 polygon(c,color,x-w*.11,y,x,y-h,x+w*.11,y)
 for(let j=0;j<25;j++){
  const f=(j+1)/28,b=y-h+h*f
  for(const s of [-1,1]){
   const d=w*s*(.1+f)*(.6+random()*.6)
   polygon(c,color,x,b-h*.13,x+d*.65,b-h*.03,x+d,b+h*.04,x+d*.42,b+h*.018,x+d*.6,b+h*.05,x,b+h*.02)
  }
 }
}
// Perspective projection, with the camera two units above the lake.
function project(x,y,z){
 return [W/2+F*((x-pan*2)/(z-travel)-pan*.35),horizon+F*(2-y)/(z-travel)]
}
function mountains(k,p){
 const z=90-k*20, color=p[k+3]
 const peaks=[[-.92,.31],[-.57,.32],[-.39,.225],[-.26,.28],[-.09,.13],[.14,.095],[.33,.21],[.47,.34],[.57,.29],[.82,.37],[1.1,.28]]
 const ridge=x=>max(.035,...peaks.map(([a,h])=>h-abs(x-a)*.95))
 const points=[]
 for(let i=-300;i<=300;i++){
  const x=i/200, u=x+k*.087-.1
  const noise=.018*sin(u*69)+.009*sin(183*u)+.014*random()
  const h=max(.025,ridge(u)*(1-k*.17)+noise)
  points.push([x,h])
 }
 // Broken rock faces descending from the ridgeline.
 for(let j=0;j<points.length-1;j++){
  const [x,h]=points[j], [v,b]=points[j+1]
  const a=project(x*z,h*z,z),d=project(v*z,b*z,z)
  const foot=project((x+.04*sin(x*44))*z,-1,z*.86)
  polygon(g,color,...a,...d,d[0]+2,horizon+F*.05,a[0]-2,horizon+F*.05)
  points[j].push(a,d,foot)
 }
 for(const [x,h,a,d,foot] of points.slice(0,-1)){
  const bright=(a[1]-d[1])*(x<0?-1:1)>0
  polygon(g,bright?p[10]+'38':'#21163518',...a,...d,...foot)
  if(h>.18 && k<2){
   const t=(h-.18)*random()*2.7
   polygon(g,p[10]+(bright?'ce':'60'),...a,...d,a[0]+(foot[0]-a[0])*t,a[1]+(foot[1]-a[1])*t)
  }
 }
}
function landscape(){
 seed=107
 const p=palettes[mode]
 horizon=H*(.56+tilt)
 sunX=W*.57-pan*F*.35
 const sy=horizon-H*.207
 const sky=g.createLinearGradient(0,0,0,horizon)
 ;[0,.58,1].forEach((s,i)=>sky.addColorStop(s,p[i]))
 g.fillStyle=sky;g.fillRect(0,0,W,H)
 if(mode===2)for(let i=0;i<600;i++)disc(g,random()*W,random()*horizon,random()*1.5,'#ffffffaa')
 glow(g,sunX,sy,H*.42,mode===1?'#ffb259ee':p[9]+'55')
 glow(g,sunX,sy,H*.17,p[9]+'99')
 disc(g,sunX,sy,H*.057,p[9])
 seed=217
 for(let i=0;i<95;i++){
  const x=random()*W-pan*F*.43,y=random()*horizon,w=F*random()*.14
  for(let j=0;j<9;j++){
   g.fillStyle=p[10]+'13';g.beginPath()
   g.ellipse(x+w*random(),y+random()*H*.012,w*random()*.6,H*.003*random(),-.025,0,tau);g.fill()
  }
 }
 for(let k=0;k<3;k++)mountains(k,p)
 glow(g,sunX,horizon,H*.32,p[2]+'88')
 function reflect(base){
  const y=min(H,Math.round(base))
  g.save()
  g.translate(0,2*y)
  g.scale(1,-1)
  g.drawImage(layer,0,0,W,y,0,0,W,y)
  g.restore()
 }
 reflect(horizon+F*.021)
 for(let k=0;k<5;k++){
  const z=[45,32,22,15,11][k],s=k%2?1:-1
  const color=p[min(7,5+Math.ceil(k/2))]
  for(let i=0;i<420;i++){
   const u=.025+k*.061+i*.0026
   const [x,y]=project(s*u*z,0,z)
   const h=F*(1-exp(-i*.08))*(.019+i*.0026*(.23+k*.034)+sin(u*25+k)*.012+sin(u*60)*.004)
   g.fillStyle=color;g.fillRect(x-F*.003,y-h,F*.006,h+2)
   if(i%2===0)pine(x,y-h+2,min(1,i/18)*F*(.005+random()*(.017+k*.008)),color)
  }
  reflect(project(0,0,z)[1])
 }
 dirty=false
}
let rings=[]
function frame(ms){
 const t=ms/1000,p=palettes[mode]
 if(dirty)landscape()
 const line=Math.round(horizon+F*.021)
 ctx.drawImage(layer,0,0)
 seed=9
 for(let y=line;y<H;y+=2){
  const d=(y-line)/H
  const dx=d*H*.042*(sin(y*.13+t*2)+random()-.5)
  ctx.drawImage(layer,0,y,W,2,dx-abs(dx),y,W+2*abs(dx),2)
 }
 const water=ctx.createLinearGradient(0,line,0,H)
 water.addColorStop(0,p[8]+'30');water.addColorStop(1,p[8]+'ee')
 ctx.fillStyle=water;ctx.fillRect(0,line,W,H-line)
 for(let i=0;i<1600;i++){
  const d=random(),light=i<400
  const x=light?sunX+(random()-random())*H*(.035+d*.14):random()*W
  const y=line+(H-line)*d
  ctx.fillStyle=light?p[9]+'9a':p[10]+'33'
  ctx.fillRect(x,y,(.002+d*.028)*H*random()*(1+sin(i+t*2)),1+d*1.5)
 }
 rings=rings.filter(r=>ms-r.time<2200)
 for(const r of rings){
  for(let j=0;j<3;j++){
   const age=(ms-r.time)/2200-j*.1
   if(age<=0)continue
   ctx.strokeStyle='rgba(255,244,212,'+(.8*(1-age))+')'
   ctx.beginPath();ctx.ellipse(r.x,r.y,H*.19*age,H*.045*age,0,0,tau);ctx.stroke()
  }
 }
 for(let i=0;i<7;i++){
  const x=((.28*W+i*F*.031+t*F*.009)%(W+F*.3))-F*.07-pan*F*.45
  const y=horizon-H*(.31+sin(i*8)*.023+i*.006)+H*.01*sin(t+i)
  const a=H*.009,b=a*sin(t*4+i)
  ctx.beginPath();ctx.moveTo(x-a,y-b);ctx.quadraticCurveTo(x-a*.4,y-a*.4,x,y+a*.25)
  ctx.quadraticCurveTo(x+a*.4,y-a*.4,x+a,y-b);ctx.strokeStyle=p[7];ctx.lineWidth=H*.0017;ctx.stroke()
 }
 // Near shore and trees occlude the reflected landscape.
 seed=19
 for(const s of [-1,1]){
  const edge=s<0?0:W
  const near=5/(5-travel)
  const anchor=edge-pan*F*.85*near
  for(let i=0;i<10;i++){
   const x=anchor+s*min(F,W*.68)*(random()*.31-.135)*near
   pine(x,H*(.93+tilt),H*(.28+random()*.54)*near,p[7],ctx)
  }
  for(let i=0;i<490;i++){
   const u=random()*.84-.34,x=anchor-s*u*min(F,W*.8),y=H*(.80+tilt+.51*u+.025*sin(u*21))
   const color=mode===0?'#092e37':'#100f23'
   ctx.fillStyle=color;ctx.fillRect(x,y,F*.045,H)
   const h=H*(.013+.065*random()),l=h*(random()-.5+.12*sin(t*1.6+u*10))
   polygon(ctx,color,x-3,y+6,x+l,y-h,x+3,y+6)
   if(i%6===0)disc(ctx,x+l,y-h,H*.0038,random()<.5?'#e7ab7a':'#ae83d5')
  }
 }
 for(let i=0;i<50;i++){
  const x=random()*W+12*sin(t+i),y=(.69+.31*random())*H+14*cos(i+t*.6)
  ctx.globalAlpha=.5+.5*sin(t*1.8+i)
  glow(ctx,x,y,H*.014,'#ffc55988');disc(ctx,x,y,H*.002,'#fff2a9')
 }
 ctx.globalAlpha=1
 requestAnimationFrame(frame)
}
view.onwheel=e=>{
 e.preventDefault()
 travel=clamp(travel-e.deltaY*.002,1)
 dirty=true
}
requestAnimationFrame(frame)
let drag
function move(dx,dy){
 pan=clamp(pan+dx,.44);tilt=clamp(tilt+dy,.07)
 dirty=true;document.querySelector('aside').style.opacity=0
}
view.onpointerdown=e=>{
 view.setPointerCapture(e.pointerId)
 drag={x:e.clientX,y:e.clientY,d:0}
}
view.onpointermove=e=>{
 if(!drag)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 drag.d+=abs(dx)+abs(dy)
 drag.x=e.clientX;drag.y=e.clientY
 if(drag.d>3)move(-dx/innerWidth,dy/innerHeight)
}
view.onpointerup=e=>{
 const y=e.clientY*H/innerHeight
 if(drag?.d<6&&y>horizon+F*.021)rings.push({x:e.clientX*W/innerWidth,y,time:performance.now()})
 drag=null
}
view.onpointercancel=()=>drag=null
onkeydown=e=>{
 if(e.key.startsWith('Arrow'))move(({ArrowLeft:-.04,ArrowRight:.04})[e.key]||0,({ArrowUp:.02,ArrowDown:-.02})[e.key]||0)
}
const choices=document.querySelectorAll('footer button')
choices.forEach((button,i)=>button.onclick=()=>{
 mode=i;dirty=true
 choices.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
})
const full=document.querySelector('#full')
if(!document.fullscreenEnabled)full.style.display='none'
full.onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
let audio
const sound=document.querySelector('#sound')
sound.onclick=async()=>{
 if(!audio){
  audio=new AudioContext()
  const source=audio.createBufferSource(),buffer=audio.createBuffer(1,audio.sampleRate*8,audio.sampleRate)
  const data=buffer.getChannelData(0)
  let sample=0
  for(let i=0;i<data.length;i++)data[i]=sample=sample*.976+.025*(Math.random()-.5)
  source.buffer=buffer;source.loop=true
  const gain=audio.createGain(),wind=audio.createOscillator(),depth=audio.createGain()
  gain.gain.value=.68;depth.gain.value=.29;wind.frequency.value=.125
  wind.connect(depth).connect(gain.gain);wind.start()
  source.connect(gain).connect(audio.destination);source.start()
 }
 const on=sound.getAttribute('aria-pressed')==='false'
 await (on?audio.resume():audio.suspend())
 sound.setAttribute('aria-pressed',on)
 document.querySelector('#waves').setAttribute('d',on?'M16 9q3 3 0 6m3-9q6 6 0 12':'m17 10 5 5m0-5-5 5')
}
