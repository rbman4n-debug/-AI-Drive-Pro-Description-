let garage=()=>note('3D 지원 확인 필요')
try{
const T=THREE,stage=$('scene'),renderer=new T.WebGLRenderer({canvas:stage,alpha:true,antialias:true,powerPreference:'high-performance'}),world=new T.Scene(),eye=new T.PerspectiveCamera(37,1,.08,180)
renderer.setPixelRatio(Math.min(2,devicePixelRatio))
world.fog=new T.FogExp2(0x506071,.029)
const group=(parent=world)=>{let g=new T.Group();parent.add(g);return g}
let sky=document.createElement('canvas');sky.width=1024;sky.height=512
let ctx=sky.getContext('2d'),grad=ctx.createLinearGradient(0,0,0,512)
for(let [p,c] of [[0,'#8598ae'],[.21,'#f5fbff'],[.32,'#c2d5ec'],[.41,'#4b596f'],[.48,'#ecfaff'],[.5,'#202735'],[.64,'#353c47'],[1,'#131720']])grad.addColorStop(p,c)
ctx.fillStyle=grad;ctx.fillRect(0,0,1024,512)
for(let x of [10,165,406,530,824]){ctx.fillStyle='#fff';ctx.fillRect(x,90,24,130);ctx.fillRect(x+32,90,6,130)}
let env=new T.CanvasTexture(sky);env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace;world.environment=env
world.add(new T.HemisphereLight(0xe4efff,0x758298,1.35))
let sun=new T.DirectionalLight(0xfff7e5,2.15);sun.position.set(4,8,3);world.add(sun)
function mat(color,metalness=.15,roughness=.42){return new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide})}
let flat=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide})
const silver=mat(0x8999ae,.83,.22),glass=mat(0x0b1521,.68,.18),trim=mat(0xdfe8ef,.95,.15),rubber=mat(0x0c0e12,.01,.8),black=mat(0x14171a),lamp=flat(0xff2134),ice=flat(0xd8f5ff),red=mat(0x860819,.5,.18)
function mesh(g,geo,m,x=0,y=0,z=0){let a=new T.Mesh(geo,m);g.add(a);a.position.set(x,y,z);return a}
function box(g,m,x,y,z,a,b,c){return mesh(g,new T.BoxGeometry(a,b,c),m,x,y,z)}
function stroke(g,m,pts,r=.012){let c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));return mesh(g,new T.TubeGeometry(c,Math.max(10,pts.length*4),r,6,false),m)}
function shell(g,m,rows,profile){
 const pts=[],ind=[],n=profile.length
 for(let [z,w,y,h] of rows)for(let [a,b] of profile)pts.push(w*a,y+b*h,z)
 for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){
 let a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;ind.push(a,b,a+n,b,b+n,a+n)}
 for(let i=2,k=(rows.length-1)*n;i<n;i++)ind.push(0,i,i-1,k,k+i-1,k+i)
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(ind);geo.computeVertexNormals();mesh(g,geo,m)
}
const body=[[-2.56,.72,.2,.54],[-2.49,.85,.17,.62],[-2.27,.935,.17,.69],[-1.8,.96,.16,.735],[-1.32,.968,.16,.765],[-.86,.969,.16,.78],[.3,.969,.16,.8],[1.5,.97,.16,.825],[2.14,.952,.18,.804],[2.42,.905,.21,.765],[2.53,.824,.245,.71],[2.55,.795,.27,.67]]
const roof=[[-1.35,.88,.89,.02],[-1.14,.874,.9,.121],[-.56,.812,.916,.437],[-.42,.79,.92,.485],[-.16,.788,.92,.516],[.42,.79,.93,.52],[.84,.798,.947,.476],[1.08,.81,.95,.397],[1.61,.85,.963,.098],[1.83,.857,.965,.018]]
function shellProfile(p){return [...p,...p.slice().reverse().map(([x,y])=>[-x,y])]}
function sedan(g,paint,detail){
 shell(g,paint,body,shellProfile([[.69,0],[.92,.06],[.968,.18],[.987,.6],[1,.77],[.995,.855],[.965,.92],[.86,.978],[.56,1]]))
 shell(g,glass,roof,shellProfile([[.97,0],[1,.09],[.946,.61],[.9,.89],[.854,.96],[.64,.99],[.32,1]]))
 shell(g,paint,roof.slice(2,7).map(([z,w,y,h])=>[z,w*.91,y+h-.033,.047]),shellProfile([[1,0],[.95,.66],[.75,.92],[.24,1]]))
 for(let s of [-1,1]){
  box(g,red,s*.59,.797,2.527,.461,.135,.049)
  stroke(g,lamp,[[s*.36,.828,2.557],[s*.74,.83,2.557],[s*.87,.84,2.46],[s*.933,.84,2.29]],.017)
  if(!detail)continue
  stroke(g,lamp,[[s*.38,.81,2.56],[s*.421,.762,2.561],[s*.762,.763,2.561],[s*.85,.78,2.482],[s*.925,.801,2.33]],.013)
  for(let j=0;j<9;j++)box(g,lamp,s*(.46+j*.034),.799,2.556,.011,.029,.008)
  stroke(g,paint,[[s*.882,.924,-1.31],[s*.739,1.325,-.57],[s*.696,1.411,-.34],[s*.692,1.436,.48],[s*.739,1.369,.896],[s*.846,.98,1.706]],.044)
  stroke(g,trim,[[s*.875,.941,-1.22],[s*.812,.954,.45],[s*.85,.99,1.51],[s*.744,1.33,.873],[s*.72,1.396,.43],[s*.716,1.375,-.34],[s*.871,.947,-1.22]],.012)
  let pillar=new T.BufferGeometry()
  pillar.setAttribute('position',new T.Float32BufferAttribute([[.704,1.405,.824],[.864,.973,1.39],[.863,.981,1.78],[.675,1.39,.91],[.683,1.398,.823],[.703,1.32,1.054],[.764,1.03,1.64],[.863,.981,1.78]].flatMap(([x,y,z])=>[s*x,y,z]),3))
  pillar.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);pillar.computeVertexNormals();mesh(g,pillar,paint)
  stroke(g,paint,[[s*.686,1.403,.83],[s*.724,1.253,1.218],[s*.774,.996,1.687]],.042)
  stroke(g,trim,[[s*.924,.77,-2.27],[s*.97,.782,-1.4],[s*.97,.805,.3],[s*.969,.828,1.53],[s*.944,.83,2.25]],.006)
  for(let z of [-.987,.235,1.32])stroke(g,black,[[s*.928,.939,z],[s*.971,.822,z+.032],[s*.965,.657,z+.021],[s*.948,.325,Math.min(z,1.03)]],.004)
  stroke(g,black,[[s*.816,.956,.195],[s*.727,1.405,.162]],.048)
  stroke(g,paint,[[s*.854,.98,1.56],[s*.755,1.309,.94]],.078)
  stroke(g,trim,[[s*.94,.282,-1.07],[s*.943,.28,.23],[s*.94,.282,1.07]],.019)
  stroke(g,trim,[[s*.873,.488,-2.44],[s*.94,.412,-2.23]],.016)
  stroke(g,paint,[[s*.806,.95,-.93],[s*.98,1,-.89]],.037)
  let mirror=mesh(g,new T.SphereGeometry(1,24,12),paint,s*1.01,1.022,-.9);mirror.scale.set(.134,.061,.116)
  for(let z of [.05,1.12])box(g,trim,s*.97,.843,z,.026,.032,.197)
  for(let z of [-1.486,1.508]){
   let wheel=group(g);wheel.position.set(s*.92,.365,z)
   let disc=(r,h,x,m)=>{let a=mesh(wheel,new T.CylinderGeometry(r,r,h,48),m,x);a.rotation.z=Math.PI/2;return a}
   disc(.373,.17,0,rubber);disc(.26,.025,s*.086,black);disc(.065,.03,s*.104,trim)
   let rim=mesh(wheel,new T.TorusGeometry(.25,.012,8,48),trim,s*.11);rim.rotation.y=Math.PI/2
   for(let j=0;j<7;j++){let a=j*Math.PI*2/7,b=box(wheel,trim,s*.112,.144*Math.cos(a),.144*Math.sin(a),.02,.196,.039);b.rotation.x=a+.14}
  }
  box(g,black,s*.64,.329,2.557,.32,.08,.043)
  stroke(g,trim,[[s*.49,.35,2.59],[s*.773,.35,2.59],[s*.77,.296,2.59],[s*.49,.296,2.59],[s*.49,.35,2.59]],.009)
  box(g,glass,s*.634,.678,-2.529,.383,.13,.062)
  stroke(g,ice,[[s*.46,.72,-2.57],[s*.68,.72,-2.57],[s*.826,.704,-2.5],[s*.916,.714,-2.29]],.016)
  for(let j=0;j<7;j++)box(g,ice,s*(.51+j*.04),.663,-2.566,.026,.04,.01)
 }
 if(!detail)return
 box(g,black,0,.486,-2.57,.88,.502,.065)
 for(let j=0;j<8;j++)box(g,trim,0,.275+.06*j,-2.609,.84,.013,.013)
 stroke(g,trim,[[-.48,.66,-2.607],[-.42,.749,-2.607],[.42,.749,-2.607],[.48,.66,-2.607],[.39,.234,-2.607],[-.39,.234,-2.607],[-.48,.66,-2.607]],.022)
 box(g,trim,0,.877,2.551,1.596,.019,.018);box(g,black,0,.562,2.558,.54,.145,.018)
 for(let i=0;i<4;i++)for(let z of [2.575,-2.635])mesh(g,new T.TorusGeometry(.046,.008,9,32),trim,(i-1.5)*.074,z>0?.786:.613,z)
 let plate=document.createElement('canvas');plate.width=512;plate.height=128;let c=plate.getContext('2d')
 c.fillStyle='#111820';c.fillRect(0,0,512,128);c.fillStyle='white';c.font='italic bold 94px sans-serif';c.textAlign='center';c.fillText('A8',256,97)
 mesh(g,new T.PlaneGeometry(.51,.125),new T.MeshBasicMaterial({map:new T.CanvasTexture(plate)}),0,.562,2.57)
 box(g,lamp,0,1.028,1.583,.56,.015,.044)
}
let hero=group();sedan(hero,silver,true)
const shadow=document.createElement('canvas');shadow.width=shadow.height=128;let sh=shadow.getContext('2d'),fade=sh.createRadialGradient(64,64,21,64,64,64);fade.addColorStop(0,'#000f');fade.addColorStop(1,'#0000');sh.fillStyle=fade;sh.fillRect(0,0,128,128)
let contact=mesh(hero,new T.PlaneGeometry(3.95,8.2),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadow),transparent:true,depthWrite:false}),0,.01,0);contact.rotation.x=-Math.PI/2
let road=group(),dashes=[]
box(road,mat(0x242a33,0,.89),0,-.12,-27,210,.21,210)
for(let x of [-5.5,-1.83,1.83,5.5]){
 if(Math.abs(x)>5){box(road,mat(0x808993),x,0,-27,.105,.015,140);box(road,mat(0x424852),x*1.13,.13,-27,.24,.32,140)}
 else for(let z=-80;z<25;z+=7)dashes.push(box(road,flat(0xb6c3d1),x,0,z,.112,.012,3.5))
}
let ribbon=box(road,new T.MeshBasicMaterial({color:0x1685ff,transparent:true,opacity:.38}),0,.004,-36,2.9,.005,70)
let other=group();sedan(other,mat(0x546172),false)
let pool=Array.from({length:8},()=>{let a=other.clone();world.add(a);return a});world.remove(other)
let phase=0,yaw=.19,target=.19,zoom=1,tilt=.41,show=false,points=new Map(),lastFrame=-100,width=0,height=0
garage=()=>{if(live)switchMode();show=!show;target=show?.88:0;tilt=show?.245:.415;zoom=show?1.24:1;$('car').classList.toggle('on',show)}
stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);points.set(e.pointerId,[e.clientX,e.clientY])}
stage.onpointermove=e=>{let old=points.get(e.pointerId);if(!old)return
 let next=[e.clientX,e.clientY],a=[...points.values()].find(v=>v!==old)
 if(!a){target-=(next[0]-old[0])*.012;tilt=Math.max(.11,Math.min(1.22,tilt+(next[1]-old[1])*.006))}
 else{let gap=p=>Math.hypot(p[0]-a[0],p[1]-a[1]);zoom=Math.max(.7,Math.min(1.72,zoom*gap(next)/Math.max(1,gap(old))))}
 points.set(e.pointerId,next)}
