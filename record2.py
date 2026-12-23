from pathlib import Path
from track import track,state
import sys
v=sys.argv[1];files=sorted([p for d in sys.argv[2:] for p in Path('qa',d).glob('*.png')],key=lambda p:p.stat().st_mtime_ns)
def active():return {a['name'] for a in state()['assets'] if a['version']==v and a.get('role')=='QA' and a.get('author')=='Hermes'}
for j in range(3):
 seen=active();missing=[p.as_posix() for p in files if p.as_posix() not in seen];print('missing',missing)
 if not missing:break
 try:track(*missing,role='QA',v=v)
 except Exception as e: print(str(e)[:100])
assert all(p.as_posix() in active_set for active_set in [active()] for p in files)
