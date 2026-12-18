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
await p.route('https://ticklish.test/**',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):r.request().url().endsWith('/audio/hello.mp3')?r.fulfill({path:'audio/hello.mp3'}):r.abort());
await p.addInitScript(()=>{
 const Player=Audio;
 window.Audio=function(){return window.testAudio=new Player()};
 window.SpeechRecognition=class {
   start(){
     if(window.mode==='repeat'){
       if(window.micOwned)throw Error('Previous session active');
       window.micOwned=true;
       this.onstart();
       this.onresult({results:[[{transcript:'Buongiorno'}]]});
       this.onerror({error:'aborted'});
       return setTimeout(()=>{window.micOwned=false;this.onend()},450);
     }
     this.onstart();
     const result=this.onresult;
     this.onresult=e=>{result(e);if(e.results[0].isFinal!==false)this.onend()};
     if(window.mode==='late'){
       this.onspeechend();
       return setTimeout(()=>this.onresult({results:[[{transcript:'Buongiorno'}]]}),250);
     }
     if(window.mode==='aborted'){
       const part=[{transcript:'Buongiorno'}]; part.isFinal=false;
       this.onresult({results:[part]});
       return this.onerror({error:'aborted'});
     }
     if(window.mode==='silent') return;
     if(window.mode==='pause'){
       this.onspeechstart();
       const part=[{transcript:'Buon'}]; part.isFinal=false;
       this.onresult({results:[part]});
       return;
     }
     if(window.mode==='end')return this.onspeechend();
     if (window.rejectSpeech) return this.onerror({error:'not-allowed'});
     this.onresult({results:[[{transcript:'Buongiorno'}]]});
   }
   stop(){
     if(window.mode==='late')throw Error('premature stop');
     if(window.mode==='silent')return this.onend();
     if(window.mode)this.onresult({results:[[{transcript:'Buongiorno'}]]});
   }
   abort(){}
 };
});
await p.goto('https://ticklish.test/?soundcheck=1');
for(let i=0;i<2;i++){
 await p.locator('#say').tap();
 await p.waitForFunction(()=>window.testAudio?.ended);
 if(!await p.evaluate(()=>window.testAudio.duration>0.3 && window.testAudio.src.endsWith('hello.mp3'))) throw Error('MP3 playback failed');
}
if(await p.locator('audio[controls],.voiceStatus button,.recordOption').count())throw Error('Unexpected controls');
await p.evaluate(()=>window.mode='repeat');
for(let i=0;i<3;i++){
 await p.locator('#mic').tap();
 await p.locator('#mic:disabled[aria-label^="Checking"]').waitFor({timeout:1000});
 await p.getByText(/Bravo! Perfect/).waitFor({timeout:1500});
 if(await p.evaluate(()=>window.micOwned))throw Error('Microphone reopened before end');
}
for(const mode of ['silent','pause','end','late','aborted']){
 await p.evaluate(m=>window.mode=m,mode);
 await p.locator('#mic').tap();
 if(['silent','pause'].includes(mode)){
   await p.locator('#mic:disabled[aria-label^="Listening"]').waitFor({timeout:1500});
 }
 await p.getByText(mode==='silent'?/No speech detected/:/Bravo! Perfect/).waitFor({timeout:7500});
 if(!await p.locator('#mic').isEnabled())throw Error('mic stuck');
}
await p.evaluate(()=>{window.mode=null;window.rejectSpeech=true});
await p.locator('#mic').tap();
await p.getByText(/Tap Speak again to check/).waitFor();
await p.evaluate(()=>{
 window.openMic=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
 navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Denied','NotAllowedError')};
});
await p.locator('#mic').tap();
await p.getByText(/Microphone access was denied/).waitFor();
await p.evaluate(()=>navigator.mediaDevices.getUserMedia=async opts=>(window.testStream=await window.openMic(opts)));
await p.locator('#mic').tap();
await p.getByText(/Microphone access works/).waitFor();
if(!await p.evaluate(()=>window.testStream.getTracks().every(t=>t.readyState==='ended'))) throw Error('Microphone left active');
await p.evaluate(()=>window.rejectSpeech=false);
await p.locator('#mic').tap();
await p.getByText(/Bravo! Perfect/).waitFor();
await p.addInitScript(()=>{
 Object.defineProperty(navigator,'userAgent',{value:'iPhone CriOS/135 Mobile/'});
 const open=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
 navigator.mediaDevices.getUserMedia=async opts=>(window.firstStream=await open(opts));
});
await p.reload();
await p.locator('#mic').tap();
await p.getByText(/Bravo! Perfect/).waitFor();
if(!await p.evaluate(()=>window.firstStream.getTracks().every(t=>t.readyState==='ended'))) throw Error('Chrome iOS preflight failed');
console.log('Static MP3, repeat playback, simulated recognition, denial and retry passed');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
