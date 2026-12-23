from pathlib import Path
import hashlib,zipfile,shutil,tempfile,subprocess
root=Path(__file__).resolve().parent
build=(root/'dist/index.html').read_bytes();h=hashlib.sha256(build).hexdigest()
reports=[Path(x) for x in ['qa/story20/report.json','qa/ready20/report.json','qa/moves20/report.json','qa/pair.json','qa/pair-cloud.json','qa/wet.json','qa/controls20/report.json','qa/storyfilm/report.json']];assert all(h in p.read_text() for p in reports)
files=[*Path().glob('*.mjs'),Path('package.json'),Path('package-lock.json'),Path('shell.html'),Path('README.md'),*reports,*[p for p in Path('art').iterdir() if p.name not in ['town-sprites.png','town-frames.json','spuke.png','spuke.json','sprites.png','frames.json','cover.jpg','place0.webp','place1.webp']],*[p for p in Path('vendor').rglob('*') if p.is_file()]]
with zipfile.ZipFile('Pottukoira-Spuken-kosto-v2.0-source.zip','w',zipfile.ZIP_DEFLATED) as z:
 for p in files:z.write(p)
with zipfile.ZipFile(z.filename) as z:
 assert z.testzip()==None and all(z.read(p.as_posix())==p.read_bytes() for p in files)
 work=Path(tempfile.mkdtemp(dir=Path.home()/'.hermes/cache/scratch'));z.extractall(work)
for cmd in [['npm.cmd','ci','--offline','--no-fund','--no-audit'],['npm.cmd','run','build']]:subprocess.run(cmd,check=True,cwd=work)
assert (work/'dist/index.html').read_bytes()==build
shutil.copyfile('dist/index.html','Pottukoira-Spuken-kosto-v2.0.html');assert Path('Pottukoira-Spuken-kosto-v2.0.html').read_bytes()==build
print('verified',h, len(files))