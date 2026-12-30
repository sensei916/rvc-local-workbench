import sys, math, json, struct, hashlib, zipfile, pathlib
# Run in a separate working directory containing the pinned RVC checkout and original archive.
archive=pathlib.Path("paimon_cn.zip")
assert hashlib.sha256(archive.read_bytes()).hexdigest()=="44f18c72bb37c9a4ddf4b4c542cb3526082adb4dcc62e36efcf8e7674cec09e1"
with zipfile.ZipFile(archive) as z:
 assert sorted(z.namelist())==["added_IVF522_Flat_nprobe_1_paimon_cn_v2.index","paimon_cn.pth"]
 pathlib.Path("checkpoint").mkdir(exist_ok=True)
 for name in z.namelist():
  pathlib.Path("checkpoint",name).write_bytes(z.read(name))

import numpy as np, torch, faiss, onnx, onnxruntime as ort
sys.path.insert(0,str(pathlib.Path('rvc').resolve()))
from infer.module.models import SynthesizerTrnMs768NSFsid
from torch import nn
from infer.module.attentions import MultiHeadAttention
from torch.nn import functional as F
torch.set_num_threads(4)
faiss.omp_set_num_threads(4)
c=torch.load('checkpoint/paimon_cn.pth',weights_only=True,map_location='cpu')
assert c['version']=='v2' and c['f0']==1 and c['config'][-1]==40000
cfg=list(c['config']); cfg[-3]=c['weight']['emb_g.weight'].shape[0]
model=SynthesizerTrnMs768NSFsid(*cfg,is_half=False)
del model.enc_q
missing,unexpected=model.load_state_dict(c['weight'],strict=False)
assert not missing and not unexpected,(missing,unexpected)
model.eval().float()
model.remove_weight_norm()
class Export(nn.Module):
 def __init__(self,m):
  super().__init__(); self.m=m
 def forward(self,phone,phone_lengths,pitch,ds,rnd,source_excitation):
  m=self.m; g=m.emb_g(ds).unsqueeze(-1)
  mean,logs,mask=m.enc_p(phone,pitch,phone_lengths)
  z=m.flow((mean+torch.exp(logs)*rnd)*mask,mask,g=g,reverse=True)*mask
  d=m.dec
  har=d.m_source.l_tanh(d.m_source.l_linear(source_excitation)).transpose(1,2)
  x=d.conv_pre(z)+d.cond(g)
  for i,(up,noise) in enumerate(zip(d.ups,d.noise_convs)):
   x=up(F.leaky_relu(x,d.lrelu_slope))+noise(har)
   x=sum(d.resblocks[i*d.num_kernels+j](x) for j in range(d.num_kernels))/d.num_kernels
  return torch.tanh(d.conv_post(F.leaky_relu(x)))
wrap=Export(model).eval()
idx=faiss.read_index(str(next(pathlib.Path('checkpoint').glob('*.index'))))
assert idx.d==768 and idx.ntotal>0
# IVF centroids are trained on the original retrieval vectors. Preserve all
# coarse centroids (within Vela's 1024-vector format), no arbitrary subsampling.
ivf=faiss.extract_index_ivf(idx)
centers=np.asarray(ivf.quantizer.reconstruct_n(0,ivf.nlist),dtype='<f4')
assert 1<=len(centers)<=1024 and centers.shape[1]==768 and np.isfinite(centers).all()
pathlib.Path('retrieval.bin').write_bytes(struct.pack('<4sIII',b'PPRI',1,len(centers),768)+centers.tobytes())
print('FAISS',idx.ntotal, 'centers',len(centers),flush=True)
def inputs(n):
 rng=np.random.default_rng(2026+n)
 return (torch.from_numpy(centers[np.arange(n)%len(centers)][None].copy()),torch.tensor([n]),torch.full((1,n),70,dtype=torch.int64),torch.tensor([0]),torch.from_numpy(rng.standard_normal((1,192,n)).astype('f4')*.35),torch.from_numpy((.1*np.sin(2*np.pi*330*np.arange(n*400)/40000)).astype('f4')[None,:,None]))
