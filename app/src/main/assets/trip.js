const icons={home:"M2 11L12 3L22 11M5 10V21H10V15H14V21H19V10",map:"M2 5L9 3L15 6L22 3V19L15 22L9 19L2 21ZM9 3V19M15 6V22",audio:"M3 10V15H7L12 19V5L7 10ZM16 8Q20 12 16 16M19 5Q26 12 19 19",time:"M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M12 6V12L16 15",star:"M12 2L15 9L23 10L17 15L18 22L12 18L6 22L7 15L1 10L9 9Z",search:'M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0M15 15l6 6',mic:'M9 6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0ZM5 10a7 7 0 0 0 14 0M12 17v5',center:'M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0M12 1v5M12 18v5M1 12h5M18 12h5M14 12a2 2 0 1 1-4 0a2 2 0 1 1 4 0',pin:'M12 22Q4 14 4 10a8 8 0 1 1 16 0Q20 14 12 22M15 10a3 3 0 1 1-6 0a3 3 0 1 1 6 0',path:'M3 20h14a4 4 0 0 0 0-8H7a4 4 0 0 1 0-8h12M16 1l4 3-4 4',camera:'M2 7h5l2-3h6l2 3h5v13H2ZM16 13a4 4 0 1 1-8 0a4 4 0 1 1 8 0',scan:'M3 8V3h5M16 3h5v5M3 16v5h5M16 21h5v-5M3 12h18',car:'M3 18v-6l3-7h12l3 7v6ZM4 11h16M6 15h2M16 15h2M5 19v2M19 19v2',more:'M4 12h1M11 12h1M18 12h1',expand:'M4 9V4h5M15 4h5v5M4 15v5h5M15 20h5v-5'}
for(let b of document.querySelectorAll('[data-i]'))b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24"><path d="'+icons[b.dataset.i]+'"/></svg>')
const panel=$('panel'),sheet=$('sheet'),has=k=>!!window.Drive?.has(k),pending=new Map()
let uid=0,viewId=0,wx=null,wxTime=0,options=[],manual=false
function receive(i,code,raw){pending.get(i)?.(code,raw)}
function api(kind,data){return new Promise((ok,fail)=>{
 const id=++uid,t=setTimeout(()=>receive(id,0,null),22000)
 pending.set(id,(code,raw)=>{pending.delete(id);clearTimeout(t);try{if(!raw)throw Error(code);ok(JSON.parse(raw))}catch{fail(Error(kind+' '+code))}})
 Drive.request(id,kind,new URLSearchParams(data).toString().replaceAll('*','%2A'))
})}
function openPanel(title,html=''){put('title',title);panel.innerHTML=html;if(!sheet.open)sheet.showModal();sheet.scrollTop=0;return ++viewId}
function row(title,detail,fn,chosen=false){let b=document.createElement('button');b.className='row'+(chosen?' on':'');b.textContent=title;let s=document.createElement('small');s.textContent=detail;b.append(s);b.onclick=fn;panel.append(b)}
let cfg={fuel:'D047',km:10,price:0,hipass:false,mode:'ai',toll:null,weights:[.48,.23,.09,.2],...JSON.parse(localStorage.profile||'{}')}
function persist(){localStorage.profile=JSON.stringify(cfg)}
const fuels={D047:'경유',B027:'휘발유',B034:'고급휘발유',K015:'LPG'},modes={ai:'AI 추천',big:'큰길 우선',short:'최단 거리',fast:'빠른 길'}
function statusLine(){put('cost',has('kakao')?'카카오 키 등록 · 경로 조회 대기':'기본 지도 · 실시간 교통 미연결')}
statusLine()
function settings(){
 openPanel('Audi A8 D4  ·  차량 설정',`<div class="grid"><button onclick="sheet.close();goMap();layer()">지도 테마 전환</button><button onclick="sheet.close();mute()">안내 음성 전환</button></div><div class="grid"><label>유종<select id="fuel">${Object.entries(fuels).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')}</select></label>
 <label>실연비 (km/L)<input id="km" type="number" step="0.1" value="${cfg.km}"></label>
 <label>단가 (원/L)<input id="price" type="number" placeholder="직접 입력" value="${cfg.price||''}"></label>
 <label>수동 통행료 (원)<input id="toll" type="number" placeholder="미조회 시 사용" value="${cfg.toll??''}"></label></div>
 <label><input type="checkbox" id="hipass"> 하이패스 사용 · 1종 승용차</label>
 <small>초기 연비 10은 예시입니다. 유종을 바꾸면 단가를 다시 입력하세요. 통행료는 경로별 조회값을 먼저 사용합니다.</small>
 <h3>실시간 서비스</h3><small>키는 이 기기의 앱 전용 저장소에 저장됩니다. 공란은 유지, 삭제하려면 - 입력. 제공처의 이용 한도와 요금을 확인하세요.</small>
 <label>카카오 REST API 키 · ${has('kakao')?'등록됨':'미등록'}<input type="password" id="kakao" autocomplete="off" placeholder="길찾기 및 로컬 API"></label>
 <label>오피넷 인증키 · ${has('oil')?'등록됨':'미등록'}<input type="password" id="oil" autocomplete="off" placeholder="반경 내 주유소 API"></label>
 <div id="err"></div><button class="primary" onclick="saveSettings()">저장하고 적용</button>`)
 $('fuel').value=cfg.fuel;$('hipass').checked=cfg.hipass;$('fuel').onchange=()=>$('price').value=''
}
function saveSettings(){
 let km=+$('km').value,price=+$('price').value,toll=$('toll').value
 if(!(km>0&&km<=100&&price>=0&&price<=20000&&+toll>=0&&+toll<=1000000))return put('err','연비와 금액을 확인하세요')
 Object.assign(cfg,{km,price,toll:toll===''?null:+toll,fuel:$('fuel').value,hipass:$('hipass').checked});persist()
 for(let k of ['oil','kakao']){let x=$(k).value.trim();if(x)Drive.key(k,x==='-'?'':x)}
 sheet.close();statusLine();if(goal&&pos)refresh()
}
const won=n=>Math.round(n).toLocaleString('ko-KR')+'원'
function costs(r){
 const liters=r.distance/1000/cfg.km,fuel=cfg.price?liters*cfg.price:null,toll=r.toll??cfg.toll
 return {liters,fuel,toll,total:fuel!=null&&toll!=null?fuel+toll:null}
}
function expense(r){
 let c=costs(r)
 return c.liters.toFixed(1)+' L · '+(c.fuel==null?'유가 미입력':'유류비 '+won(c.fuel))+' · '+(c.toll==null?'통행료 미조회':(r.toll==null?'수동 톨비 ':'톨비 ')+won(c.toll))+(c.total==null?'':' · 편도 '+won(c.total))
}
function refresh(){seq++;busy=false;calculate()}
function routesPanel(){
 openPanel('경로 및 예상 비용',`<div class="grid">${Object.entries(modes).map(([k,v])=>'<button data-mode="'+k+'" class="'+(k===cfg.mode?'on':'')+'">'+v+'</button>').join('')}</div><small>AI는 시간·거리·비용·큰길 비율과 선택 이력을 이용합니다. 큰길은 도로명과 회전 수로 추정합니다. 이탈 시 또는 기본 추천에 유턴이 있으면 후보 중 거리가 짧은 길을 우선합니다. 카카오 교통은 약 3분마다 갱신합니다. 빨강 정체 · 주황 지체 · 노랑 서행 · 초록 원활 · 청록 미조회.</small>`)
 panel.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{cfg.mode=b.dataset.mode;persist();sheet.close();if(goal&&pos)refresh();else note(modes[cfg.mode]+' 선택')})
 for(let r of options)row((r===trip?.r?'✓ ':'')+r.label+' · '+fmt(r.distance)+' · '+Math.ceil(r.duration/60)+'분',expense(r)+' / '+r.source+' '+r.time+(r.bad?' · 악천후 구간':''),()=>{learn(r);selectRoute(r);sheet.close()},r===trip?.r)
 if(!options.length)row('목적지를 검색하세요','지도를 길게 눌러 지정할 수도 있습니다',()=>{sheet.close();focusSearch()})
 row('유종·연비 및 서비스 연결',fuels[cfg.fuel]+' · '+cfg.km+' km/L · '+(cfg.price?won(cfg.price)+'/L':'단가 미입력'),settings)
 if(goal){row('새로 탐색','교통·기상 새로고침',()=>{sheet.close();refresh()});row('안내 종료','',()=>{stopNav();sheet.close()})}
}
function anchor(){let c=map.getCenter();return pos||[c.lat,c.lng]}
const categories={AT4:['여행지','tourism','attraction|museum|viewpoint|theme_park'],FD6:['음식점','amenity','restaurant|fast_food'],OL7:['주유소','amenity','fuel'],CE7:['카페','amenity','cafe'],CS2:['편의점','shop','convenience'],PK6:['주차장','amenity','parking'],AC5:['숙소','tourism','hotel|motel|guest_house'],PM9:['약국','amenity','pharmacy']}
function nearby(){
 openPanel('주변 찾기','<small>검색 기준</small><select id="where"><option value="here">'+(pos?'현재 위치':'지도 중심')+'</option><option value="map">지도 중심</option>'+(goal?'<option value="end">목적지</option>':'')+'</select><div class="grid">'+Object.entries(categories).map(([k,v])=>'<button data-kind="'+k+'">'+v[0]+'</button>').join('')+'</div><small>반경 5 km · 주유소 가격은 오피넷 키 등록 시 조회합니다.</small>')
 panel.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{let c=map.getCenter();lookup(b.dataset.kind,$('where').value==='map'?[c.lat,c.lng]:$('where').value==='end'?goal:anchor())})
}
const katec='+proj=tmerc +lat_0=38 +lon_0=128 +k=0.9999 +x_0=400000 +y_0=600000 +ellps=bessel +towgs84=-115.8,474.99,674.11,1.16,-2.31,-1.63,6.43 +units=m +no_defs'
async function lookup(k,p,q=''){
 let id=openPanel(q?'검색 결과':categories[k][0],'조회 중…'),list=[],src='',warn=''
 if(k==='OL7'&&has('oil'))try{
 let [x,y]=proj4('EPSG:4326',katec,[p[1],p[0]])
 let a=await api('oil',{out:'json',x:x.toFixed(2),y:y.toFixed(2),radius:5000,sort:1,prodcd:cfg.fuel})
 list=a.RESULT.OIL.map(o=>({name:o.OS_NM,price:+o.PRICE>0?+o.PRICE:null,p:proj4(katec,'EPSG:4326',[+o.GIS_X_COOR,+o.GIS_Y_COOR]).reverse(),d:+o.DISTANCE})).sort((a,b)=>(a.price||Infinity)-(b.price||Infinity))
 src='오피넷 · '+fuels[cfg.fuel]+' · 가격순'
 }catch{warn='유가 조회 실패 · '}
 if(!list.length&&has('kakao'))try{
 let a=await api(q?'find':'near',{x:p[1],y:p[0],...(q?{query:q}:{category_group_code:k,radius:5000,sort:'distance'})})
 list=a.documents.map(o=>({name:o.place_name,d:+o.distance,p:[+o.y,+o.x],addr:o.road_address_name||o.address_name}));src='Kakao Local'
 }catch{warn+='카카오 연결 실패 · '}
 if(!list.length&&q){sheet.close();return searchPlace(true)}
 if(!list.length&&!q)try{
 let [,tag,val]=categories[k],a=await api('poi',{data:'[out:json][timeout:12];nwr(around:5000,'+p.join(',')+')["'+tag+'"~"^('+val+')$"];out center 100;'})
 list=a.elements.map(o=>{let t=o.center||o,pt=[t.lat,t.lon];return {name:o.tags.name||o.tags.brand||categories[k][0],p:pt,d:dist(p,pt)}}).sort((a,b)=>a.d-b.d);src='OpenStreetMap'
 }catch{warn+='주변 서비스 연결 실패'}
 if(id!==viewId)return
 panel.textContent=warn+src+(k==='OL7'&&!list.some(o=>o.price)?' · 가격 미조회':'')+(!list.length?' · 결과 없음':'')
 for(let o of list){row(o.name+(o.price?'   '+won(o.price)+'/L':''),fmt(o.d)+' · '+(o.addr||'목적지로 설정'),()=>{sheet.close();$('q').value=o.name;pick(o.p)})
 if(o.price){let b=document.createElement('button');b.textContent='이 단가 적용';b.onclick=()=>{cfg.price=o.price;persist();sheet.close();showCost();note(won(o.price)+'/L 저장')};panel.append(b)}}
 row('주변 메뉴','다른 분류 찾기',nearby)
}
const clock=()=>new Date().toTimeString().slice(0,5)
async function weather(p){
 let {current:w}=await api('sky',{latitude:p[0].toFixed(3),longitude:p[1].toFixed(3),current:'temperature_2m,weather_code,precipitation,wind_speed_10m',timezone:'Asia/Seoul'})
 let n=w.weather_code
 return {text:Math.round(w.temperature_2m)+'° '+(n>=95?'뇌우':n>=85||n>=70&&n<=79?'눈':n>=51?'비':n>=45?'안개':n>=2?'구름':'맑음'),detail:w.time.replace('T',' ')+' · 강수 '+w.precipitation+' mm · 풍속 '+w.wind_speed_10m+' km/h',bad:n>=45||w.wind_speed_10m>=40||w.precipitation>0}
}
async function forecast(show=false){
 if(!map)return
 if(!show&&Date.now()-wxTime<600000)return
 wxTime=Date.now()
 try{wx=await weather(anchor());put('sky',wx.text)}catch{wx=null;put('sky','날씨 미연결')}
 if(show){openPanel('날씨 · Open-Meteo');row(pos?'현재 위치':'지도 중심',wx?wx.text+' · '+wx.detail:'수신 실패',()=>forecast(true))
 if(trip)row('선택 경로 중간 지점',trip.r.sky?trip.r.sky.text+' · '+trip.r.sky.detail:'미조회',routesPanel)
 panel.append('현재 모델 추정치입니다. 비·눈·안개·강풍이 있는 후보는 AI 추천 순위에 반영합니다.')}
}
function normalize(points,steps,data){
 if(points.length<2||!data.distance)return null
 let rem=[0];for(let i=1;i<points.length;i++)rem.push(rem[i-1]+dist(points[i-1],points[i]))
 let turns=steps.filter(s=>/left|right|uturn/.test(s.m.modifier)).length
 let main=0;steps.forEach((s,i)=>{if(/대로|고속|순환로|국도|간선|Expressway|Motorway/i.test(s.name))main+=rem[steps[i+1]?.at??rem.length-1]-rem[s.at]})
 return {...data,points,steps,rem,time:clock(),big:Math.max(0,1-main/Math.max(1,rem.at(-1)))+.2*Math.min(1,turns*5000/data.distance),ut:steps.some(s=>s.m.modifier==='uturn')}
}
function fromOS(r,i){
 let points=[],steps=[]
 for(let s of r.legs[0].steps){steps.push({at:points.length,m:s.maneuver,name:s.name||''});for(let [x,y] of s.geometry.coordinates)points.push([y,x])}
 return normalize(points,steps,{distance:r.distance,duration:r.duration,label:'기본 '+(i+1),source:'OSRM · 교통 미반영'})
}
function fromK(r,label){
 let points=[],steps=[],colors=[],main=0
 for(let sec of r.sections){
 let starts=[]
 for(let road of sec.roads){
 starts.push(points.length);let pts=[]
 for(let i=0;i<road.vertexes.length;i+=2)pts.push([road.vertexes[i+1],road.vertexes[i]])
 points.push(...pts);if(/대로|고속|순환로|국도|간선/.test(road.name))main+=road.distance
 let col=['','#ff525b','#ff9532','#ffd251','#2cc999','','#a83050'][road.traffic_state]
 if(col)colors.push([pts,col])
 }
 for(let g of sec.guides){
 if(g.type===100||g.road_index<0||starts[g.road_index]==null)continue
 steps.push({at:starts[g.road_index],name:g.guidance||g.name||'',m:{type:'turn',modifier:({1:'left',2:'right',3:'uturn',5:'left',6:'right'})[g.type]||'straight'}})
 }
 }
 steps.push({at:points.length-1,name:'',m:{type:'arrive'}})
 let s=r.summary,o=normalize(points,steps,{distance:s.distance,duration:s.duration,toll:s.fare?.toll,label,source:'카카오 · 교통/통제',colors})
 if(o)o.big=1-main/s.distance+.2*Math.min(1,steps.length*2000/s.distance)
 return o
}
function rank(list,detour){
 let raw=list.map(r=>[r.duration,r.distance,costs(r).total??r.distance,r.big])
 let mins=raw[0].map((_,i)=>Math.min(...raw.map(a=>a[i]))),maxs=mins.map((_,i)=>Math.max(...raw.map(a=>a[i])))
 list.forEach((r,j)=>{
 r.x=raw[j].map((v,i)=>(v-mins[i])/Math.max(.01,maxs[i]-mins[i],.25*maxs[i]))
 r.score=r.x.reduce((n,x,i)=>n+x*cfg.weights[i],0)+(r.bad?.24:0)
 })
 let mode=detour?'short':cfg.mode
 return list.sort((a,b)=>({short:a.distance-b.distance,fast:a.duration-b.duration,big:a.big-b.big,ai:a.score-b.score})[mode]||a.duration-b.duration)
}
function learn(r){
 if(options.length<2)return
 let w=cfg.weights.map((v,i)=>Math.max(.04,v+.12*(options.reduce((n,a)=>n+a.x[i],0)/options.length-r.x[i])))
 cfg.weights=w.map(v=>v/w.reduce((a,b)=>a+b));persist()
}
async function calculate(detour=false){
 if(!pos||!goal||busy)return
 const token=++seq,start=pos,end=goal;busy=true;last=Date.now();if(!trip)turn('경로 비교 중…')
 try{
 let list=[]
 if(has('kakao')){
 const params={origin:start[1]+','+start[0],destination:end[1]+','+end[0],roadevent:0,road_details:true,car_type:1,car_hipass:cfg.hipass,car_fuel:cfg.fuel==='D047'?'DIESEL':cfg.fuel==='K015'?'LPG':'GASOLINE'}
 await Promise.all(['RECOMMEND','DISTANCE','TIME'].map(async(priority,i)=>{
 try{let a=await api('nav',{...params,priority,alternatives:i===0});for(let r of a.routes)if(r.result_code===0)list.push(fromK(r,['추천','최단','빠른'][i]))}catch{}
 }))
 }
 list=list.filter(Boolean)
 if(!list.length){
 if(has('kakao'))note('카카오 조회 실패 · 기본 경로로 전환')
 let a=await json('https://router.project-osrm.org/route/v1/driving/'+[start,end].map(p=>p[1]+','+p[0]).join(';')+'?overview=full&geometries=geojson&steps=true&alternatives=true')
 list=a.routes.map(fromOS).filter(Boolean)
 }
 if(!list.length)throw Error()
 list=list.filter((r,i)=>list.findIndex(t=>t.distance===r.distance&&t.duration===r.duration)===i)
 if(token!==seq)return
 const cache=new Map()
 await Promise.race([Promise.all(list.map(async r=>{
 let i=r.rem.findIndex(m=>m>=r.rem.at(-1)/2),p=r.points[i],key=p.map(n=>n.toFixed(2)).join()
 if(!cache.has(key))cache.set(key,weather(p).catch(()=>null))
 r.sky=await cache.get(key);r.bad=!!(r.sky?.bad||wx?.bad)
 })),new Promise(ok=>setTimeout(ok,4000))])
 if(seq!==token)return
 let priority=detour||(list.find(r=>r.label==='추천')||list[0]).ut
 options=rank(list,priority);busy=false;selectRoute(options[0]);if(priority)note('이탈·유턴 대안 중 최단 거리 우선')
 }catch(e){if(token===seq){turn('재조회 실패 · '+(trip?'이전 경로 유지':'외부 지도 사용 가능'));put('cost','연결 실패 · 정보 갱신 필요')}}
 finally{if(seq===token)busy=false}
}
function showCost(){
 if(!trip)return
 let r=trip.r,c=costs(r)
 put('cost',r.source+' '+r.time+' · '+(c.total==null?'비용 보기':won(c.total)))
}
function selectRoute(r){
 document.body.classList.add('guiding');goMap()
 let first=!trip
 trip={...r,r};idx=far=0;said='';track?.remove()
 if(gl){drawRoute(r);follow=true;showCost();update();return}
 track=L.layerGroup().addTo(map)
 L.polyline(r.points,{weight:9,color:'#092b3b'}).addTo(track)
 L.polyline(r.points,{weight:6,color:'#76e3e4'}).addTo(track)
 if(r.colors){let buckets={};for(let [pts,col] of r.colors)(buckets[col]??=[]).push(pts)
 for(let col in buckets)L.polyline(buckets[col],{weight:4,color:col}).addTo(track)}
 if(first){map.invalidateSize();map.fitBounds(L.latLngBounds(r.points),{paddingTopLeft:[60,53],paddingBottomRight:[70,95],animate:false});follow=true}
 showCost();update()
}
setInterval(()=>{if(document.hidden||!pos)return;forecast();if(trip&&has('kakao')&&Date.now()-last>179000&&!sheet.open)calculate()},15000)
