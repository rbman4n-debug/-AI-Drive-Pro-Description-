const p=require('puppeteer-core')
;(async()=>{
 let b=await p.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--lang=ko']})
 try{
 let t=await b.newPage(),errors=[]
 t.on('pageerror',e=>{console.log('page error',e.message);errors.push(e.message)})
 t.on('console',e=>console.log(e.text()))
 await t.setViewport({width:920,height:398,deviceScaleFactor:1.5})
 await t.setUserAgent('AI-Drive-Pro-UIReview/0.4 (github.com/rbman4n-debug/-AI-Drive-Pro-Description-)');await t.goto('http://127.0.0.1:8050')
 await t.evaluate(()=>{$('intro').close();window.Drive={has:()=>false};initMap()})
 await new Promise(r=>setTimeout(r,2200))
 await t.screenshot({path:'dash.png'})
 await t.click('#car')
 await new Promise(r=>setTimeout(r,2300))
 await (await t.$('#view')).screenshot({path:'garage.png'})
 await t.evaluate(()=>{routesPanel();settings();nearby();sheet.close();console.log('calc',expense({distance:100000,toll:4500}));console.log(proj4('EPSG:4326',katec,[126.39,34.8]));if(!document.querySelector('#scene').getContext('webgl2'))throw Error('webgl2')})
 if(errors.length)throw Error(errors.join(';'))
 }finally{await b.close()}
})()
