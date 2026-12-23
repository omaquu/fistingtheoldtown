import subprocess as sp,sys,pathlib,json,urllib.request as u
root=pathlib.Path(__file__).resolve().parent
base='http://127.0.0.1:8765/'
boot=json.load(u.urlopen(base+'api/boot'));headers={'X-Studio':boot['key']};gid='e342d31930e86a067287'
def state():return json.load(u.urlopen(u.Request(base+'api/state?g='+gid,headers=headers)))
def track(*files,role='Art/3D',v='v1.0'):
 for f in files:
  assert (root/f).is_file();sp.run([sys.executable,'-I','-X','utf8',str(root.parent/'.hermes/skills/game-studio-dashboard/scripts/studio.py'),'asset','--project',str(root),'--path',f,'--name','Hermes','--role',role,'--version',v],check=True,stdout=sp.DEVNULL)
 a=state()['assets'];assert all(any(i.get('name')==f and i.get('author')=='Hermes' and i.get('version')==v and i.get('role')==role for i in a) for f in files); print('verified',files)
if __name__=='__main__':track(*sys.argv[1:],role='QA')
