> 这是原工作台的历史资料。2.0 请先阅读 [使用说明](../README.md)、[授权状态](model-registry.md) 和 [本次验收](acceptance-v2.md)。

# Vela 本地引擎接入与验证

下文说明底层 API。新版已通过 [前端契约](../src/contracts/engine.ts) 接入，具体映射与注册逻辑见 [前端接入说明](../INTEGRATION.md)。

## 入口

开发时导入 `src/adapters/index.ts`。构建后可从站点根目录下的 `engine.js` 导入。保留相邻的 `assets/` 和 `runtime/`，文档基址应指向站点所在目录。底层调用方可用 `installLocalEngine(callback)` 获取默认实例。模块导入本身不启动任务。

```ts
import { createLocalRvcEngine } from './src/adapters'

const studio = createLocalRvcEngine({
  mirrors: ['./'], // 本站授权的静态镜像。空数组仅用已导入或缓存的数据
  history: false,
})
const cancel = new AbortController()
const input = await studio.decodeAudio(file, cancel.signal)
const report = await studio.inspectInput(input)
const result = await studio.convert({
  input,
  modelId,
  mode: 'auto',
  scene: 'natural',
  previewRangeSec: [report.bestStartSec, report.bestEndSec],
  signal: cancel.signal,
  onProgress: status => console.log(status.percent, status.humanMessageZh),
})
const fileToSave = await studio.exportAudio(result.audio, 'wav')
```

不传 `previewRangeSec` 时转换全段。调用 `cancel.abort()` 会终止当前 Worker 并拒绝任务。已经写入的完整文件可复用。浏览器原生解码和离线混音不能中途抢占，会在该步完成时检查取消状态。进度含中英文短句、阶段、百分比、预计剩余秒数和已验证的有效字节数。未知总量以 0 表示，未计入重试和双副本校验的额外网络开销。ETA 是按已用时间的粗略估计。

| 方法 | 输入和结果 |
|---|---|
| `listVoices`、`getCollections`、`setCollection` | 按 query、group、collection 筛选。传入集合名和 ID 数组保存，传 null 删除。支持自定义声线 |
| `getCacheStatus`、`preloadBaseModels`、`clearCache` | 统计模型字节，预热五种基础文件，清除基础模型、自定义模型和样片。调用方负责清理前的确认 |
| `importModels`、`exportModel` | 导入基础文件、自有 ONNX 与 PPRI 码本或 Vela ZIP。指定 modelId 匹配目录。自定义声线同时传 rate 和 encoder。校验 I/O 张量声明、摘要和码本，运行期另行检查输出。导出 ZIP 包含权重，须核实分享许可 |
| `getPreviewAudio`、`setPreviewAudio` | 按 ID 返回本地或镜像的 3 秒 WAV。可显式绑定自有录音的前三秒。没有样片时返回 NO_PREVIEW，不会冒充目标音色 |
| `decodeAudio`、`recordMicrophone`、`synthesizeLocalTts` | 原生解码、MP3 帧计数、AudioWorklet 单声道 Float32 采集与本地 eSpeak NG。录音返回 pause、resume、stop、cancel，stop 返回 AudioBuffer。麦克风要求安全上下文和授权 |
| `inspectInput`、`analyzeInputAudio`、`computeAutoParameters` | 前者不需要权重，给出启发式歌曲概率分数、响度、峰值、低电平估计和最饱满区间。完整体检与自动调参依赖 RMVPE。显式 song、chorus 先分离。底噪估计取 100 ms 窗 RMS 的低分位，在连续音乐中仅供参考 |
| `convert` | 模式为 auto、voice、song 或 chorus。合唱 segments 以秒为单位，首项从 0 开始，后续按 start 递增，每项含声线 id。返回 AudioBuffer、分轨 stems、参数、声线、历史 ID 或存储错误 |
| `auditionMultipleVoices` | 使用 modelIds 数组替换 modelId。1 至 3 个不同声线共用至多 10 秒选区，前后各保留至多 1 秒上下文，输出裁回原区间。基频与分离共用，同编码器每窗只算一次 HuBERT。各声线保留原生采样率 |
| `createMonitor`、`renderMix` | 监听实例用 start、update、reset、stop 操作。增益 vocalDb、backingDb，静音 muteVocal、muteBacking。实时监听用 GainNode 平滑变化，成品须调用 renderMix 重新限幅 |
| `getHistory`、`clearHistory` | 默认在当前浏览器 IndexedDB 留存最近十次完整结果的 Float32 WAV、时间戳、分段、声线和参数。预览与盲听不写历史。用 history: false 关闭。浏览器配额和清理策略影响留存 |
| `exportAudio`、`exportVideo` | wav 为原生 Float32，wav16 为 PCM16，mp3 为 320 kbps。视频传 Canvas、音频、webm 或 mp4，可提供 draw(seconds) 回调。按实际时长录制，依赖浏览器编码支持 |

