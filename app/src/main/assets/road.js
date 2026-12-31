// Navigation schematic only. GPS drives the distance travelled and the route polyline supplies curvature.
const roadCanvas=$('road'),roadCtx=roadCanvas.getContext('2d')
let roadTime=0,roadPhase=0,roadCurve=new Float32Array(65),lastRoute=null
function roadProfile(){
 if(!trip||!pos||far)return null
 let {points,rem}=trip,car=motion.target?motion.p:pos
 let a=points[idx],b=points[idx+1]
 if(!a||!b)return null
 let dx=(b[1]-a[1])*.82,dy=b[0]-a[0],u=limit(((car[1]-a[1])*.82*dx+(car[0]-a[0])*dy)/(dx*dx+dy*dy||1),0,1)
 let start=rem[idx]+u*(rem[idx+1]-rem[idx]),j=idx
 function sample(s){
  while(j<rem.length-2&&rem[j+1]<s)j++
  let f=limit((s-rem[j])/(rem[j+1]-rem[j]||1),0,1)
  return points[j].map((x,k)=>x+f*(points[j+1][k]-x))
 }
 let p=sample(start),q=sample(start+6)
 let theta=Math.atan2((q[1]-p[1])*.82,q[0]-p[0])
 j=idx
 return d=>{
  let r=sample(start+d)
  let x=((r[1]-p[1])*.82*Math.cos(theta)-(r[0]-p[0])*Math.sin(theta))*111195
  return Math.tanh(x/Math.max(2,d*.22))*.35*Math.min(1,d/24)
 }
}
function paintRoad(now,force=false){
 if(!force&&(now-roadTime<15||document.hidden||root.classList.contains('big')||root.classList.contains('home')))return
 const w=roadCanvas.clientWidth,h=roadCanvas.clientHeight
 if(!w||!h)return
 const dt=limit((now-roadTime)/1000,0,.09);roadTime=now
 let speed=motion.target?motion.speed:pos?Number($('speed').textContent)/3.6||0:0
 roadPhase=(roadPhase+dt*speed)%9
 const c=roadCtx,dpr=Math.min(2,devicePixelRatio)
 if(roadCanvas.width!==Math.round(w*dpr)||roadCanvas.height!==Math.round(h*dpr)){
 roadCanvas.width=Math.round(w*dpr);roadCanvas.height=Math.round(h*dpr)}
 c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h)
 const profile=roadProfile(),horizon=.32,anchor=.756,near=9,half=Math.min(w*.24,h*.26)
 const project=d=>near/(near+d)
 const zmin=project(125),zmax=(1-horizon)/(anchor-horizon)+.01
 let points=[]
 for(let i=0;i<=64;i++){
  let z=zmax-(zmax-zmin)*i/64,d=near/z-near
  let x=profile&&d>0?profile(d):0
  roadCurve[i]+=(x-roadCurve[i])*(lastRoute!==trip?1:1-Math.exp(-dt*5.5))
  points.push([w*(.5+roadCurve[i]),h*(horizon+z*(anchor-horizon)),half*z])
 }
 lastRoute=trip
 function band(l,r,fill){
  c.beginPath()
  for(let [x,y,b] of points)c.lineTo(x+l*b,y)
  for(let i=64;i>=0;i--){let [x,y,b]=points[i];c.lineTo(x+r*b,y)}
  c.closePath();c.fillStyle=fill;c.fill()
 }
 const grad=(top,bottom)=>{let g=c.createLinearGradient(0,h*.33,0,h);g.addColorStop(0,top);g.addColorStop(1,bottom);return g}
 band(-3.1,3.1,grad('#e2e5ea','#b4bac3'))
 band(-3.02,-2.96,'#fff');band(2.96,3.02,'#fff')
 band(-1,1,grad('#c6cbd2','#a8afb9'))
 if(profile){band(-.43,.43,'#529cff42');band(-.133,.133,'#1680ff');band(-.06,.06,'#69c0ff')}
 function lane(d,k){
 let z=project(d),f=limit((zmax-z)/(zmax-zmin)*64,0,63.999),i=f|0
 return [w*(.5+roadCurve[i]+(roadCurve[i+1]-roadCurve[i])*(f-i))+k*half*z,h*(horizon+z*(anchor-horizon))]
 }
 for(let k of [-1,1])for(let d=-roadPhase;d<120;d+=9){
 if(d+3.7< -3.3)continue
 c.fillStyle='#ffffff';c.beginPath()
 for(let [s,l] of [[d,-1],[d,1],[d+3.7,1],[d+3.7,-1]])c.lineTo(...lane(Math.max(-3.3,s),k+l*.033))
 c.fill()
 }
 const fade=c.createLinearGradient(0,h*.34,0,h*.51);fade.addColorStop(0,'#fafbfc');fade.addColorStop(1,'rgba(250,251,252,0)');c.fillStyle=fade;c.fillRect(0,0,w,h*.52)
 const spin=limit(roadCurve[39]*14,-6,6)
 $('sedan').style.transform='translateX(-50%) rotate('+spin+'deg)'
}
new ResizeObserver(()=>paintRoad(performance.now(),true)).observe(roadCanvas)
new MutationObserver(()=>{paintRoad(performance.now(),true);$('routeNote').textContent=trip&&pos&&!far?'경로 시각화':'Audi A8  ·  D4'}).observe($('turn'),{childList:true})
setInterval(()=>{if(!gl&&pos)paintRoad(performance.now())},50)