stage.onpointerup=stage.onpointercancel=e=>points.delete(e.pointerId)
stage.ondblclick=()=>{target=0;zoom=1;tilt=.415;show=false}
function frame(t){
 requestAnimationFrame(frame);if(live||document.hidden)return
 let w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return
 let kph=Number($('speed').textContent)||0
 if(kph>5){$("car").classList.remove("on");target=0;tilt=.44;zoom=1;show=false}
 if(t-lastFrame<(kph||points.size||Math.abs(target-yaw)>.001?15:70))return
 let dt=Math.min(100,t-lastFrame);lastFrame=t
 if(w!==width||h!==height){width=w;height=h;renderer.setSize(w,h,false);eye.aspect=w/h;eye.updateProjectionMatrix()}
 yaw+=(target-yaw)*.17
 let radius=(show?10.7:11.25)/zoom*Math.max(1,1.04/eye.aspect),z=show?0:-.92
 eye.position.set(Math.sin(yaw)*radius*Math.cos(tilt),.75+radius*Math.sin(tilt),z+Math.cos(yaw)*radius*Math.cos(tilt));eye.lookAt(0,show?.72:.78,z)
 ribbon.visible=!!trip&&!!pos&&!!arrow&&!show;road.visible=!show
 contact.position.y=.01
 for(let m of dashes){m.position.z+=dt*kph/3600;if(m.position.z>25)m.position.z-=105}
 let vehicles=objects.filter(o=>['car','truck','bus','motorcycle'].includes(o.class))
 pool.forEach((g,i)=>{let o=vehicles[i];g.visible=!!o&&!show;if(!g.visible)return
 let [x,y,a,b]=o.bbox,d=Math.min(47,Math.max(5.5,1.55*v.videoWidth/a));g.position.set(((x+a/2)/v.videoWidth-.5)*d*1.3,0,-d);g.scale.set(1,['bus','truck'].includes(o.class)?1.55:1,1)})
 renderer.render(world,eye)
}
requestAnimationFrame(frame)
}catch(e){console.error(e);put('state','3D 미지원 · 카메라 모드 사용')}
