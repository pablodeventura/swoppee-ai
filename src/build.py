"""Builds index.html from template.html + sentences.json (+ optional progress.json)."""
import json, sys, pathlib
d = pathlib.Path(__file__).parent
web = '--web' in sys.argv
src = {'learners': []} if web else json.loads((d / 'sentences.json').read_text())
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
if web and cp.exists(): cfg = json.loads(cp.read_text())
prog = {}
pp = d / 'progress.json'
if pp.exists(): prog = json.loads(pp.read_text())
state = {
  "version": 1,
  "settings": {"passMark": 0.8, "retypeTimes": 3, "weeksPerMonth": 4,
               "strictness": [{"fromWeek": 1, "letters": 2}]},
  "learners": [] if cfg else src["learners"], "progress": prog}
if cfg: state["backend"] = cfg
# Italy picture quiz (same bank for every learner): quiz.json beside this file, or quiz/quiz.json
for qp in (d / 'quiz.json', d / 'quiz' / 'quiz.json'):
    if qp.exists(): state["quiz"] = json.loads(qp.read_text()); break
# Enjoy page photos (Paolo 2026-12-11): credits for the photos in enjoy-images/
ep = d / 'enjoy-images' / 'credits.json'
if ep.exists(): state["enjoy"] = json.loads(ep.read_text())
import hashlib, time
build_id = time.strftime('%Y%m%d%H%M%S')
out = (d / 'template.html').read_text().replace('__BUILD__', build_id).replace('__WEEKCHOICE__', 'off' if '--noweekchoice' in sys.argv else 'on').replace('__STATE__', json.dumps(state, ensure_ascii=False).replace('<', '\\u003c'))
args = [a for a in sys.argv[1:] if not a.startswith('--')]
dest = pathlib.Path(args[0]) if args else d / 'index.html'
dest.write_text(out); print('wrote', dest, len(out), 'bytes')
