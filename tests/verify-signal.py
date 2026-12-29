"""Inspect exported synthetic WAVs with NumPy autocorrelation and FFmpeg ebur128."""
from pathlib import Path
from subprocess import run, PIPE
import re, hashlib, json, os, struct
import numpy as np

folder=Path(os.environ.get('EVIDENCE','test-results'))
def measure(name,seconds,rate,channels,probe):
    path=folder/(name+'.wav')
    stream=path.read_bytes()
    assert stream[:4]==b'RIFF' and stream[8:12]==b'WAVE'
    fmt,ch,sr,_,align,bits=struct.unpack_from('<HHIIHH',stream,20)
    assert (fmt,ch,sr,align,bits)==(3,channels,rate,channels*4,32)
    raw=stream[44:]
    x=np.frombuffer(raw,dtype='<f4').reshape(-1,ch)
    frames=round(seconds*rate)
    assert len(x)==frames and np.isfinite(x).all() and np.max(np.abs(x))<1
    mono=x.mean(axis=1,dtype=np.float64)
    peak=float(np.max(np.abs(x)))
    diff=np.max(np.abs(x[1:]-x[:-1]),axis=1)
    stats=[]
    # Probe windows are spaced 3.6 s apart. Check the entrance and exit
    # of each actual 400 ms overlap as well as the largest sample delta.
    if probe:
        n=0
        while n+round(4*rate)<frames:
            start=n+round(3.6*rate)
            stop=min(frames,n+round(4*rate))
            guard=round(.01*rate)
            y=mono[start:stop]
            stats.append({"begin":round(start/rate,5),"end":round(stop/rate,5),
                "rms":round(float(np.mean(y**2)**.5),7),
                "maxDelta":round(float(np.max(diff[start-guard:stop+guard])),7)})
            n=start
    # Independent pitch estimate, no access to the application's pitch array.
    estimates=[]
    width=round(rate*.08)
    nfft=1<<(2*width-1).bit_length()
    for first in range(0,len(mono)-width,round(.05*rate)):
        y=mono[first:first+width].copy()
        y-=y.mean()
        rms=np.mean(y*y)**.5
        if rms<1e-4:continue
        s=np.fft.rfft(y,nfft)
        corr=np.fft.irfft(np.abs(s)**2,nfft)[:width]
        # Local maximum across likely vocal periods; take the shortest
        # strong peak to avoid selecting integer-multiple lags.
        corr/=corr[0]
        a,b=round(rate/490),round(rate/80)
        candidates=np.nonzero((corr[a:b]>corr[a-1:b-1])&(corr[a:b]>=corr[a+1:b+1]))[0]+a
        if not len(candidates):continue
        candidates=candidates[corr[candidates]>=max(.55,.95*max(corr[candidates]))]
        if not len(candidates):continue
        k=int(candidates[0])
        p,q,r=corr[k-1:k+2]
        delay=k+.5*(p-r)/(p-2*q+r)
        estimates.append(rate/delay)
    scan=run(['ffmpeg','-hide_banner','-nostats','-threads','1','-i',str(path),'-af','ebur128=peak=true','-f','null','-'],stderr=PIPE,check=True).stderr.decode()
    summary=scan.rsplit('Summary:',1)[1]
    lufs=float(re.search(r'\bI:\s+(-?[\d.]+)\s+LUFS',summary).group(1))
    dbtp=float(re.search(r'Peak:\s+(-?[\d.]+)\s+dBFS',summary).group(1))
    assert estimates and dbtp<=0
    percentiles=np.round(np.percentile(estimates,[10,50,90]),3).tolist()
    return dict(file=name,rate=sr,frames=len(x),seconds=len(x)/sr,channels=ch,
                floatBits=bits,pcmSha256=hashlib.sha256(raw).hexdigest(),
                wavSha256=hashlib.sha256(stream).hexdigest(),finite=True,
                fullScaleClips=int(np.sum(np.abs(x)>=1)),peak=peak,
                maxAdjacentSampleDelta=float(np.max(diff)),
                windowsF0=len(estimates),p10MedianP90Hz=percentiles,
                ffmpegLUFS=lufs,ffmpegTruePeakDbTP=dbtp,overlapChecks=stats)
comparison=json.loads((folder/'comparison.json').read_text())
longer=json.loads((folder/'cross-window.json').read_text())
short=measure('comparison',12+57/40000,40000,1,True)
extended=measure('cross-window',45+57/40000,40000,1,True)
assert short['pcmSha256']==comparison['after']['runs'][-1]['hash']
assert extended['pcmSha256']==longer['runs'][-1]['hash']
results={'method':'Independent autocorrelation (80 ms, 50 ms hop, 80-490 Hz), FFmpeg ebur128 true-peak. Untrained, synthetic ONNX probes only. No listening evaluation or trained voice conclusion.', 'short':short,'extended':extended}
if (folder/'probes-wav.wav').exists():results['arranged']=measure('probes-wav',5.6,48000,2,False)
print(json.dumps(results,indent=2))
