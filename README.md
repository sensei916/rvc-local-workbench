# Vela · 本地变声工作台

直接从声线库和输入区开始。可以选择文件、录音、合成文字或使用本地合成示例。首次访问默认为本地 RVC，点顶部引擎菜单可切换免模型演示。真实变声需要已获授权的模型。仓库不含权重、角色录音或插画。

[快速开始与适配器接入](INTEGRATION.md) · [本次验证](docs/studio-checks.md) · [本地引擎与静态镜像](docs/local-engine.md) · [来源和授权](docs/credits.md)

## 在本机启动

使用 Node.js 22.12+ 或 24。

```sh
npm ci
npm run build
npm run preview -- --host 127.0.0.1
```

打开终端打印的地址。首次可加 `?demo` 走免权重流程。开发使用 `npm run dev`。部署时保留 dist 内目录结构。模型下载会向静态镜像发送资源请求，音频只在本机处理。需要离线模型时先在设置中启用「仅用本地文件」。浏览器可能回收缓存，请保留原件。

## 模型格式

| 文件 | 输入契约与用途 |
|---|---|
| rmvpe.onnx | 16 kHz 分析，支持波形输入或 HTK 128 通道对数 Mel 输入。优先 360 档显著度输出，直接 F0 图没有置信度时不猜测八度错误 |
| hubert.onnx | 标准 768 维内容特征，16 kHz |
| hubert-v1.onnx | v1 专用 256 维特征 |
| hubert-base-japanese.onnx | 自建声线可选日语编码器，768 维 |
| Kim_Vocal_2.onnx | 翻唱及合唱必需。44.1 kHz 立体声 MDX，7680 FFT、1024 步长、3072 频点、256 帧、1.009 补偿 |
| 声线 ONNX | 动态帧长、100 fps、单说话人 sid 0。支持 phone、phone_lengths、pitch、nsff0 或 pitchf、sid 或 ds、rnd、source_noise 及 source_excitation。只传图中声明的输入。输出必须为 Float32 单声道原生帧数 |
| retrieval.bin | PPRI，前四字节是 ASCII 标识，随后为小端 uint32 版本 1、中心数量 1–1024、维数 256 或 768，最后为按行排列的小端 Float32。FAISS .index、.pth 与任意 ONNX 不能直接替代 |

只使用自己制作或明确获权的声线、语音和歌曲。导出包包含声线权重与检索码本，分享前需另外确认许可。本项目不提供训练、权重转换、人物肖像或第三方声音授权。


## 测试

```sh
npm test
npx playwright install chromium
npm run browser
node tests/chorus.mjs
```

另有合成 ONNX 接口探针，需要 Python 和 onnx 模块。在空临时目录创建，用 `PROBES` 变量传给 `node tests/engine-browser.mjs`。不要将探针作为训练权重分发。旧版验收文档仅供了解引擎沿革。

## English quick start

Use Node 22.12+ or 24. Run `npm ci`, `npm run build`, then `npm run preview`. Open the printed URL, select EN and choose Demo in the top bar, or append `?demo`. A three-second chime identifies the demo voice. Try Vocal melody, Preview 10s and Export. Real RVC requires compatible licensed networks and a PPRI retrieval file. In Models, enable Local files only to avoid static model downloads in this session. The browser processes audio locally. See [integration](INTEGRATION.md) for the adapter, model trust settings, tests and source pin.
