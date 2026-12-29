> 此页记录旧版前端的交互与兼容契约。2.0 启动、权限、恢复和测试请先看 [README](README.md) 及 [新版架构](docs/architecture-v2.md)。旧版需要显式访问 ?classic&rvc 或 ?demo。旧地址不会自动获得模型授权。

# Vela 接入说明

这是可独立构建的前端源码，附带本地 RVC 实现和不依赖权重的演示适配器。使用 Node.js 22.12+ 或 24，在项目根目录执行 `npm ci`、`npm run build`、`npm run preview`。打开终端给出的本机地址，开发时可用 `npm run dev`。请通过 localhost 或 HTTPS 运行，保留相对目录，不能双击 HTML 运行 Worker。

## 先走通一次

1. 默认首次使用本地 RVC。点顶部「本地 RVC」切到「免模型演示」，或给网址加 `?demo`。两种模式会在界面上标明。演示里用三秒提示音区分声线，使用分窗移调、差分伴奏和真实本地导出，不会得到训练声线。三个输入样例在本机合成，没有捆绑录音。
2. 点「女声清唱」，选声线并打开「先试听 10 秒」。可拖动试听台选区。点生成，再在原声和成品间切换。开启「对比试听」时可选择 2 至 3 个声线，试听后选用当前版本生成完整版。完整版自动保存在本机历史，最多十条。
3. 「进阶调音」可切换语音、翻唱、合唱。合唱需要先载入音频，再拆分末段、指定起点、声线和交叉淡化时长。混音可监听，修改后点「应用并限幅」再导出。WAV 保留原生采样率，MP3 按编码器支持的速率输出。视频依赖 MediaRecorder，在前台按实际时长录制。
4. 用 `?rvc` 强制切回本地 RVC。默认镜像只下载静态模型和有清单摘要的样片，可能产生超过 1 GB 的流量。声音不上传。需要禁止模型联网时，在设置开启「仅用本地文件」，每次新会话请重新确认。自定义声线同时导入匹配的动态 ONNX 和 PPRI 检索文件。基础模型、原始数据来源、摘要限制及授权注意事项见 [本地引擎](docs/local-engine.md)。没有权重或缺少授权样片时，真实模式会给出提示。

## 替换适配器

唯一注入点为 [src/adapters/index.ts](src/adapters/index.ts) 的 `registerEngineAdapter`。该文件的 `selectEngine` 在启动、切换模式和修改镜像时调用。保留注册逻辑，只换 `adapter(mirrors)` 的工厂实现即可。类型以 [VoiceStudioAdapter](src/contracts/engine.ts) 为准。演示依赖注入对象的解码、存储、混音与导出，也可完全替换演示工厂。

```ts
export function selectEngine(demo: boolean, mirrors?: string[]) {
  const real: VoiceStudioAdapter = adapter(mirrors)
  return registerEngineAdapter(demo ? mockEngine(real) : real)
}
```

- `getCapabilities` 返回可尝试的运行环境，实际采用的后端取决于模型会话能否初始化。界面会在工作期间暂停装饰渲染。WebGL2 不可用、减少动态效果或低内存时使用普通控件。
- `inspectInput` 只做快速体检。需要 RMVPE 的精确基频由 `computeAutoParameters` 或真实转换计算。手动参数优先。时间和区间使用秒，淡化使用毫秒，增益使用 dB。保留调用者 AudioBuffer，不能转移它的底层内存。
- 每项异步任务接收 `signal` 和 `onProgress`。返回中英文阶段、百分比、已下载字节和可空的剩余时间。实际转换返回含音频、分轨、角色 ID、参数和可选试听区间的 Render。演示与真实结果需要明确区分。
- 构建还会导出 `engine.js` 兼容原引擎 API。原 `installLocalEngine` 接收底层回调，不应将它直接传给新的前端注册函数。
- `npm test` 检查 DSP、资源与上游组件文件。安装 Playwright Chromium 后执行 `npm run browser` 检查构建产物。指定已有浏览器时可设置 `CHROME_PATH`。

## Liquid Glass 来源

[官方文档](https://liquidglass.onemorethink.dev/docs) · [固定提交 eb79ea775ff7f099145a2731c4468dc756337fbf](https://github.com/bilalgursen/liquid-glass/tree/eb79ea775ff7f099145a2731c4468dc756337fbf/src/components/liquid-glass) · [MIT](src/components/liquid-glass/LICENSE)

原样保留 11 个源码文件和许可证，逐文件 Git blob ID 见 [校验测试](tests/glass.test.ts)。`GlassStyles`、`GlassLayer`、`GlassLens`、`GlassCard`、`GlassActionButton` 和 `GlassSlideToConfirm` 来自上游。搜索、推子、开关与单选标签在原生语义控件上接入这些渲染组件。对话框和选择菜单使用原生行为，不假定安装了其他 UI SDK。没有把自写的折射着色器当成上游实现。未证实上游对应特定的 3.4 发布标签，按提交号复现。
