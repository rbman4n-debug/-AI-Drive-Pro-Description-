const p=require('puppeteer-core')
;(async()=>{
 const b=await p.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--lang=ko']})
 try{
 let t=await b.newPage(),errors=[]
 await t.emulateTimezone("Asia/Seoul")
 t.on('pageerror',e=>{console.log('page error',e.message);errors.push(e.message)})
 t.on('console',e=>console.log(e.text()))
 await t.setViewport({width:920,height:398,deviceScaleFactor:1.5})
 await t.setUserAgent('GrandNavi/0.5 (github.com/rbman4n-debug/-AI-Drive-Pro-Description-)')
 await t.goto('http://127.0.0.1:8050')
 await t.evaluate(()=>window.Drive={has:()=>false,say:s=>console.log('spoken',s)})
 await t.click('#intro button')
 const snap=async name=>{await new Promise(r=>setTimeout(r,1800));await t.screenshot({path:name+'.png'})}
 await snap('Navigation')
 await t.click('#homeBtn');await snap('Home')
 await t.click('#tiles button')
 await t.click('#dest');await t.click('#searchBox .title button')
 await t.evaluate(()=>{routesPanel();settings();nearby();saved();recent();sheet.close();expand();expand();console.log('calc',expense({distance:100000,toll:4500}));if(!map)throw Error('map')})
 await t.setViewport({width:390,height:820,deviceScaleFactor:1})
 await snap('Portrait')
 await t.evaluate(()=>{pos=[34.8118,126.3922];navPin(pos);goMap();goal=[34.8218,126.3922];let r=normalize([pos,goal],[{at:1,m:{type:'arrive'},name:''}],{distance:1100,duration:120,source:'테스트'});selectRoute(r);if(!document.body.classList.contains('guiding'))throw Error('route')})
 await t.setViewport({width:920,height:398,deviceScaleFactor:1.5});await t.evaluate(()=>{map.invalidateSize();map.fitBounds(L.latLngBounds(trip.points),{paddingTopLeft:[60,53],paddingBottomRight:[70,95],animate:false})});await snap('Turn');await t.reload();await t.waitForSelector('.leaflet-container',{timeout:4000})
 if(errors.length)throw Error(errors.join(';'))
 }finally{await b.close()}
})()
