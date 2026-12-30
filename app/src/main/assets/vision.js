const v=$('v'),canvas=$('ar'),ctx=canvas.getContext('2d'),mini=document.createElement('canvas'),mc=mini.getContext('2d',{willReadFrequently:true})
mini.width=320;mini.height=180
let stream,objects=[],model,ai=false,epoch=0,rec,lanes=[],live=false,loading=false
const names={car:'승용차',truck:'트럭',bus:'버스',person:'사람',motorcycle:'오토바이',bicycle:'자전거','traffic light':'신호등','stop sign':'정지 표지'}
function switchMode(){
 live=!live;v.hidden=canvas.hidden=!live;document.body.classList.toggle('live',live);map?.invalidateSize()
 if(live&&!stream)note('카메라를 켜세요')
}
async function camera(){
 if(stream){
  if(rec?.state==='recording')record()
  stream.getTracks().forEach(t=>t.stop());stream=null;v.srcObject=null;epoch++;ai=false;objects=[];lanes=[]
  $('cam').classList.remove('on');$('ai').classList.remove('on');put('state','카메라 대기');ctx.clearRect(0,0,canvas.width,canvas.height);if(live)switchMode();return
 }
 if(window.Drive&&!Drive.allowed(true))return Drive.ask(true)
 try{
 stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false})
 v.srcObject=stream;await v.play();$('cam').classList.add('on');if(!live)switchMode();goMap();paint(++epoch)
 }catch(e){if(stream)camera();note('카메라 권한 및 사용 중인 앱 확인')}
}
function lane(data,sign){
 let votes=new Map()
 for(let y=99;y<175;y+=2){
  for(let offset=5;offset<154;offset+=2){
   let i=4*(y*320+160+sign*offset),r=data[i],g=data[i+1],b=data[i+2]
   if(r<145||g<130||b>r+35||r+g-data[i-16]-data[i-15]<55&&r+g-data[i+16]-data[i+17]<55)continue
   for(let k=5;k<32;k++){
    let bin=Math.round((offset-(y-90)*k/16)/6);if(bin< -6||bin>9)continue
    let id=k*100+bin+10;if(!votes.has(id))votes.set(id,new Set());votes.get(id).add(y)
   }
  }
 }
 let best=0,id;for(let [n,s] of votes)if(s.size>best){best=s.size;id=n}
 if(best<15)return null
 let x=y=>(160+sign*((id%100-10)*6+(y-90)*Math.floor(id/100)/16))/320
 return [x(104),x(176)]
}
function paint(n){
 if(n!==epoch||!stream)return
 if(v.readyState>=2){
 let w=v.videoWidth,h=v.videoHeight
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 ctx.clearRect(0,0,w,h);mc.drawImage(v,0,0,320,180);let p=mc.getImageData(0,0,320,180).data
 lanes=[lane(p,-1),lane(p,1)]
 for(let l of lanes)if(l){ctx.beginPath();ctx.moveTo(l[0]*w,h*104/180);ctx.lineTo(l[1]*w,h*176/180);ctx.strokeStyle='#59f1dc';ctx.lineWidth=w/230;ctx.stroke()}
 ctx.font='bold '+Math.round(w/52)+'px sans-serif'
 for(let o of objects){
 let [x,y,a,b]=o.bbox;ctx.strokeStyle='#84cdff';ctx.lineWidth=3;ctx.strokeRect(x,y,a,b);ctx.fillStyle='#08182add'
 let label=names[o.class]+' '+Math.round(o.score*100)+'%'
 ctx.fillRect(x,y,ctx.measureText(label).width+12,w/36);ctx.fillStyle='white';ctx.fillText(label,x+5,y+w/48)
 }
 if(pos&&arrow){ctx.font='bold '+Math.round(h*.15)+'px sans-serif';ctx.fillStyle='#4df8ee';ctx.textAlign='center';ctx.strokeStyle='#002e56';ctx.lineWidth=6;ctx.strokeText(arrow,w*.5,h*.78);ctx.fillText(arrow,w*.5,h*.78);ctx.textAlign='start'}
 put('state','AR'+' · 차선 후보 '+lanes.filter(Boolean).length+(ai?'  /  객체 '+objects.length:loading?'  /  AI 로딩':''))
 }
 setTimeout(()=>paint(n),85)
}
function script(src){return new Promise((ok,fail)=>{let s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=fail;document.head.append(s)})}
async function detect(){
 if(!stream)return note('카메라를 먼저 켜세요')
 if(loading)return
 if(ai){ai=false;objects=[];$('ai').classList.remove('on');return}
 let n=epoch
 try{
 loading=true
 if(!window.tf)await script('tf.js')
 if(!window.cocoSsd)await script('coco.js')
 model=model||await cocoSsd.load({base:'lite_mobilenet_v2'})
 if(n!==epoch)return
 ai=true;$('ai').classList.add('on')
 async function tick(){
 if(!ai||n!==epoch)return
 try{let a=await model.detect(v,16,.56);if(ai&&n===epoch){objects=a.filter(o=>names[o.class]);setTimeout(tick,180)}}
 catch{if(n===epoch){ai=false;objects=[];$('ai').classList.remove('on');note('AI 분석 중단')}}
 }
 tick()
 }catch{note('AI 모델 다운로드 실패 · 인터넷 연결 확인')}finally{loading=false}
}
function record(){
 if(rec?.state==='recording'){rec.stop();return}
 if(!stream||!window.MediaRecorder)return note('카메라 또는 녹화 지원 확인')
 try{
 const r=rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:2000000}),parts=[]
 r.ondataavailable=e=>parts.push(e.data)
 r.onstop=()=>{put('rec','● 녹화');$('rec').classList.remove('on')
 let f=new FileReader();f.onload=()=>note(window.Drive?.save(f.result.split(',')[1])?'갤러리에 저장 완료':'저장 실패 · Android 10 이상 필요');f.readAsDataURL(new Blob(parts,{type:'video/webm'}))}
 r.start(1000);put('rec','■ 정지');$('rec').classList.add('on');setTimeout(()=>{if(r.state==='recording')r.stop()},60000)
 }catch{note('WebM 녹화 지원 없음')}
}
