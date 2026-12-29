# 2.0 交付、重建与回滚

## 文件与版本

Google 云盘交付目录中的 01 为完整预览包，02 为可构建源码，03 与 04 为真实页面操作短片，05 为原始页面截图，06 为验收原始记录与限制。00 是一页入门报告。SHA256SUMS.txt 对各项提供整文件校验。请保留未修改的归档副本。

源码 ZIP 以 Vela-Studio-2.0/ 为根。不含开发依赖、用户文件、模型、凭据、网页构建副本或私有 Git 远程配置。history/ 附同一本地工作分支的 Git bundle 与具体提交表，便于在另一台电脑完整重建。Git bundle 包括本轮本地阶段与标签，不声称取得上游完整历史。原始分支、固定源码和六个补丁的来源说明见 [SOURCE-REFS.tsv](SOURCE-REFS.tsv)、[任务书](Vela-Studio-2.0-Revolution-Plan.md) 及 [P0 记录](checkpoints/P0.md)。

| 标签 | 可恢复内容 |
| --- | --- |
| vela-p0 | 恢复源、已发布补丁、旧快照与运行时校验 |
| vela-p1 | 兼容工作台、摘要授权、私人模型导入与目录 |
| vela-p2 | 快速入口、合唱、项目库、多轨和混音 |
| vela-p3 | 持久化队列、会话、缓存、离线静态站和多格式输出 |
| vela-p4 | 高级流程与交付验证、启动器、CI、文档 |
| vela-v2.0.0-preview | 交付源码的最终提交 |

无需 Git 即可在解压后的源码根目录运行 README 中的构建命令。希望恢复本地历史时，请在该目录外新建工作副本。以下命令从解压后的源码目录运行。

```sh
git clone -b studio/resonance-v2 history/Vela-Studio.bundle ../Vela-Recovered
cd ../Vela-Recovered
git bundle verify ../Vela-Studio-2.0/history/Vela-Studio.bundle
git log --oneline --decorate
git worktree add --detach ../Vela-P1 vela-p1
```

然后在各自工作目录使用固定 Node 版本按锁文件安装。原始 ZIP 中的 history/ 是打包附录，不会被 clone 到新副本。不会自动关联或改写公共仓库。

## 重建预览与启动器

```sh
npm ci
npm run test:types
npm test
npm run build
npm run preview -- --host 127.0.0.1 --base /studio-next/
```

生产构建固定校验原始运行时长度和 SHA-256、注册表、类型、许可证与每个静态文件摘要。可直接运行 `node scripts/release-check.mjs` 验证现有 dist。修改资源后重新构建，避免手工改动带内容摘要或离线清单的产物。CI 使用 [官方 checkout](https://github.com/actions/checkout/commit/3d3c42e5aac5ba805825da76410c181273ba90b1)、[Node](https://github.com/actions/setup-node/commit/8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce)、[Python](https://github.com/actions/setup-python/commit/6d4fd22b20465ccc0f7354476588e8df7c9ca0e0) 的固定提交和 [Playwright 的 Linux 流程](https://playwright.dev/docs/ci-intro)。仅检出与测试，无发布权限和上传步骤。本次验证在本地执行，未触发远程 GitHub Actions。

可选桌面入口在构建后的源码根目录运行 `node scripts/launchers.mjs ../Preview`，需要 [官方 Go 1.27.5](https://go.dev/dl/) 且无需额外 Go 模块。本次官方 Linux amd64 工具链归档 SHA-256 为 174b28eaedab04ef98bf14ee72d24122d14f66fcde618c76028b61d9f88fff91。设置 GO_BIN 可指定编译器，LAUNCH_TARGET 如 linux-amd64 可只构建一种平台。模板使用标准库和静态站点目录，默认固定本地端口 41872。二进制绑定同版离线清单及 Service Worker 的摘要。若有更新，重新构建全部启动器。启动器没有安装、用户登录、后台自启和模型推理接口。Go 许可随预览包保留。

## 独立发布

1. 只将完整 dist/ 作为单一版本准备到站点 /studio-next/ 子目录。保证 .js、.mjs、.webmanifest、字体和 .part 以正确类型返回。勿对资源实施返回首页的万能重写。不要上传工作目录、测试证据、模型或用户项目。正式首页与 /studio/ 均保持原样。预览工作完成不等于取得对外发布许可。
2. 网站需要 HTTPS 或回环地址。先校验所有资源、来源授权与许可，再整版切换。静态程序无需外部 CDN。无需默认开启跨源隔离。不得为加速破坏已批准来源的 CORS 或同源约束。
3. 保留上一份 dist、离线版本号、源提交与校验清单。先在独立测试源验证干净启动、音频工作线程、离线重开、工程 ZIP 往返与原站并存。站点同源时浏览器数据库仍按源共享，路径隔离只解决入口与 Service Worker 作用域。旧模型与历史缓存应先备份。
4. 审核通过后才能另行考虑公开部署或首页接入。本次交付只到用户指定的 Google 云盘。

## 退回上一版

先暂停任务、保存恢复点，导出工程和本人有权备份的模型包。用旧标签独立工作树构建或整版恢复已验证的旧 dist。不要拆换散文件。新 Service Worker 完整安装后关闭该作用域内的旧标签，再打开预览。若当前独立预览失效，可直接继续使用原 /studio/。不要抹除全站数据。旧版只识别旧数据，不保证可以读 2.0 工程。保留新版和工程 ZIP。

2.0 工作区使用独立项目库与偏好。旧模型、分组、收藏和历史保留旧主键。首次使用旧缓存需核实权限。个人基础网络支持切回固定发布版。归档工程可取回。恢复点和导入工程以副本打开。除用户明确移除或管理站点数据外，回滚流程不会自动清除旧库。
