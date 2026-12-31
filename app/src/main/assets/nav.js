const $=id=>document.getElementById(id),put=(id,t)=>$(id).textContent=t
let timer,map,tiles,style=0,follow=true,watch=null,pos,pin,goal,endPin,route,track,trip,seq=0,idx=0,far=0,last=0,lastSearch=0,said='',resumeGPS=false,stale
function note(s){put('toast',s);$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,3500)}
function say(t){if($('sound').classList.contains('on'))window.Drive?.say(t)}
function turn(t){put('turn',t);put('ht',t)}
function permit(n){if(!Drive.allowed(n===1))return note('설정에서 권한을 허용하세요');if(n===1&&!stream)camera();if(n===2&&watch===null)toggleGPS()}
function fallbackMap(){
 if(!window.L)return note('지도 모듈 없음')
 map=L.map('map',{zoomControl:false,attributionControl:true}).setView([34.8118,126.3922],14)
 map.attributionControl.setPrefix(false);flatLayer(true);boot()
 map.on('dragstart',()=>follow=false).on('contextmenu',e=>{$("q").value="";pick([e.latlng.lat,e.latlng.lng])})
 new ResizeObserver(()=>map.invalidateSize()).observe($('map'))
}
function expand(){root.classList.remove('mediaOpen');document.body.classList.toggle('big');map?.invalidateSize()}
function flatLayer(first=false){
 if(!map)return
 if(tiles)map.removeLayer(tiles)
 if(!first)style=(style+1)%3
 $('map').classList.toggle('night',style===0);put('style',['야간','일반','위성'][style])
 tiles=L.tileLayer(style===2?'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}':'https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:style===2?'Esri · Maxar · Earthstar Geographics':'© OpenStreetMap contributors'}).addTo(map)
 tiles.once('tileerror',()=>note('지도 타일 연결을 확인하세요'))
}
function clearFix(){resetMotion();arrow="";pos=null;put('speed','–');put('hs','–');put('fix','GPS 대기');pin?.remove();pin=null;if(trip){turn('GPS 대기');put('eta','위치 수신 대기')}}
function toggleGPS(){
 if(watch!==null){navigator.geolocation.clearWatch(watch);watch=null;clearTimeout(stale);clearFix();$('gps').classList.remove('on');return}
 if(window.Drive&&!Drive.allowed(false))return Drive.ask(false)
 $('gps').classList.add('on');put('fix','수신 중')
 watch=navigator.geolocation.watchPosition(({coords:c})=>{
  clearTimeout(stale);stale=setTimeout(clearFix,15000)
  if(!Number.isFinite(c.accuracy)||c.accuracy>65){clearTimeout(stale);clearFix();put('fix','위치 오차 큼');return}
  let fresh=!pos;pos=[c.latitude,c.longitude];let s=c.speed>=0&&c.speed!=null?Math.round(c.speed*3.6):'–'
  if(s>2){if(root.classList.contains('home'))goMap();$('garage').close()}
  put('speed',s);put('hs',s);put('fix','GPS ±'+Math.round(c.accuracy)+' m')
  if(fresh){wxTime=0;forecast()}
  motionFix(alignRoad(pos,c),c)
  if(goal&&!trip&&!busy&&Date.now()-last>30000)calculate();else if(trip)update()
 },e=>{if(watch!==null)toggleGPS();note('GPS 오류 · 위치 설정 확인')},{enableHighAccuracy:true,timeout:20000,maximumAge:2000})
}
function spoken(s){$("searchBox").close();$('q').value=s;searchPlace()}
async function json(url){let r=await fetch(url,{signal:AbortSignal.timeout(16000)});if(!r.ok)throw Error();return r.json()}
async function searchPlace(fallback=false){
 let q=$('q').value.trim();$('q').blur();if(!q)return note('목적지를 입력하세요')
 let p=q.split(',').map(Number);if(p.length===2&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180)return pick(p)
 if(!fallback&&Date.now()-lastSearch<1500)return;lastSearch=Date.now()
 if(!fallback&&has('kakao'))return lookup('',anchor(),q);try{note('검색 중…');let a=await json('https://nominatim.openstreetmap.org/search?format=json&countrycodes=kr&limit=5&accept-language=ko&q='+encodeURIComponent(q))
 if(!a.length)return note('검색 결과 없음 · 지도를 길게 눌러 지정하세요')
 $('choices').replaceChildren();for(let x of a){let b=document.createElement('button');b.textContent=x.display_name;b.onclick=()=>{$('places').close();pick([+x.lat,+x.lon])};$('choices').append(b)}
 $('places').showModal();$('toast').hidden=true
 }catch{note('검색 실패 · 지도 길게 누르기 가능')}
}
let busy=false,arrow=''
function stopNav(){document.body.classList.remove('guiding');options=[];statusLine();seq++;busy=false;trip=goal=null;track?.remove();endPin?.remove();arrow='';turn('목적지를 선택하세요');put('summary','경로 대기')}
function pick(p){goMap();stopNav();rememberPoint(p);last=0;goal=p;follow=false;endPin=gl?new maplibregl.Marker({color:"#ff7655"}).setLngLat(xy(p)).addTo(map):L.circleMarker(p,{color:'#ff805d',radius:9,fillOpacity:1}).addTo(map);if(gl)map.easeTo({center:xy(p),zoom:16});else map.setView(p,16);if(pos)calculate();else{turn('출발 위치 수신 대기');if(watch===null)toggleGPS()}}
const dist=(a,b)=>Math.hypot((a[0]-b[0])*111195,(a[1]-b[1])*111195*Math.cos(a[0]*Math.PI/180))
const fmt=m=>m>=1000?(m/1000).toFixed(1)+' km':Math.round(m)+' m'
function update(){
 if(!pos||busy&&far>2)return
 let {points,steps,rem,r}=trip,best=Infinity,at=idx,t=0
 for(let i=Math.max(0,idx-6);i<points.length-1;i++){
 let a=points[i],b=points[i+1],x=(b[1]-a[1])*.82,y=b[0]-a[0],u=Math.min(1,Math.max(0,((pos[1]-a[1])*.82*x+(pos[0]-a[0])*y)/(x*x+y*y||1)))
 let d=dist(pos,[a[0]+u*y,a[1]+u*(b[1]-a[1])]);if(d<best){best=d;at=i;t=u}if(best<20&&i>at+90)break
 }
 if(best>70){put('eta','경로 이탈 확인 중');arrow='';turn('경로 이탈 확인 중');if(++far>=3&&Date.now()-last>30000)calculate(true);return}
 far=0;idx=at;let done=rem[at]+t*(rem[at+1]-rem[at]),left=rem.at(-1)-done
 if(left<22&&dist(pos,goal)<60){stopNav();turn('목적지 도착');say('목적지에 도착했습니다');return}
 let s=steps.find(s=>rem[s.at]>done+6)||steps.at(-1),m=s.m,d=Math.max(0,rem[s.at]-done)
 let [icon,word]=m.type==='arrive'?['◎','목적지']:m.type.includes('roundabout')?['⟳','회전교차로 '+(m.exit||'')+'번 출구']:m.modifier==='uturn'?['↶','유턴']:m.modifier?.includes('left')?['↰','왼쪽']:m.modifier?.includes('right')?['↱','오른쪽']:['↑','직진']
 nextJunction=d;arrow=d<250?icon:'↑';turn(icon+' '+fmt(d)+' · '+(r.colors&&s.name?s.name:word+' '+s.name.slice(0,16)))
 let min=Math.ceil(r.duration*left/Math.max(1,rem.at(-1))/60),eta=new Date(Date.now()+min*60000)
 $('summary').replaceChildren(...[eta.toTimeString().slice(0,5)+' 도착',fmt(left)+'  ·  '+min+'분'].map(t=>{let l=document.createElement('span');l.textContent=t;return l}))
 put('eta',Array.from($('summary').children).map(e=>e.textContent).join('   ·   '))
 let key=s.at+'/'+(d<60?1:d<300?2:3);if(key!==said){said=key;say(fmt(d).replace('km','킬로미터').replace('m','미터')+' 앞 '+(r.colors&&s.name?s.name:word))}
}
window.sleepDrive=()=>{resumeGPS=watch!==null;if(resumeGPS)toggleGPS();if(stream)camera()}
window.wake=()=>{if(resumeGPS&&watch===null)toggleGPS();resumeGPS=false}
