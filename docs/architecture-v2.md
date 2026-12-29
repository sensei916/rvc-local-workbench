# Vela Studio 2.0 工程结构

## 从用户操作到交付

```text
src/main.tsx
  ├─ ?classic&rvc / ?demo → classic.tsx（兼容）
  └─ 默认 → studio/App.tsx
        ├─ Create · Timeline · Inspector · Preview · Models · Delivery
        ├─ timeline/model ⇄ projects/store ⇄ projects/archive
        ├─ jobs/queue → jobs/core → jobs/graph
        └─ contracts/engine → adapters → Web Audio / Worker / OPFS / IDB
              ├─ 权限与精确修订 → 缺件预检 → 本人确认 → 逐块安装
              ├─ 解码 → 检查 → 按需 MDX → RMVPE → HuBERT → 检索 → RVC
              └─ 片段原生结果 → 轨道 / 分组 / 发送 → 母带 → 导出
```

公共接入点是 `src/contracts/engine.ts` 的 VoiceStudioAdapter 和构建产物 `engine.js`。既有适配器 API 保留。同步 getCapabilities 提供版本、WASM SIMD、线程、存储和基础能力。probeGPU 与 inspectEncoders 异步探测实际适配器和编码组合，导出时再按实际分辨率及音轨检查。自定义适配器需实现对应能力，不能只返回一个可用标志。校验、资源请求和具体推理都在真实适配器链路中。

## 非破坏工程

- Project 版本 2。时间轴以每秒 141120000 个整数刻度记录位置，源片段用原始采样点区间 [from, until)。轨道与片段引用 Source，原始素材的工作副本为原采样率 Float32 WAV。保全的是解码后的音频，项目不包含原文件的编码和标签字节。请另外保留原文件。
- 工程音频以内容 SHA-256 寻址。音频大于等于 4 MiB 时优先写入 OPFS，失败回落 IndexedDB。读取已存音频时核对采样率、通道数、长度和摘要。已经存在但内容损坏的同名文件可由有效备份恢复。原音永不参与中间缓存淘汰。用户还可归档工程和恢复副本。
- 编辑器保留会话内撤销与重做，自动保存有短延迟。恢复点另存，按工程保留最近 20 个。标签页关闭前会尝试提交，但移动后台无法保证完成。导出 ZIP 是持久备份。已保存的渲染与当前声音参数不同则停止提供旧结果下载。
- 源音频分析和分级波形由 Worker 完成。可视区域按像素密度读取峰值，播放头由 Web Audio 时钟驱动。快速音高估计给出范围、曲线和置信度。真正换声在获权模型上使用 RMVPE，手工弯音与颤音按采样位置生成控制序列。无乐谱识别承诺。
- 工程 ZIP 使用 project.json 与 audio/<sha256>.wav，分轨 ZIP 使用 master.wav、tracks/、native/、tracks.json。批量 ZIP 使用 mix-xxx.wav 与 masters.json。输入保守支持带中央目录及明确长度的 ZIP32，拒绝越界、重复路径、符号链接、未允许类型和异常膨胀。导入先查 CRC、清单摘要、引用关系、音频头和各文件 SHA，再保存为新工程。

## 模型、授权与安装

`src/engine/assets/models.json` 及同目录 schema 保存 61 个兼容项。执行 `npm run verify:runtime` 对生成器、历史修订与运行时分块复核。缺失标记、安装记录、个人使用声明、运行记录、听评独立显示。个人清单格式与角色核对见 [目录说明](model-registry.md)。

1. UI 或批量操作先固定输入声线、索引、编码器、F0 和分离网络的组合。来源和授权绑定真实摘要。基础网络私人修订保存到独立命名空间。未许可不会预检，已缓存资源也须满足授权。损坏与缺件明确失败。
2. 本机模式的模型根为空。联网模式仅取许可交集。来源限定 HTTPS 或同源目录，取消查询参数、凭据及重定向。仅允许静态清单和受限路径。GET/HEAD 不携带音频或用户凭据。请求前先展示缺件清单与大小，取得用户同意后才传输权重文件。
3. 分块调度上限按实际连接与设备信号选择 6、4 或 2。支持带强 ETag 与 Accept-Ranges 的中断响应按精确 Content-Range 续读。弱 ETag 或版本变化时不拼接。429 保存 Retry-After 冷却。短暂错误退避。限流与校验不可跳过。
4. 报告分块完成前等待相应临时数据库事务。暂存仍受额度限制。单块暂存最多 32 MiB，合计上限 256 MiB，时效 24 小时。仅完整摘要和分块摘要已知时启用，恢复时复查摘要。完成件与暂存分开。ONNX/PPRI 的解析检查在资源模块，固定导出注意力适配继续受具体摘要与结构白名单约束。禁止运行任意 Python 或模型附带脚本。
5. 导入授权为个人声明。技术校验没有提供对未知网络的完整语义审计或权利人验证。任何新发行都必须独立确认模型、训练来源、声音以及发布权限。

