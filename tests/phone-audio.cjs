const {chromium,devices}=require('playwright'),fs=require('fs');
(async()=>{
const b=await chromium.launch({channel:"chrome",args:["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"]});
try {
const p=await b.newPage({...devices['iPhone 13']});
p.setDefaultTimeout(95000);
let html=fs.readFileSync('index.html','utf8').replace(/<link[^>]+>/g,'').replace(/id="state">(.+?)<\/script>/,(_,raw)=>{
 const s=JSON.parse(raw);delete s.backend;s.learners=['a','b','c'].map(id=>({id,name:'Sample '+id,theme:'travel',sentences:Array.from({length:28},(_,i)=>({en:'Example',it:'Esempio',w:1+Math.floor(i/7),id:'s'+i}))}));
 return 'id="state">'+JSON.stringify(s)+'</script>';
});
await p.route('https://ticklish.test/**',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):!r.request().url().includes('quiz-images') ? r.continue() : r.abort());
await p.addInitScript(()=>{
 window.SpeechRecognition=class {
   start(){
     this.onstart();
     if (window.rejectSpeech) return this.onerror({error:'not-allowed'});
     this.onresult({results:[[{transcript:'Esempio'}]]});
   }
   abort(){}
 };
});
await p.goto('https://ticklish.test/');
await p.locator('.who').first().tap();
await p.locator('#prac').tap();
if (!(await p.locator('#say').textContent()).includes('Listen')) throw Error('missing mobile label');
for(const width of [320,360,390,430]){
 await p.setViewportSize({width,height:740});
 if(!await p.evaluate(()=>{
   const a=document.querySelector('#say'), b=document.querySelector('#mic');
   const x=a.getBoundingClientRect(),y=b.getBoundingClientRect();
   return document.body.scrollWidth<=innerWidth && x.right<=y.left && y.right<=innerWidth && x.top===y.top &&
    getComputedStyle(a,'::after').content==='none' && b.textContent==='Speak';
 })) throw Error('Lesson layout at '+width);
}
await p.locator('#mic').tap();
await p.getByText(/Bravo! Perfect/).waitFor();
await p.locator('#say').tap();
await p.waitForFunction(()=>document.querySelector('.voiceStatus audio')?.duration>0);
await p.waitForFunction(()=>document.querySelector('.voiceStatus audio')?.ended);
if (!await p.locator('.voiceStatus audio').evaluate(async a=>{
 const bytes=await (await fetch(a.src)).arrayBuffer();
 return a.ended && !a.muted && new Int16Array(bytes,44).some(x=>Math.abs(x)>20000);
})) throw Error('Missing audible Italian samples or incomplete playback');
if(await p.locator('audio[controls],.voiceStatus button,.recordOption').count()) throw Error('Unexpected extra controls');
await p.locator('#say').tap();
await p.waitForFunction(()=>document.querySelector('.voiceStatus audio')?.ended);
await p.evaluate(()=>window.rejectSpeech=true);
await p.locator('#mic').tap();
await p.getByText(/Allow microphone/).waitFor();
await p.evaluate(()=>window.rejectSpeech=false);
await p.locator('#mic').tap();
await p.getByText(/Bravo! Perfect/).waitFor();
console.log('Neural PCM, repeat playback, simulated recognition, denial and retry passed');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
