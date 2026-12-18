from voice_bank import APP,WORK,lessons,normal
import urllib.request as web,base64,json,os,win32crypt
from tkinter import Tk,simpledialog
root=Tk()
root.withdraw()
root.attributes('-topmost',True)
password=simpledialog.askstring("Ticklish.ai - private lesson audio","Enter the family password to verify live sentences and\nset up the private audio key. No scores will change.",show='*',parent=root)
root.destroy()
if not password:raise SystemExit("Cancelled")
cfg=json.loads((APP/'src/backend.json').read_text())
assert cfg['url'].rstrip('/')=='https://bwhribshxpkuaclybcvh.supabase.co'
headers={'apikey':cfg['key'],'Content-Type':'application/json'}
def request(path,data=None,method=None):
    r=web.Request(cfg['url'].rstrip('/')+path,None if data is None else json.dumps(data).encode(),headers,method=method)
    with web.urlopen(r,timeout=25) as f:return json.load(f)
res=request('/auth/v1/token?grant_type=password',dict(email=cfg['email'],password=password))
del password
headers['Authorization']='Bearer '+res['access_token']
rows=[]
while True:
    page=request('/rest/v1/sentences?select=it&order=id&limit=300&offset='+str(len(rows)))
    if not page:break
    rows.extend(normal(r['it']) for r in page)
assert rows
print('Live rows, distinct, missing locally:',len(rows),len(set(rows)),len(set(rows)-set(map(normal,lessons()))),flush=True)
account=request('/auth/v1/user')
assert account['id']==res['user']['id'] and account['email']==cfg['email']
key=account['user_metadata'].get('lesson_audio_v1')
if not key:
    key=base64.b64encode(os.urandom(32)).decode()
    request('/auth/v1/user',{'data':{'lesson_audio_v1':key}},'PUT')
assert request('/auth/v1/user')['user_metadata']['lesson_audio_v1']==key
raw=base64.b64decode(key,validate=True)
assert len(raw)==32
(WORK/'key.dpapi').write_bytes(win32crypt.CryptProtectData(raw,'Ticklish',None,None,None,0))
(WORK/'live.json').write_text(json.dumps(rows),encoding='utf8')
print('Family audio key verified')
