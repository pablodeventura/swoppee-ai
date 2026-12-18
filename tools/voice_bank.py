"""Generate private source MP3s outside the Pages checkout. No text goes to a TTS service."""
from pathlib import Path
import json,hashlib,os,re,unicodedata
APP=Path(__file__).resolve().parents[1]
WORK=APP.parent/'.voice'
SOURCE=Path(os.environ.get('TICKLISH_CURRICULUM',Path.home()/'Italian-for-kids/project-files/italian-app/sentences.json'))
def normal(t):
    return unicodedata.normalize('NFC',t.strip())
def digest(t):
    return hashlib.sha256(normal(t).encode()).hexdigest()
def lessons():
    return [s['it'] for l in json.loads(SOURCE.read_text(encoding='utf8'))['learners'] for s in l['sentences']]
def public():
    yield 'hello','it','Buongiorno'
    yield 'gum','en','Gum gum!'
    strip=lambda s:re.sub(r'\s*\([^)]*\)','',s)
    for key,item in json.loads((APP/'src/quiz.json').read_text(encoding='utf8'))['items'].items():
        assert re.fullmatch('[A-Za-z0-9_-]+',key)
        yield key+'-it','it',item['it']
        name=strip(item['en']).rstrip('.!?')+'. ' if item['it'].casefold()!=item['en'].casefold() else ''
        yield key+'-en','en',name+strip(item['fact'])
def mp3(lang,text):
    return WORK/'clips'/(lang+'-'+digest(text)+'.mp3')
def render(texts):
    import lameenc,onnxruntime as ort
    from piper import PiperVoice,SynthesisConfig
    for lang,model in [('it','paola'),('en','lessac')]:
        todo={mp3(l,t):normal(t) for l,t in texts if l==lang and not mp3(l,t).exists()}
        if not todo:continue
        print('Generating',len(todo),lang,flush=True)
        opts=ort.SessionOptions()
        opts.intra_op_num_threads=2
        from piper.config import PiperConfig
        path=str(WORK/(model+'.onnx'))
        v=PiperVoice(session=ort.InferenceSession(path,sess_options=opts,providers=['CPUExecutionProvider']),config=PiperConfig.from_dict(json.loads(Path(path+'.json').read_text(encoding='utf8'))))
        for dest,text in todo.items():
            dest.parent.mkdir(exist_ok=True)
            enc=lameenc.Encoder()
            enc.set_bit_rate(80)
            enc.set_channels(1)
            enc.set_in_sample_rate(v.config.sample_rate)
            enc.set_quality(2)
            silence=bytes(int(v.config.sample_rate*.14)*2)
            audio=bytearray(enc.encode(silence))
            chunks=list(v.synthesize(text,syn_config=SynthesisConfig(length_scale=1.08)))
            assert chunks
            for c in chunks:
                audio+=enc.encode(c.audio_int16_bytes+silence)
            audio+=enc.flush()
            assert len(audio)>3000
            dest.with_suffix('.tmp').write_bytes(audio)
            dest.with_suffix('.tmp').replace(dest)
if __name__=='__main__':
    render([('it',t) for t in lessons()]+[(l,t) for _,l,t in public()])
