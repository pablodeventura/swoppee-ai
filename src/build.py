"""Builds index.html from template.html + sentences.json (+ optional progress.json)."""
import json, sys, pathlib
d = pathlib.Path(__file__).parent
web = '--web' in sys.argv
src = {'learners': []} if web else json.loads((d / 'sentences.json').read_text(encoding='utf8'))
changed = False
for l in src['learners']:
    used = {s['id'] for s in l['sentences'] if 'id' in s}
    n = 1
    for s in l['sentences']:
        if 'id' not in s:
            while f"{l['id']}-{n}" in used: n += 1
            s['id'] = f"{l['id']}-{n}"; used.add(s['id']); changed = True
if changed and not web: (d / 'sentences.json').write_text(json.dumps(src, ensure_ascii=False, indent=1))
cfg = None
cp = d / 'backend.json'
if web and cp.exists(): cfg = json.loads(cp.read_text(encoding='utf8'))
prog = {}
pp = d / 'progress.json'
if not web and pp.exists(): prog = json.loads(pp.read_text(encoding='utf8'))
state = {
  "version": 1,
  "settings": {"passMark": 0.8, "retypeTimes": 3, "weeksPerMonth": 4,
               "strictness": [{"fromWeek": 1, "letters": 2}]},
  "learners": [] if cfg else src["learners"], "progress": prog}
if cfg: state["backend"] = cfg
# Italy picture quiz (same bank for every learner): quiz.json beside this file, or quiz/quiz.json
for qp in (d / 'quiz.json', d / 'quiz' / 'quiz.json'):
    if qp.exists(): state["quiz"] = json.loads(qp.read_text(encoding='utf8')); break
# Enjoy page photos (Paolo 2026-12-11): credits for the photos in enjoy-images/
ep = d / 'enjoy-images' / 'credits.json'
if ep.exists(): state["enjoy"] = json.loads(ep.read_text(encoding='utf8'))
if web:
    if not cfg or set(cfg) != {'url','key','email'} or not cfg['key'].startswith('sb_publishable_') or not cfg['url'].startswith('https://') or not cfg['email']:
        raise ValueError('Public backend configuration missing or invalid')
    if state['learners'] or state['progress']: raise ValueError('Private records in web build')
    quiz = state['quiz']
    if not quiz['questions']: raise ValueError('Missing quiz questions')
    ids = set()
    for q in quiz['questions']:
        options = [q['item'], *q['wrong']]
        if q['id'] in ids or len(options) != 4 or len(set(options)) != 4:
            raise ValueError(q['id'])
        ids.add(q['id'])
        for item in options:
            image = pathlib.Path(quiz['items'][item]['image'])
            if image.parts[0] != 'quiz-images' or '..' in image.parts or not (d.parent / image).is_file():
                raise ValueError(image)
if web:
    # Never publish a curriculum without its matching audio bank.
    import subprocess
    root = d.parent
    generator = root/'tools/package_audio.py'
    if not generator.is_file(): raise RuntimeError('Audio packaging tools are missing')
    interpreter = root.parent/'.voice'/('Scripts/python.exe' if sys.platform=='win32' else 'bin/python')
    subprocess.run([str(interpreter),str(generator)],check=True)
import time
build_id = time.strftime('%Y%m%d%H%M%S')
out = (d / 'template.html').read_text(encoding='utf8').replace('__BUILD__', build_id).replace('__WEEKCHOICE__', 'off' if '--noweekchoice' in sys.argv else 'on').replace('__STATE__', json.dumps(state, ensure_ascii=False).replace('<', '\\u003c'))
args = [a for a in sys.argv[1:] if not a.startswith('--')]
dest = pathlib.Path(args[0]) if args else d / 'index.html'
targets = [d.parent / 'index.html', d.parent / 'admin/index.html'] if web and '--both' in sys.argv else [dest]
for target in targets:
    target.write_bytes(out.encode('utf8'))
    print('wrote', target)

if web and '--both' in sys.argv:
    (d.parent / 'release.txt').write_text(build_id, encoding='ascii')
