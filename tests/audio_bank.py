"""Run with the publisher Python environment. Never touches learner data."""
import json,sys,tempfile
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
import voice_bank as voice,package_audio as bank
with tempfile.TemporaryDirectory() as folder:
    root=Path(folder)
    bank.APP=root
    bank.public=lambda: []
    bank.WORK=root
    (root/'live.json').write_text('[]')
    (root/'key.dpapi').write_bytes((voice.WORK/'key.dpapi').read_bytes())
    voice.SOURCE=root/'fixture.json'
    lines=['Una frase nuova per la prova.']
    def run():
        voice.SOURCE.write_text(json.dumps({'learners':[{'sentences':[{'it':s} for s in lines]}]}))
        bank.package()
        return {f.name:f.read_bytes() for f in (root/'audio').glob('*.bin')}
    first=run()
    assert len(first)==1
    lines.extend(['Una frase nuova per la prova','Domani andiamo al parco.'])
    second=run()
    assert len(second)==2 and first.items()<=second.items()
    assert run()==second
print('Additions, punctuation normalization, deduplication and stable rebuild passed')
