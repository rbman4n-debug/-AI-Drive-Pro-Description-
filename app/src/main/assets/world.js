try{
 const T=THREE,renderer=new T.WebGLRenderer({canvas:$('scene'),antialias:true,alpha:true}),world=new T.Scene(),eye=new T.PerspectiveCamera(44,1,.1,150)
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 world.fog=new T.FogExp2(0x243f57,.032)
 eye.position.set(0,5.6,9);eye.lookAt(0,0,-5)
 world.add(new T.HemisphereLight(0xe5f9ff,0x7283a4,2.1))
 let sun=new T.DirectionalLight(0xffffff,2.6);sun.position.set(6,8,2);world.add(sun)
 function box(group,x,y,z,w,h,d,color,glow=false){
 let mesh=new T.Mesh(new T.BoxGeometry(w,h,d),glow?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,metalness:.22,roughness:.38}))
 mesh.position.set(x,y,z);group.add(mesh);return mesh
 }
 box(world,0,-.11,-44,22,.2,108,0x192734)
 let marks=[]
 for(let x of [-5.6,-1.85,1.85,5.6]){
 if(Math.abs(x)>5)box(world,x,0,-44,.12,.02,108,0x91acbe)
 else for(let z=-90;z<8;z+=6)marks.push(box(world,x,0,z,.11,.02,3,0x93adc1))
 }
 function car(color){
 let g=new T.Group();world.add(g)
 box(g,0,.58,0,1.85,.72,4.35,color);box(g,0,1.04,.16,1.62,.57,2.61,0x182d42);box(g,0,1.34,.16,1.54,.09,2.12,color)
 for(let x of [-.86,.86])for(let z of [-1.37,1.37]){
 let m=new T.Mesh(new T.CylinderGeometry(.36,.36,.25,24),new T.MeshStandardMaterial({color:0x080b10}));m.rotation.z=Math.PI/2;m.position.set(x,.36,z);g.add(m)}
 for(let x of [-.61,.61])box(g,x,.77,2.19,.52,.1,.08,0xff3f50,true)
 box(g,0,.8,2.19,.74,.035,.04,0xff4354,true);box(g,0,.49,2.19,.43,.14,.025,0xdff5ff)
 return g
 }
 car(0xddeafa)
 let pool=Array.from({length:12},()=>car(0x6792bc)),lastFrame=0
 function frame(t){
 requestAnimationFrame(frame);if(live||document.hidden||t-lastFrame<16)return
 let el=$('view'),w=el.clientWidth,h=el.clientHeight;if(!w||!h)return
 if(eye.aspect!==w/h||renderer.domElement.clientWidth!==w||renderer.domElement.width!==Math.floor(w*renderer.getPixelRatio())){renderer.setSize(w,h,false);eye.aspect=w/h;eye.updateProjectionMatrix()}
 let delta=Math.min(100,t-lastFrame)*(Number($('speed').textContent)||0)/3600;lastFrame=t
 for(let m of marks){m.position.z+=delta;if(m.position.z>8)m.position.z-=102}
 let vehicles=objects.filter(o=>['car','truck','bus','motorcycle'].includes(o.class))
 pool.forEach((g,i)=>{let o=vehicles[i];g.visible=!!o;if(!o)return
 let [x,y,a,b]=o.bbox,z=Math.min(47,Math.max(5,1.55*v.videoWidth/a))
 g.position.set(((x+a/2)/v.videoWidth-.5)*z*1.3,0,-z)
 g.scale.set(1,['bus','truck'].includes(o.class)?1.75:1,1)})
 renderer.render(world,eye)
 }
 requestAnimationFrame(frame)
}catch(e){put('state','3D 미지원 · 카메라 모드 사용')}
