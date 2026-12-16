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
 html=html.replace('\nboot();','''
 const testResult = document.createElement('pre'); document.body.append(testResult);
 window.onerror = message => testResult.textContent = message;
 S.learners=[{name:"Sample",id:"a",theme:"travel",sentences:Array.from({length:42},(_,i)=>({en:"English",it:"Italian",id:"s"+i,w:1+Math.floor(i/7)}))}];
 start();menu("a");
 if(!document.querySelector(".wdays"))throw Error("missing dashboard");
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
     grown();if(!app.querySelector("table"))throw Error("admin");
     testResult.textContent="CHECKS_OK";
   },500);
 },500);
''')
 p=d/'index.html';p.write_text(html,encoding='utf8')
 r=subprocess.run([r'C:\Program Files\Google\Chrome\Application\chrome.exe','--headless','--disable-gpu','--no-first-run','--user-data-dir='+tmp+'/profile','--virtual-time-budget=4000','--dump-dom',p.as_uri()],capture_output=True,timeout=30)
 print(re.findall('<pre>(.*?)</pre>',r.stdout.decode())[-1:])
 assert b'<pre>CHECKS_OK</pre>' in r.stdout, r.stderr[:250]
