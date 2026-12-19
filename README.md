# Vela · 本地 RVC 变声工作台

新增独立 [本地引擎适配器与验证记录](docs/local-engine.md)。下文描述原有工作台。新适配器默认可按需读取静态镜像，使用前请核对模型授权和流量条件。

Vela 在浏览器里处理音频，提供语音、翻唱和多声线分段合唱。中文与 English 可即时切换。项目是一个独立的静态应用，运行时没有付费服务或音频上传接口。默认只访问同源静态资源。选择第三方静态镜像后，对方能看到下载的模型路径及常规网络请求信息。

**首次使用需要自己准备授权模型。** 目录中的 61 项仅包含识别和匹配信息。开箱即可试用录音、波形、本地 eSpeak NG 文字转语音与音频试听。真实 RVC 音色、实机性能和云端音质差异尚未验证，详见 [验收报告](docs/acceptance.md) 和 [实现映射](docs/mapping.md)。

## 在本机启动

使用 Node.js 22.12+ 或 24 与 npm。在项目根目录执行

```sh
npm ci
npm run build
npm run preview -- --host 127.0.0.1
```

打开终端打印的本地链接。开发模式用 `npm run dev`。构建的 `dist/` 使用相对路径，可以放在静态服务器子目录。不要直接双击 HTML。建议使用支持 WebAssembly SIMD、IndexedDB 和模块 Worker 的近期 Chromium。麦克风和安全摘要需要 localhost 或 HTTPS。其他浏览器支持的音频容器及编码可能不同。静态服务器需要为 .wasm 和 .mjs 设置正确的 MIME 类型。

支持跨源隔离的站点可设置 `Cross-Origin-Opener-Policy: same-origin` 与 `Cross-Origin-Embedder-Policy: require-corp`。无隔离时使用单线程 WASM，WebGPU 需要浏览器及驱动支持。多线程最多 4 线程。设备使用相同的 DSP 与分窗参数，结果仍可能受浮点实现与显存、内存限制影响。

## 导入音频与模型

1. 点右上角「模型」。直接多选所需的基础模型文件，文件名见下表。导入不发往网络。浏览器存储受站点配额、无痕模式及用户清理影响，应另存原件。
2. 使用自有声线时，选择「新建声线」、原生采样率和对应的编码器，同时选择声线 ONNX 与 PPRI 格式 retrieval.bin。也可以导入 Vela 导出的 ZIP。使用目录声线时先选声线，再在导入菜单选择该声线，导入匹配的网络及码本。目录已知权重摘要会严格比对。没有配套码本时无法执行转换。
3. 选文件或拖入音频。录音结束、文字合成后会自动成为输入，可试听干声。选语音、翻唱或合唱。合唱按秒设置各段起点，首段从零开始，支持给每段指定不同声线。检查各段设置，主声线的自动调参会应用于整个任务。
4. 选变调预设或移动刻度，方向键每次 1 半音。自动调参需要 RMVPE，歌曲还需要分离模型。策略使用参考音高中位值、输入 P10–P90 和高低音余量，最多建议移动一个八度。无可信参考时保留原调。
5. 点「开始本地变声」。工作线程运行时可取消。导入、浏览器解码和离线交叉淡化阶段可能须等单步完成。播放时可切换原声、伴奏及成品。混音推子停下后约 200 ms 触发重新母带处理，完成后才可下载。WAV 为小端 Float32，MP3 采用 320 kbps，40 kHz 成品仅在 MP3 编码时转换到 48 kHz。WAV 保留模型原生速率，多模型合唱使用其中最高速率。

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

## 静态分块镜像

可将已获准存放的基础文件、`<id>.onnx` 和 `<id>/retrieval.bin` 放进私有输入目录。执行以下命令生成全新的输出文件夹。工具只读约定路径，不会上传。

```sh
node scripts/mirror.mjs ./authorized-files ./new-local-mirror
```

将输出中的 models 目录放入本地静态根目录，在「模型」中填入同源根路径（如 `./`）并选择预热，或只缓存指定声线。也接受允许 CORS 的可信 HTTPS 静态镜像。预热包含全部五种基础文件。单次转换只请求实际依赖。空地址始终只读本地，镜像地址按会话使用。

读取 `models/manifest.json`，以文件名为键。每项含 `chunks` 静态相对路径数组、`totalSize`、`sha256` 和可选的 `chunkSha256` 数组。兼容旧分离器 manifest 键。已知摘要优先固定，旧清单中缺失完整摘要且无固定值的项目会被拒收。请使用可信本地文件，或由可信发布者提供完整清单。与文件同源的摘要只能校验完整性。不会自动信任未知镜像。已缓存项目读取前再次核对摘要。清空操作会同时删除自定义模型和基础模型。

## 验证

```sh
npm test
npm run build
npx playwright install chromium
npm run browser
node tests/chorus.mjs
```

可用环境变量 `CHROME_PATH` 选择已有的无头 Chromium。可选的形状与数据流测试需要 Python、onnx 和一个新的临时目录。以下示例适用于 POSIX 终端。不要把生成物放进源码树或作为真实权重使用。

```sh
python -m pip install onnx
tempdir=$(mktemp -d)
python tests/fixtures.py "$tempdir"
PROBES="$tempdir" npm run browser
```

测试会使用独立临时浏览器上下文、模拟麦克风和生成信号。证据写在本地 evidence 目录。依赖及资料来源见 [第三方说明](docs/credits.md)。

## English quick start

Run `npm ci`, `npm run build` and `npm run preview` with Node 22.12+ or 24. Open the printed localhost address and choose EN. The catalog contains metadata only. Import your licensed RMVPE and matching HuBERT files in Models. For a custom voice, select its native rate and encoder, then select both its dynamic RVC ONNX and PPRI retrieval.bin. Song and Chorus also require the pinned Kim Vocal 2 model. Leave the mirror blank for file-only operation. Import, record or synthesize a source, choose the voice, tune and convert. Export native Float32 WAV or a 320 kbps MP3. Synthetic regression checks and test graphs do not establish real-world model quality or mobile performance.

