const root=document.body
function goMap(){root.classList.remove('home');map?.invalidateSize()}
function toggleHome(){root.classList.toggle('home');if(!root.classList.contains('home'))map?.invalidateSize()}
function mute(){let on=$('sound').classList.toggle('on');localStorage.muted=on?'0':'1';note(on?'음성 안내 켜짐':'음성 안내 꺼짐')}
if(localStorage.muted==='1')$('sound').classList.remove('on')
function focusSearch(){goMap();$('searchBox').showModal();$('q').focus();$('q').select()}
function submitSearch(){if(!$('q').value.trim())return;$('searchBox').close();searchPlace()}
function navPin(p){
 let html='<div class="needle"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" fill="#061721" stroke="#a4dedd"/><path d="M26 6L43 41L26 34L9 41Z" stroke="white" fill="#fafaf8"/><path d="M26 8V33L41 39Z" fill="#60d1da" stroke="none"/></svg></div>'
 return L.marker(p,{icon:L.divIcon({className:'vehicle',html,iconSize:[42,42]}),interactive:false,zIndexOffset:950}).addTo(map)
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
const hand=(id,len,w,color)=>'<path id="'+id+'" d="M0 12 L-'+w+' 0 L0 -'+len+' L'+w+' 0Z" fill="'+color+'"/>'
$('dial').innerHTML='<svg viewBox="-108 -108 216 216"><defs><linearGradient id="gold" x2="0.95" y2="0.6"><stop stop-color="#7d513c"/><stop offset=".33" stop-color="#ffe4c4"/><stop offset=".65" stop-color="#825039"/><stop offset="1" stop-color="#edcaa7"/></linearGradient></defs><circle r="102" stroke="url(#gold)" stroke-width="1.1"/><circle r="98" stroke="#bc957633" stroke-width="1"/>'+
 Array.from({length:60},(_,i)=>'<path transform="rotate('+i*6+')" d="M0 -93V-'+(i%5?89:80)+'" stroke="'+(i%5?'#91867e':'#f5dbc2')+'" stroke-width="'+(i%5?.8:2.1)+'"/>').join('')+
 [12,3,6,9].map((n,i)=>'<text x="'+[0,66,0,-66][i]+'" y="'+[-61,5,70,5][i]+'" text-anchor="middle" fill="#ebdfd5" font-size="15">'+n+'</text>').join('')+
 hand('hh',53,3.4,'#f9eadc')+hand('mm',77,2.7,'#e4dfdc')+'<path id="ss" d="M0 20V-84" stroke="#f89c6f" stroke-width="1"/><circle r="4" fill="url(#gold)"/></svg>'
function tickClock(){
 let d=new Date(),h=d.getHours(),m=d.getMinutes(),s=d.getSeconds()
 put('clock',(h%12||12)+':'+String(m).padStart(2,'0')+(h>=12?' PM':' AM'))
 put('date',(d.getMonth()+1)+'월 '+d.getDate()+'일  '+['일','월','화','수','목','금','토'][d.getDay()]+'요일')
 for(let [name,deg] of [['hh',h*30+m*.5],['mm',m*6+s*.1],['ss',s*6]])$(name).setAttribute('transform','rotate('+deg+')')
}
tickClock();setInterval(tickClock,1000)
window.backView=()=>{
 const d=document.querySelector('dialog[open]')
 if(d){if(d.id==='intro')Drive.exitView();else d.close()}
 else if(!$('hud').hidden)$('hud').hidden=true
 else if(root.classList.contains('home'))goMap()
 else if(root.classList.contains('big'))expand()
 else if(stream)camera()
 else Drive.exitView()
}
if(localStorage.accepted05)initMap();else $('intro').showModal()
