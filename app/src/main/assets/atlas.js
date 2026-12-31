let gl=false,mode=localStorage.atlasMode||'입체',autoZ=localStorage.autoZ!=='0',headingUp=localStorage.headingUp!=='0',nextJunction=Infinity
const xy=p=>[p[1],p[0]],limit=(x,a,b)=>Math.max(a,Math.min(b,x)),delta=(a,b)=>((b-a)%360+540)%360-180
function atlasStyle(){
 const layers=[{id:'night',type:'background',paint:{'background-color':'#e7e9ed'}}]
 const add=(id,type,sourceLayer,paint,extra={})=>layers.push({id,type,source:'city','source-layer':sourceLayer,paint,...extra})
 const zoom=(...a)=>['interpolate',['linear'],['zoom'],...a]
 const group=(...a)=>['in',['get','class'],['literal',a]]
 add('park','fill','landcover',{'fill-color':'#c9dfcf'})
 add('green','fill','landuse',{'fill-color':'#b7d9be'},{filter:group('park','cemetery','grass','forest','recreation_ground')})
 add('river','fill','water',{'fill-color':'#9bccea'})
 add('stream','line','waterway',{'line-color':'#8ec2dc','line-width':2})
 layers.push({id:'relief',type:'raster',source:'air',minzoom:13,paint:{'raster-opacity':.38,'raster-saturation':-.52,'raster-contrast':.14,'raster-hue-rotate':42}})
 add('base','fill','building',{'fill-color':'#d8dce2','fill-outline-color':'#d2d6db'},{minzoom:13})
 add('blocks','fill-extrusion','building',{'fill-extrusion-color':['interpolate',['linear'],['coalesce',['get','render_height'],4],0,'#f3f5f8',30,'#e4e7ec',100,'#d9e1ec'],'fill-extrusion-height':['coalesce',['get','render_height'],4],'fill-extrusion-base':['coalesce',['get','render_min_height'],0],'fill-extrusion-opacity':.78},{minzoom:14})
 const layout={'line-cap':'round','line-join':'round'}
 for(const [id,c,w,f] of [['minor','#ffffff',4,['!',group('motorway','trunk','primary','secondary','tertiary','rail','path')]],['major','#ffffff',7,group('primary','secondary','tertiary')],['express','#fff8de',10,group('motorway','trunk')]]){
 for(let b of [2,0])add(id+b,'line','transportation',{'line-width':zoom(9,.4+b*.15,13,w*.39+b*.5,16,w+b,19,5*w+b),'line-color':b?'#c6cbd2':c},{layout,filter:f})
 }
 layers.push({id:'photo',type:'raster',source:'air',layout:{visibility:'none'}},{id:'backup',type:'raster',source:'osm',layout:{visibility:'none'}})
 for(let [id,col,width] of [['shadow','#ffffff',13],['edge','#1654ba',10],['course',['get','shade'],6]])layers.push({id,type:'line',source:'journey',layout,paint:{'line-color':col,'line-width':width}})
 for(let [id,sourceLayer,z,size] of [['street','transportation_name',12,12],['town','place',5,15],['shop','poi',16,11]]){
 add(id,'symbol',sourceLayer,{'text-color':id==='shop'?'#42647a':'#303b4b','text-halo-color':'#ffffff','text-halo-width':1.7},{minzoom:z,layout:{'text-field':['coalesce',['get','name:ko'],['get','name'],''],'text-font':['Noto Sans Regular'],'text-size':size,'symbol-placement':id==='street'?'line':'point','text-padding':6}})
 }
 return {version:8,glyphs:'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',sources:{city:{type:'vector',url:'https://tiles.openfreemap.org/planet'},air:{type:'raster',tiles:['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],tileSize:256,maxzoom:19},osm:{type:'raster',tiles:['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],tileSize:256,maxzoom:19},journey:{type:'geojson',data:{type:'FeatureCollection',features:[]}}},layers}
}
function initMap(){
 try{
 map=new maplibregl.Map({container:'map',style:atlasStyle(),center:[126.3922,34.8118],pitch:(mode==='3D'||mode==='입체')?42:0,zoom:15.6,maxPitch:70,maxZoom:19,attributionControl:false,localIdeographFontFamily:'sans-serif',pixelRatio:Math.min(2,devicePixelRatio),fadeDuration:180})
 gl=true
 }catch(e){$('map').replaceChildren();$('credit').hidden=true;fallbackMap();note('3D 가속 미지원 · 평면 지도 사용');return}
 map.invalidateSize=()=>map.resize()
 map.addControl(new maplibregl.ScaleControl({maxWidth:65}),'bottom-left')
 new ResizeObserver(()=>map.resize()).observe($('map'))
 map.on('dragstart',()=>follow=false).on('rotatestart',e=>{if(e.originalEvent)follow=false}).on('zoomstart',e=>{if(e.originalEvent&&autoZ)toggleZoom()}).on('contextmenu',e=>{if(!e.originalEvent?.button||e.originalEvent.button===2){$('q').value='';pick([e.lngLat.lat,e.lngLat.lng])}})
 let fails=0
 map.on('error',e=>{console.log('지도',e.error?.message);if(e.sourceId==='air'&&mode==='항공'){note('항공사진 연결 실패 · 2D 전환');setMode('2D')}if(e.sourceId==='city'&&++fails>=2&&mode!=='항공'&&mode!=='기본'){setMode('기본');note('벡터 연결 실패 · 기본 지도로 전환')}})
 map.once('styledata',()=>{setMode(mode,false);if(trip)drawRoute(trip.r)})
 zoomLabel()
}
function drawRoute(r){
 let src=map.getSource('journey')
 if(!src)return
 let parts=[[r.points,'#2784ff'],...(r.colors||[]).filter(x=>x[0].length>1)]
 src.setData({type:'FeatureCollection',features:parts.map(([pts,shade])=>({type:'Feature',properties:{shade},geometry:{type:'LineString',coordinates:pts.map(xy)}}))})
 track={remove:()=>src.setData({type:'FeatureCollection',features:[]})}
}
function setMode(m,animate=true){
 mode=m;localStorage.atlasMode=m;put('style',m==='입체'?'3D':m==='3D'?'혼합':m)
 const photo=m==='항공',backup=m==='기본'
 for(let [id,visible] of Object.entries({relief:m==='3D',blocks:m==='3D'||m==='입체',photo,backup,street:!backup,town:!backup,shop:!backup&&!photo}))if(map.getLayer(id))map.setLayoutProperty(id,'visibility',visible?'visible':'none')
 $('credit').textContent=photo||m==='3D'?'Esri · Maxar · Earthstar · OpenFreeMap · © OSM':backup?'© OpenStreetMap contributors':'OpenFreeMap · OpenMapTiles · © OpenStreetMap'
 for(let id of ['town','street','shop'])if(map.getLayer(id)){
 map.setPaintProperty(id,'text-color',photo?'#fff':id==='shop'?'#42647a':'#303b4b')
 map.setPaintProperty(id,'text-halo-color',photo?'#19314b':'#fff')}
 map.easeTo({pitch:(m==='3D'||m==='입체')?42:0,bearing:headingUp?map.getBearing():0,duration:animate?650:0})
}
function layer(){mapOptions()}
function mapOptions(){
 if(!gl)return flatLayer()
 openPanel('지도 보기','<div class="grid"></div><small>두 손가락으로 회전하거나 위아래로 밀어 각도를 조절하세요. 현재 위치 버튼으로 추적을 재개합니다.</small>')
 for(let [m,label] of [['3D','3D 항공 혼합'],['입체','3D 벡터 건물'],['2D','2D 도로'],['항공','항공사진'],['기본','기본 지도']]){
 let b=document.createElement('button');b.textContent=label;b.className=m===mode?'on':'';b.onclick=()=>{sheet.close();setMode(m)};panel.firstChild.append(b)}
 row('진행 방향 위로',headingUp?'사용 중':'북쪽 고정',()=>{headingUp=!headingUp;localStorage.headingUp=+headingUp;map.easeTo({bearing:headingUp?motion.yaw:0});mapOptions()})
 row('속도별 자동 줌',autoZ?'사용 중':'수동',()=>{toggleZoom();mapOptions()})
}
function zoomLabel(){put('autoZoom',autoZ?'자동 줌':'수동 줌');$('autoZoom').classList.toggle('on',autoZ)}
function toggleZoom(){localStorage.autoZ=+(autoZ=!autoZ);zoomLabel()}
function manualZoom(n){if(autoZ)toggleZoom();n>0?map.zoomIn():map.zoomOut()}
function center(){follow=true;if(!pos){if(watch===null)toggleGPS();return note('GPS 수신 대기')}if(gl)map.easeTo({center:xy(pos),duration:420});else map.setView(pos,17)}
const motion={yaw:0}
function resetMotion(){cancelAnimationFrame(motion.raf);motion.shown=null;motion.rot=null;motion.target=null;motion.speed=0;motion.yaw=0}
function targetZoom(v,d){return Math.max(17.25-limit((v-10)/100,0,1)*3.1,d<220?16.65-limit(d/220,0,1)*1.1:0)}
function motionFix(p,c){
 let m=motion,t=performance.now(),first=!m.target||t-m.time>4500
 if(!gl){if(!pin)pin=navPin(p);pin.setLatLng(p);if(follow)map.setView(p,autoZ?Math.round(targetZoom(c.speed*3.6,Infinity))+1:map.getZoom());return}
 if(!pin){let el=document.createElement('div');el.className='rider';el.innerHTML='<div class="needle"></div>';pin=new maplibregl.Marker({element:el,subpixelPositioning:true}).setLngLat(xy(p)).addTo(map)}
 let d=first?0:dist(m.target,p),dt=first?1:Math.max(.1,(t-m.time)/1000)
 let v=limit(Number.isFinite(c.speed)?c.speed:d/dt,0,85)
 if(!first&&v<1&&d<Math.max(3,c.accuracy*.45)){p=m.target;v=0}
 let bearing=Number.isFinite(c.heading)&&v>1?c.heading:d>4&&v>1?Math.atan2((p[1]-m.target[1])*.82,p[0]-m.target[0])*180/Math.PI:m.yaw
 if(first||d>Math.max(150,dt*65)){m.p=p;m.yaw=bearing;m.speed=v;m.frame=t-16}
 m.time=t;m.target=p;m.direction=bearing;m.v=v
 if(first){cancelAnimationFrame(m.raf);m.raf=requestAnimationFrame(frame)}
}
function frame(t){
 const m=motion
 if(!m.target)return
 let dt=limit((t-m.frame)/1000,.001,.08),age=(t-m.time)/1000
 m.frame=t
 const blend=k=>1-Math.exp(-dt*k)
 m.speed+=((age>2?0:m.v)-m.speed)*blend(3)
 m.yaw+=delta(m.yaw,m.direction)*blend(5)
 const ahead=limit(age+.22,0,1.22)*m.v/111195,rad=m.direction*Math.PI/180
 const q=[m.target[0]+Math.cos(rad)*ahead,m.target[1]+Math.sin(rad)*ahead/Math.cos(m.target[0]*Math.PI/180)]
 m.p=m.p.map((x,i)=>x+(q[i]-x)*blend(4.6))
 if(!document.hidden&&!live&&!root.classList.contains('home')&&!$('garage').open){
 let z=map.getZoom(),b=map.getBearing()
 let z2=autoZ?targetZoom(m.speed*3.6,trip?nextJunction:Infinity):z
 let a=headingUp?m.yaw:0
 if(follow&&!map.isMoving()&&(dist(m.p,[map.getCenter().lat,map.getCenter().lng])>.03||Math.abs(delta(b,a))>.08||Math.abs(z2-z)>.005)){
 map.jumpTo({center:xy(m.p),bearing:b+delta(b,a)*blend(5),zoom:z+(z2-z)*blend(1.3)})
 }
 if(!m.shown||dist(m.p,m.shown)>.012){pin.setLngLat(xy(m.p));m.shown=m.p}
 let rot=m.yaw-map.getBearing()
 if(!Number.isFinite(m.rot)||Math.abs(delta(m.rot,rot))>.05){pin.setRotation(rot);m.rot=rot}
 }
 paintRoad(t)
 m.raf=requestAnimationFrame(frame)
}
function alignRoad(p,c){
 if(!trip||far||!follow||c.accuracy>28)return p
 const points=trip.points,cos=Math.cos(p[0]*Math.PI/180)
 let best=limit(c.accuracy*.85,4,13),match=p
 for(let i=Math.max(0,idx-3);i<Math.min(idx+45,points.length-1);i++){
 let a=points[i],b=points[i+1],x=(b[1]-a[1])*cos,y=b[0]-a[0]
 if(x*x+y*y<1e-14)continue
 if(c.speed>3&&Number.isFinite(c.heading)&&Math.abs(delta(c.heading,Math.atan2(x,y)*180/Math.PI))>45)continue
 let u=limit(((p[1]-a[1])*cos*x+(p[0]-a[0])*y)/(x*x+y*y),0,1)
 let q=[a[0]+u*y,a[1]+u*x/cos],d=dist(p,q)
 if(d<best){best=d;match=q}
 }
 return match
}
