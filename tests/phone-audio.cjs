const {chromium,devices}=require('playwright'),fs=require('fs');
(async()=>{
const b=await chromium.launch({channel:"chrome",args:["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"]});
try {
const p=await b.newPage({...devices['iPhone 13']});
p.setDefaultTimeout(24000);
let html=fs.readFileSync('index.html','utf8').replace(/<link[^>]+>/g,'').replace(/id="state">(.+?)<\/script>/,(_,raw)=>{
 const s=JSON.parse(raw);delete s.backend;s.learners=['a','b','c'].map(id=>({id,name:'Sample '+id,theme:'travel',sentences:Array.from({length:28},(_,i)=>({en:'Example',it:'Esempio',w:1+Math.floor(i/7),id:'s'+i}))}));
 return 'id="state">'+JSON.stringify(s)+'</script>';
});
await p.route('https://ticklish.test/**',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):!r.request().url().includes('quiz-images') ? r.continue() : r.abort());
await p.goto('https://ticklish.test/');
await p.locator('.who').first().tap();
await p.locator('#prac').tap();
if (!(await p.locator('#say').textContent()).includes('Listen')) throw Error('missing mobile label');
await p.locator('#say').tap();
await p.waitForFunction(()=>document.querySelector('.voiceStatus audio')?.duration>0);
await p.waitForFunction(()=>document.querySelector('.voiceStatus')?.textContent.includes('Tap Listen to play again.'));
if (!await p.locator('.voiceStatus audio').evaluate(async a=>{
 const bytes=await (await fetch(a.src)).arrayBuffer();
 return a.ended && !a.muted && new Int16Array(bytes,44).some(x=>Math.abs(x)>20000);
})) throw Error('Missing audible Italian samples or incomplete playback');
await p.locator('#mic').tap();
await p.waitForSelector('#mic.on');
await p.waitForFunction(()=>document.querySelector('#micfb')?.textContent.startsWith('Recording for'));
await p.waitForTimeout(1100);
await p.locator('#mic').tap();
await p.waitForFunction(()=>document.querySelector('#micfb audio')?.readyState>=2);
await p.locator('#micfb audio').evaluate(a=>a.play());
await p.waitForFunction(()=>document.querySelector('#micfb audio')?.currentTime>0);
await p.locator('#say').tap();
await p.waitForFunction(()=>document.querySelector('.voiceStatus audio')?.ended);
await p.locator('.voiceStatus button').tap();
await p.waitForSelector('.voiceStatus',{state:'detached'});
await p.evaluate(()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Denied','NotAllowedError')}});
await p.locator('#mic').tap();
await p.waitForFunction(()=>document.querySelector('#micfb').textContent.includes('Microphone access was denied'));
console.log('Italian PCM, native player, synthetic microphone and replay passed');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