四个预设为 natural（自然）、smooth（柔和）、song（翻唱）、subtle（轻微）。`overrides` 中显式设置的值优先，包括 0。设置 `automatic: false` 关闭自动调参。`mode: 'voice'` 可强制使用干声路径。歌曲检测基于频谱分布、立体声差异和持续活动，可能误判。

## 静态资源与信任范围

只使用自己有权使用的模型、原声和样片。应用本身没有音频上传或远程计算接口。界面留空镜像表示使用默认静态地址。**新适配器**省略 mirrors 时，缺失模型会向原发布者的 GitHub Pages 与 raw.githubusercontent.com 请求静态清单和资源，镜像能看到路径、IP 等常规请求信息。配置 `mirrors: []` 可禁止模型网络请求。自定义静态地址要求 HTTPS 或同源，不携带凭据，不跟随重定向。

- 内置声线优先使用与目录固定摘要匹配的修订版。按模型逐个入库，默认每个模型并行请求三个分块。验证大小、已提供的分块与整包摘要，读取缓存时重算 SHA-256。自定义网络和检索码本在一个事务中写入。
- 核对版本 23 的允许清单后，五个基础文件、61 个声线和 61 个检索码本共 127 项，96 项有整包摘要。普通 HuBERT、RMVPE 和 29 个码本缺少该值。默认两个固定地址会对这些旧资源逐块各取一份并比较 SHA-256，任一失败或内容不同则停止。首次双份流量较大，两者同属一个发布者，无法独立认证上游。可用 `pins` 提供可信的文件名到 SHA-256 映射以避免重复下载。自定义镜像缺失摘要会被拒绝。
- 将已获权的 3 秒单声道 WAV 放到镜像输入目录 `previews/<id>.wav`。执行 README 中的镜像命令后，生成 `models/previews/<id>.wav` 及 manifest 的 previews 摘要。不会自动上传。仓库未随附声音样片、模型或用户音频。
- 语音使用模型声明的原生采样率，混合采样率合唱统一到最高原生速率。保留目录中已有的 32 kHz 模型兼容性。HuBERT 与 RMVPE 的 16 kHz 输入以及 MDX 的 44.1 kHz 输入仅用于相应的分析阶段。长音频固定四秒窗、400 ms 余弦交叠与两侧各一秒上下文，短批次可缓存特征。模型、完整 PCM 和母带缓冲仍需要足够内存。

## 验证记录

使用 Node 24、Chromium、模拟麦克风和不含训练权重的 ONNX 测试图。在 README 的构建步骤后用 Python 安装 onnx，按下列命令重跑。CHROME_PATH 可指向已有的 Chromium。

```sh
npm test
npm run build
export PROBES="$(mktemp -d)"
python tests/fixtures.py "$PROBES"
npm run browser
node tests/chorus.mjs
node tests/engine-browser.mjs
node --import tsx tests/engine-mirror.mjs
```

| 验证 | 观察结果 |
|---|---|
| 单元与信号回归 | 27 项通过。包括中断、镜像差异、摘要拒收、码本异常、静音、弱声、八度孤岛、时间轴及历史上限 |
| 合成信号 | 40 和 48 kHz 的 1 kHz 测试响度误差为 0 LU，限幅压力信号约 −1.005 dBTP，脉冲偏移 0 帧。6.4 kHz 分量分别衰减约 2.77 和 2.75 dB，1 kHz 主体变化小于 0.001 dB |
| 构建 | TypeScript 和 Vite 通过，扫描 15 个产物，未发现禁用后端路径或模型文件 |
| 浏览器 | 1440×900 与 390×844 两种视口均跑通原界面与生产适配器。模拟录音、TTS、WAV、MP3、WebM、历史恢复及取消通过。独立 OfflineAudioContext 合唱交叉淡化中心为零，最大相邻变化约 0.000436 |
| 调度对照 | 缓存特征和逐窗提取在同一 Chromium 的 WASM 测试图上各得到 200114 帧，Float32 通道 SHA-256 同为 `01a3cbc9ca46813faa6ffba0859780486b9033132a4aa44fd2942f9069a4f71d`。三声线短试听共享两个窗口的特征，40 和 48 kHz 分别返回 144000 和 172800 帧 |
| 静态测试镜像 | 只取一次样片，按需取得两份基础测试图。禁用镜像后仍能读取缓存完成基频分析。未向真实模型站点请求权重 |

这些结果限于合成信号、模型接口和本地浏览器流程。实际权重的声线还原、真实 UVR 翻唱与合唱、原始镜像权重可达性、实体手机、WebGPU、MP4、百毫秒分析和与云端的听感对比仍待验证。样片和 ONNX 测试图不能作为音质证明。浏览器张量检查也不保证任意 ONNX 图均可运行。
