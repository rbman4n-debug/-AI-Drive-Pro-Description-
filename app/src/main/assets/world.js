const root=document.body
function goMap(){root.classList.remove('home');map?.invalidateSize()}
function toggleHome(){if(+$('speed').textContent>2)return note('정차 후 열어 주세요');if(stream)camera();root.classList.toggle('home');if(!root.classList.contains('home'))map?.invalidateSize()}
function mute(){let on=$('sound').classList.toggle('on');localStorage.muted=on?'0':'1';note(on?'음성 안내 켜짐':'음성 안내 꺼짐')}
if(localStorage.muted==='1')$('sound').classList.remove('on')
function focusSearch(){goMap();$('searchBox').showModal();$('q').focus();$('q').select()}
function submitSearch(){if(!$('q').value.trim())return;$('searchBox').close();searchPlace()}
function navPin(p){
 let html='<div class="needle"></div>'
 return L.marker(p,{icon:L.divIcon({className:'vehicle',html,iconSize:[28,58]}),interactive:false,zIndexOffset:950}).addTo(map)
}
function boot(){
 L.control.scale({position:'bottomleft',imperial:false,maxWidth:74}).addTo(map)
 map.on('contextmenu',()=>{$('q').value=''})
}
function access(n){return JSON.parse(localStorage.getItem(n)||'[]')}
function keep(n,p,label){let list=access(n).filter(x=>dist(x.p,p)>20);list.unshift({p,label});localStorage.setItem(n,JSON.stringify(list.slice(0,20)))}
function coords(p){return p.map(n=>n.toFixed(5)).join(', ')}
function rememberPoint(p){keep('history05',p,$('q').value.trim()||coords(p))}
function locations(fav){
 const n=fav?'stars05':'history05',list=access(n)
 openPanel(fav?'즐겨찾기':'최근 목적지')
 if(fav){
 const c=map.getCenter(),p=goal||[c.lat,c.lng]
 let line=document.createElement('div');line.id='saveField'
 let box=document.createElement('input');box.placeholder=goal?'목적지 이름':'지도 중심 이름';box.maxLength=45
 let add=document.createElement('button');add.textContent='＋ 저장';add.onclick=()=>{keep(n,p,box.value.trim()||(goal?$('q').value.trim():'')||coords(p));saved()};line.append(box,add);panel.append(line)
 }
 if(!list.length)panel.append(fav?'목적지 또는 지도 중심을 저장하세요.':'최근 목적지가 없습니다.')
 list.forEach(({p,label},i)=>{let line=document.createElement('div');line.className='placeLine'
 let b=document.createElement('button'),rm=document.createElement('button');b.textContent=label;rm.textContent='삭제'
 b.onclick=()=>{sheet.close();$('q').value=label;pick(p)}
 rm.onclick=()=>{list.splice(i,1);localStorage.setItem(n,JSON.stringify(list));locations(fav)}
 line.append(b,rm);panel.append(line)})
}
function saved(){locations(true)}
function recent(){locations(false)}
const homeItems=[['지도',goMap],['경로',routesPanel],['주변 검색',nearby],['카메라',()=>{goMap();if(!stream)camera();else if(!live)switchMode()}],['날씨',()=>forecast(true)],['설정',settings]]
homeItems.forEach(([name,run],i)=>{
 let b=document.createElement('button');b.innerHTML='<span class="picture"></span><strong>'+name+'</strong><small>0'+(i+1)+'</small>'
 b.firstChild.style.backgroundPosition=(i%3)*50+'% '+Math.floor(i/3)*100+'%';b.onclick=run;$('tiles').append(b)
})
function tickClock(){
 let d=new Date()
 put('clock',d.toTimeString().slice(0,5))
 put('navTime',$('clock').textContent)
 put('date',(d.getMonth()+1)+'월 '+d.getDate()+'일  '+['일','월','화','수','목','금','토'][d.getDay()]+'요일')
 put('preset',fuels[cfg.fuel]+'   ·   '+cfg.km+' km/L')
}
window.musicState=(name,playing)=>{put('song',name||'내 음악 선택');put('play',playing?'Ⅱ':'▶');$('album').classList.toggle('playing',playing)}
const grip=$('divider')
grip.onpointerdown=e=>grip.setPointerCapture(e.pointerId)
grip.onpointermove=e=>{
 if(!grip.hasPointerCapture(e.pointerId))return
 let val=Math.max(18,Math.min(34,(grip.parentElement.getBoundingClientRect().right-e.clientX)*100/innerWidth))
 root.style.setProperty('--panel',val+'vw');localStorage.widthPct=val
}
if(+localStorage.widthPct)root.style.setProperty('--panel',+localStorage.widthPct+'vw')
tickClock();setInterval(tickClock,1000)
window.backView=()=>{
 const d=document.querySelector('dialog[open]')
 if(d){if(d.id==='intro')Drive.exitView();else d.close()}
 else if(!$('hud').hidden)$('hud').hidden=true
 else if(root.classList.contains('mediaOpen'))root.classList.remove('mediaOpen')
 else if(root.classList.contains('home'))goMap()
 else if(root.classList.contains('big'))expand()
 else if(stream)camera()
 else Drive.exitView()
}
if(localStorage.accepted05)initMap();else $('intro').showModal()
