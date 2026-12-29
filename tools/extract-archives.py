import os, sys, zipfile, subprocess, shutil
root = sys.argv[1]
skip = {'_downloads', 'ninja-adventure-pack'}
for cat in sorted(os.listdir(root)):
    cp = os.path.join(root, cat)
    if not os.path.isdir(cp) or cat in skip: continue
    for pack in sorted(os.listdir(cp)):
        pp = os.path.join(cp, pack)
        if not os.path.isdir(pp): continue
        for f in sorted(os.listdir(pp)):
            fp = os.path.join(pp, f)
            low = f.lower()
            try:
                if low.endswith('.zip'):
                    out = os.path.join(pp, os.path.splitext(f)[0])
                    os.makedirs(out, exist_ok=True)
                    with zipfile.ZipFile(fp) as z:
                        for m in z.namelist():
                            if m.startswith('/') or '..' in m.split('/'): continue
                            z.extract(m, out)
                    os.remove(fp); print('unzip', cat+'/'+pack+'/'+f)
                elif low.endswith(('.rar', '.7z')):
                    out = os.path.join(pp, os.path.splitext(f)[0]); os.makedirs(out, exist_ok=True)
                    tool = '7zz' if shutil.which('7zz') else ('7z' if shutil.which('7z') else ('unar' if shutil.which('unar') else None))
                    if not tool: print('SKIP(no tool)', f); continue
                    cmd = [tool, 'x', '-o'+out, '-y', fp] if tool != 'unar' else [tool, '-q', '-o', out, fp]
                    subprocess.run(cmd, capture_output=True)
                    os.remove(fp); print('unpack', cat+'/'+pack+'/'+f)
            except Exception as e:
                print('ERR', fp, e)
