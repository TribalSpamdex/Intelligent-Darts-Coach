"""Verify the actual public Pages bytes against this checkout's sealed release."""
import argparse,concurrent.futures,hashlib,json,time,urllib.request
from pathlib import Path

def verify(url,manifest):
    stamp=str(time.time_ns())
    def get(path):
        request=urllib.request.Request(url+path+'?idc_verify='+stamp,headers={'Cache-Control':'no-cache'})
        with urllib.request.urlopen(request,timeout=30) as response:return response.read()
    assert json.loads(get('release.json'))==manifest,'Published release metadata differs'
    def check(item):
        path,expected=item
        assert hashlib.sha256(get(path)).hexdigest()==expected,'Published asset differs: '+path
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:list(pool.map(check,manifest['files'].items()))
    print('VERIFIED LIVE:',manifest['version'],'build='+manifest['build'],'files='+str(len(manifest['files'])),flush=True)

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--url',default='https://tribalspamdex.github.io/Intelligent-Darts-Coach/site/');parser.add_argument('--attempts',type=int,default=1)
    args=parser.parse_args();manifest=json.loads((Path(__file__).resolve().parent.parent/'site/release.json').read_text())
    for attempt in range(args.attempts):
        try:verify(args.url,manifest);break
        except Exception as error:
            print('Live verification attempt',attempt+1,repr(error),flush=True)
            if attempt+1==args.attempts:raise
            time.sleep(15)
