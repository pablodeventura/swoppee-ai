from pathlib import Path
import tempfile,subprocess,re,shutil,sys
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
 d=Path(tmp)
 shutil.copytree('src',d/'src',ignore=shutil.ignore_patterns('progress.json','sentences.json','index.html'))
 shutil.copytree('quiz-images',d/'quiz-images')
 (d/'admin').mkdir()
 (d/'src/progress.json').write_text('{"dummy":"PRIVATE_MARKER"}')
 subprocess.run([sys.executable,str(d/'src/build.py'),'--web','--both'],check=True)
 html=(d/'index.html').read_text(encoding='utf8')
 assert 'PRIVATE_MARKER' not in html
 html=html.replace('<head>', '''<head><script>window.onerror=(msg,url,line)=>document.body.insertAdjacentHTML('beforeend','<pre>'+line+msg+'</pre>')</script>'''); html=re.sub(r'<link[^>]+>', '', html)
 html=html.replace('const canRecord = !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);','const canRecord = true;')
 html=html.replace('const SR = window.SpeechRecognition || window.webkitSpeechRecognition;', '''let SR = class {
   start(){this.onresult({results:{0:{length:1,0:{transcript:"Italian"}}}})}
   abort(){}
 };''')
 html=html.replace('\nboot();','''
 const testResult = document.createElement('pre'); document.body.append(testResult);
 window.onerror = message => testResult.textContent = message;
 (async()=>{
 let response = {error:{status:400,code:'invalid_credentials'}};
 sb={auth:{async signInWithPassword({email,password}){
   if(email!==CFG.email || password!==' Test! ')throw Error('modified input');
   if(response===null)throw Error('offline');
   return response;
 }}};
 login('');
 $('#pw').value=' Test! ';
 $('#reveal').click();
 if($('#pw').type!=='text')throw Error('show password');
 const submit = () => $('#f').onsubmit({preventDefault(){}});
 await submit();
 if(!$('#err').textContent.includes('rejected') || $('#pw').type!=='password')throw Error('login error');
 response={error:{status:429}}; await submit();
 if(!$('#err').textContent.includes('Too many'))throw Error('rate limit');
 response=null;await submit();
 if($('#chk').disabled || !$('#err').textContent.includes('connect'))throw Error('retry');
 response={data:{session:{}}};
 const load=loadAll;let loaded=false;loadAll=()=>{loaded=true;};
 await submit();
 if(!loaded || $('#pw').value)throw Error('session');
 loadAll=load;sb=null;
 S.learners=[{name:"Sample",id:"a",theme:"travel",sentences:Array.from({length:42},(_,i)=>({en:"English",it:"Italian",id:"s"+i,w:1+Math.floor(i/7)}))}];
 start();menu("a");
 if(!document.querySelector(".wdays"))throw Error("missing dashboard");
 let spoken;
 Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>[],speak(u){spoken=u;u.onstart?.();u.onend?.();},cancel(){}}});
 $('#prac').click();
 if (!$('#mic') || !$('#say')) throw Error('missing speech buttons');
 $('#say').click();
 if (spoken?.lang!=='it-IT'||spoken.text!=='Italian')throw Error('tap did not start speech');
 $('#mic').click();
 if (!$('#micfb').textContent.includes('Bravo'))throw Error('recognition failed');
 SR=class {start(){throw Error('unavailable')} abort(){}};
 $('#mic').click();
 if (!$('#micfb button'))throw Error('missing recording fallback');
 $('#ok').click();$('#in').value='Italian';$('#chk').click();$('#chk').click();
 if (!$('.qbox') || !sentenceDone(prog('a'),today()))throw Error('sentence then quiz failed');
 $('#back').click();$('#prac').click();
 if (!$('.qbox')) throw Error('resuming repeated sentence');
 setTimeout(()=>{
   const right = qPending(prog('a')).item;
   $('.qa[data-o="'+right+'"]').click();
   setTimeout(()=>{
     if (!dayDone(prog('a'),today()) || !app.textContent.includes('Today is done!')) throw Error('daily quiz did not finish');
     $('#ok').click();$('#prac').click();
     if ($('.qbox') || $('#in') || !app.textContent.includes('Today is done!'))throw Error('unrequested extra lesson');
     retryTest();
   },800);
 },500);
 function retryTest(){
 const qq=QZ.questions[0], image=QZ.items[qq.item].image;
 QZ.items[qq.item].image="missing.jpg";
 let testAnswers=0;
 quizAsk("a",qq,"N2P","Test",()=>testAnswers++);
 const allDisabled=()=>[...document.querySelectorAll(".qa")].every(x=>x.disabled);
 if(!allDisabled())throw Error("unlocked early");
 setTimeout(()=>{
   if(!allDisabled()||testAnswers||!$('#qmsg button'))throw Error("missing retry");
   QZ.items[qq.item].image=image;
   $('#qmsg button').click();
   setTimeout(()=>{
     if(allDisabled())throw Error("retry failed");
     $('.qa').click();if(testAnswers!==1)throw Error("answer count");
     const typed='wrong <b>answer</b>';
     ask('a',learner('a').sentences[0],0,'Test 1',(right,value)=>{
       if(right || value!==typed) throw Error('exam input');
       app.innerHTML=sentenceReview(learner('a'),[{index:0,typed:value}])+quizReview([{q:qq.id,form:'N2P',right:false,picked:qq.wrong[0]}]);
     },true);
     $('#in').value=typed; $('#chk').click();
     if($('.tw').textContent!==typed || !$('.tw mark') || !$('.cmp .it mark') || $('.tw b')) throw Error('sentence comparison');
     if($('.misslist img').getAttribute('src')!==qimg(qq.wrong[0]) || $('.misslist div:last-child img').getAttribute('src')!==qimg(qq.item)) throw Error('quiz comparison');
     grown();if(!app.querySelector("table"))throw Error("admin");
     testResult.textContent="CHECKS_OK";
   },500);
 },500);
 }
 })().catch(e=>testResult.textContent=String(e));
''')
 p=d/'index.html';p.write_text(html,encoding='utf8')
 r=subprocess.run([r'C:\Program Files\Google\Chrome\Application\chrome.exe','--headless','--window-size=390,844','--disable-gpu','--no-first-run','--user-data-dir='+tmp+'/profile','--virtual-time-budget=4000','--dump-dom',p.as_uri()],capture_output=True,timeout=30)
 print(re.findall('<pre>(.*?)</pre>',r.stdout.decode())[-1:])
 assert b'<pre>CHECKS_OK</pre>' in r.stdout, r.stderr[:250]