## 调度、计算与缓存

任务入队时固定独立工程快照，采用依赖满足后执行的有向无环图。队列限一个重型渲染。恢复时将未完成的任务转为已暂停，用户重新启动后做授权与摘要检查。断点记录完成节点，实际复用依据持久化的有效数据，单独一个已完成标记无法跳过推理。用户取消只终止当前任务。配额或内存告警暂停后续处理。

`src/engine/render.worker.ts` 为推理和离线 DSP 入口，按所需功能加载 infer、音频编解码、工程任务和分析模块。AudioWorklet 独立采集原始 PCM，避免推理占用回调。只转移明确归工作线程拥有的临时数组。请求方的原 AudioBuffer 继续可用。单条 ONNX Worker 空闲约 24 秒后回收，低内存设备约 1.5 秒。页面进入后台会释放闲置会话，不中断正在计算的任务。会话使用引用计数和 LRU，从不淘汰正在使用的依赖。张量在 finally 内释放。

WASM 后端锁定 onnxruntime-web 与匹配的 JSEP 二进制，跨源隔离时最多四线程，其他站点单线程。硬件 WebGPU 先请求非软件设备，再按模型建会话并试算。失败显示原因，回退兼容后端。不给降级产物贴 WebGPU 缓存标签。WASM 特征缓存包括输入信号、精确修订、参数、实现版本、后端和精度。内容窗口还包含实际特征、相位与 F0。声线输出、原生片段、轨道及混音具有独立的内容关联。修改混音时复用未变的人声。低内存设备的中间缓存预算为 64 MiB，其余为 256 MiB。大于预算一半的单项不写入。

RVC 保留 400 帧核心、40 帧交叠、各侧 100 帧上下文。按真实模型原生率导出，短对比可共享内容特征，长输入按窗顺序处理。未更改权重量化。母带由所选工程采样率或最高有效轨率决定。片段变速用 WSOLA，极短不足分析窗的片段按长度重采样。混音按轨累加，支持分组、发送、效果旁路、响度匹配及真峰控制。内置指标用于制作反馈，最终验收另以 FFmpeg 复测。

本版的“流式”适用于窗口推理、中间与原生文件写入、分块量化、容器页面和 ZIP 拼装。解码、母带总线、部分特征数组、输入 ZIP 校验和单文件摘要仍需要连续缓冲。内存预算是保护上限，不能视为任意时长承诺。下载与合成可恢复，浏览器正在编码的视频中断后需从已保存母带重新开始导出。

## 静态发布、安全和外部组件

只复制经过审计的 dist。Service Worker 按安装路径和内容版本命名 Cache Storage，在 3 个并行加载任务内逐个校验站点资源。全部成功后才允许安装。已有旧页面先继续用旧运行时，关闭后新版本接管。离线名单不含模型、用户音视频、日志和项目。CSP 限制网页脚本与执行环境，授权静态源另由应用控制。可选启动器绑定 127.0.0.1，只读校验后的应用文件，限制主机名和请求方法，不提供原生推理端口。

参考 [ONNX Runtime Web](https://onnxruntime.ai/docs/get-started/with-javascript/web.html)、[Web Audio](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)、[AudioWorklet](https://developer.mozilla.org/en-US/docs/Web/API/AudioWorklet)、[OPFS](https://developer.mozilla.org/en-US/docs/Web/API/File_System_API/Origin_private_file_system)、[Mediabunny](https://mediabunny.dev/guide/media-sources)、[FLAC 规范](https://www.rfc-editor.org/rfc/rfc9639.html) 和 [GitHub Pages](https://docs.github.com/en/pages)。Liquid Glass 继续使用固定 [MIT 上游](https://github.com/bilalgursen/liquid-glass/tree/eb79ea775ff7f099145a2731c4468dc756337fbf/src/components/liquid-glass)，并遵守减少动画偏好与推理期间降动效。详见 [许可记录](credits.md)。
