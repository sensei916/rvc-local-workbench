# 派蒙（中文）社区 RVC v2
- 来源：[paciapancakes/paimon_cn](https://huggingface.co/paciapancakes/paimon_cn/tree/a9af090235d86eb531b5e540f14cedc6c76852ab)，发布者标签 Apache-2.0。角色及训练素材权利不由此标签保证；仅在有权的本机用途使用。公开网站不重新分发模型权重或录音。
- 原始包为 119,618,623 字节，SHA-256 `44f18c72bb37c9a4ddf4b4c542cb3526082adb4dcc62e36efcf8e7674cec09e1`，含 PTH 与 FAISS IVF 索引两项，无音频。已安全读取张量权重并转换为 RVC v2 40 kHz FP32 ONNX。
- 兼容包：只含 voice.json、voice.onnx、retrieval.bin。FAISS 原索引 20,385 个向量，Vela PPRI-1 使用全部 522 个原始 IVF 质心（768D），不等同于逐向量检索；不声明听感无损。
- 验证：动态 64/123/257 帧均用 ONNX Runtime CPU 与 PyTorch 对比，有限非零输出且最大差异小于 0.000002。真实声线听感不由该数值保证。
- 导入：模型页 → 勾选本机使用权 → 导入兼容 ZIP。已安装的精确 HuBERT 和 RMVPE 可复用；缺失时点击下载，按提示确认。旧目录不变。

## 复现（可选，Python CPU）
仅供已有原始包且有权使用的用户。独立目录中放入原始包 `paimon_cn.zip`，获取 RVC-Project/Retrieval-based-Voice-Conversion-WebUI 官方仓库固定修订 `18fe9fc8e820b9845cdfdb3b20409f5f4b17113c` 至 `rvc/`。Python 3.12，CPU PyTorch 2.16.0、ONNX 1.24.0、ONNX Runtime 1.32.0、FAISS CPU 1.16.1，运行本仓库 `scripts/community/convert-paimon.py`。脚本校验原始包摘要、只解包固定两项、以 weights_only=True 读取张量、保留训练权重，重新表达动态相对位置索引并对照三种帧长，生成兼容 ZIP。不同软件版本产生的权重图摘要可能不同；仅上文经核验的精确版本可享受专用自动依赖流程。脚本不会访问或上传用户音频。
