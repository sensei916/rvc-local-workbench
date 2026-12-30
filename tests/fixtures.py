"""Generate disposable ONNX contract probes, with no trained weights."""
import sys
from pathlib import Path
import struct
import onnx
from onnx import TensorProto as T, helper as h

root = Path(sys.argv[1])
root.mkdir(exist_ok=True)
def tensor(name, dims):
    return h.make_tensor_value_info(name, T.FLOAT, dims)

def make(name, inputs, shape, nodes, initial=()):
    graph = h.make_graph(nodes, 'contract', inputs, [tensor('y', shape)], list(initial))
    model = h.make_model(graph, opset_imports=[h.make_opsetid('', 17)], ir_version=8)
    onnx.checker.check_model(model)
    onnx.save_model(model, root / (name + '.onnx'))

for name, source, inp, dims, value in [
    ('rmvpe', 'mel', [1,128,'time'], [1,1500], 220.),
    ('hubert','source',[1,1,'samples'], [1,302,768], .1),
    ('hubert-v1','source',[1,1,'samples'], [1,302,256], .12),
    ('hubert-base-japanese','source',[1,1,'samples'], [1,302,768], .15)]:
    make(name,[tensor(source,inp)],dims,[h.make_node('ConstantOfShape',['shape'],['y'],value=h.make_tensor('v',T.FLOAT,[1],[value]))],[h.make_tensor('shape',T.INT64,[len(dims)],dims)])
make('probe',[tensor('source_excitation',[1,'samples',1]),tensor('phone',[1,'T',768])],[1,'samples',1],[h.make_node('Identity',['source_excitation'],['y'])])
make('Kim_Vocal_2',[tensor('input',[1,4,3072,256])],[1,4,3072,256],[h.make_node('Identity',['input'],['y'])])
(root / 'retrieval.bin').write_bytes(struct.pack('<4sIII',b'PPRI',1,1,768)+bytes(768*4))

