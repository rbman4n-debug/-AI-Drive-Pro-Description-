const $=id=>document.getElementById(id),put=(id,t)=>$(id).textContent=t
let timer,map,tiles,style=0,follow=true,watch=null,pos,pin,goal,endPin,route,track,trip,seq=0,idx=0,far=0,last=0,lastSearch=0,said='',resumeGPS=false,stale
function note(s){put('toast',s);$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,3500)}
function say(t){if($('sound').classList.contains('on'))window.Drive?.say(t)}
function turn(t){put('turn',t);put('ht',t)}
function permit(n){if(!Drive.allowed(n===1))return note('설정에서 권한을 허용하세요');if(n===1&&!stream)camera();if(n===2&&watch===null)toggleGPS()}
function initMap(){
 if(!window.L)return note('지도 모듈 없음')
 map=L.map('map',{zoomControl:false,attributionControl:true}).setView([34.8118,126.3922],13)
 map.attributionControl.setPrefix(false);layer(true)
 map.on('dragstart',()=>follow=false).on('contextmenu',e=>pick([e.latlng.lat,e.latlng.lng]))
 new ResizeObserver(()=>map.invalidateSize()).observe($('map'))
}
function expand(){document.body.classList.toggle('big');map?.invalidateSize()}
function layer(first=false){
 if(!map)return
 if(tiles)map.removeLayer(tiles)
 if(!first)style=(style+1)%3
 $('map').classList.toggle('night',style===0);put('style',['야간','일반','위성'][style])
 tiles=L.tileLayer(style===2?'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}':'https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:style===2?'Esri · Maxar · Earthstar Geographics':'© OpenStreetMap contributors'}).addTo(map)
 tiles.once('tileerror',()=>note('지도 타일 연결을 확인하세요'))
}
function center(){if(!pos){if(watch===null)toggleGPS();return note('GPS 수신 대기')}follow=true;map?.setView(pos,17)}
function clearFix(){pos=null;put('speed','–');put('hs','–');put('fix','위치 미수신');pin?.remove();pin=null;if(trip)turn('GPS 대기')}
function toggleGPS(){
 if(watch!==null){navigator.geolocation.clearWatch(watch);watch=null;clearTimeout(stale);clearFix();$('gps').classList.remove('on');return}
 if(window.Drive&&!Drive.allowed(false))return Drive.ask(false)
 $('gps').classList.add('on');put('fix','수신 중')
 watch=navigator.geolocation.watchPosition(({coords:c})=>{
  clearTimeout(stale);stale=setTimeout(clearFix,15000)
  let fresh=!pos;pos=[c.latitude,c.longitude];let s=c.speed>=0&&c.speed!=null?Math.round(c.speed*3.6):'–'
  put('speed',s);put('hs',s);put('fix','GPS ±'+Math.round(c.accuracy)+' m')
  if(map){if(!pin)pin=L.circleMarker(pos,{radius:9,color:'white',fillColor:'#267bff',fillOpacity:1}).addTo(map)
  pin.setLatLng(pos);if(follow)map.setView(pos,fresh?16:map.getZoom(),{animate:false})}
  if(c.accuracy>65){turn('GPS 정확도 낮음');return}
  if(goal&&!trip&&!busy&&Date.now()-last>30000)calculate();else if(trip)update()
 },e=>{if(watch!==null)toggleGPS();note('GPS 오류 · 위치 설정 확인')},{enableHighAccuracy:true,timeout:20000,maximumAge:2000})
}
function spoken(s){$('q').value=s;searchPlace()}
async function json(url){let r=await fetch(url,{signal:AbortSignal.timeout(16000)});if(!r.ok)throw Error();return r.json()}
async function searchPlace(){
 let q=$('q').value.trim();$('q').blur();if(!q)return note('목적지를 입력하세요')
 let p=q.split(',').map(Number);if(p.length===2&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180)return pick(p)
 if(Date.now()-lastSearch<1500)return;lastSearch=Date.now()
 try{note('검색 중…');let a=await json('https://nominatim.openstreetmap.org/search?format=json&countrycodes=kr&limit=5&accept-language=ko&q='+encodeURIComponent(q))
 if(!a.length)return note('검색 결과 없음 · 지도를 길게 눌러 지정하세요')
 $('choices').replaceChildren();for(let x of a){let b=document.createElement('button');b.textContent=x.display_name;b.onclick=()=>{$('places').close();pick([+x.lat,+x.lon])};$('choices').append(b)}
 $('places').showModal();$('toast').hidden=true
 }catch{note('검색 실패 · 지도 길게 누르기 가능')}
}
let busy=false,arrow=''
function stopNav(){seq++;busy=false;trip=goal=null;track?.remove();endPin?.remove();arrow='';turn('목적지를 선택하세요');put('summary','경로 대기')}
function pick(p){stopNav();last=0;goal=p;follow=false;endPin=L.circleMarker(p,{color:'#ff805d',radius:9,fillOpacity:1}).addTo(map);map.setView(p,16);if(pos)calculate();else{turn('출발 위치 수신 대기');if(watch===null)toggleGPS()}}
const dist=(a,b)=>Math.hypot((a[0]-b[0])*111195,(a[1]-b[1])*111195*Math.cos(a[0]*Math.PI/180))
const fmt=m=>m>=1000?(m/1000).toFixed(1)+' km':Math.round(m)+' m'
async function calculate(){
 if(!pos||!goal||busy)return
 const token=++seq;busy=true;last=Date.now();turn('경로 계산 중…')
 try{
 let a=await json('https://router.project-osrm.org/route/v1/driving/'+[pos,goal].map(p=>p[1]+','+p[0]).join(';')+'?overview=full&geometries=geojson&steps=true')
 if(seq!==token)return
 let r=a.routes[0],points=[],steps=[]
 for(let s of r.legs[0].steps){steps.push({at:points.length,m:s.maneuver,name:s.name});for(let [x,y] of s.geometry.coordinates)points.push([y,x])}
 let rem=[0];for(let i=1;i<points.length;i++)rem.push(rem[i-1]+dist(points[i-1],points[i]))
 trip={points,steps,rem,r};idx=far=0;said='';track?.remove();track=L.polyline(points,{weight:7,color:'#388fff'}).addTo(map);map.fitBounds(track.getBounds(),{padding:[32,32]});follow=false;update()
 }catch(e){if(token===seq){turn('경로 실패 · 외부 지도 사용 가능');note('경로 서비스 또는 도로 연결 확인');last=Date.now()}}
 finally{if(seq===token)busy=false}
}
function update(){
 if(!pos||busy&&far>2)return
 let {points,steps,rem,r}=trip,best=Infinity,at=idx,t=0
 for(let i=Math.max(0,idx-6);i<points.length-1;i++){
 let a=points[i],b=points[i+1],x=(b[1]-a[1])*.82,y=b[0]-a[0],u=Math.min(1,Math.max(0,((pos[1]-a[1])*.82*x+(pos[0]-a[0])*y)/(x*x+y*y||1)))
 let d=dist(pos,[a[0]+u*y,a[1]+u*(b[1]-a[1])]);if(d<best){best=d;at=i;t=u}if(best<20&&i>at+90)break
 }
 if(best>70){arrow='';turn('경로 이탈 확인 중');if(++far>=3&&Date.now()-last>30000)calculate();return}
 far=0;idx=at;let done=rem[at]+t*(rem[at+1]-rem[at]),left=rem.at(-1)-done
 if(left<22&&dist(pos,goal)<60){stopNav();turn('목적지 도착');say('목적지에 도착했습니다');return}
 let s=steps.find(s=>rem[s.at]>done+6)||steps.at(-1),m=s.m,d=Math.max(0,rem[s.at]-done)
 let [icon,word]=m.type==='arrive'?['◎','목적지']:m.type.includes('roundabout')?['⟳','회전교차로 '+(m.exit||'')+'번 출구']:m.modifier==='uturn'?['↶','유턴']:m.modifier?.includes('left')?['↰','왼쪽']:m.modifier?.includes('right')?['↱','오른쪽']:['↑','직진']
 arrow=d<250?icon:'↑';turn(icon+' '+fmt(d)+' · '+word+' '+s.name.slice(0,16))
 let min=Math.ceil(r.duration*left/Math.max(1,rem.at(-1))/60),eta=new Date(Date.now()+min*60000)
 put('summary',fmt(left)+'  ·  '+min+'분  ·  '+eta.toTimeString().slice(0,5)+' 도착')
 let key=s.at+'/'+(d<60?1:d<300?2:3);if(key!==said){said=key;say(fmt(d).replace('km','킬로미터').replace('m','미터')+' 앞 '+word)}
}
window.sleepDrive=()=>{resumeGPS=watch!==null;if(resumeGPS)toggleGPS();if(stream)camera()}
window.wake=()=>{if(resumeGPS&&watch===null)toggleGPS();resumeGPS=false}
$('intro').showModal()
