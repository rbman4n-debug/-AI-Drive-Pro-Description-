let studio,bodyPaint,orbit={yaw:-.85,pitch:.34,radius:6.45},colorIndex=0
function garage(){
 if(+$('speed').textContent>2)return note('정차 후 열어 주세요')
 $('garage').showModal()
 if(!studio)try{buildCar()}catch(e){console.log(e.message);$('garage').close();note('3D 가속을 사용할 수 없습니다');return}
 renderCar()
}
function changePaint(){bodyPaint.color.set([0xa0adbf,0x263042,0x154576,0x762633,0xffffff][++colorIndex%5]);renderCar()}
function orbitReset(){orbit={yaw:-.85,pitch:.34,radius:6.45};renderCar()}
function renderCar(){
 const {renderer,cam,scene,box}=studio
 let w=box.clientWidth,h=box.clientHeight
 if(!w||!h)return
 if(renderer.domElement.width!==Math.floor(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h)
 cam.aspect=w/h;cam.updateProjectionMatrix()
 let {radius:r,yaw:a,pitch:p}=orbit
 r*=Math.max(1,1.65/cam.aspect)
 cam.position.set(r*Math.cos(p)*Math.cos(a),.75+r*Math.sin(p),r*Math.cos(p)*Math.sin(a));cam.lookAt(0,.75,0);renderer.render(scene,cam)
}
function buildCar(){
 const T=THREE,scene=new T.Scene(),cam=new T.PerspectiveCamera(33,1,.05,60),renderer=new T.WebGLRenderer({antialias:true,alpha:true}),box=$('showroom')
 renderer.setPixelRatio(Math.min(2,devicePixelRatio));box.append(renderer.domElement)
 const mat=(color,shine=32)=>new T.MeshPhongMaterial({color,shininess:shine,side:T.DoubleSide})
 bodyPaint=mat(0xa0adbf,90)
 const trim=mat(0xa8bbcc,100),black=mat(0x0b1018),rubber=mat(0x15181c,2),glass=mat(0x162837,100),red=new T.MeshBasicMaterial({color:0xff3440}),led=new T.MeshBasicMaterial({color:0xe1faff})
 function mesh(g,m,x=0,y=0,z=0){let o=new T.Mesh(g,m);o.position.set(x,y,z);scene.add(o);return o}
 const bar=(x,y,z,l,h,w,m)=>mesh(new T.BoxGeometry(l,h,w),m,x,y,z)
 function tube(points,r,m){mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),24,r,6,false),m)}
 function shell(rows,m){
 let v=[],ix=[],n=32
 rows.forEach(([x,y,h,w],i)=>{for(let j=0;j<n;j++){
 let t=j*2*Math.PI/n,f=a=>Math.sign(a)*Math.pow(Math.abs(a),.41)
 v.push(x,y+h*f(Math.sin(t)),w*f(Math.cos(t)))
 let k=i*n+j,l=i*n+(j+1)%n
 if(i)ix.push(k-n,k,l,l,l-n,k-n)
 }})
 for(let j=1;j<n-1;j++){let k=v.length/3-n;ix.push(0,j,j+1,k,k+j+1,k+j)}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();mesh(g,m)
 }
 shell([[-2.56,.61,.29,.78],[-2.42,.64,.39,.91],[-2,.65,.41,.958],[-1.4,.63,.42,.96],[0,.61,.414,.955],[1.4,.595,.395,.96],[2.24,.566,.343,.926],[2.54,.55,.264,.79]],bodyPaint)
 let roof=[[-1.87,1,.05,.83],[-1.14,1.16,.27,.79],[-.83,1.16,.324,.77],[.21,1.16,.311,.76],[.48,1.15,.265,.772],[1.4,.99,.018,.846]]
 shell(roof,glass)
 shell([[-1.21,1.412,.025,.68],[-.86,1.47,.034,.707],[.16,1.46,.026,.69],[.49,1.407,.018,.67]],bodyPaint)
 for(let s of [-1,1]){
 tube([[-1.85,1.03,.844*s],[-1.12,1.404,.726*s],[-.72,1.465,.69*s],[.31,1.436,.688*s],[1.36,1.003,.84*s]],.038,bodyPaint)
 tube([[-1.82,1.054,.85*s],[0,1.02,.84*s],[1.4,.99,.85*s]],.019,trim)
 tube([[-.38,1,.82*s],[-.37,1.28,.78*s],[-.38,1.445,.69*s]],.048,black)
 tube([[-1.76,1.04,.84*s],[-1.37,1.25,.8*s],[-1.1,1.42,.72*s]],.091,bodyPaint)
 bar(.89,1.04,s*.94,.22,.106,.24,bodyPaint)
 bar(0,.275,.936*s,2.75,.055,.04,trim)
 for(let x of [-1.23,-.14])bar(x,.868,s*.946,.189,.034,.037,trim)
 for(let x of [-1.5,1.5]){
 const wheel=(r,w,z,m)=>{let o=mesh(new T.CylinderGeometry(r,r,w,48),m,x,.376,s*z);o.rotation.x=Math.PI/2}
 wheel(.376,.25,.88,rubber);wheel(.288,.018,1.01,trim);wheel(.266,.02,1.014,black);wheel(.069,.03,1.034,trim)
 for(let i=0;i<10;i++){let a=i*.62832;bar(x+.161*Math.sin(a),.376+.161*Math.cos(a),s*1.03,.038,.222,.021,trim).rotation.z=-a+.12}
 }
 bar(2.466,.726,s*.644,.204,.14,.348,black)
 bar(2.492,.355,s*.644,.126,.091,.26,black)
 bar(2.557,.36,s*.644,.016,.014,.24,trim)
 tube([[2.55,.856,s*.49],[2.18,.918,s*.568],[1.4,.993,s*.64]],.009,trim)
 tube([[-1.92,.89,s*.93],[-1,.903,s*.948],[1,.89,s*.94],[1.98,.836,s*.925]],.01,trim)
 tube([[-.385,1.025,s*.83],[-.38,.91,s*.925],[-.37,.7,s*.953],[-.39,.36,s*.921]],.007,black)
 bar(2.571,.763,s*.66,.014,.027,.369,led)
 for(let j=0;j<6;j++)bar(2.572,.706,s*(.55+j*.043),.015,.045,.027,led)
 bar(-2.548,.817,.655*s,.06,.146,.426,black)
 for(let y of [.78,.85])bar(-2.584,y,.655*s,.019,.032,.407,red)
 bar(-2.52,.343,.627*s,.09,.08,.27,black)
 }
 bar(2.537,.554,0,.062,.571,.969,trim);bar(2.575,.554,0,.019,.519,.91,black)
 for(let i=0;i<9;i++)bar(2.59,.338+i*.054,0,.015,.012,.905,trim)
 for(let x of [2.615,-2.588])for(let i=0;i<4;i++)mesh(new T.TorusGeometry(.044,.007,8,30),trim,x,x>0?.712:.838,(i-1.5)*.066).rotation.y=Math.PI/2
 bar(-2.58,.62,0,.019,.146,.49,black)
 scene.add(new T.HemisphereLight(0xecf6ff,0x515c74,1.6))
 for(let [x,y,z] of [[3,6,3],[-4,3,-5]]){let l=new T.DirectionalLight(0xffffff,1.6);l.position.set(x,y,z);scene.add(l)}
 let shade=mesh(new T.CircleGeometry(1,64),new T.MeshBasicMaterial({color:0,transparent:true,opacity:.45}),0,.005,0);shade.rotation.x=-Math.PI/2;shade.scale.set(2.85,1.36,1)
 studio={renderer,cam,scene,box}
 const pointers=new Map(),gap=()=>{let [a,b]=pointers.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
 box.onpointerdown=e=>{box.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)}
 box.onpointermove=e=>{let prev=pointers.get(e.pointerId);if(!prev)return
 let d=pointers.size===2?gap():0;pointers.set(e.pointerId,e)
 if(d)orbit.radius=limit(orbit.radius*d/Math.max(1,gap()),4,13)
 else{orbit.yaw-=(e.clientX-prev.clientX)*.012;orbit.pitch=limit(orbit.pitch+(e.clientY-prev.clientY)*.008,.05,1.56)}
 renderCar()}
 box.onlostpointercapture=e=>pointers.delete(e.pointerId)
 box.onwheel=e=>{orbit.radius=limit(orbit.radius+e.deltaY*.008,4,13);renderCar();e.preventDefault()}
 new ResizeObserver(renderCar).observe(box)
}
