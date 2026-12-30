# 资料与许可

- 参考 sensei916 的[白名单引擎](https://github.com/sensei916/sensei916.github.io/tree/main/assets/rvc-engine)、[模型清单](https://github.com/sensei916/sensei916.github.io/blob/main/assets/rvc-models.json)、[参考音域](https://github.com/sensei916/sensei916.github.io/blob/main/assets/rvc-voice-ranges.json)、[参数规则](https://github.com/sensei916/sensei916.github.io/blob/main/assets/rvc-auto-parameters.js) 和白名单音频算法的输入输出约定。声线目录依据版本 23 整理，保留名称、归类、模型参数、摘要和匹配参考值的事实信息。未复制旧站界面、原文简介、角色素材、权重或录音。目录名称仅用于兼容性识别。相关名称、角色和声音权益属于相应权利人。
- [Taste Skill](https://github.com/Leonxlnx/taste-skill) 2.6 的 dashboard 和 workspace 指导用于信息层级、移动分栏和视觉审查。[Public Sans](https://github.com/uswds/public-sans) 随字体保留 [OFL](OFL.txt)。[Liquid Glass UI](https://github.com/bilalgursen/liquid-glass/tree/eb79ea775ff7f099145a2731c4468dc756337fbf) 使用上游原始源码和 [MIT 许可](../src/components/liquid-glass/LICENSE)，Copyright (c) 2026 Bilal Abdullah Gürşen。上游引用的 Distortion Waves（Jakub Antalik）、Glimm（Noman Ijaz）和 Glisse 说明保留在源码与随包声明中。接入层见 [INTEGRATION.md](../INTEGRATION.md)。[Scrolltide](https://www.scrolltide.co/components) 为交互参考，波形、刻尺和时间轴由项目实现。
- 浏览器运行时由 npm 依赖在构建时提供。[React](https://github.com/facebook/react)、[fft.js](https://github.com/indutny/fft.js)、[fflate](https://github.com/101arrowz/fflate) 为 MIT，[idb](https://github.com/jakearchibald/idb) 和 [Lucide](https://github.com/lucide-icons/lucide) 的许可及原始署名见 [依赖声明](dependencies.md)。[ONNX Runtime Web](https://github.com/microsoft/onnxruntime/tree/v1.23.2) 采用 [MIT](ONNX-LICENSE.txt)，另见其 [第三方清单](https://github.com/microsoft/onnxruntime/blob/v1.23.2/ThirdPartyNotices.txt)。
- 文字转语音使用 [Echogarden eSpeak NG Emscripten](https://github.com/echogarden-project/espeak-ng-emscripten) 0.3.5，本地运行的独立合成模块及语言数据来自 npm 依赖。[源代码与构建路径](https://github.com/echogarden-project/espeak-ng/tree/fork) 和 [GPL v3](GPL-3.txt)。
- MP3 编码由 [@breezystack/lamejs](https://github.com/shijinyu/lamejs) 1.2.7 提供，单独加载，基于 [LAME](https://lame.sourceforge.io/)。参见 [声明](LAME-notice.txt) 与 [LGPL v3](LGPL-3.txt)。未直接修改编码器。
- Vite、TypeScript、Tailwind CSS、Playwright、Prettier、tsx、fake-indexeddb 与 Python onnx 为开发及测试工具。仓库交付源码与锁文件，不包含安装目录、生产二进制包或测试图。公开托管自行构建的发行物前，应核对每项依赖及其传递依赖的分发条件，随发行物提供适用的许可、署名和相应版本源码，尤其注意 GPL 与 LGPL。此处未替项目所有者指定新源码的对外许可。


## 2.0 增补

- [Mediabunny 1.66.8 原始源码](https://github.com/Vanilagy/mediabunny/tree/v1.66.8) 和 [版本说明](https://github.com/Vanilagy/mediabunny/releases/tag/v1.66.8)。使用本地文件解复用、WebCodecs 能力检测、带采样时间戳的音视频封装。该库保留 [MPL 2.0](MPL-2.0.txt)，未修改上游文件。可从锁定的 npm 包或链接获取对应源码。
- 本项目实现的 FLAC 编码参考 [RFC 9639](https://www.rfc-editor.org/rfc/rfc9639.html)，PCM24 使用与 WAV 同一确定性量化路径。MP4、WebM、Ogg 依据实际探测的编码组合启用。
- 可选预览启动器采用 [Go 1.27.5](https://go.dev/dl/) 的标准库构建。使用该启动器的预览压缩包在根目录提供 Go-LICENSE.txt、Go-PATENTS.txt 和 preview.go。启动器只在本机提供静态文件。
- 工程测试使用在运行时生成的合成信号、虚拟麦克风及未训练 ONNX 图。无权重再分发或声音授权声明。浏览器运行时许可证和依赖声明以同版构建内的 licenses/ 为准。

## 3.0 增补

- [@noble/hashes 2.5.1](https://www.npmjs.com/package/@noble/hashes/v/2.5.1) 为 MIT 许可，用于大文件的增量 SHA-256。许可证由构建工具写入同目录的 dependencies.md。真峰计算的 WebAssembly 指令由项目代码生成。编译时使用 [WABT 1.0.39](https://www.npmjs.com/package/wabt/v/1.0.39)，Apache 2.0，静态站不携带 WABT 工具。
- 原创合成参数的训练方法、适用场景与使用范围见 [AFM1 说明](AFM1-NOTES.md)。历史角色目录只含元数据。旧版技术记录、文件摘要和第三方发布页的许可字段均不能代替实际用途所需的授权。
- 自动验证使用临时浏览器配置、数学信号和无训练数据的接口夹具。安装与网络测试用的临时证书和夹具权重不随发行物提供。可审计的本机测试均由对应源码包中的 tests/ 和 scripts/ 重建。
