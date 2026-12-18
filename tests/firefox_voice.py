import http.server,threading,tempfile,pathlib,subprocess,queue
src=pathlib.Path('index.html').read_text(encoding='utf8')
html="""<div id="app"><button id="say">Listen</button></div><script>
const app=document.querySelector('#app'),$=q=>document.querySelector(q);
window.onerror=m=>fetch('/result?error='+encodeURIComponent(m));
"""+src[src.index('const phoneAudio ='):src.index('/* ---------- marking')]+"""
const btn=$('#say');
btn.onclick=()=>startAudio(btn,['/audio/hello.mp3']);
btn.click();
let n=0,replayed=false;
const timer=setInterval(()=>{
 const a=player;
 if(a?.ended && !replayed){replayed=true;btn.click();return;}
 if(a?.ended || ++n>240){
 clearInterval(timer);
 fetch('/result?firefox=true&ended='+a?.ended+'&duration='+a?.duration+'&status='+encodeURIComponent(app.textContent));
 }
},250);
</script>"""
q=queue.Queue()
class Handler(http.server.BaseHTTPRequestHandler):
 def do_GET(self):
  if self.path=='/audio/hello.mp3':
   data=pathlib.Path('audio/hello.mp3').read_bytes()
   self.send_response(200);self.send_header('Content-Type','audio/mpeg');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data);return
  if self.path.startswith('/result?'): q.put(self.path)
  self.send_response(200);self.send_header('Content-Type','text/html;charset=utf-8');self.end_headers()
  if self.path=='/': self.wfile.write(html.encode())
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
 pathlib.Path(d,'user.js').write_text('user_pref("media.autoplay.default",0);')
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
 threading.Thread(target=server.serve_forever,daemon=True).start()
 p=subprocess.Popen([r'C:\Program Files\Mozilla Firefox\firefox.exe','-headless','-no-remote','-profile',d,'http://127.0.0.1:'+str(server.server_port)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
 try:
  result=q.get(timeout=70);print(result);assert 'firefox=true&ended=true' in result
 finally:
  p.terminate();p.wait();server.shutdown()