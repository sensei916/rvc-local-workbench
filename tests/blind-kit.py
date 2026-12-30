"""Create opt-in listening materials for synthetic AFM calibration, without scores.

Run tests/calibration-browser.mjs first. Reads only files in that fixture
directory and checks their identities. No personal inputs and no RVC weights.
"""
import csv, hashlib, json, math, os, pathlib, random, re, subprocess, wave
import numpy as np

path=pathlib.Path(os.environ.get('EVIDENCE','test-results'))/'calibration'
sheet=path/'blind'
sheet.mkdir(exist_ok=True)
src=json.loads((path/'signals.json').read_text())
assert src['asserted'] and src['source']['rate']==48000
rate=48000
slot=src['source']['slot']
rng=random.Random(300122)
labels=['input','lumen','amber']
output=[]
answers=[]
matrix=[]
migration=[]
streams={}
for name in labels:
    p=path/(name+'.wav')
    digest=hashlib.sha256(p.read_bytes()).hexdigest()
    expected=src['source']['sha256'] if name=='input' else next(row['native']['hash'] for row in src['runs'] if row['id']=='aurora-'+name)
    assert digest==expected
    audio=subprocess.check_output(['ffmpeg','-v','error','-xerror','-i',str(p),'-map','0:a:0','-f','f32le','-'])
    buf=np.frombuffer(audio,dtype='<f4')
    assert len(buf)==src['source']['frames'] and np.isfinite(buf).all() and np.max(np.abs(buf))<1
    streams[name]=buf

def loudness(x):
    a=subprocess.run(['ffmpeg','-hide_banner','-nostdin','-nostats','-f','f32le','-ar','48000','-ac','1','-i','-',
        '-af','ebur128=peak=true:framelog=verbose','-f','null','-'],input=x.astype('<f4').tobytes(),
        stderr=subprocess.PIPE,check=True)
    b=a.stderr.decode().split('Summary:')[-1]
    return tuple(float(re.search(r'\b'+k+r':\s*([-0-9.infa]+)\s',b)[1]) for k in ['I','Peak'])

def pitch(x):
    # Evaluate voiced centres only. Search harmonic correlation with parabolic
    # interpolation. This code is independent of the browser pitch estimator.
    rows=[]
    for i in range(rate//4,slot-rate//4,960):
        s=x[i-1440:i+1440].astype('d')
        s -= s.mean()
        a=np.correlate(s,s,'full')[len(s)-1:len(s)+720]
        e=np.r_[0,np.cumsum(s*s)]
        lag=np.arange(0,len(a))
        a /= np.sqrt((e[len(s)-lag])*(e[-1]-e[lag])+1e-30)
        high=max(a[100:700])
        peaks=np.where((a[1:-1]>=a[:-2])&(a[1:-1]>a[2:])&(a[1:-1]>=.92*high))[0]+1
        k=next((idx for idx in peaks if idx>100),None)
        if not k or high<.65: continue
        l,v,r=a[k-1:k+2]
        delta=np.clip(.5*(l-r)/(l+r-2*v+1e-12),-.5,.5)
        rows.append(rate/(k+delta))
    if not rows: return None
    return np.asarray(rows,dtype='d')

for k,kind in enumerate(src['source']['kinds']):
    group='S%02d'%(k+1)
    order=list(labels)
    rng.shuffle(order)
    values={n:streams[n][k*slot:(k+1)*slot] for n in labels}
    measures={n:loudness(x) for n,x in values.items()}
    silent=k==7
    if silent:
        assert all(np.max(np.abs(x))<=1e-7 for x in values.values())
    target=min([-23.0]+[I-P-2.1 for I,P in measures.values()]) if not silent else None
    stats={}
    for key,n in zip('ABC',order):
        x=values[n]
        I,P=measures[n]
        gain=target-I if not silent else 0
        samples=np.rint(x*(10**(gain/20))*32767).astype('<i2')
        y=samples.astype('d')/32768
        met,pk=loudness(y)
        if not silent:
            assert abs(met-target)<=.2 and pk<=-1.95, (group,n,target,met,pk)
        f=sheet/(group+'-'+key+'.wav')
        with wave.open(str(f),'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes(samples.tobytes())
        row={'sourceLUFS':I if not silent else None,'matchGainDb':round(gain,2),
            'matchedLUFS':met if not silent else None,'matchedTruePeakDb':pk if not silent else None,
            'max':float(np.max(np.abs(x))),'deltaPeak':float(np.max(np.abs(np.diff(x)))),'sha256':hashlib.sha256(f.read_bytes()).hexdigest()}
        if k in (2,3,4):
            reads=pitch(x)
            assert reads is not None and len(reads)>=68
            f0=np.quantile(reads,[.05,.5,.95]).round(4)
            row.update({'p05_50_95_Hz':list(f0),'F0Windows':len(reads)})
            assert abs(f0[1]-(84 if k==3 else 192))<1.0,(n,k,f0)
            if k==4: assert 5<f0[2]-f0[0]<12
        stats[n]=row
        matrix.append([group,kind,key,'','','','','','','待人工评估'])
    output.append({'id':group,'kind':kind,'targetLUFS':target,'samples':stats})
    answers.append([group,kind,*order])
    migration.append([group,kind,'待提交可用许可和同版模型','','','','','','','','','','','','',''])
def write(name,rows):
    with name.open('w',encoding='utf-8-sig',newline='') as fp:
        csv.writer(fp).writerows(rows)
write(sheet/'听评记录.csv',[['组','测试条件','编号','听者编号','回放设备','清晰度 1–5','连续性 1–5','音高稳定 1–5','可闻问题与位置','状态'],*matrix])
write(path/'听评组织者-对应表.csv',[['组','条件','A','B','C'],*answers])
write(path/'A05-RVC-人工盲听矩阵.csv',[['组','条件','状态','授权来源与范围','角色及精确版本','模型及依赖哈希','有权输入哈希','设备与相同设置','2.0 文件摘要','3.0 文件摘要','匹配后 LUFS','独立真峰','随机次序','听者与设备','偏好','异常位置与判定'],*migration])
(path/'readings.json').write_text(json.dumps({'rounding':'0.1 LU, FFmpeg ebur128. Per-group matched playback at or below -23 LUFS / -2 dBTP. Silent slot unchanged. No human ratings.','signals':output},ensure_ascii=False,indent=2,allow_nan=False)+'\n')
print('9 analytic non-musical calibration slots | 27 level-matched clips | no human scores')
for row in output:
    print(row['id'], row['kind'],[s.get('p05_50_95_Hz',[]) for s in row['samples'].values()])