names=['phone','phone_lengths','pitch','ds','rnd','source_excitation']
# Replace only the relative-position indexing equations, not learned weights.
# The upstream trace freezes Python int(length); gather is truly dynamic.
with torch.no_grad():
 before={n:wrap(*inputs(n)).numpy() for n in [64,123,257]}
def dynamic_attention(self,query,key,value,mask=None):
 b,d,ts=key.size(); tt=query.size(2)
 q=query.view(b,self.n_heads,self.k_channels,tt).transpose(2,3)
 k=key.view(b,self.n_heads,self.k_channels,ts).transpose(2,3)
 v=value.view(b,self.n_heads,self.k_channels,ts).transpose(2,3)
 qscaled=q/math.sqrt(self.k_channels)
 scores=torch.matmul(qscaled,k.transpose(-2,-1))
 if self.window_size is not None:
  w=self.window_size
  i=torch.arange(tt,device=q.device); j=torch.arange(ts,device=q.device)
  diff=j[None,:]-i[:,None]+w
  rel=torch.matmul(qscaled,self.emb_rel_k.unsqueeze(0).transpose(-2,-1))
  scores=scores+torch.gather(rel,-1,diff.clamp(0,2*w)[None,None].expand(b,self.n_heads,-1,-1))*((diff>=0)&(diff<=2*w))[None,None]
 if self.proximal_bias or self.block_length is not None: raise RuntimeError("unsupported attention configuration")
 if mask is not None: scores=scores.masked_fill(mask==0,-1e4)
 prob=F.softmax(scores,dim=-1)
 out=torch.matmul(prob,v)
 if self.window_size is not None:
  target=i[:,None]+torch.arange(-w,w+1,device=q.device)[None,:]
  valid=(target>=0)&(target<ts)
  weights=torch.gather(prob,-1,target.clamp(0,ts-1)[None,None].expand(b,self.n_heads,-1,-1))*valid[None,None]
  out=out+torch.matmul(weights,self.emb_rel_v.unsqueeze(0))
 return out.transpose(2,3).contiguous().view(b,d,tt),prob
MultiHeadAttention.attention=dynamic_attention
with torch.no_grad():
 for n,expected in before.items():
  diff=float(np.max(np.abs(wrap(*inputs(n)).numpy()-expected)))
  print('relative attention equivalence',n,diff,flush=True)
  assert diff < .001
 torch.onnx.export(wrap,inputs(64),'voice.onnx',input_names=names,output_names=['audio'],dynamic_axes={'phone':{1:'frames'},'pitch':{1:'frames'},'rnd':{2:'frames'},'source_excitation':{1:'samples'},'audio':{2:'samples'}},opset_version=17,dynamo=False,external_data=False)
onnx.checker.check_model('voice.onnx')
o=ort.SessionOptions();o.intra_op_num_threads=4
sess=ort.InferenceSession('voice.onnx',sess_options=o,providers=['CPUExecutionProvider'])
for n in [64,123,257]:
 inp=inputs(n)
 with torch.no_grad(): expected=wrap(*inp).numpy()
 actual=sess.run(None,{k:v.numpy() for k,v in zip(names,inp)})[0]
 err=float(np.max(np.abs(actual-expected)))
 print('test',n,actual.shape,'peak',float(np.max(np.abs(actual))),'max_error',err,flush=True)
 assert actual.shape==(1,1,n*400) and np.isfinite(actual).all() and np.max(np.abs(actual))>1e-6 and err<.015
h=lambda p: hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
meta={'en':'派蒙（中文） / Paimon CN','hash':h('voice.onnx'),'retrieval':h('retrieval.bin'),'rate':40000,'encoder':'hubert.onnx'}
pathlib.Path('voice.json').write_text(json.dumps(meta,ensure_ascii=False),encoding='utf-8')
with zipfile.ZipFile('Paimon-CN-Vela.zip','w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for p in ['voice.json','voice.onnx','retrieval.bin']:z.write(p)
print(meta,flush=True)
