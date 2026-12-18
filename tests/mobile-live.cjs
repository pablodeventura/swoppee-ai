const {chromium,webkit,devices}=require('playwright'), assert=require('node:assert/strict');
const origin='https://ticklish.ai/';
const hostForApp=new URL(origin).origin;
const host=new URL(require('../src/backend.json').url).origin;
async function check(engine,width){
 const browser=await engine.launch(engine===webkit?{executablePath:process.env.WK}:{channel:'chrome',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 try{
 const p=await browser.newPage({...devices['iPhone 13'],viewport:{width,height:720},deviceScaleFactor:1,serviceWorkers:'block'});
 p.setDefaultTimeout(30000);
 const fs=require('fs');
 const release=fs.readFileSync('release.txt','utf8').trim();
 let stale=width===320;
 const crypto=require('crypto'), key=crypto.randomBytes(32);
 const errors=[],db={learners:['Sample','Longer name','Three','Four','Five'].map((name,i)=>({name,id:'test'+i,theme:'travel'})),progress:[],sentences:[]};
 for(const l of db.learners) for(let i=0;i<56;i++) db.sentences.push({learner_id:l.id,id:l.id+'s'+i,week:1+Math.floor(i/7),en:'Can I have a glass of water, please?',it:"Mi dai un bicchiere d'acqua, per favore?"});
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',async r=>{
 const req=r.request(),u=new URL(req.url());
 if(u.pathname.endsWith('.bin')){
   const name=crypto.createHash('sha256').update(key).update(db.sentences[0].it).digest('hex');
   assert.equal(u.pathname,'/audio/'+name+'.bin');
   const nonce=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',key,nonce);
   cipher.setAAD(Buffer.from(name));
   return r.fulfill({body:Buffer.concat([nonce,cipher.update(fs.readFileSync('audio/hello.mp3')),cipher.final(),cipher.getAuthTag()])});
 }
 if(process.env.LOCAL && u.pathname==='/audio/hello.mp3')return r.fulfill({path:'audio/hello.mp3'});
 if(stale && req.isNavigationRequest() && req.url()===origin){
   stale=false;
   return r.fulfill({body:fs.readFileSync('index.html','utf8').replaceAll(release,'20200101000000'),contentType:'text/html'});
 }
 if(process.env.LOCAL && u.pathname==='/release.txt')return r.fulfill({body:release});
 if(process.env.LOCAL && req.isNavigationRequest() && u.pathname==='/' && u.origin===hostForApp)return r.fulfill({path:'index.html',contentType:'text/html'});
 if(u.origin!==host) return req.method()==='GET'?r.continue():r.abort();
 const reply=(json,headers={})=>r.fulfill({json,headers:{'access-control-allow-origin':'*','access-control-expose-headers':'Content-Range',...headers}});
 if(u.pathname==='/auth/v1/token')return reply({access_token:'fixture',refresh_token:'fixture',expires_in:3600,token_type:'bearer',user:{id:'fixture',user_metadata:{lesson_audio_v1:key.toString('base64')}}});
 const table=db[u.pathname.split('/').pop()];
 if(!table)return r.abort();
 if(req.method()!=='GET'){
 assert.equal(table,db.progress);
 if(!table.length)table.push({});
 Object.assign(table[0],req.postDataJSON());
 }
 return reply(table,{'content-range':table.length?'0-'+(table.length-1)+'/'+table.length:'*/0'});
 });
 const el=q=>p.locator(q).first(),tap=q=>el(q).tap();
 async function screen(name){
 console.log(engine.name(),width,name);
 if(process.env.SHOTS)await p.screenshot({path:'../'+name+width+'.png'});
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflow');
 }
 await p.addInitScript(()=>{
   const NativeAudio=window.Audio;
   window.Audio=function(){
     const audio=window.testAudio=new NativeAudio();
     audio.addEventListener('error',()=>console.warn('Audio error',audio.error?.code));
     const play=audio.play.bind(audio);
     audio.play=()=>{window.testSrc=audio.src;return play()};
     return audio;
   };
 });
 await p.goto(origin,{waitUntil:'domcontentloaded'});
 if(width===320){
   await p.locator('meta[name="app-build"][content="'+release+'"]').waitFor({state:'attached'});
   assert.equal(p.url(),origin);
 }
 await el('#pw').fill('test-only');await screen('login');await tap('#chk');
 await el('.who').waitFor();await screen('names');await tap('.who');await screen('week');await tap('#prac');await screen('intro');
 assert.equal(await el('#say').innerText(),'Listen');
 assert(await el('.lessonHead').isVisible());
 assert(await el('.lessonHead + .meabove').isHidden());
 assert(await p.evaluate(()=>document.querySelector('#ok').offsetWidth>=document.querySelector('.nsbtns').offsetWidth-2));
 await tap('#say');
 if(await p.evaluate(()=>typeof AudioContext!=='undefined')){
   await p.waitForFunction(()=>window.testAudio?.ended);
 }else{
   console.warn('WebKit without Web Audio: playback unverified');
   await p.waitForFunction(()=>window.testSrc?.startsWith('blob:'));
 }
 await screen('audio');
 await tap('#ok');await el('#in').fill(db.sentences[0].it);await screen('typing');await tap('#chk');await screen('correct');
 if(engine===chromium){
   await p.setViewportSize({width:393,height:660});
   await p.evaluate(()=>document.querySelector('#micfb').textContent='Listening stopped before a result arrived. Tap Speak to retry.');
   await screen('feedback');
   assert(await p.evaluate(()=>document.querySelector('#chk').getBoundingClientRect().bottom<=innerHeight && document.querySelector('.answerHead').getBoundingClientRect().top>=0));
   await p.setViewportSize({width,height:720});
 }
 await tap('#chk');
 await el('.qbox:not(.qload) .qa').waitFor();await screen('quiz');
 await p.waitForFunction(()=>document.querySelectorAll('.qa').length>0);
 assert(db.progress.length);
 await p.reload({waitUntil:'domcontentloaded'});await tap('.who');await tap('#prac');
 await el('.qbox:not(.qload) .qa').waitFor();await screen('resume');
 await p.goto(origin+'?soundcheck=1',{waitUntil:'domcontentloaded'});
 await el('#soundHelp').waitFor();
 await screen('soundcheck');
 if(engine===chromium){
   await tap('#say');
   await p.waitForFunction(()=>window.testAudio?.ended);
   assert.equal(await p.locator('.recordOption,.voiceStatus button,audio[controls]').count(),0);
 }
 assert.deepEqual(errors,[]);
 }catch(e){console.log(await browser.contexts()[0].pages()[0].evaluate(()=>Array.from(document.querySelectorAll("audio"),a=>[a.readyState,a.paused,a.duration,a.currentTime,a.error?.message])));console.log((await browser.contexts()[0].pages()[0].locator('body').innerText()).slice(0,280));throw e}finally{await browser.close()}
}
(async()=>{for(const [engine,width] of [[webkit,320],[chromium,360],[webkit,390],[chromium,430]])await check(engine,width)})().catch(e=>{console.error(e);process.exitCode=1});
