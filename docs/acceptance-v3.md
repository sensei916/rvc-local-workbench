# Aurora 验收复现

先对照同版 QA 中的验收索引、缺件表、原始结果和手动验收边界。网页能生成合成探针数据，只说明被测分支在该环境中执行。真实角色 RVC 运行与人工盲听仍是独立门槛。

## 构建、输入及证据

在源码根目录执行。Node 24.24.0，Python 3.11+，FFmpeg 和 ffprobe 需要支持 EBU R128。建议另建 Python 环境，准备 onnx 1.20.1 与 NumPy 2.3.5。Chromium 用锁定的 Playwright 安装。所有浏览器用例都应在它们自己建立的临时浏览器配置中运行。以下路径只放本项目生成的接口测试图和合成信号，不使用个人音频、真实用户数据和第三方模型。

```sh
npm ci
npm run test:types
npm test
npm run build
npx --no-install playwright install chromium
export PROBES="$PWD/test-results/onnx"
export EVIDENCE="$PWD/test-results/aurora"
mkdir -p "$PROBES" "$EVIDENCE"
python3 tests/fixtures.py "$PROBES"
node scripts/model-coverage.mjs --check
node scripts/release-check.mjs
```

若环境已经有对应浏览器，可给 CHROME_PATH 指定本机可执行文件。需要额外的 Firefox 与 WebKit 时使用 Playwright 安装对应版本和系统依赖。性能实验、原始动作日志和录屏分开做，以免计时互相影响。tests/ui-harness.mjs 只给临时测试上下文添加事件收集器，生产网页不运行该脚本。没有遥测、输入值和用户账号。

## 操作回归

一项项顺序运行。Linux 可使用以下命令。跨版本的两个用例另需 BASELINE_DIST，见下一节。HTTPS 双源测试需要本机 openssl 生成临时证书并用临时证书的公钥限定测试浏览器的信任范围。某些系统不提供文件保存选择器、录音、WebCodecs 或 WebGPU，缺失的项目要记录为未通过或未测。

```sh
export TRACE=1
node tests/studio-browser.mjs
node tests/cabinet-browser.mjs
node tests/monitor-browser.mjs
node tests/history-browser.mjs
node tests/phrase-browser.mjs
node tests/parameter-browser.mjs
node tests/live-input-browser.mjs
node tests/inventory-browser.mjs
node tests/target-browser.mjs
node tests/classic-controls.mjs
node tests/classic-pack.mjs
node tests/engine-browser.mjs
node tests/account-free-browser.mjs
node tests/studio-inference.mjs
node tests/engine-mirror.mjs
node tests/batch-browser.mjs
node tests/composer-browser.mjs
node tests/deep-link.mjs
node tests/encoding-browser.mjs
node tests/large-file-browser.mjs
for pane in desktop mobile
do
  for name in palette-browser quick-v3 catalog-browser take-browser repair-browser relay-browser gesture-browser resilience-browser contrast-browser
  do
    ONLY="$pane" node "tests/$name.mjs" || exit 1
  done
  ONLY="$pane" CHECK=1 node tests/layout-v3.mjs || exit 1
done
node tests/device-browser.mjs
SOFTWARE=1 node tests/device-browser.mjs
node tests/pwa-browser.mjs > "$EVIDENCE/formats.json"
python3 tests/verify-codecs.py "$EVIDENCE/formats.json"
python3 tests/measure-audio.py exports "$EVIDENCE/formats.json"
node tests/calibration-browser.mjs
python3 tests/blind-kit.py
node scripts/controls.mjs
```

- Firefox 和 WebKit 另行执行 BROWSER=firefox node tests/platform-browser.mjs 和 BROWSER=webkit node tests/platform-browser.mjs。报告保留平台、设备和离线模拟方式。验收用的 Firefox 在本环境没有播放输出时钟。
- 在实际设备上另测代表性项目，记录温度、供电、内存、设备、操作系统、浏览器、后端、帧率和音频设备。无音频输出设备不算听过。SOFTWARE=1 仅为有意销毁软件 WebGPU 设备后的回退测试。触屏模拟无法代表手机散热和系统行为。
- 动作清单按源码控件生成；循环显示的多项通过事件明细展开。只有与通过脚本逐个匹配的命令 ID 才能算已触发。入口的预期变化及复核方法逐项记录在 scripts/control-outcomes.json，以与路径、组件及控件代码绑定的命令 ID 为键。修改控件后先跑 node scripts/controls.mjs，用生成的 controls.json 查看未配对及过期的 ID，核对处理逻辑后更新表。所有对应生产页用例都跑完后可加 REQUIRE_ALL_CONTROLS=1 检查直接定位覆盖，运行部分脚本时不要开启。点击覆盖、结果断言和人工感受须分别看。测试宿主端口、设备和脚本标识见 actions/。缺件条件不能通过伪造授权消除。
- 听评目录 blind/ 存放九组数学信号和两个合成音色结果，随机标号。除静音外每组在相同响度目标下校准。由组织者保管对照表。请独立填写评分，缺真实权重时保持真实 RVC 表为空。不可从合成包络误差推断人声听感。
- 生产页实录为 ONLY=desktop 或 ONLY=mobile 运行 tests/record-release.mjs。两种浏览尺寸使用本地生成的调幅元音。每个音色分块故意增加 720 ms 响应延迟以展示进度和中断。字节内容不变。FILM=1 运行 tests/relay-browser.mjs 可记录本机 HTTPS 回环端点的故障切换与续传。

