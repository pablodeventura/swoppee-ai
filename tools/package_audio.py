"""Authenticated audio packaging. Neither keys nor lesson text belong in the public tree."""
from voice_bank import APP,WORK,normal,lessons,public,render,mp3
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
import hashlib,json,os,re,win32crypt,miniaudio
def package():
    key=win32crypt.CryptUnprotectData((WORK/'key.dpapi').read_bytes(),None,None,None,0)[1]
    cipher=AESGCM(key)
    live=json.loads((WORK/'live.json').read_text(encoding='utf8'))
    rows=lessons()
    private={normal(re.sub(r'([^.])\.\s*$',r'\1',s)) for s in rows+live}
    assert private and '' not in private
    shared=list(public())
    render([('it',s) for s in private]+[(l,t) for _,l,t in shared])
    folder=APP/'audio'
    folder.mkdir(exist_ok=True)
    sizes=[]
    def checked(data):
        pcm=miniaudio.decode(data,nchannels=1,sample_rate=22050).samples
        assert len(pcm)>6600 and max(pcm)>500
        sizes.append(len(data))
    for name,lang,text in shared:
        data=mp3(lang,text).read_bytes()
        checked(data)
        target=folder/(name+'.mp3')
        if not target.exists() or target.read_bytes()!=data:target.write_bytes(data)
    for text in private:
        name=hashlib.sha256(key+text.encode()).hexdigest()
        target=folder/(name+'.bin')
        data=mp3('it',text).read_bytes()
        checked(data)
        def decrypt():
            raw=target.read_bytes()
            return cipher.decrypt(raw[:12],raw[12:],name.encode())
        if not target.exists() or decrypt()!=data:
            nonce=os.urandom(12)
            target.write_bytes(nonce+cipher.encrypt(nonce,data,name.encode()))
        assert decrypt()==data
    print(f'Audio verified: {len(live)} live entries, {len(rows)} source entries, {len(private)} private clips, {len(shared)} public clips. Total {sum(sizes)} bytes.')
if __name__=='__main__':package()
