"""Train two compact log-spectral mapping networks on analytic formant pairs.
No audio recording, externally generated example or external checkpoint is read.
Run with CPython 3.11+, NumPy 2.3.5 (single-threaded BLAS)."""
import os
for key in ('OMP_NUM_THREADS','OPENBLAS_NUM_THREADS','MKL_NUM_THREADS','VECLIB_MAXIMUM_THREADS'):
    os.environ[key]='1'
import hashlib
import json
import math
from pathlib import Path
import struct
import sys
import numpy as np

root=Path(__file__).resolve().parent.parent
base=root/'public'/'palettes'/'models'
base.mkdir(parents=True,exist_ok=True)
profiles={'lumen':(1.092,1.48,1.1),'amber':(.904,-1.27,-.65)}
freq=700*np.expm1(np.linspace(np.log1p(65/700),np.log1p(12200/700),64))[None,:]
def training_pairs(seed,n,profile):
    rng=np.random.default_rng(seed)
    U=lambda a,b:rng.uniform(a,b,(n,1))
    tract=U(.83,1.2)
    first=U(210,910)
    second=np.maximum(first+U(135,470),U(660,2650))
    third=np.maximum(second+U(180,500),U(1900,3450))
    formants=[first,second,third,U(3500,4500),U(4700,6500),U(7100,9400)]
    scale,tilt,edge=profile
    slope=U(-9,-1.5);noise_floor=U(-64,-35)
    base_db=slope*np.log2((100+freq)/300)
    source=base_db.copy()
    target=base_db.copy()
    for i,f in enumerate(formants):
        center=f*tract
        q=U(.06,.16)
        width=48+center*q
        amp=U(7.5,18.0)*(1-.06*i)
        bump=lambda c,w:amp/(1+np.square((freq-c)/w))
        source+=bump(center,width)
        target+=bump(center*scale,width*scale)
    # Spectral tilt is a property of the synthetic tract. A lower, soft
    # spectral floor leaves quiet consonants essentially unchanged.
    target+=tilt*np.clip(np.log2((freq+300)/1350),-1.6,2.1)
    target+=edge*np.exp(-((freq-3000)/1200)**2)
    source=np.maximum(source,noise_floor)
    target=np.maximum(target,noise_floor)
    measured=source+rng.normal(0,1.45,source.shape)
    x=np.clip((measured-measured.mean(axis=1,keepdims=True))/18,-3,3)
    delta=target-source
    y=np.clip((delta-delta.mean(axis=1,keepdims=True))/9,-1,1)
    return x.astype(np.float32),y.astype(np.float32)

def fit(seed,profile):
    x,y=training_pairs(seed,12288,profile)
    u,v=training_pairs(seed+10000,1536,profile)
    rng=np.random.default_rng(seed+1)
    def layer(n,m):
        return [rng.normal(0,np.sqrt(2/(n+m)),(n,m)).astype(np.float32),np.zeros(m,np.float32)]
    params=layer(64,96)+layer(96,96)+layer(96,64)
    m=[np.zeros_like(p) for p in params]
    r=[np.zeros_like(p) for p in params]
    def run(x):
        w,b,p,q,h,j=params
        a=np.tanh(x@w+b)
        c=np.tanh(a@p+q)
        return a,c,np.tanh(c@h+j)
    step=0;history=[]
    for epoch in range(64):
        indices=rng.permutation(len(x))
        eta=.003*(.15+.85*.5*(1+math.cos(math.pi*epoch/64)))
        for indexes in indices.reshape(-1,256):
            z=x[indexes]
            a,c,out=run(z)
            errors=(out-y[indexes])*(1-out*out)/len(z)
            hc=(errors@params[4].T)*(1-c*c)
            ha=(hc@params[2].T)*(1-a*a)
            grads=[z.T@ha,ha.sum(0),a.T@hc,hc.sum(0),c.T@errors,errors.sum(0)]
            step+=1
            for p,g,mu,sq in zip(params,grads,m,r):
                mu*=.9;mu+=.1*g
                sq*=.999;sq+=.001*g*g
                p-=eta*(mu/(1-.9**step))/(np.sqrt(sq/(1-.999**step))+1e-8)
        if epoch in [0,7,15,31,47,63]:
            history.append([epoch+1,float(np.sqrt(np.mean(np.square(run(u)[2]-v)))*9)])
    metrics={'seed':seed,'train':len(x),'test':len(u),'epochs':64,'batch':256,
             'unchangedRmseDb':float(np.sqrt(np.mean(v*v))*9),'modelRmseDb':history[-1][1],'history':history}
    assert metrics['modelRmseDb']<.9*metrics['unchangedRmseDb']
    return params,metrics
def digest(x):
    return hashlib.sha256(x).hexdigest()
manifest={};catalog={};report={}
for index,(name,profile) in enumerate(profiles.items()):
    print('Fitting',name,flush=True)
    weights,metrics=fit(31047+index*97,profile)
    data=struct.pack('<4s7I',b'AFM1',1,48000,64,96,96,64,index)+b''.join(t.astype('<f4').tobytes() for t in weights)
    chunks=[];hashes=[]
    for i,p in enumerate(range(0,len(data),8192)):
        piece=data[p:p+8192]
        spec=name+'-'+str(i).zfill(2)+'.afm'
        (base/spec).write_bytes(piece)
        chunks.append('models/'+spec);hashes.append(digest(piece))
    key='aurora-'+name+'.afm'
    manifest[key]={'sha256':digest(data),'totalSize':len(data),'chunks':chunks,'chunkSha256':hashes}
    catalog['aurora-'+name]={'key':key,'hash':digest(data),'bytes':len(data),'pieces':len(chunks),'index':index}
    report[name]={**metrics,'sha256':digest(data),'parameters':sum(t.size for t in weights),'bytes':len(data),'profile':profile}
    print(name,json.dumps(report[name]),flush=True)
def write(path,obj):path.parent.mkdir(parents=True,exist_ok=True);path.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n')
write(base/'manifest.json',manifest)
write(root/'src/engine/palette/catalog.json',catalog)
write(root/'docs/verification/aurora/palette-training.json',{'method':'analytic spectral transfer, no recordings','license':'project-original numerical coefficients','numpy':np.__version__,'python':sys.version.split()[0],'metrics':report})