## 对照与长音频

基准分支 studio/resonance-v2，提交 cf8a2cb85643aec338789ba6053237d2d5ca8491。固定静态发布 48f0f925c35d5cad526800，线上基准静态提交 bac520eb1eaad04979ff9dbb3ded4675e346e83a。先运行 history/recover.mjs 后，可用下列命令在独立新目录构建同树基准。若已有经过校验的 2.0 静态目录，可直接设置 BASELINE_DIST 指向含 index.html 和 offline-assets.json 的目录。

```sh
git worktree add --detach ../Vela-Base-2 vela-source-v2
(cd ../Vela-Base-2 && npm ci && npm run build)
export BASELINE_DIST="$PWD/../Vela-Base-2/dist"
TRACE=1 node tests/migration-browser.mjs
TRACE=1 node tests/upgrade-browser.mjs
unset TRACE
node --import tsx tests/compare-dsp.mjs
node tests/pairs-v3.mjs
export AURORA_PERF_CACHE="$PWD/test-results/long-wav"
# Use an absolute normalized path. Chromium on Linux can cancel a
# download before byte 1 when TMPDIR contains a literal '..' component.
mkdir -p "$AURORA_PERF_CACHE/chromium"
export TMPDIR="$(cd "$AURORA_PERF_CACHE/chromium" && pwd -P)"
PERSIST_600=1 node tests/long-browser.mjs
python3 tests/measure-audio.py long "$AURORA_PERF_CACHE"
# Supplemental paired tests on disk. Keep their evidence in a separate folder.
REGULAR_PROFILE=1 DURATIONS=45,180 EVIDENCE="$EVIDENCE/regular" \
  AURORA_PERF_CACHE="$AURORA_PERF_CACHE/regular" node tests/long-browser.mjs
```

- 短探针固定 WASM SIMD 单线程、无训练 ONNX 和 12.001425 秒的单声道输入。每轮先冷后热，按 2→3、3→2、2→3 交替。对比逐字节 PCM，报告两组中位数和配对差异。探针时延与真实 RVC 另计。
- 长段用 44.1 和 48 kHz 两条完整交叠的单声道合成信号。45 秒与 180 秒同配置各三轮，两版都用浏览器下载。60 秒与 600 秒只测 3.0。PERSIST_600=1 只让最后一项使用新的普通磁盘配置，避免隐私会话对大额存储的限制。关闭后删除该临时配置。另设 REGULAR_PROFILE=1 可让两版均使用全新普通磁盘配置，请单列结果，不要与隐私模式混算。浏览器显示的配额可能大于实际可写容量，建议准备数 GiB 余量。输出不含真实歌曲。
- RSS 每约 100 ms 对当前 Chromium 进程树求和，含 Worker 和共享页重复计数，不能解释为纯音频缓冲或显存。rAF 帧间隔、长任务、首屏、阶段耗时、错误与输出摘要均分开保留。测试台不锁频。热重复输入包含缓存命中。
- 仅同机器、同发布标识和同输入可设 RESUME=1 继续缺失结果。失败尝试在 errors 中保留。修改构建后另开证据目录，不能拼成同一轮结果。

## 冻结检查

校验 ZIP 中静态站与构建清单一致、源码树和恢复后的提交一致，并在干净的解压目录重建。Linux x64 上用 `node tests/verify-preview.mjs 预览解压目录` 分别验证 Go 与 Node 启动器。其他架构请在对应实体设备上独立验证。交叉编译只能表明构建成功。线上发布需单独核验 /studio-3/ 的目录清单、完整版本、离线缓存、旧标签页保护与旧站共存。当前交付不进行外部发布。
