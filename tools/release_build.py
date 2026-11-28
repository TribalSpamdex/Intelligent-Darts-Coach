"""Seal a release deterministically; --check rejects stale or mixed assets."""
import hashlib,json,re,sys
from pathlib import Path

def digest(value):return hashlib.sha256(value).hexdigest()
def seal(files):
    files=dict(files)
    version=re.search(rb'<title>Intelligent Darts Coach V([^<]+)</title>',files['index.html']).group(1).decode()
    assets=json.loads(re.search(rb'const ASSETS=(\[.*?\]);',files['sw.js'],re.S).group(1))
    hashes={p.removeprefix('./'):digest(files[p.removeprefix('./')]) for p in sorted({p.split('?')[0] for p in assets})}
    build=digest(json.dumps({'version':version,'files':hashes},sort_keys=True,separators=(',',':')).encode())
    sw=files['sw.js'].decode()
    metadata='// BEGIN SEALED RELEASE\nconst RELEASE='+json.dumps({'version':version,'build':build,'files':hashes},separators=(',',':'))+';\n// END SEALED RELEASE'
    if '// BEGIN SEALED RELEASE' in sw:sw=re.sub(r'// BEGIN SEALED RELEASE.*?// END SEALED RELEASE',lambda _:metadata,sw,flags=re.S)
    else:sw=sw.replace('\nconst ASSETS=', '\n'+metadata+'\nconst ASSETS=',1)
    sw=re.sub(r"const CACHE='[^']+';", "const CACHE='IDC:assets:"+version+"';",sw,count=1)
    files['sw.js']=sw.encode()
    files['release.json']=(json.dumps({'version':version,'build':build,'files':{**hashes,'sw.js':digest(files['sw.js'])}},sort_keys=True,indent=2)+'\n').encode()
    return files

def main():
    root=Path(__file__).resolve().parent.parent/'site'
    files={str(p.relative_to(root)):p.read_bytes() for p in root.rglob('*') if p.is_file()}
    sealed=seal(files)
    if '--check' in sys.argv:
        assert all(files.get(p)==sealed[p] for p in ('sw.js','release.json')),'Release metadata is stale: run python tools/release_build.py'
    else:
        for p in ('sw.js','release.json'):(root/p).write_bytes(sealed[p])
    print('Release assets verified' if '--check' in sys.argv else 'Release sealed')
if __name__=='__main__':main()
