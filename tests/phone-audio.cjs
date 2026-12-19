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
     if(window.micOwned || this.lang!=='it-IT' || this.interimResults!==true || this.maxAlternatives!==5 || this.onspeechend)throw Error('unexpected recognition settings');
     window.micOwned=true;
     this.onaudiostart();
     if(document.querySelector('#mic').title!=='Listening…') throw Error('Missing ready signal');
     if(window.mode==='early' || window.mode==='partial' || window.mode==='changed'){
       const interim=text=>this.onresult({results:[Object.assign([{transcript:text}],{isFinal:false})]});
       interim('Buongiorno');
       if(window.mode==='partial'){ window.micOwned=false; this.onend() }
       if(window.mode==='changed') setTimeout(()=>interim('Buonasera'),100);
       return;
     }
     if(window.rejectSpeech){window.micOwned=false;return this.onerror({error:'not-allowed'})}
     if(window.mode==='silent') {window.micOwned=false;return this.onend()}
     if(window.mode==='abort') this.onerror({error:'aborted'});
     else this.onresult({results:[[{transcript:'Buongiorno',isFinal:true}]]});
     setTimeout(()=>{window.micOwned=false;this.onend()},350);
   }
   stop(){
     window.forcedStop=true;
     this.onresult({results:[Object.assign([{transcript:window.mode==='changed'?'Buonasera':'Buongiorno'}],{isFinal:true})]});
     window.micOwned=false; this.onend();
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
for(const mode of ['abort','repeat','abort','repeat','repeat','repeat','silent']){
 await p.evaluate(m=>window.mode=m,mode);
 await p.locator('#mic').tap();
 await p.getByText(mode==='silent'?/No speech detected/:mode==='abort'?/recognition was interrupted/:/Bravo! Perfect/).waitFor({timeout:2500});
 await p.locator('#mic:enabled').waitFor({timeout:1500});
 if(await p.evaluate(()=>window.micOwned || window.forcedStop))throw Error('Unexpected microphone state');
}
for(const mode of ['partial','early','changed']){
 await p.evaluate(m=>{window.mode=m;window.forcedStop=false},mode);
 await p.locator('#mic').tap();
 await p.getByText(mode==='changed'?/Riprova/:/Bravo! Perfect/).waitFor({timeout:2200});
 if(await p.evaluate(()=>window.micOwned || window.forcedStop!==(window.mode!=='partial'))) throw Error('Bad early endpoint');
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
