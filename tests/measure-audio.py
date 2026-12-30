"""Independent checks on the bounded, locally generated calibration files only.

Requires FFmpeg/FFprobe with the ebur128 filter plus NumPy.  This is an
instrument reading, not evidence about a voice, speaker, or listening quality.
"""
import hashlib
import json
import os
import pathlib
import re
import subprocess
import sys
import numpy as np

def read_hash(path):
    with path.open('rb') as handle:
        return hashlib.file_digest(handle, "sha256").hexdigest()

def external(path):
    data = json.loads(subprocess.check_output([
        'ffprobe', '-v', 'error', '-of', 'json', '-show_entries',
        'format=format_name,duration:stream=codec_type,codec_name,sample_rate,channels,duration,duration_ts,nb_frames,time_base,start_time',
        str(path)
    ]))
    measurement = subprocess.run([
        'ffmpeg', '-nostdin', '-nostats', '-hide_banner', '-xerror', '-threads', '1',
        '-i', str(path), '-map', '0:a:0', '-filter:a', 'ebur128=peak=true:framelog=verbose',
        '-f', 'null', '-'
    ], stderr=subprocess.PIPE, text=True, check=True)
    stats = measurement.stderr.split('Summary:')[-1]
    info = {k:float(re.search(r'\b'+name+r':\s*([-\d.]+)\s',stats).group(1))
        for k,name in [('lufsI','I'),('truePeakDb','Peak'),('rangeLU','LRA')]}
    return {'sha256':read_hash(path),'media':data,**info}

def main_freq(samples,rate,expected,width=2):
    # 1 s Hann window plus zero padding. Independent of the application FFT.
    nfft=262144
    spec=np.abs(np.fft.rfft(np.hanning(len(samples))*samples,nfft))
    lo=int((expected-width)*nfft/rate)
    hi=int((expected+width)*nfft/rate)
    k=int(np.argmax(spec[lo:hi]))+lo
    a,b,c=spec[k-1:k+2]
    assert b>5
    return round((k+.5*(a-c)/(a+c-2*b))*rate/nfft,5)

def verify_long(folder,log):
    details=[]
    baseline=json.loads(log.read_text())
    ten=json.loads(pathlib.Path(os.environ['FINAL_TEN_MINUTES']).read_text()) if os.getenv('FINAL_TEN_MINUTES') else baseline
    for seconds in [45,60,180,600]:
        run=ten if seconds==600 else baseline
        row=next(x for x in run['rows'] if x['key']=='v3' and x['seconds']==seconds and x['round']==1)
        path=folder/f'v3-{seconds}-1.wav'
        info=external(path)
        assert info['sha256']==row['output']['hash']==row['project']['master']['id']
        a,=info['media']['streams']
        assert a['sample_rate']=='48000' and a['codec_name']=='pcm_f32le' and a['channels']==2
        assert a['duration_ts']==48000*seconds
        assert path.stat().st_size==44+seconds*48000*8
        x=np.memmap(path,dtype='<f4',mode='r',offset=44).reshape(-1,2)
        for i in range(0,len(x),65536):
            z=x[i:i+65536]
            assert np.isfinite(z).all() and np.abs(z).max()<1
        windows={}
        for s in [0,seconds//2,seconds-1]:
            readings=[main_freq(x[s*48000:(s+1)*48000,0],48000,f) for f in [211.7,317.1]]
            assert max(abs(a-b) for a,b in zip(readings,[211.7,317.1]))<.09
            windows[s]=readings
        assert abs(info['lufsI']+16)<=.3 and info['truePeakDb']<=-.9,info
        details.append({'durationSec':seconds,'release':run['releases']['v3'],**info,'expectedHz':[211.7,317.1],'frequenciesAtSec':windows})
    return details

def verify_exports(folder,report):
    inspected={}
    expected=1.6
    for key,item in json.loads(report.read_text())['formats'].items():
        if not item['supported']:
            inspected[key]={'supported':False}
            continue
        path=folder/('codec-'+key+'.'+item['extension'])
        info=external(path)
        assert info['sha256']==item['sha256']
        streams=info['media']['streams']
        track,=[s for s in streams if s['codec_type']=='audio']
        assert track['channels']==2 and int(track['sample_rate'])==48000
        assert track['codec_name'] in {
            'wav':['pcm_f32le'],'wav16':['pcm_s16le'],'wav24':['pcm_s24le'],
            'flac':['flac'],'mp3':['mp3'],'webm':['opus'],'opus':['opus'],'mp4':['opus','aac']
        }[key],track
        decoded=subprocess.check_output([
            'ffmpeg','-v','error','-threads','1','-xerror','-i',str(path),'-map','0:a:0','-f','f32le','-'
        ])
        x=np.frombuffer(decoded,dtype='<f4').reshape(-1,2)
        frames=len(x)
        lossless=key in ['wav','wav16','wav24','flac']
        drift=frames-round(48000*expected)
        assert abs(drift)<=(0 if lossless else 2400),(key,drift)
        maximum=float(np.max(np.abs(x)))
        assert np.isfinite(x).all() and maximum<1
        hz=main_freq(x[12000:60000,0],48000,210)
        assert abs(hz-210)<.08,(key,hz)
        assert abs(info['lufsI']+16)<=.65 and info['truePeakDb']<=-.9, (key,info)
        if key in ('webm','mp4'):
            video,=[s for s in streams if s['codec_type']=='video']
            assert abs(float(video.get('duration',info['media']['format']['duration']))-expected)<=.05
            assert video['codec_name'] in ['h264','vp8','vp9']
        else:
            assert len(streams)==1
        inspected[key]={**info,'decodedFrames':frames,'frameDelta':drift,'finite':True,
            'maximumSample':maximum,'expectedHz':210,'observedHz':hz}
    return inspected

if __name__=='__main__':
    out=pathlib.Path(os.environ.get('EVIDENCE','test-results'))
    data={'ffmpeg':subprocess.check_output(['ffmpeg','-version'],text=True).splitlines()[0],
          'fft':f'NumPy {np.__version__}, Hann 48000 points and quadratic frequency interpolation, N=262144',
          'scope':'Synthetic calibration only. EBU R128 and oversampled peak via FFmpeg. No subjective rating.'}
    if sys.argv[1]=='long':
        data['mixes']=verify_long(pathlib.Path(sys.argv[2]),out/'long-mixes.json')
    elif sys.argv[1]=='exports':
        data['exports']=verify_exports(out,pathlib.Path(sys.argv[2]))
    else:
        raise SystemExit('Use long DIR or exports REPORT.json')
    print(json.dumps(data,indent=2))
